import Stripe from 'stripe';
import Link from '@/components/native-link';
import { CheckoutSuccessClear } from '@/components/checkout-success-clear';
import { isPaidStoreCheckout } from '@/lib/checkout';
import { getServiceSupabase } from '@/lib/supabase/service';
import { getOrderBySession, type OrderRow } from '@/lib/order-repository';
import { PaymentRetry } from '@/components/payment-retry';
import { sendTrackedOrderEmail } from '@/lib/email';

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
      const db=getServiceSupabase();
      if(paid&&db){
        order=await getOrderBySession(db,sessionId);
        const recipient=order.email||session.customer_details?.email;
        if(recipient)await sendTrackedOrderEmail(db,order,'buyer_payment',recipient);
      }
    }catch{}
  }
  if(!paid)return <main className="status-page status-error"><span className="status-mark" aria-hidden="true">!</span><p className="eyebrow">Payment not confirmed</p><h1>We could not confirm<br/><em>this payment yet.</em></h1><p className="status-copy">Your bag is safe. Check again in a moment, or return to your bag and try checkout again.</p><div className="status-actions"><PaymentRetry/><Link className="secondary-cta" href="/cart">Return to your bag <span>↗</span></Link><Link className="secondary-cta" href="/contact">Need help? Contact us <span>↗</span></Link></div></main>;
  return <main className="status-page status-success"><CheckoutSuccessClear/><span className="status-mark" aria-hidden="true">✓</span><p className="eyebrow">Order received{order?` · ${order.order_number}`:''}</p><h1>Thank you for choosing<br/><em>something unlike the others.</em></h1><p className="status-copy">Your payment confirmation and production details are on their way by email.</p><div className="status-actions">{order&&<Link className="primary-cta" href={`/track/${order.tracking_token}`}>Track your order <span>↗</span></Link>}<Link className="secondary-cta" href="/shop">Continue shopping <span>↗</span></Link></div></main>;
}
