import type { Metadata } from 'next';
import Image from 'next/image';
import Link from '@/components/native-link';
import { ProductCard } from '@/components/product-card';
import { PhotoCarousel } from '@/components/photo-carousel';
import { getCatalogProducts } from '@/lib/catalog-server';

export const metadata: Metadata = {
  title: 'Likenoother Studio — Sculptural lighting & design pieces',
  description: 'Sculptural lighting and design pieces, designed and 3D printed in Bangkok. Made to order for spaces with a point of view.',
  alternates: { canonical: '/' },
};

export const revalidate=300;
export default async function Home() {
  const products=await getCatalogProducts();
  const featured = products.filter(p => p.featured).slice(0, 4);
  return <main>
    <section className="hero"><div className="hero-copy"><p className="eyebrow">01 / A design studio in Bangkok</p><h1 className="split-headline"><strong>Printed slowly.</strong><br /><em>Made to glow.</em></h1><p className="hero-intro">Sculptural lighting and objects, made layer by layer for spaces that refuse to feel ordinary.</p><Link className="primary-cta" href="/shop">Explore the collection</Link><small className="hero-coordinates">13°45′N / 100°30′E</small></div><div className="hero-object"><Image src="/products/pivot-hero.jpg" alt="Pivot floor lamp in a modern interior" fill priority sizes="(max-width: 800px) 100vw, 55vw" /><p className="hero-caption"><b>OBJECT 01 / PIVOT</b><br />The kinetic sculpture that happens to be a lamp.</p></div><div className="hero-index"><b>01</b><span /><small>{String(products.length).padStart(2,'0')}</small></div></section>

    <section className="process-feature"><div className="process-art"><Image src="/products/pivot-closeup.jpg" alt="Close-up of the printed Pivot lamp surface" fill sizes="(max-width: 800px) 100vw, 50vw" /></div><div className="process-copy process-message"><p className="eyebrow">02 / Process &amp; materials</p><h2 className="split-headline"><strong>Designed by us.</strong><br /><em>Made for you.</em></h2><p>True uniqueness lies in the process. We don&apos;t mass-produce. Every piece begins as a digital blueprint and only takes physical form when you choose it, ensuring your object is truly one of a kind.</p><Link className="primary-cta" href="/process">Learn more</Link></div></section>

    <section className="campaign"><div><p className="eyebrow">03 / Modular design</p><h2 className="split-headline"><strong>One system.</strong><br /><em>Many possibilities.</em></h2><p className="campaign-copy">We don&apos;t think every object needs to be born complete. Sometimes, the interesting part begins when you mix things that weren&apos;t supposed to go together.</p></div><div className="campaign-objects"><PhotoCarousel /></div></section>

    <section className="bangkok-feature"><div><p className="eyebrow">04 / Made in Bangkok</p><h2 className="split-headline"><strong>Designing and making under the same roof</strong> <em>changes everything.</em></h2><p>An idea can begin as a sketch in the morning and become a physical object by the afternoon.</p><Link className="primary-cta" href="/studio">Meet the studio</Link></div><div className="bangkok-art"><Image src="/products/bangkok-studio-lamp.jpg" alt="Mira Wavy lamp in a Bangkok interior" fill sizes="(max-width: 700px) 100vw, 50vw" /></div></section>

    <section className="section products-section"><div className="section-head"><div><p className="eyebrow">05 / Current collection</p><h2 className="split-headline"><strong>Useful objects.</strong><br /><em>Unusual presence.</em></h2></div><Link href="/shop">Shop all</Link></div><div className="product-grid">{featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></section>

    <section className="final-statement"><p className="eyebrow">06 / Likenoother</p><h2 className="split-headline"><strong>Not made for everyone.</strong><br /><em>Made for you.</em></h2><Link href="/shop">Find your object</Link></section>
  </main>;
}
