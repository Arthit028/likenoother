import { productInputSchema } from '@/lib/admin/product-schema';
import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';
import { getAdminProduct, listAdminProducts, saveAdminProduct } from '@/lib/admin/product-repository';
import { revalidatePath } from 'next/cache';

export async function GET(){try{const{db}=await requireAdmin();return Response.json({products:await listAdminProducts(db)})}catch(error){return adminErrorResponse(error)}}
export async function POST(request:Request){try{const{db,user}=await requireAdmin();const input=productInputSchema.parse(await request.json());const id=await saveAdminProduct(db,{...input,status:'draft'},user.id);const product=await getAdminProduct(db,id);if(!product)throw new Error('The saved draft could not be loaded. Check Products before trying again.');revalidatePath('/admin');revalidatePath('/admin/products');return Response.json({id,status:'draft',product},{status:201})}catch(error){return adminErrorResponse(error)}}
