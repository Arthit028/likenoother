import { revalidatePath } from 'next/cache';
import { productInputSchema } from '@/lib/admin/product-schema';
import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';
import { getAdminProduct, saveAdminProduct, setProductStatus } from '@/lib/admin/product-repository';

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db}=await requireAdmin();const product=await getAdminProduct(db,id);return product?Response.json({product}):Response.json({error:'Product not found.'},{status:404})}catch(error){return adminErrorResponse(error)}}
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db,user}=await requireAdmin();const body=await request.json() as Record<string,unknown>;const input=productInputSchema.parse({...body,id,status:'draft'});await saveAdminProduct(db,input,user.id);const product=await getAdminProduct(db,id);revalidatePath('/');revalidatePath('/shop');revalidatePath(`/products/${input.slug}`);return Response.json({id,status:'draft',product})}catch(error){return adminErrorResponse(error)}}
export async function DELETE(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db,user}=await requireAdmin();await setProductStatus(db,id,'archived',user.id);revalidatePath('/');revalidatePath('/shop');return Response.json({id,status:'archived'})}catch(error){return adminErrorResponse(error)}}
