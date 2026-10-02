import type { Metadata } from 'next';
import Image from 'next/image';
import Link from '@/components/native-link';
import { notFound } from 'next/navigation';
import { JournalArticle } from '@/components/journal-article';
import { getJournalEntries } from '@/lib/journal-server';

export const revalidate=60;

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const{slug}=await params;
  const entry=(await getJournalEntries()).find(item=>item.slug===slug);
  return{title:entry?.title||'Journal',description:entry?.excerpt,robots:{index:false,follow:false}};
}

export default async function ArticlePage({params}:{params:Promise<{slug:string}>}){
  const{slug}=await params;
  const entries=await getJournalEntries();
  const entry=entries.find(item=>item.slug===slug);
  if(!entry)notFound();
  const related=entries.filter(item=>item.slug!==slug).slice(0,3);
  return <main className="article-page article-page-new">
    <div className="article-back"><Link href="/journal">Journal index</Link></div>
    <header className="article-heading"><p className="eyebrow">{entry.tag} / Studio note</p><h1>{entry.title}</h1><p>{entry.excerpt}</p></header>
    <JournalArticle entry={entry}/>
    <footer className="article-meta"><span>Written by Likenoother Studio</span><span>Bangkok, Thailand</span></footer>
    {related.length>0&&<section className="article-related" aria-labelledby="related-heading"><header><p className="eyebrow">Other topics</p><h2 id="related-heading">Keep reading.</h2></header><div className="article-related-grid">{related.map((item,index)=><Link href={`/journal/${item.slug}`} className="article-related-card" key={item.slug}><div className="article-related-image" style={{backgroundColor:item.color}}>{item.coverUrl&&<Image src={item.coverUrl} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" unoptimized/>}<span>{String(index+1).padStart(2,'0')}</span></div><p>{item.tag}</p><h3>{item.title}</h3><small>{item.excerpt}</small></Link>)}</div></section>}
  </main>;
}
