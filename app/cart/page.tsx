'use client';

import { useState } from 'react';
import Link from '@/components/native-link';
import { formatTHB, getConfiguredPrice } from '@/lib/catalog';
import { ProductVisual } from '@/components/product-visual';
import { useStore } from '@/components/store-provider';

type CheckoutResponse = { error?: string; url?: string };

export default function CartPage() {
  const store = useStore();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const total = store.items.reduce(
    (sum, item) =>
      sum +
      (store.catalog.find((product) => product.id === item.productId) ? getConfiguredPrice(store.catalog.find((product) => product.id === item.productId)!, item.options, item.color) : 0) * item.quantity,
    0,
  );

  async function checkout() {
    setLoading(true);
    setMessage('');
    try {
      const response = await fetch('/api/checkout/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: store.items }),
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
    <main className="cart-page">
      <header>
        <p className="eyebrow">Your selection</p>
        <h1>
          Your bag <span>{store.count}</span>
        </h1>
      </header>
      {!store.items.length ? (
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
              if (!product) return null;
              const color =
                product.colors.find((candidate) => candidate.name === item.color) ||
                product.colors[0];
              return (
                <article key={`${product.id}-${item.color}-${JSON.stringify(item.options || {})}`}>
                  <ProductVisual shape={product.shape} color={color.value} />
                  <div>
                    <p>{product.category}</p>
                    <Link href={`/products/${product.slug}`}>
                      <h2>{product.name}</h2>
                    </Link>
                    <span>{item.color}{item.options && Object.keys(item.options).length ? ` · ${Object.values(item.options).join(' · ')}` : ''}</span>
                    <small>{product.leadTime}</small>
                    <div className="quantity">
                      <button onClick={() => store.update(index, item.quantity - 1)}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => store.update(index, item.quantity + 1)}>+</button>
                    </div>
                  </div>
                  <aside>
                    <b>{formatTHB(getConfiguredPrice(product, item.options, item.color) * item.quantity)}</b>
                    <button onClick={() => store.remove(index)}>Remove</button>
                  </aside>
                </article>
              );
            })}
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
            <button className="add-button" disabled={loading} onClick={checkout}>
              {loading ? 'Opening secure checkout…' : 'Secure checkout'} <span>↗</span>
            </button>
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
