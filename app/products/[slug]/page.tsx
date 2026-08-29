import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCatalogProductBySlug, getCatalogProducts } from '@/lib/catalog-server';
import { ProductDetail } from './product-detail';

export const revalidate=300;
export async function generateStaticParams(){return(await getCatalogProducts()).map(product=>({slug:product.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const{slug}=await params;const product=await getCatalogProductBySlug(slug);if(!product)return{};const hero=product.media?.find(item=>item.role==='hero')||product.media?.[0];return{title:product.seoTitle||product.name,description:product.seoDescription||product.short,openGraph:{title:`${product.name} — Likenoother`,description:product.seoDescription||product.short,images:hero?[{url:hero.url,alt:hero.alt}]:[]},twitter:{title:`${product.name} — Likenoother`,description:product.seoDescription||product.short,images:hero?[hero.url]:[]}}}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const[product,catalog]=await Promise.all([getCatalogProductBySlug(slug),getCatalogProducts()]);if(!product)notFound();const related=catalog.filter(item=>item.category===product.category&&item.id!==product.id).slice(0,3);return <ProductDetail product={product} related={related}/>}
