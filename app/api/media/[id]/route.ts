import { requireAdmin } from '@/lib/admin/auth';
import { getServiceSupabase } from '@/lib/supabase/service';

const MEDIA_REQUEST_TIMEOUT_MS=2500;
function withMediaTimeout<T>(request:PromiseLike<T>):Promise<T>{
  let timer:ReturnType<typeof setTimeout>;
  const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Media request timed out.')),MEDIA_REQUEST_TIMEOUT_MS)});
  return Promise.race([Promise.resolve(request),timeout]).finally(()=>clearTimeout(timer));
}

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
  const{id}=await params;const db=getServiceSupabase();if(!db)return new Response('Media service is not configured.',{status:503});
  try{
    const{data:media}=await withMediaTimeout(db.from('product_media').select('storage_path,products(status)').eq('id',id).maybeSingle());
    if(!media)return new Response('Not found.',{status:404});
    const relation=media.products as unknown as {status?:string}|{status?:string}[]|null;const status=Array.isArray(relation)?relation[0]?.status:relation?.status;
    if(status!=='published'){try{await requireAdmin()}catch{return new Response('Not found.',{status:404})}}
    const{data:file,error}=await withMediaTimeout(db.storage.from('product-media').download(media.storage_path));
    if(error||!file)return new Response('Not found.',{status:404});
    return new Response(await file.arrayBuffer(),{headers:{'Content-Type':file.type||'application/octet-stream','Cache-Control':status==='published'?'public, max-age=3600, s-maxage=86400':'private, no-store'}});
  }catch{return new Response('Media service timed out.',{status:504,headers:{'Cache-Control':'no-store'}})}
}
