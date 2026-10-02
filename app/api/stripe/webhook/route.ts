import{NextResponse}from'next/server';
import Stripe from'stripe';
import{getServiceSupabase}from'@/lib/supabase/service';
import{adminRecipients,sendTrackedOrderEmail}from'@/lib/email';
import{getOrderBySession}from'@/lib/order-repository';
import{stripeSessionAmount}from'@/lib/checkout';

export async function POST(request:Request){
  const key=process.env.STRIPE_SECRET_KEY,secret=process.env.STRIPE_WEBHOOK_SECRET;
  if(!key||!secret)return NextResponse.json({error:'Webhook is not configured.'},{status:503});
  let event:Stripe.Event;
  try{event=new Stripe(key).webhooks.constructEvent(await request.text(),request.headers.get('stripe-signature')||'',secret)}catch{return NextResponse.json({error:'Invalid signature.'},{status:400})}
  const db=getServiceSupabase();if(!db)return NextResponse.json({received:true,stored:false});
  const{data:seen}=await db.from('stripe_events').select('id').eq('id',event.id).maybeSingle();
  if(seen)return NextResponse.json({received:true,duplicate:true});
  if(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed'].includes(event.type)){
    const session=event.data.object as Stripe.Checkout.Session;
    const status=event.type==='checkout.session.async_payment_failed'?'cancelled':session.payment_status==='paid'?'paid':'pending_payment';
    const address=session.customer_details?.address;
    const totalAmount=stripeSessionAmount(session.amount_total);
    await db.from('orders').update({status,...(totalAmount===undefined?{}:{total_amount:totalAmount}),email:session.customer_details?.email?.toLowerCase(),phone:session.customer_details?.phone,payment_intent_id:typeof session.payment_intent==='string'?session.payment_intent:null,shipping_address:address?{name:session.customer_details?.name,...address}:null,updated_at:new Date().toISOString()}).eq('stripe_session_id',session.id);
    const order=await getOrderBySession(db,session.id);
    await db.from('order_status_events').upsert({order_id:order.id,status,source:'stripe'},{onConflict:'order_id,status',ignoreDuplicates:true});
    if(status==='paid'&&order.email){await sendTrackedOrderEmail(db,order,'buyer_payment',order.email);for(const recipient of adminRecipients())await sendTrackedOrderEmail(db,order,'seller_payment',recipient)}
  }else if(event.type==='charge.refunded'){
    const charge=event.data.object as Stripe.Charge,intent=typeof charge.payment_intent==='string'?charge.payment_intent:null;
    if(intent){const{data}=await db.from('orders').update({status:'refunded',updated_at:new Date().toISOString()}).eq('payment_intent_id',intent).select('stripe_session_id').single();if(data){const order=await getOrderBySession(db,data.stripe_session_id);await db.from('order_status_events').upsert({order_id:order.id,status:'refunded',source:'stripe'},{onConflict:'order_id,status',ignoreDuplicates:true});if(order.email)await sendTrackedOrderEmail(db,order,'buyer_refund',order.email)}}
  }
  await db.from('stripe_events').insert({id:event.id,type:event.type,processed_at:new Date().toISOString()});
  return NextResponse.json({received:true});
}
