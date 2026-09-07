'use client';
import Link from '@/components/native-link';
import Image from 'next/image';
import { useEffect, useState, type FormEvent } from 'react';
import { useStore } from './store-provider';
import type { Product } from '@/lib/catalog';

export function SiteHeader({ products }: { products: Product[] }) {
  const { count, setOpen } = useStore();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => { const open = menu || search; document.body.style.overflow = open ? 'hidden' : ''; if (!open) return; const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMenu(false); setSearch(false); setQ(''); } }; window.addEventListener('keydown', onKey); return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; }; }, [menu, search]);
  const matches = q ? products.filter(p => (p.name + p.category + p.short).toLowerCase().includes(q.toLowerCase())) : [];

  return <>
    <div className="announcement">MADE TO ORDER IN BANGKOK · FREE SHIPPING ACROSS THAILAND</div>
    <header className="site-header">
      <button className="mobile-menu" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><i /><i /><i /></button>
      <Link className="wordmark" href="/" aria-label="Likenoother home"><Image src="/brand/likenoother-logo.png" alt="" width={72} height={72} priority /></Link>
      <nav aria-label="Primary navigation"><Link href="/shop">Shop</Link><Link href="/shop?sort=newest">New</Link><Link href="/contact">Contact</Link></nav>
      <div className="header-actions"><button onClick={() => setSearch(true)}>Search</button><button onClick={() => setOpen(true)}>Bag <span>{count}</span></button><button className="desktop-menu" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><i /><i /><i /></button></div>
    </header>
    <aside className={`mobile-panel ${menu ? 'show' : ''}`} role="dialog" aria-modal="true" aria-label="Site menu" aria-hidden={!menu}>
      <div className="menu-panel-head"><button className="menu-close" aria-label="Close menu" onClick={() => setMenu(false)}>×</button><Image src="/brand/likenoother-logo.png" alt="Likenoother" width={70} height={70} /></div>
      <nav aria-label="Menu navigation">{['Shop', 'New', 'Journal', 'Studio'].map(x => <Link key={x} href={x === 'Shop' ? '/shop' : x === 'New' ? '/shop?sort=newest' : x === 'Journal' ? '/journal' : '/studio'} onClick={() => setMenu(false)}><span>{x}</span></Link>)}</nav>
      <div className="menu-panel-utils"><button onClick={() => { setMenu(false); setSearch(true); }}><span>Search</span><b className="icon-search" aria-hidden="true" /></button><Link href="/process" onClick={() => setMenu(false)}><span>Process & materials</span></Link><Link href="/trade" onClick={() => setMenu(false)}><span>Trade</span></Link><Link href="/contact" onClick={() => setMenu(false)}><span>Contact</span></Link></div>
      <p>DESIGNED AND MADE IN BANGKOK<br />13°45′N / 100°30′E</p>
    </aside>
    <div className={`search-panel ${search ? 'show' : ''}`} role="dialog" aria-modal="true" aria-label="Search" aria-hidden={!search}>
      <div className="search-top"><label htmlFor="global-search">Search Likenoother</label><button onClick={() => { setSearch(false); setQ(''); }}>Close</button></div>
      <input id="global-search" autoFocus={search} value={q} onChange={e => setQ(e.target.value)} placeholder="What are you looking for?" />
      {q && <div className="search-results">{matches.length ? matches.map(p => <Link onClick={() => setSearch(false)} key={p.id} href={`/products/${p.slug}`}><span>{p.name}</span><small>{p.category} · ฿{p.price.toLocaleString()}</small></Link>) : <p>No objects found for “{q}”.</p>}</div>}
    </div>
  </>;
}

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error || 'We could not add you right now.');
      setStatus('success');
      setMessage('You’re on the list.');
      setEmail('');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'We could not add you right now.');
    }
  }

  return <form id="newsletter" onSubmit={submit}>
    <label htmlFor="newsletter-email">Occasional news, objects and studio notes.</label>
    <div><input id="newsletter-email" name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="Email address" disabled={status === 'submitting' || status === 'success'} /><button type="submit" aria-label="Subscribe" disabled={status === 'submitting' || status === 'success'}>Join</button></div>
    {message && <p className={`newsletter-message newsletter-${status}`} role={status === 'error' ? 'alert' : 'status'} aria-live="polite">{message}</p>}
  </form>;
}

