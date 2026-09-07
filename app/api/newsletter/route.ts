import { z } from 'zod';
import { getServiceSupabase } from '@/lib/supabase/service';

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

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

  return Response.json({ ok: true });
}
