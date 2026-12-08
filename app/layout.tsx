import type { Metadata } from 'next';
import { StoreProvider } from '@/components/store-provider';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { AuthHashHandler } from '@/components/auth-hash-handler';
import { CookieNotice } from '@/components/cookie-notice';
import { getCatalogProducts } from '@/lib/catalog-server';
import './globals.css';
import './brand-ci.css';

const configuredOrigin=process.env.NEXT_PUBLIC_SITE_URL;
const origin=configuredOrigin && !/localhost|127\.0\.0\.1/.test(configuredOrigin) ? configuredOrigin : 'https://www.likenoother.studio';
export const metadata:Metadata={metadataBase:new URL(origin),title:{default:'Likenoother — Sculptural objects, printed slowly',template:'%s — Likenoother'},description:'Made-to-order 3D printed lighting and objects, designed and made in Bangkok.',icons:{icon:'/brand/likenoother-logo.png',apple:'/brand/likenoother-logo.png'},openGraph:{title:'LIKENOTHER',description:'Sculptural objects, printed slowly.',images:[{url:'/brand/like-no-other-share.png',width:1200,height:630,alt:'Like No Other logo on a cream background'}]},twitter:{card:'summary_large_image',title:'LIKENOTHER',description:'Made-to-order 3D printed lighting and objects, designed and made in Bangkok.',images:['/brand/like-no-other-share.png']}};
export default async function RootLayout({children}:{children:React.ReactNode}){const products=await getCatalogProducts();return <html lang="en"><body><AuthHashHandler/><StoreProvider catalog={products}><SiteHeader products={products}/>{children}<SiteFooter/><CookieNotice/></StoreProvider></body></html>}
