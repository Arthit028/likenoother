import { AdminSetup } from '@/components/admin/admin-setup';
import { ProductEditor } from '@/components/admin/product-editor';
import { getAdminSession } from '@/lib/admin/auth';
export default async function NewProduct(){const session=await getAdminSession();if(!session.configured)return <AdminSetup/>;return <ProductEditor firstVariantId={crypto.randomUUID()}/>}
