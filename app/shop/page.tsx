import type {Metadata} from 'next';import {getCatalogProducts} from '@/lib/catalog-server';import {ShopClient} from './shop-client';
export const metadata:Metadata={title:'Shop',description:'Explore made-to-order 3D printed lighting and objects by Likenoother.'};
export const revalidate=300;
export default async function ShopPage(){const products=await getCatalogProducts();return <main className="shop-page"><header className="shop-hero"><p className="eyebrow">Collection / {String(products.length).padStart(2,'0')}</p><h1 className="split-headline"><strong>Objects</strong><br/><em>like no other!</em></h1><p>Designed in Bangkok. Printed to order.<br/>Made to stay in the room—and in the mind.</p></header><ShopClient products={products}/></main>}