export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-top"><h2>Keep in the loop,<br /><em>not in the crowd.</em></h2><NewsletterForm /></div><div className="footer-links"><div><b>Shop</b><Link href="/shop">All objects</Link><Link href="/shop?category=lighting">Lighting</Link><Link href="/shop?category=objects">Objects</Link></div><div><b>Know</b><Link href="/about">About</Link><Link href="/process">Process & materials</Link><Link href="/journal">Journal</Link><Link href="/trade">Trade</Link></div><div><b>Help</b><Link href="/track">Track order</Link><Link href="/faq">FAQ</Link><Link href="/shipping">Shipping & returns</Link><Link href="/warranty">Warranty</Link><Link href="/contact">Contact</Link></div><div><b>Legal</b><Link href="/privacy">Privacy</Link><Link href="/cookies">Cookies</Link><Link href="/terms">Terms</Link></div></div><div className="footer-brand"><Image src="/brand/likenoother-footer-logo.jpeg" alt="Likenoother" width={220} height={220} /><p>Objects with a point of view.<br />Designed in Bangkok.</p></div><div className="footer-base"><span>© 2026 LIKENOOTHER STUDIO</span><span>13°45′N / 100°30′E</span><nav className="footer-socials" aria-label="Social media"><a href="https://www.instagram.com/likenootherbkk/" target="_blank" rel="noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg></a><a href="https://www.facebook.com/profile.php?id=61585215553742" target="_blank" rel="noreferrer" aria-label="Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.5 1.6-1.5h1.7V4a22 22 0 0 0-2.5-.1C12.3 3.9 11 5.3 11 7.8V10H8.5v3H11v8h3Z" /></svg></a><a href="https://www.pinterest.com/likenootherbkk/" target="_blank" rel="noreferrer" aria-label="Pinterest"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a8.5 8.5 0 0 0-3 16.5c-.1-1.4 0-2.6.3-3.8l1-4.1s-.3-.6-.3-1.5c0-1.4.8-2.5 1.8-2.5 0.8 0 1.2.6 1.2 1.4 0 .9-.6 2.1-.9 3.3-.3 1 .5 1.8 1.5 1.8 1.8 0 3.2-1.9 3.2-4.6 0-2.4-1.7-4.1-4.2-4.1-2.9 0-4.7 2.2-4.7 4.5 0 .9.3 1.8.8 2.3.1.1.1.2.1.4.1.4-.2.8-.7.6-1.3-.6-2.1-2.3-2.1-3.8 0-3.1 2.2-6.1 6.8-6.1 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.5 6.5-1.1 0-2.1-.6-2.5-1.3l-.7 2.5c-.3 1.2-1.1 2.7-1.6 3.6A9 9 0 1 0 12 3Z" /></svg></a><a href="https://www.tiktok.com/@like.no.other.bkk" target="_blank" rel="noreferrer" aria-label="TikTok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3h3c.2 1.7 1.2 3 3 3.6v3a8 8 0 0 1-3-.9v6.2a5.1 5.1 0 1 1-4.5-5.1v3a2.1 2.1 0 1 0 1.5 2V3Z" /></svg></a><a href="https://shop.line.me/@293afwqh" target="_blank" rel="noreferrer" aria-label="LINE shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.2c0-3.8-3.8-6.8-8.5-6.8S3.5 7.4 3.5 11.2c0 3.4 3 6.2 7.1 6.7l-.5 2.1c-.1.4.3.6.6.4l2.7-2.3c4.1-.5 7.1-3.2 7.1-6.9Z" /><text x="7" y="13.2" fontSize="4.2" fontWeight="700" fill="currentColor" stroke="none">LINE</text></svg></a></nav></div></footer>;
}
