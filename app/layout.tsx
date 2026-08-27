import type { Metadata } from 'next';
import { Inter, Instrument_Serif } from 'next/font/google';
import { StoreProvider } from '@/components/store-provider';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import './globals.css';
import './brand-ci.css';

const sans=Inter({variable:'--font-sans',subsets:['latin']});
const serif=Instrument_Serif({variable:'--font-serif',subsets:['latin'],weight:'400'});
const origin=process.env.NEXT_PUBLIC_SITE_URL||'https://likenother.com';
export const metadata:Metadata={metadataBase:new URL(origin),title:{default:'Likenoother — Sculptural objects, printed slowly',template:'%s — Likenoother'},description:'Made-to-order 3D printed lighting and objects, designed and made in Bangkok.',openGraph:{title:'LIKENOTHER',description:'Sculptural objects, printed slowly.',images:[{url:'/og.png',width:1200,height:630,alt:'Likenoother sculptural red lamp'}]},twitter:{card:'summary_large_image',title:'LIKENOTHER',description:'Sculptural objects, printed slowly.',images:['/og.png']}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body className={`${sans.variable} ${serif.variable}`}><StoreProvider><SiteHeader/>{children}<SiteFooter/><CookieNotice/></StoreProvider></body></html>}
function CookieNotice(){return <details className="cookie-note"><summary>Privacy</summary><div><p>We use essential storage for your bag and optional analytics only with your consent.</p><button>Essential only</button><button>Allow analytics</button></div></details>}
