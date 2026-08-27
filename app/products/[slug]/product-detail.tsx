'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ProductVisual } from '@/components/product-visual';
import { ProductCard } from '@/components/product-card';
import { formatTHB, getConfiguredPrice, products, type Product } from '@/lib/catalog';
import { useStore } from '@/components/store-provider';

export function ProductDetail({ product }: { product: Product }) {
  const [color, setColor] = useState(product.colors[0]);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [lightOn, setLightOn] = useState(true);
  const [selections, setSelections] = useState<Record<string, string>>(() => Object.fromEntries((product.options || []).map(option => [option.key, option.choices[0].value])));
  const { add } = useStore();
  const price = useMemo(() => getConfiguredPrice(product, selections), [product, selections]);
  const related = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 3);
  const experience = product.experience;

  return <main className="product-page">
    <div className="breadcrumbs"><Link href="/shop">Shop</Link><span>/</span><span>{product.category}</span><span>/</span><b>{product.name}</b></div>
    <section className="product-main">
      <div className={`desktop-gallery ${lightOn ? 'light-on' : 'light-off'}`} aria-label={`${product.name} product photography`}>
        <div className="gallery-stack-toolbar"><span>01 / 03 · {lightOn ? 'Light on' : 'Light off'}</span><div className="gallery-controls"><button className={lightOn ? 'active' : ''} onClick={() => setLightOn(true)}>Light on</button><button className={!lightOn ? 'active' : ''} onClick={() => setLightOn(false)}>Light off</button></div></div>
        <div className="stack-frame stack-frame-hero"><ProductVisual shape={product.shape} color={color.value} label={`${product.name} hero view`} /><span>OBJECT / FRONT</span></div>
        <div className="stack-frame stack-frame-space"><ProductVisual shape={product.shape} color={color.value} label={`${product.name} in space`} /><span>OBJECT / IN SPACE</span></div>
        <div className="stack-frame stack-frame-detail"><ProductVisual shape={product.shape} color={color.value} label={`${product.name} material detail`} /><span>OBJECT / MATERIAL DETAIL</span></div>
      </div>
      <div className={`product-gallery gallery-${view} ${lightOn ? 'light-on' : 'light-off'}`}>
        <ProductVisual shape={product.shape} color={color.value} label={`${product.name} in ${color.name}, light ${lightOn ? 'on' : 'off'}`} />
        <span className="gallery-note">View {view + 1} / 3 · {lightOn ? 'Light on' : 'Light off'}</span>
        <div className="gallery-controls"><button className={lightOn ? 'active' : ''} onClick={() => setLightOn(true)}>Light on</button><button className={!lightOn ? 'active' : ''} onClick={() => setLightOn(false)}>Light off</button></div>
        <div className="thumbnails">{[0, 1, 2].map(n => <button className={view === n ? 'active' : ''} onClick={() => setView(n)} key={n} aria-label={`View ${n + 1}`}><ProductVisual shape={product.shape} color={n === 2 ? '#e9e5da' : color.value} /></button>)}</div>
      </div>
      <div className="product-buy">
        <p className="eyebrow">{product.category} / Made to order</p>
        <h1>{product.name}</h1>
        <p className="product-price">{formatTHB(price)}</p>
        <p className="product-short">{product.short}</p>
        <div className="option-head"><b>Colour</b><span>{color.name}</span></div>
        <div className="large-swatches">{product.colors.map(c => <button key={c.name} onClick={() => setColor(c)} className={c.name === color.name ? 'active' : ''} style={{ background: c.value }} aria-label={c.name} />)}</div>
        {(product.options || []).map(option => <fieldset className="config-option" key={option.key}><legend>{option.label}</legend><div className="config-choices">{option.choices.map(choice => <button type="button" key={choice.value} className={selections[option.key] === choice.value ? 'active' : ''} onClick={() => setSelections(current => ({ ...current, [option.key]: choice.value }))}>{choice.name}{choice.surcharge ? ` +${formatTHB(choice.surcharge)}` : ''}</button>)}</div></fieldset>)}
        <div className="buy-row"><div className="quantity"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button><span>{qty}</span><button onClick={() => setQty(qty + 1)} aria-label="Increase quantity">+</button></div><button className="add-button" onClick={() => add(product, color.name, qty, selections)}>Add to bag <span>↗</span></button></div>
        <p className="delivery-dot">● {product.leadTime} · Free shipping across Thailand</p>
        <p className="product-sku">SKU {product.sku || `LNO-${product.id.toUpperCase()}`}</p>
        {['Details & dimensions', 'Materials & care', 'Technical information', 'Made-to-order journey'].map((x, i) => <details key={x} open={i === 0}><summary>{x}<span>+</span></summary><div>{i === 0 ? <><p>{product.dimensions}</p><p>{product.description}</p></> : i === 1 ? <p>{product.material}. Wipe with a soft, dry cloth. Do not expose to high heat.</p> : i === 2 ? <ul>{(experience?.technical || product.specifications).map(s => <li key={s}>{s}</li>)}</ul> : <p>ORDER → PRINT → FINISH → TEST → SHIP. Your piece is made in Bangkok after checkout and tracked from our studio to your room.</p>}</div></details>)}
      </div>
    </section>
    {experience?.modular && <section className="modular-system"><div><p className="eyebrow">Modular system / Pivot</p><h2>One system.<br /><em>Many possibilities.</em></h2><p>Build the object from its essential parts, then make it yours. Change the balance without changing the point of view.</p></div><div className="modular-steps">{experience.modular.map((part, i) => <div key={part} className={i === 0 ? 'active' : ''}><span>0{i + 1}</span><b>{part}</b><i /></div>)}</div></section>}
    <section className="product-story"><div><p className="eyebrow">The idea</p><h2>{experience?.concept || 'Designed around'}<br /><em>a softer room.</em></h2><p>{product.description}</p><p className="designer-credit">Designed by {experience?.designer || 'Likenoother Studio'} · Made in Bangkok</p></div><div className="story-art"><ProductVisual shape={product.shape} color={color.value} /></div></section>
    <section className="maker-strip"><span>01 / DIGITAL FORM</span><span>02 / PRINTED TO ORDER</span><span>03 / FINISHED BY HAND</span><b>13°45′N / 100°30′E</b></section>
    <section className="section"><div className="section-head"><h2>You may also<br /><em>live with.</em></h2><Link href="/shop">View all ↗</Link></div><div className="product-grid related-grid">{related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></section>
  </main>;
}
