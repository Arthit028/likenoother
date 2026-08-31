import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { getConfiguredPrice } from '@/lib/catalog';
import { getCatalogProductById } from '@/lib/catalog-server';
import { stripeAmountTHB } from '@/lib/checkout';

const schema = z.object({ items: z.array(z.object({ productId: z.string(), color: z.string(), quantity: z.number().int().min(1).max(10), options: z.record(z.string(), z.string()).optional() })).min(1).max(20) });

export async function POST(request: Request) {
  try {
    const { items } = schema.parse(await request.json());
    const validated = await Promise.all(items.map(async item => {
      const p = await getCatalogProductById(item.productId);
      if (!p) throw new Error('A product in your bag is no longer available.');
      const color = p.colors.find(c => c.name === item.color);
      if (!color) throw new Error(`The selected ${p.name} colour is unavailable.`);
      const variant=p.variants?.find(candidate=>candidate.enabled&&candidate.colorName===item.color);
      if(p.variants?.length&&!variant)throw new Error(`The selected ${p.name} variant is unavailable.`);
      const options = item.options || {};
      for (const option of p.options || []) if (!option.choices.some(choice => choice.value === options[option.key])) throw new Error(`The selected ${option.label.toLowerCase()} is unavailable.`);
      // THB is a zero-decimal Stripe currency: unit_amount is whole baht,
      // not satang. Prices are re-read from the server catalog above.
      return { item, p, color, variant, options, unitAmount: stripeAmountTHB(getConfiguredPrice(p, options, item.color)) };
    }));
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return NextResponse.json({ error: 'Checkout is ready for Stripe test mode. Add STRIPE_SECRET_KEY to activate secure payments.' }, { status: 503 });
    const stripe = new Stripe(key);
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const session = await stripe.checkout.sessions.create({ mode: 'payment', payment_method_types: ['card', 'promptpay'], line_items: validated.map(({ item, p, color, options, unitAmount }) => ({ quantity: item.quantity, price_data: { currency: 'thb', unit_amount: unitAmount, product_data: { name: `${p.name} — ${color.name}`, description: Object.keys(options).length ? `${p.short} · ${Object.values(options).join(' · ')}` : p.short, metadata: { product_id: p.id, color: color.name, options: JSON.stringify(options) } } } })), shipping_address_collection: { allowed_countries: ['TH'] }, phone_number_collection: { enabled: true }, success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${origin}/cart`, metadata: { store: 'likenother' }, locale: 'en' });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && service) {
      const db = createClient(url, service, { auth: { persistSession: false } });
      const total = validated.reduce((n, { item, unitAmount }) => n + unitAmount * item.quantity, 0);
      const { data: order } = await db.from('orders').upsert({ stripe_session_id: session.id, status: 'pending_payment', total_amount: total, currency: 'thb' }, { onConflict: 'stripe_session_id' }).select('id').single();
      if (order) { await db.from('order_items').delete().eq('order_id', order.id); await db.from('order_items').insert(validated.map(({ item, p, color, variant, options, unitAmount }) => ({ order_id: order.id, product_id: p.id, product_name: p.name, variant_name: `${color.name}${Object.keys(options).length ? ` · ${Object.values(options).join(' · ')}` : ''}`, sku: variant?.sku||`${p.sku || `LNO-${p.id.toUpperCase()}`}-${color.name.slice(0, 3).toUpperCase()}`, unit_amount: unitAmount, quantity: item.quantity, snapshot: { slug: p.slug, color: color.value, options,dimensions:p.dimensions,lead_time:p.leadTime } })) ); }
    }
    return NextResponse.json({ url: session.url });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid checkout request.' }, { status: 400 }); }
}
