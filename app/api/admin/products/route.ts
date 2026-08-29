import { productInputSchema } from '@/lib/admin/product-schema';
import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';
import { listAdminProducts, saveAdminProduct } from '@/lib/admin/product-repository';

export async function GET(){try{const{db}=await requireAdmin();return Response.json({products:await listAdminProducts(db)})}catch(error){return adminErrorResponse(error)}}
export async function POST(request:Request){try{const{db,user}=await requireAdmin();const input=productInputSchema.parse(await request.json());const id=await saveAdminProduct(db,{...input,status:'draft'},user.id);return Response.json({id},{status:201})}catch(error){return adminErrorResponse(error)}}

