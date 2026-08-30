import { notFound } from 'next/navigation';
import { AdminSetup } from '@/components/admin/admin-setup';
import { ProductEditor } from '@/components/admin/product-editor';
import { getAdminSession } from '@/lib/admin/auth';
import { getAdminProduct } from '@/lib/admin/product-repository';
export default async function EditProduct({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{published?:string}>}){const{id}=await params;const session=await getAdminSession();if(!session.configured||!session.db)return <AdminSetup/>;const product=await getAdminProduct(session.db,id);if(!product)notFound();return <ProductEditor initial={product} published={(await searchParams).published==='1'&&product.status==='published'}/>}

