import type {Metadata} from 'next';import {ShopClient} from './shop-client';
export const metadata:Metadata={title:'Shop',description:'Explore made-to-order 3D printed lighting and objects by Likenoother.'};
export default function ShopPage(){return <main className="shop-page"><header className="shop-hero"><p className="eyebrow">Collection / 01–08</p><h1>Objects unlike<br/><em>the others.</em></h1><p>Designed in Bangkok. Printed to order.<br/>Made to stay in the room—and in the mind.</p></header><ShopClient/></main>}
