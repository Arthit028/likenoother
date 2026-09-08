import { z } from 'zod';
import { getServiceSupabase } from '@/lib/supabase/service';

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

async function sendWelcomeEmail(email:string){
  const key=process.env.RESEND_API_KEY;
  if(!key)return;
  const from=process.env.NEWSLETTER_EMAIL_FROM||process.env.ORDER_EMAIL_FROM||'Likenoother <orders@likenoother.studio>';
  const site=process.env.NEXT_PUBLIC_SITE_URL||'https://www.likenoother.studio';
  const html=`<div style="margin:0;background:#f3f0e8;color:#191919;font-family:Arial,Helvetica,sans-serif;line-height:1.55">
  <div style="max-width:680px;margin:0 auto;padding:36px 24px 48px">
    <span style="display:none!important;max-height:0;overflow:hidden;color:#f3f0e8">New designs, materials, and the ideas behind them. Welcome aboard.</span>
    <img src="${site}/brand/likenoother-logo.png" alt="Likenoother Studio" width="72" height="72" style="display:block;width:72px;height:72px;object-fit:contain">
    <p style="margin:22px 0 10px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#07566d">Studio notes</p>
    <h1 style="margin:0 0 22px;font-size:42px;line-height:1.02;letter-spacing:-.03em;font-weight:700">Welcome to Studio Notes</h1>
    <p style="margin:0 0 16px;font-size:17px">Thanks for joining us.</p>
    <p style="margin:0 0 28px;font-size:16px;line-height:1.65">We’ll send occasional updates about new designs, materials, and the creative process behind them—no spam, just thoughtful notes straight from the studio.</p>
    <a href="${site}/shop" style="display:inline-block;background:#191919;color:#fff;text-decoration:none;padding:16px 24px;border-radius:999px;text-transform:uppercase;letter-spacing:.08em;font-size:13px">Explore current collection&nbsp; ↗</a>
    <hr style="border:0;border-top:1px solid #c9c4ba;margin:38px 0 28px">
    <h2 style="margin:0 0 18px;font-size:24px;line-height:1.15">What to expect in your inbox</h2>
    <table role="presentation" style="width:100%;border-collapse:collapse">
      <tr><td style="width:34px;padding:12px 12px 12px 0;vertical-align:top;color:#07566d;font-size:14px">01</td><td style="padding:12px 0;border-bottom:1px solid #d8d3c9"><b>Behind the process</b><br><span style="color:#5f5b54;font-size:14px">Early looks at raw materials, sketches, and prototypes.</span></td></tr>
      <tr><td style="width:34px;padding:12px 12px 12px 0;vertical-align:top;color:#07566d;font-size:14px">02</td><td style="padding:12px 0;border-bottom:1px solid #d8d3c9"><b>New drops</b><br><span style="color:#5f5b54;font-size:14px">Priority access when new designs or limited releases go live.</span></td></tr>
      <tr><td style="width:34px;padding:12px 12px 12px 0;vertical-align:top;color:#07566d;font-size:14px">03</td><td style="padding:12px 0"><b>Studio journal</b><br><span style="color:#5f5b54;font-size:14px">Stories and inspiration driving our latest work.</span></td></tr>
    </table>
    <hr style="border:0;border-top:1px solid #c9c4ba;margin:34px 0 24px">
    <h2 style="margin:0 0 16px;font-size:24px;line-height:1.15">Start exploring</h2>
    <table role="presentation" style="width:100%;border-collapse:collapse"><tr>
      <td style="width:33.33%;padding-right:10px;vertical-align:top"><a href="${site}/shop" style="color:#191919;text-decoration:underline;text-underline-offset:4px;font-size:14px">View new arrivals&nbsp; ↗</a></td>
      <td style="width:33.33%;padding:0 5px;vertical-align:top"><a href="${site}/about" style="color:#191919;text-decoration:underline;text-underline-offset:4px;font-size:14px">Read about us&nbsp; ↗</a></td>
      <td style="width:33.33%;padding-left:10px;vertical-align:top"><a href="${site}/journal" style="color:#191919;text-decoration:underline;text-underline-offset:4px;font-size:14px">Read the journal&nbsp; ↗</a></td>
    </tr></table>
    <div style="margin-top:42px;padding-top:24px;border-top:1px solid #c9c4ba;color:#6b6861;font-size:13px">
      <p style="margin:0 0 10px;color:#191919"><b>Likenoother Studio</b></p>
      <p style="margin:0 0 10px"><a href="https://www.instagram.com/likenootherbkk/" style="color:#6b6861">Instagram</a> &nbsp;|&nbsp; <a href="https://www.pinterest.com/likenootherbkk/" style="color:#6b6861">Pinterest</a> &nbsp;|&nbsp; <a href="${site}" style="color:#6b6861">Website</a></p>
      <p style="margin:0">You’re receiving this email because you subscribed on our website.<br>Likenoother Studio · Bangkok, Thailand</p>
    </div>
  </div>
</div>`;
  try{
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:`Bearer ${key}`,'content-type':'application/json'},body:JSON.stringify({from,to:[email],subject:'Welcome to Likenoother Studio Notes',html})});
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
