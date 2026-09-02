import Stripe from 'stripe';
import Link from '@/components/native-link';
import { CheckoutSuccessClear } from '@/components/checkout-success-clear';
import { isPaidStoreCheckout } from '@/lib/checkout';
import { getServiceSupabase } from '@/lib/supabase/service';
import { getOrderBySession, type OrderRow } from '@/lib/order-repository';

export const dynamic='force-dynamic';

export default async function Success({searchParams}:{searchParams:Promise<{session_id?:string}>}){
  const {session_id:sessionId}=await searchParams;
  const key=process.env.STRIPE_SECRET_KEY;
  let paid=false;
  let order:OrderRow|undefined;
  if(key&&sessionId){
    try{
      const session=await new Stripe(key).checkout.sessions.retrieve(sessionId);
      paid=isPaidStoreCheckout(session);
      const db=getServiceSupabase();if(paid&&db)order=await getOrderBySession(db,sessionId);
    }catch{}
  }
  if(!paid)return <main className="status-page"><span>!</span><p className="eyebrow">Payment not confirmed</p><h1>We could not confirm<br/><em>this payment yet.</em></h1><p>If you completed payment, wait a moment and refresh this page. Your bag has not been cleared.</p><Link className="primary-cta" href="/cart">Return to your bag <span>↗</span></Link></main>;
  return <main className="status-page"><CheckoutSuccessClear/><span>✓</span><p className="eyebrow">Order received{order?` · ${order.order_number}`:''}</p><h1>Thank you for choosing<br/><em>something unlike the others.</em></h1><p>Your payment confirmation and production details are on their way by email.</p>{order&&<Link className="primary-cta" href={`/track/${order.tracking_token}`}>Track your order <span>↗</span></Link>}<Link href="/shop">Continue shopping</Link></main>;
}
