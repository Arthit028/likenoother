import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { getCheckoutProductById, CatalogUnavailableError } from '@/lib/catalog-server';
import { checkoutImageUrl, checkoutRequestSchema, stripeCheckoutOptions, validateCheckoutItem } from '@/lib/checkout';

export async function POST(request: Request) {
  try {
    const { items, note } = checkoutRequestSchema.parse(await request.json());
    const validated = await Promise.all(items.map(async item => {
      const p = await getCheckoutProductById(item.productId);
      if (!p) throw new Error('A product in your bag is no longer available.');
      return validateCheckoutItem(p, item);
    }));
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return NextResponse.json({ error: 'Checkout is ready for Stripe test mode. Add STRIPE_SECRET_KEY to activate secure payments.' }, { status: 503 });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const service = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !service) return NextResponse.json({ error: 'Checkout is temporarily unavailable. Please try again later.' }, { status: 503 });

    const stripe = new Stripe(key);
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    // Stripe requires a publicly reachable logo URL. Use the production asset when
    // checkout is started from a local development origin.
    const configuredBrandOrigin = process.env.NEXT_PUBLIC_SITE_URL;
    const brandOrigin = configuredBrandOrigin?.startsWith('https://')
      ? configuredBrandOrigin
      : origin.startsWith('https://') ? origin : 'https://www.likenoother.studio';
    const brandLogo = new URL('/brand/likenoother-logo.png', brandOrigin).toString();

    const session = await stripe.checkout.sessions.create({
      ...stripeCheckoutOptions,
      mode: 'payment',
      payment_method_types: ['card', 'promptpay'],
      line_items: validated.map(({ item, p, color, variant, options, unitAmount }) => {
        const image = checkoutImageUrl(p, variant.id!, origin);
        return {
          quantity: item.quantity,
          price_data: {
            currency: 'thb',
            unit_amount: unitAmount,
            product_data: {
              name: `${p.name} — ${color.name}`,
              ...(image ? { images: [image] } : {}),
              metadata: {
                product_id: p.id,
                variant_id: variant.id!,
                sku: variant.sku,
                color: color.name,
                options: JSON.stringify(options),
              },
            },
          },
        };
      }),
      shipping_address_collection: { allowed_countries: ['TH'] },
      phone_number_collection: { enabled: true },
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart`,
      metadata: { store: 'likenother', ...(note ? { order_note: note } : {}) },
      branding_settings: {
        background_color: '#F4F1EA',
        button_color: '#171717',
        border_style: 'rectangular',
        display_name: 'Likenoother Studio',
        font_family: 'inter',
        logo: { type: 'url', url: brandLogo },
      },
      custom_text: {
        submit: { message: 'Your payment is secure. We’ll confirm your order by email.' },
        shipping_address: { message: 'Made to order in Bangkok. Free shipping across Thailand.' },
        after_submit: { message: 'Thanks for choosing Likenoother. We’ve received your payment and your design is now in the production queue. We’ll send another update when it ships.' },
      },
      locale: 'en',
    });

    try {
      const db = createClient(url, service, { auth: { persistSession: false } });
      const total = validated.reduce((n, { item, unitAmount }) => n + unitAmount * item.quantity, 0);
      const { data: order, error: orderError } = await db.from('orders').insert({
        stripe_session_id: session.id,
        status: 'pending_payment',
        total_amount: total,
        currency: 'thb',
        internal_notes: note || null,
      }).select('id').single();
      if (orderError || !order) throw new Error('Order could not be saved.');
      const { error: itemsError } = await db.from('order_items').insert(validated.map(({ item, p, color, variant, options, unitAmount }) => ({
        order_id: order.id,
        product_id: p.id,
        product_name: p.name,
        variant_name: `${color.name}${variant.size && variant.size !== 'Standard' ? ' · ' + variant.size : ''}${Object.keys(options).length ? ' · ' + Object.values(options).join(' · ') : ''}`,
        sku: variant.sku,
        unit_amount: unitAmount,
        quantity: item.quantity,
        snapshot: { variant_id: variant.id, slug: p.slug, color: color.value, size: variant.size, options, dimensions: p.dimensions, lead_time: p.leadTime },
      })));
      if (itemsError) throw new Error('Order items could not be saved.');
      const { error: historyError } = await db.from('order_status_events').insert({ order_id: order.id, status: 'pending_payment', source: 'checkout' });
      if (historyError) throw new Error('Order timeline could not be saved.');
    } catch {
      // Do not send a customer to a payment session whose order snapshot was not saved.
      await stripe.checkout.sessions.expire(session.id).catch(() => undefined);
      return NextResponse.json({ error: 'Checkout could not save your order. Please try again shortly.' }, { status: 503 });
    }
    return NextResponse.json({ url: session.url });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid checkout request.' }, { status: error instanceof CatalogUnavailableError ? 503 : 400 });
  }
}
