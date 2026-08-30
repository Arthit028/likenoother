import Image from 'next/image';
import Link from '@/components/native-link';
import { ProductCard } from '@/components/product-card';
import { journal } from '@/lib/catalog';
import { getCatalogProducts } from '@/lib/catalog-server';

export const revalidate=300;
export default async function Home() {
  const products=await getCatalogProducts();
  const featured = products.filter(p => p.featured).slice(0, 4);
  return <main>
    <section className="hero"><div className="hero-copy"><p className="eyebrow">01 / A design studio in Bangkok</p><h1>Printed slowly.<br /><em>Made to glow.</em></h1><p className="hero-intro">Sculptural lighting and objects, made layer by layer for spaces that refuse to feel ordinary.</p><Link className="primary-cta" href="/shop">Explore the collection <span>↗</span></Link><small className="hero-coordinates">13°45′N / 100°30′E</small></div><div className="hero-object"><Image src="/products/pivot-lifestyle.png" alt="Pivot modular floor lamp in a warm Bangkok interior" fill priority sizes="(max-width: 800px) 100vw, 55vw" /><p className="hero-caption"><b>OBJECT 01 / PIVOT</b><br />The kinetic sculpture that happens to be a lamp.</p></div><div className="hero-index"><b>01</b><span /><small>{String(products.length).padStart(2,'0')}</small></div></section>

    <section className="intro-strip"><p>Objects with a<br /><em>point of view.</em></p><div><span>01</span><h2>Original forms</h2><p>Designed in-house and shaped by the possibilities of additive making.</p></div><div><span>02</span><h2>Made for you</h2><p>Printed on demand in small batches, with less waste and no excess inventory.</p></div><div><span>03</span><h2>Modular by nature</h2><p>One system, many possibilities. Configure an object that belongs in your room.</p></div></section>

    <section className="process-feature"><div className="process-art"><div className="layer-object">{Array.from({ length: 18 }).map((_, i) => <i key={i} />)}</div><span>18 / 240 LAYERS</span></div><div className="process-copy"><p className="eyebrow">03 / Digital form → physical object</p><h2>The process<br />is the <em>surface.</em></h2><p>We do not hide how an object was made. Every line records a movement, every form begins as a digital idea and becomes real only when you choose it.</p><Link className="primary-cta" href="/process">See how we make <span>↗</span></Link><dl><div><dt>01</dt><dd>Designed in Bangkok</dd></div><div><dt>02</dt><dd>Printed to order</dd></div><div><dt>03</dt><dd>Finished by hand</dd></div></dl></div></section>

    <section className="campaign"><div><p className="eyebrow">04 / Modular design</p><h2>One system.<br /><em>Many possibilities.</em></h2><p className="campaign-copy">Base, joint, arm, shade, light. Rearrange the balance and make the object your own.</p><Link href="/products/pivot-modular-lamp">Configure Pivot ↗</Link></div><div className="campaign-objects"><Image src="/products/pivot-lifestyle.png" alt="Pivot lamp configured as a sculptural lighting object" fill sizes="(max-width: 1050px) 100vw, 60vw" /></div></section>

    <section className="bangkok-feature"><div><p className="eyebrow">05 / Made in Bangkok</p><h2>Close to the<br /><em>making.</em></h2><p>From the first sketch to the final electrical test, each piece passes through our studio at 13°45′N / 100°30′E. Local production keeps the distance between idea and object short.</p><Link className="primary-cta" href="/studio">Meet the studio <span>↗</span></Link></div><div className="bangkok-art"><span>13°45′N</span><b>100°30′E</b><i /></div></section>

    <section className="section products-section"><div className="section-head"><div><p className="eyebrow">06 / Current collection</p><h2>Useful objects.<br /><em>Unusual presence.</em></h2></div><Link href="/shop">Shop all <span>↗</span></Link></div><div className="product-grid">{featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></section>

    <section className="quote"><p>“A lamp that feels like a small piece of architecture—quiet until it turns the whole room warm.”</p><span>— N. VORANAN, BANGKOK</span></section>
    <section className="section journal-preview"><div className="section-head"><div><p className="eyebrow">08 / Notes from the studio</p><h2>Read between<br /><em>the layers.</em></h2></div><Link href="/journal">View journal ↗</Link></div><div className="journal-grid">{journal.map((j, i) => <Link href={`/journal/${j.slug}`} key={j.slug} className="journal-card"><div style={{ background: j.color }}><span>{String(i + 1).padStart(2, '0')}</span><i /><b /></div><small>{j.tag}</small><h3>{j.title}</h3><p>{j.excerpt}</p></Link>)}</div></section>
    <section className="final-statement"><p className="eyebrow">09 / Likenoother</p><h2>Not made for everyone.<br /><em>Made for you.</em></h2><Link href="/shop">Find your object ↗</Link></section>
  </main>;
}
