'use client';
/* eslint-disable @next/next/no-html-link-for-pages */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { products, type Product } from '@/lib/catalog';

export type CartItem={productId:string;color:string;quantity:number};
type Store={items:CartItem[];open:boolean;setOpen:(v:boolean)=>void;add:(p:Product,color:string,qty?:number)=>void;remove:(i:number)=>void;update:(i:number,q:number)=>void;count:number};
const StoreContext=createContext<Store|null>(null);

export function StoreProvider({children}:{children:React.ReactNode}){
  const [items,setItems]=useState<CartItem[]>([]); const [open,setOpen]=useState(false); const [ready,setReady]=useState(false);
  useEffect(()=>{queueMicrotask(()=>{try{const saved=localStorage.getItem('likenother-cart');if(saved)setItems(JSON.parse(saved));}catch{}setReady(true)})},[]);
  useEffect(()=>{if(ready)localStorage.setItem('likenother-cart',JSON.stringify(items))},[items,ready]);
  const add=(p:Product,color:string,qty=1)=>{setItems(v=>{const i=v.findIndex(x=>x.productId===p.id&&x.color===color);if(i<0)return[...v,{productId:p.id,color,quantity:qty}];return v.map((x,n)=>n===i?{...x,quantity:x.quantity+qty}:x)});setOpen(true)};
  const value=useMemo(()=>({items,open,setOpen,add,remove:(i:number)=>setItems(v=>v.filter((_,n)=>n!==i)),update:(i:number,q:number)=>setItems(v=>v.map((x,n)=>n===i?{...x,quantity:Math.max(1,q)}:x)),count:items.reduce((a,b)=>a+b.quantity,0)}),[items,open]);
  return <StoreContext.Provider value={value}>{children}<CartDrawer /></StoreContext.Provider>
}
export const useStore=()=>{const v=useContext(StoreContext);if(!v)throw new Error('StoreProvider missing');return v};

function CartDrawer(){const s=useContext(StoreContext)!;const total=s.items.reduce((sum,i)=>sum+(products.find(p=>p.id===i.productId)?.price||0)*i.quantity,0);return <><button className={`drawer-scrim ${s.open?'show':''}`} onClick={()=>s.setOpen(false)} aria-label="Close cart"/><aside className={`cart-drawer ${s.open?'show':''}`} aria-hidden={!s.open}><div className="drawer-head"><p>YOUR BAG <span>{s.count}</span></p><button onClick={()=>s.setOpen(false)}>Close</button></div>{!s.items.length?<div className="empty-cart"><span>○</span><h2>Still room for something remarkable.</h2><a href="/shop" onClick={()=>s.setOpen(false)}>Explore the collection</a></div>:<><div className="drawer-items">{s.items.map((item,i)=>{const p=products.find(x=>x.id===item.productId)!;return <div className="drawer-item" key={`${item.productId}-${item.color}`}><ProductMini shape={p.shape} color={p.colors.find(c=>c.name===item.color)?.value||p.colors[0].value}/><div><a href={`/products/${p.slug}`}>{p.name}</a><small>{item.color}<br/>{p.leadTime}</small><div className="qty"><button onClick={()=>s.update(i,item.quantity-1)}>−</button><span>{item.quantity}</span><button onClick={()=>s.update(i,item.quantity+1)}>+</button></div></div><div className="drawer-price">฿{(p.price*item.quantity).toLocaleString()}<button onClick={()=>s.remove(i)}>Remove</button></div></div>})}</div><div className="drawer-total"><div><span>Subtotal</span><b>฿{total.toLocaleString()}</b></div><small>VAT included where applicable. Free shipping across Thailand.</small><a className="checkout-btn" href="/cart">View bag & checkout <span>↗</span></a></div></>}</aside></>}
function ProductMini({shape,color}:{shape:string;color:string}){return <div className={`mini-visual mini-${shape}`} style={{'--product-color':color} as React.CSSProperties}><i/><b/></div>}
