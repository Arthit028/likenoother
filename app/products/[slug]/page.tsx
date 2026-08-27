import type {Metadata} from 'next';import {notFound} from 'next/navigation';import {findProduct,products} from '@/lib/catalog';import {ProductDetail} from './product-detail';
export function generateStaticParams(){return products.map(p=>({slug:p.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const p=findProduct(slug);if(!p)return{};return{title:p.name,description:p.short,openGraph:{title:`${p.name} — Likenoother`,description:p.short,images:[]},twitter:{title:`${p.name} — Likenoother`,description:p.short,images:[]}}}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const p=findProduct(slug);if(!p)notFound();return <ProductDetail product={p}/>} 
