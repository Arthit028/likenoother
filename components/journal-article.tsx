import Image from 'next/image';
import { buildJournalContentBlocks } from '@/lib/journal-layout';
import type { JournalEntry } from '@/lib/catalog';

function Paragraphs({text,first=false}:{text:string;first?:boolean}){return <div className={`journal-copy${first?' is-first':''}`}>{text.split(/\n\s*\n/).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>}

export function JournalArticle({entry}:{entry:JournalEntry}){
  const source={body:entry.body,body2:entry.body2,body3:entry.body3,photos:(entry.photos||[]).map((photo,index)=>({storagePath:photo.url,alt:photo.alt,caption:photo.caption||'',url:photo.url,index}))};
  const blocks=buildJournalContentBlocks(source);
  return <article className={`journal-story-layout layout-${entry.layoutStyle||'editorial-flow'}`}>{blocks.map(block=>block.type==='body'?<Paragraphs key={`body-${block.index}`} text={block.value} first={block.index===0}/>:<figure className={`journal-story-photo photo-${block.index+1}`} key={`photo-${block.index}`}><div><Image src={block.value.storagePath} alt={block.value.alt} fill sizes="(max-width: 760px) 100vw, 90vw" priority={block.index===0} unoptimized/></div>{block.value.caption&&<figcaption>{block.value.caption}</figcaption>}</figure>)}</article>
}
