import { createClient } from '@supabase/supabase-js';
import { journal as fallbackJournal, type JournalEntry } from '@/lib/catalog';
import type { JournalLayoutStyle } from '@/lib/journal-layout';

type Row={id:string;slug:string;title:string;excerpt:string;body:string;body_2?:string|null;body_3?:string|null;tag:string|null;accent_color?:string|null;cover_storage_path?:string|null;journal_media?:unknown;layout_style?:JournalLayoutStyle|null;published:boolean;featured?:boolean;published_at:string|null};
const optionalColumns=['accent_color','cover_storage_path','featured','body_2','body_3','journal_media','layout_style'] as const;
const missingOptionalColumn=(error:{message?:string}|null)=>optionalColumns.find(column=>error?.message?.includes(column));
function db(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null}
function media(row:Row){
  if(Array.isArray(row.journal_media))return row.journal_media.flatMap((value,index)=>{if(!value||typeof value!=='object')return[];const item=value as Record<string,unknown>;return typeof item.storagePath==='string'?[{url:`/api/journal-media/${row.slug}?index=${index}`,alt:typeof item.alt==='string'?item.alt:row.title,caption:typeof item.caption==='string'?item.caption:''}]:[]}).slice(0,8);
  return row.cover_storage_path?[{url:`/api/journal-media/${row.slug}?index=0`,alt:row.title,caption:''}]:[];
}
const map=(row:Row):JournalEntry=>{const photos=media(row);return{id:row.id,slug:row.slug,title:row.title,excerpt:row.excerpt,body:row.body,body2:row.body_2||'',body3:row.body_3||'',tag:row.tag||'Studio',color:row.accent_color||'#07566d',coverUrl:photos[0]?.url,photos,layoutStyle:row.layout_style||'editorial-flow',published:row.published,featured:row.featured,publishedAt:row.published_at}};
export async function getJournalEntries(){
  const client=db();if(!client)return fallbackJournal;
  try{
    let fields=['id','slug','title','excerpt','body','body_2','body_3','tag','accent_color','cover_storage_path','journal_media','layout_style','published','featured','published_at'];
    for(let attempt=0;attempt<=optionalColumns.length;attempt+=1){const{data,error}=await client.from('journal_entries').select(fields.join(',')).eq('published',true).order('published_at',{ascending:false});if(!error)return(data||[]).map(row=>map(row as unknown as Row));const missing=missingOptionalColumn(error);if(!missing)throw error;fields=fields.filter(field=>field!==missing)}
    throw new Error('Journal schema is missing optional fields.');
  }catch{return[]}
}
export async function getJournalEntry(slug:string){return(await getJournalEntries()).find(entry=>entry.slug===slug)}
