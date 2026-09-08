import { z } from 'zod';
import { getServiceSupabase } from '@/lib/supabase/service';

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

async function sendWelcomeEmail(email:string){
  const key=process.env.RESEND_API_KEY;
  if(!key)return;
  const from=process.env.NEWSLETTER_EMAIL_FROM||process.env.ORDER_EMAIL_FROM||'Likenoother <orders@likenoother.studio>';
  try{
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:`Bearer ${key}`,'content-type':'application/json'},body:JSON.stringify({from,to:[email],subject:'Welcome to Likenoother.',html:'<div style="font-family:Arial,sans-serif;line-height:1.6"><p>Thanks for joining the Likenoother studio notes.</p><p>We’ll send occasional updates about new objects, materials and the ideas behind them.</p><p>— Likenoother Studio</p></div>'})});
    if(!response.ok)console.error('Newsletter welcome email failed',await response.text());
  }catch(error){console.error('Newsletter welcome email failed',error)}
}

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  const db = getServiceSupabase();
  if (!db) {
    return Response.json({ error: 'Newsletter sign-up is temporarily unavailable.' }, { status: 503 });
  }

  const { email } = parsed.data;
  const { data: existing, error: lookupError } = await db
    .from('newsletter_subscribers')
    .select('id,status')
    .eq('email', email)
    .maybeSingle();
  if (lookupError) {
    console.error('Newsletter lookup failed', lookupError);
    return Response.json({ error: 'Newsletter sign-up is temporarily unavailable.' }, { status: 503 });
  }

  if (existing) {
    if (existing.status === 'unsubscribed') {
      const { error } = await db.from('newsletter_subscribers').update({
        status: 'subscribed',
        unsubscribed_at: null,
        subscribed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq('id', existing.id);
      if (error) {
        console.error('Newsletter resubscribe failed', error);
        return Response.json({ error: 'Newsletter sign-up is temporarily unavailable.' }, { status: 503 });
      }
      await sendWelcomeEmail(email);
      return Response.json({ ok: true, resubscribed: true });
    }
    return Response.json({ ok: true, alreadySubscribed: true });
  }

  const { error } = await db.from('newsletter_subscribers').insert({ email, source: 'footer' });
  if (error) {
    // A concurrent request may have inserted the same address between lookup and insert.
    if (error.code === '23505') return Response.json({ ok: true, alreadySubscribed: true });
    console.error('Newsletter subscription failed', error);
    return Response.json({ error: 'Newsletter sign-up is temporarily unavailable.' }, { status: 503 });
  }

  await sendWelcomeEmail(email);
  return Response.json({ ok: true });
}
