import type { MetadataRoute } from 'next';
import { journal } from '@/lib/catalog';
import { getCatalogProducts } from '@/lib/catalog-server';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const base=process.env.NEXT_PUBLIC_SITE_URL||'https://likenother.com';const products=await getCatalogProducts();const paths=['','/shop','/journal','/studio','/about','/process','/trade','/faq','/shipping','/warranty','/privacy','/cookies','/terms','/contact'];return[...paths.map(url=>({url:base+url,lastModified:new Date()})),...products.map(product=>({url:`${base}/products/${product.slug}`,lastModified:new Date()})),...journal.map(entry=>({url:`${base}/journal/${entry.slug}`,lastModified:new Date()}))]}
