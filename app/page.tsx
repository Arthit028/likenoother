import Image from 'next/image';
import Link from '@/components/native-link';
import { ProductCard } from '@/components/product-card';
import { PhotoCarousel } from '@/components/photo-carousel';
import { getJournalEntries } from '@/lib/journal-server';
import { getCatalogProducts } from '@/lib/catalog-server';

export const revalidate=300;
export default async function Home() {
  const products=await getCatalogProducts();
  const journalEntries=await getJournalEntries();
  const journal=[...journalEntries].sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured))).slice(0,3);
  const featured = products.filter(p => p.featured).slice(0, 4);
  return <main>
    <section className="hero"><div className="hero-copy"><p className="eyebrow">01 / A design studio in Bangkok</p><h1>Printed slowly.<br /><em>Made to glow.</em></h1><p className="hero-intro">Sculptural lighting and objects, made layer by layer for spaces that refuse to feel ordinary.</p><Link className="primary-cta" href="/shop">Explore the collection</Link><small className="hero-coordinates">13°45′N / 100°30′E</small></div><div className="hero-object"><Image src="/products/pivot-hero.jpg" alt="Pivot floor lamp in a modern interior" fill priority sizes="(max-width: 800px) 100vw, 55vw" /><p className="hero-caption"><b>OBJECT 01 / PIVOT</b><br />The kinetic sculpture that happens to be a lamp.</p></div><div className="hero-index"><b>01</b><span /><small>{String(products.length).padStart(2,'0')}</small></div></section>

    <section className="process-feature"><div className="process-art"><Image src="/products/pivot-closeup.jpg" alt="Close-up of the printed Pivot lamp surface" fill sizes="(max-width: 800px) 100vw, 50vw" /></div><div className="process-copy process-message"><p className="eyebrow">02 / Process &amp; materials</p><h2>Designed by us.<br /><em>Made for you.</em></h2><p>True uniqueness lies in the process. We don&apos;t mass-produce. Every piece begins as a digital blueprint and only takes physical form when you choose it, ensuring your object is truly one of a kind.</p><Link className="primary-cta" href="/process">Learn more</Link></div></section>

    <section className="campaign"><div><p className="eyebrow">03 / Modular design</p><h2>One system.<br /><em>Many possibilities.</em></h2><p className="campaign-copy">We don&apos;t think every object needs to be born complete. Sometimes, the interesting part begins when you mix things that weren&apos;t supposed to go together.</p></div><div className="campaign-objects"><PhotoCarousel /></div></section>

    <section className="bangkok-feature"><div><p className="eyebrow">04 / Made in Bangkok</p><h2>Designing and making under the same roof <em>changes everything.</em></h2><p>An idea can begin as a sketch in the morning and become a physical object by the afternoon.</p><Link className="primary-cta" href="/studio">Meet the studio</Link></div><div className="bangkok-art"><Image src="/products/bangkok-studio-lamp.jpg" alt="Mira Wavy lamp in a Bangkok interior" fill sizes="(max-width: 700px) 100vw, 50vw" /></div></section>

    <section className="section products-section"><div className="section-head"><div><p className="eyebrow">05 / Current collection</p><h2>Useful objects.<br /><em>Unusual presence.</em></h2></div><Link href="/shop">Shop all</Link></div><div className="product-grid">{featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></section>

    <section className="section journal-preview"><div className="section-head"><div><p className="eyebrow">06 / Notes from the studio</p><h2>Ideas, materials,<br /><em>Processes and ways of living.</em></h2></div><Link href="/journal">View journal</Link></div><div className="journal-grid">{journal.map((j, i) => <Link href={`/journal/${j.slug}`} key={j.slug} className="journal-card"><div className="journal-card-visual" style={{ background: j.color }}>{j.coverUrl&&<Image src={j.coverUrl} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized/>}<span>{String(i + 1).padStart(2, '0')}</span></div><small>{j.tag}</small><h3>{j.title}</h3><p>{j.excerpt}</p></Link>)}</div></section>
    <section className="final-statement"><p className="eyebrow">07 / Likenoother</p><h2>Not made for everyone.<br /><em>Made for you.</em></h2><Link href="/shop">Find your object</Link></section>
  </main>;
}
