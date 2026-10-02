'use client';

import { useState } from 'react';
import Link from '@/components/native-link';
import { formatColorName, formatProductName, formatTHB } from '@/lib/catalog';
import Image from 'next/image';
import { cartLineKey, cartLinePrice } from '@/lib/cart';
import { resolveVariant, selectionAvailable, variantGallery } from '@/lib/product-variants';
import { ProductVisual } from '@/components/product-visual';
import { useStore } from '@/components/store-provider';

type CheckoutResponse = { error?: string; url?: string };

export default function CartPage() {
  const store = useStore();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const total=store.items.reduce((sum,item)=>sum+cartLinePrice(store.catalog.find(p=>p.id===item.productId),item)*item.quantity,0);
  const unavailable=store.items.some(item=>{const product=store.catalog.find(p=>p.id===item.productId);return !product||!selectionAvailable(product,item)});

  async function checkout() {
    setLoading(true);
    setMessage('');
    try {
      const response = await fetch('/api/checkout/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: store.items, note: store.note }),
      });
      const data: unknown = await response.json();
      const payload: CheckoutResponse =
        typeof data === 'object' && data !== null
          ? (data as CheckoutResponse)
          : {};
      if (!response.ok) {
        throw new Error(payload.error || 'Checkout could not start.');
      }
      if (payload.url) location.href = payload.url;
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Checkout could not start.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cart-page" aria-busy={!store.ready}>
      <header>
        <p className="eyebrow">Your selection</p>
        <h1>
          Your bag
        </h1>
      </header>
      {!store.ready ? (
        <section className="cart-loading cart-loading-page" role="status" aria-live="polite">
          <span className="cart-loading-mark" aria-hidden="true" />
          <p>Loading your bag…</p>
        </section>
      ) : !store.items.length ? (
        <section className="cart-empty">
          <h2>
            Nothing here—<em>yet.</em>
          </h2>
          <p>Objects are waiting in the collection.</p>
          <Link className="primary-cta" href="/shop">
            Start looking <span>↗</span>
          </Link>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-lines">
            {store.items.map((item, index) => {
              const product = store.catalog.find(
                (candidate) => candidate.id === item.productId,
              );
              if (!product||!selectionAvailable(product,item)) return <article key={cartLineKey(item)}><p>{product?formatProductName(product.name):'Product'} · {formatColorName(item.color)} is currently unavailable. Remove it or choose another colour.</p><button onClick={()=>store.remove(index)}>Remove</button></article>;
              const variant=resolveVariant(product,item);
              const hero=variantGallery(product.media,variant?.id)[0];
              const color =
                product.colors.find((candidate) => formatColorName(candidate.name) === formatColorName(variant?.colorName||item.color)) ||
                product.colors[0];
              return (
                <article key={cartLineKey(item)}>
                  {hero?<div style={{position:'relative',minHeight:140}}><Image src={hero.url} alt={hero.alt} fill sizes="180px" style={{objectFit:'contain'}}/></div>:<ProductVisual shape={product.shape} color={color.value} />}
                  <div>
                    <p>{product.category}</p>
                    <Link href={`/products/${product.slug}`}>
                      <h2>{formatProductName(product.name)}</h2>
                    </Link>
                    <span>{formatColorName(variant?.colorName||item.color)}{item.options && Object.keys(item.options).length ? ` · ${Object.values(item.options).join(' · ')}` : ''}</span>
                    <small>{product.leadTime}</small>
                    <div className="quantity">
                      <button onClick={() => store.update(index, item.quantity - 1)}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => store.update(index, item.quantity + 1)}>+</button>
                    </div>
                  </div>
                  <aside>
                    <b>{formatTHB(cartLinePrice(product,item) * item.quantity)}</b>
                    <button onClick={() => store.remove(index)}>Remove</button>
                  </aside>
                </article>
              );
            })}
            <div className="cart-note">
              <label htmlFor="seller-note">Note to seller <span>(optional)</span></label>
              <textarea id="seller-note" rows={4} maxLength={500} disabled={loading} value={store.note} onChange={event=>store.setNote(event.target.value)} placeholder="Add delivery details or a message about your order." />
              <small>{store.note.length}/500</small>
            </div>
          </section>
          <aside className="order-summary">
            <h2>Order summary</h2>
            <div>
              <span>Subtotal</span>
              <b>{formatTHB(total)}</b>
            </div>
            <div>
              <span>Shipping</span>
              <b>Free</b>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <b>{formatTHB(total)}</b>
            </div>
            <small>
              VAT included where applicable. Delivery addresses are limited to
              Thailand.
            </small>
            <button className="add-button" disabled={loading||unavailable} onClick={checkout}>
              {loading ? 'Opening secure checkout…' : 'Secure checkout'} <span>↗</span>
            </button>
            {unavailable&&<p role="alert">Remove unavailable items before checkout.</p>}
            {message && <p className="checkout-message">{message}</p>}
            <p className="payment-note">
              Cards + PromptPay · Securely processed by Stripe
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
