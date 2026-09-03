import { createClient } from '@supabase/supabase-js';
import { journal as fallbackJournal, type JournalEntry } from '@/lib/catalog';

type Row={id:string;slug:string;title:string;excerpt:string;body:string;tag:string|null;accent_color:string|null;cover_storage_path:string|null;published:boolean;published_at:string|null};
function db(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null}
const map=(row:Row):JournalEntry=>({id:row.id,slug:row.slug,title:row.title,excerpt:row.excerpt,body:row.body,tag:row.tag||'Studio',color:row.accent_color||'#07566d',coverUrl:row.cover_storage_path?`/api/journal-media/${row.slug}`:undefined,published:row.published,publishedAt:row.published_at});
export async function getJournalEntries(){const client=db();if(!client)return fallbackJournal;try{const{data,error}=await client.from('journal_entries').select('id,slug,title,excerpt,body,tag,accent_color,cover_storage_path,published,published_at').eq('published',true).order('published_at',{ascending:false});if(error)throw error;const saved=(data||[]).map(row=>map(row as Row));const slugs=new Set(saved.map(entry=>entry.slug));return[...saved,...fallbackJournal.filter(entry=>!slugs.has(entry.slug))]}catch{return fallbackJournal}}
export async function getJournalEntry(slug:string){return(await getJournalEntries()).find(entry=>entry.slug===slug)}
