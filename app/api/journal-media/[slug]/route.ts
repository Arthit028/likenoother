import { getServiceSupabase } from '@/lib/supabase/service';

export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
  const{slug}=await params;
  const indexValue=Number(new URL(request.url).searchParams.get('index')||0);
  if(!Number.isInteger(indexValue)||indexValue<0||indexValue>7)return new Response('Invalid photo index.',{status:400});
  const db=getServiceSupabase();
  if(!db)return new Response('Media unavailable.',{status:503});
  let result=await db.from('journal_entries').select('journal_media,cover_storage_path,published').eq('slug',slug).eq('published',true).maybeSingle();
  if(result.error?.message?.includes('journal_media'))result=await db.from('journal_entries').select('cover_storage_path,published').eq('slug',slug).eq('published',true).maybeSingle() as typeof result;
  if(result.error||!result.data)return new Response('Image not found.',{status:404});
  const media=Array.isArray(result.data.journal_media)?result.data.journal_media:[];
  const item=media[indexValue] as {storagePath?:string}|undefined;
  const path=item?.storagePath||(indexValue===0?result.data.cover_storage_path:null);
  if(!path)return new Response('Image not found.',{status:404});
  const{data,error}=await db.storage.from('product-media').download(path);
  if(error||!data)return new Response('Image not found.',{status:404});
  return new Response(data,{headers:{'Content-Type':data.type||'application/octet-stream','Cache-Control':'public, max-age=3600, stale-while-revalidate=86400'}});
}
