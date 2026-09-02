import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';
import { getAdminProduct, setProductStatus } from '@/lib/admin/product-repository';
import { revalidateCatalog } from '@/lib/admin/revalidate-catalog';
const schema=z.object({published:z.boolean()});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db,user}=await requireAdmin();const{published}=schema.parse(await request.json());await setProductStatus(db,id,published?'published':'draft',user.id);const product=await getAdminProduct(db,id);revalidatePath('/admin');revalidatePath('/admin/products');revalidateCatalog(product?.slug);return Response.json({id,status:published?'published':'draft'})}catch(error){return adminErrorResponse(error)}}
