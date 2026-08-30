import { adminErrorResponse, requireAdmin } from '@/lib/admin/auth';

export async function DELETE(_:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const{id}=await params;const{db}=await requireAdmin();
    const{data:layer,error:readError}=await db.from('product_config_layers').select('storage_path').eq('id',id).single();
    if(readError)throw readError;
    const{error:storageError}=await db.storage.from('product-media').remove([layer.storage_path]);if(storageError)throw storageError;
    const{error:deleteError}=await db.from('product_config_layers').delete().eq('id',id);if(deleteError)throw deleteError;
    return Response.json({id});
  }catch(error){return adminErrorResponse(error)}
}
