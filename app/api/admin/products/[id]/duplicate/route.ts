import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';
import { duplicateProduct } from '@/lib/admin/product-repository';
export async function POST(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db,user}=await requireAdmin();return Response.json({id:await duplicateProduct(db,id,user.id)},{status:201})}catch(error){return adminErrorResponse(error)}}

