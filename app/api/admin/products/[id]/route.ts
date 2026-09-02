import { revalidatePath } from 'next/cache';
import { productInputSchema } from '@/lib/admin/product-schema';
import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';
import { getAdminProduct, saveAdminProduct, setProductStatus } from '@/lib/admin/product-repository';
import { revalidateCatalog } from '@/lib/admin/revalidate-catalog';

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db}=await requireAdmin();const product=await getAdminProduct(db,id);return product?Response.json({product}):Response.json({error:'Product not found.'},{status:404})}catch(error){return adminErrorResponse(error)}}
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db,user}=await requireAdmin();const body=await request.json() as Record<string,unknown>;const input=productInputSchema.parse({...body,id,status:'draft'});await saveAdminProduct(db,input,user.id);const product=await getAdminProduct(db,id);if(!product)throw new Error('The saved draft could not be loaded. Check Products before trying again.');revalidatePath('/admin');revalidatePath('/admin/products');revalidateCatalog(input.slug);return Response.json({id,status:'draft',product})}catch(error){return adminErrorResponse(error)}}
export async function DELETE(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db,user}=await requireAdmin();const product=await getAdminProduct(db,id);await setProductStatus(db,id,'archived',user.id);revalidatePath('/admin');revalidatePath('/admin/products');revalidateCatalog(product?.slug);return Response.json({id,status:'archived'})}catch(error){return adminErrorResponse(error)}}
