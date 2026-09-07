import { requireAdmin, adminErrorResponse } from '@/lib/admin/auth';
import { getServiceSupabase } from '@/lib/supabase/service';

export async function GET(request:Request){
  try{
    const{db:sessionDb}=await requireAdmin();
    const path=new URL(request.url).searchParams.get('path')||'';
    if(!/^[a-z0-9-]+\/journal\/[a-z0-9-]+\.(?:jpe?g|png|webp|avif)$/i.test(path))return new Response('Invalid media path.',{status:400});
    const db=getServiceSupabase()||sessionDb;
    const{data,error}=await db.storage.from('product-media').download(path);
    if(error||!data)return new Response('Image not found.',{status:404});
    return new Response(data,{headers:{'Content-Type':data.type||'application/octet-stream','Cache-Control':'private, max-age=300'}});
  }catch(error){return adminErrorResponse(error)}
}
