'use client';
/* eslint-disable @next/next/no-html-link-for-pages */
import Image from 'next/image';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { type Product, getConfiguredPrice } from '@/lib/catalog';

import { cartLineKey, cartLinePrice, readCart, type CartItem } from '@/lib/cart';
import { resolveVariant, selectionAvailable, variantGallery } from '@/lib/product-variants';
export type { CartItem } from '@/lib/cart';
type Store={items:CartItem[];note:string;setNote:(value:string)=>void;clear:()=>void;catalog:Product[];open:boolean;setOpen:(value:boolean)=>void;add:(product:Product,color:string,quantity?:number,options?:Record<string,string>,variantId?:string)=>void;remove:(index:number)=>void;update:(index:number,quantity:number)=>void;count:number};
const StoreContext=createContext<Store|null>(null);

export function StoreProvider({children,catalog}:{children:React.ReactNode;catalog:Product[]}){
  const[items,setItems]=useState<CartItem[]>([]);const[note,setNoteState]=useState('');const[open,setOpen]=useState(false);const[ready,setReady]=useState(false);
  useEffect(()=>{queueMicrotask(()=>{try{const saved=localStorage.getItem('likenother-cart');if(saved)setItems(readCart(saved,catalog));setNoteState((localStorage.getItem('likenother-order-note')||'').slice(0,500))}catch{}setReady(true)})},[catalog]);
  useEffect(()=>{if(ready){try{localStorage.setItem('likenother-cart',JSON.stringify(items))}catch{}}},[items,ready]);
  useEffect(()=>{if(ready){try{localStorage.setItem('likenother-order-note',note)}catch{}}},[note,ready]);
  const setNote=(value:string)=>setNoteState(value.slice(0,500));
  const clear=useCallback(()=>{setItems([]);setNoteState('')},[]);
  const add=(product:Product,color:string,quantity=1,options:Record<string,string>={},variantId?:string)=>{
    if(!selectionAvailable(product,{color,variantId}))return;
    const variant=resolveVariant(product,{color,variantId});
    const line:CartItem={productId:product.id,variantId:variant?.id,color:variant?.colorName||color,quantity:Math.min(10,Math.max(1,Math.floor(quantity))),options,unitPrice:getConfiguredPrice(product,options,color,variant?.id),sku:variant?.sku||product.sku};
    setItems(current=>{
      const index=current.findIndex(item=>cartLineKey(item)===cartLineKey(line));
      return index<0?[...current,line]:current.map((item,i)=>i===index?{...line,quantity:Math.min(10,item.quantity+line.quantity)}:item);
    });setOpen(true);
  };
  const value=useMemo(()=>({items,note,setNote,clear,catalog,open,setOpen,add,remove:(index:number)=>setItems(current=>current.filter((_,i)=>i!==index)),update:(index:number,quantity:number)=>setItems(current=>current.map((item,i)=>i===index?{...item,quantity:Math.min(10,Math.max(1,Math.floor(quantity)))}:item)),count:items.reduce((sum,item)=>sum+item.quantity,0)}),[items,note,open,catalog,clear]);
  return <StoreContext.Provider value={value}>{children}<CartDrawer/></StoreContext.Provider>
}
export const useStore=()=>{const value=useContext(StoreContext);if(!value)throw new Error('StoreProvider missing');return value};

function CartDrawer(){const store=useContext(StoreContext)!;const total=store.items.reduce((sum,item)=>{const product=store.catalog.find(candidate=>candidate.id===item.productId);return sum+cartLinePrice(product,item)*item.quantity},0);return <><button className={`drawer-scrim ${store.open?'show':''}`} onClick={()=>store.setOpen(false)} aria-label="Close cart"/><aside className={`cart-drawer ${store.open?'show':''}`} aria-hidden={!store.open}><div className="drawer-head"><p>YOUR BAG <span>{store.count}</span></p><button onClick={()=>store.setOpen(false)}>Close</button></div>{!store.items.length?<div className="empty-cart"><span>○</span><h2>Still room for something remarkable.</h2><a href="/shop" onClick={()=>store.setOpen(false)}>Explore the collection</a></div>:<><div className="drawer-items">{store.items.map((item,index)=>{const product=store.catalog.find(candidate=>candidate.id===item.productId);if(!product||!selectionAvailable(product,item))return <div className="drawer-item" key={cartLineKey(item)}><p>{item.color} — currently unavailable</p><button onClick={()=>store.remove(index)}>Remove</button></div>;const hero=variantGallery(product.media,resolveVariant(product,item)?.id)[0];return <div className="drawer-item" key={cartLineKey(item)}>{hero?<div className="mini-visual" style={{position:'relative'}}><Image src={hero.url} alt={hero.alt} fill sizes="90px" style={{objectFit:'contain'}}/></div>:<ProductMini shape={product.shape} color={product.colors.find(color=>color.name===item.color)?.value||product.colors[0].value}/>}<div><a href={`/products/${product.slug}`}>{product.name}</a><small>{resolveVariant(product,item)?.colorName||item.color}{item.options&&Object.keys(item.options).length?<><br/>{Object.values(item.options).join(' · ')}</>:null}<br/>{product.leadTime}</small><div className="qty"><button onClick={()=>store.update(index,item.quantity-1)}>−</button><span>{item.quantity}</span><button onClick={()=>store.update(index,item.quantity+1)}>+</button></div></div><div className="drawer-price">฿{(cartLinePrice(product,item)*item.quantity).toLocaleString()}<button onClick={()=>store.remove(index)}>Remove</button></div></div>})}</div><div className="drawer-total"><div><span>Subtotal</span><b>฿{total.toLocaleString()}</b></div><small>VAT included where applicable. Free shipping across Thailand.</small><a className="checkout-btn" href="/cart">View bag & checkout <span>↗</span></a></div></>}</aside></>}
function ProductMini({shape,color}:{shape:string;color:string}){return <div className={`mini-visual mini-${shape}`} style={{'--product-color':color} as React.CSSProperties}><i/><b/></div>}
