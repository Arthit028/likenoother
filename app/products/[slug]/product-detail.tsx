'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from '@/components/native-link';
import { ProductVisual } from '@/components/product-visual';
import { ProductCard } from '@/components/product-card';
import { formatColorName, formatProductName, formatTHB, getConfiguredPrice, type ConfigOption, type Product, type ProductMedia } from '@/lib/catalog';
import { getConfiguredLayers } from '@/lib/configurable-media';
import { isIdeaMedia, optionsForColor, primaryColorOption, resolveVariant, variantGallery, selectionAvailable } from '@/lib/product-variants';
import { useStore } from '@/components/store-provider';

export function ProductDetail({ product, related=[], preview=false }: { product: Product; related?:Product[]; preview?:boolean }) {
  const [color, setColor] = useState(product.colors[0]);
  const [variantId, setVariantId] = useState(product.variants?.find(variant=>variant.enabled)?.id);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [selections, setSelections] = useState<Record<string, string>>(() => optionsForColor(product, product.colors[0].name));
  const { add } = useStore();
  const selectedVariant = resolveVariant(product, {variantId, color:color.name});
  const activeColor = selectedVariant ? {name:selectedVariant.colorName,value:selectedVariant.colorValue} : color;
  const price = getConfiguredPrice(product, selections, activeColor.name, selectedVariant?.id);
  const galleryMedia = (product.media || []).filter(item => !isIdeaMedia(item));
  const selectedPhotos = variantGallery(galleryMedia,selectedVariant?.id);
  const configuredLayers = product.media?.some(item=>item.variantId===selectedVariant?.id)&&selectedVariant?.id ? null : getConfiguredLayers(product,selections);
  const experience = product.experience;
  const ideaMedia = product.media?.find(item => isIdeaMedia(item));
  const productName = formatProductName(product.name);
  const gallery: (ProductMedia|null)[] = selectedPhotos.length ? selectedPhotos : product.media?.length ? [null] : [null,null,null];
  const available = selectionAvailable(product,{variantId,color:color.name});
  function chooseColor(next:{name:string;value:string},id?:string){
    setColor(next);setVariantId(id);setView(0);setSelections(current=>optionsForColor(product,next.name,current));
  }
  const categoryHref = `/shop?category=${product.category.toLowerCase()}`;
  const detailSections=[{title:'Details & dimensions',content:<p>{product.dimensions}</p>},{title:'Materials & care',content:<><p>{product.material}</p><p>{product.careInstructions||'Wipe with a soft, dry cloth. Do not expose to high heat.'}</p></>},{title:'Technical information',content:<ul>{(experience?.technical||product.specifications).map(item=><li key={item}>{item}</li>)}</ul>},{title:'Warranty',content:<p>{product.warranty||'Two-year limited warranty for lighting and one year for non-electrical objects.'}</p>},{title:'Shipping & returns',content:<p>{product.shippingInfo||'Made to order in Bangkok with free shipping across Thailand.'}</p>},{title:'Made-to-order journey',content:<p>ORDER → PRINT → FINISH → TEST → SHIP. Your piece is made in Bangkok after checkout and tracked from our studio to your room.</p>}];

  return <main className="product-page">
    <div className="breadcrumbs"><Link href="/shop">Shop</Link><span>/</span><Link href={categoryHref}>{product.category}</Link><span>/</span><b>{productName}</b></div>
    <section className="product-main">
      <div className="desktop-gallery light-on" aria-label={`${productName} product photography`}>
        <div className="gallery-stack-toolbar"><span>01 / {String(gallery.length).padStart(2,'0')}</span></div>
        <div className="desktop-gallery-layout">
          <nav className="desktop-thumbnails" aria-label="Product image views">
            {gallery.map((item,n) => <button type="button" className={view === n ? 'active' : ''} onClick={() => { setView(n); document.getElementById(`gallery-frame-${product.id}-${n}`)?.scrollIntoView({behavior:'smooth', block:'nearest'}); }} key={item?.id||n} aria-label={`View ${n + 1}`} aria-current={view === n ? 'true' : undefined}>
              <GalleryVisual thumbnail preview={preview} item={item} product={product} color={n === 2 ? '#e9e5da' : activeColor.value} layers={n===0?configuredLayers:null} />
            </button>)}
          </nav>
          <div className="gallery-stack">
            {gallery.map((item,index)=><div id={`gallery-frame-${product.id}-${index}`} className={`stack-frame stack-frame-${index===0?'hero':index===1?'space':'detail'}`} key={item?.id||index}><GalleryVisual preview={preview} item={item} product={product} color={activeColor.value} layers={index===0?configuredLayers:null} priority={index===0}/><span>OBJECT / {item?.role||(['front','in space','material detail'][index]||'detail')}</span></div>)}
          </div>
        </div>
      </div>
      <div className={`product-gallery gallery-${view} light-on`}>
        <div className="gallery-stage">
          <GalleryVisual preview={preview} item={gallery[view]||gallery[0]} product={product} color={activeColor.value} layers={view===0?configuredLayers:null} priority={view===0}/>
          <span className="gallery-note">View {view + 1} / {gallery.length}</span>
        </div>
        <div className="thumbnails">{gallery.map((item,n) => <button className={view === n ? 'active' : ''} onClick={() => setView(n)} key={item?.id||n} aria-label={`View ${n + 1}`}><GalleryVisual thumbnail preview={preview} item={item} product={product} color={n === 2 ? '#e9e5da' : activeColor.value} layers={n===0?configuredLayers:null} /></button>)}</div>
      </div>
      <div className="product-buy">
        <p className="eyebrow">{product.category} / Made to order</p>
        <h1>{productName}</h1>
        <p className="product-byline">by {experience?.designer || 'Likenoother Studio'}</p>
        <p className="product-price">{formatTHB(price)}</p>
        <div className="option-head"><b>Colour</b><span>{formatColorName(activeColor.name)}{selectedVariant?.size && selectedVariant.size!=='Standard' ? ' · '+selectedVariant.size : ''}</span></div>
        <div className="large-swatches">{product.variants ? product.variants.filter(v=>v.enabled).map(v=><button key={v.id||v.sku} type="button" onClick={()=>chooseColor({name:v.colorName,value:v.colorValue},v.id)} className={v.id===selectedVariant?.id?'active':''} style={{background:v.colorValue}} aria-label={formatColorName(v.colorName)+(v.size&&v.size!=='Standard'?' · '+v.size:'')} aria-pressed={v.id===selectedVariant?.id}/>) : product.colors.map(c=><button key={c.name} type="button" onClick={()=>chooseColor(c)} className={c.name===color.name?'active':''} style={{background:c.value}} aria-label={formatColorName(c.name)} aria-pressed={c.name===color.name}/>)}</div>
        {(product.options || []).filter(option=>option!==primaryColorOption(product)).map(option => <ConfigOptionControl key={option.key} option={option} value={selections[option.key]} onChange={value => {setView(0);setSelections(current => ({ ...current, [option.key]: value }));}} />)}
        <div className="buy-row"><div className="quantity"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button><span>{qty}</span><button onClick={() => setQty(Math.min(10, qty + 1))} aria-label="Increase quantity">+</button></div><button className="add-button" disabled={preview||!available} onClick={() => {if(!preview)add(product, activeColor.name, qty, selections, selectedVariant?.id)}}>{preview?'Preview only':!available?'Unavailable':'Add to bag'}</button></div>
        <p className="product-description">{product.description || product.short}</p>
        <p className="delivery-dot">● {product.leadTime} · Free shipping across Thailand</p>
        <p className="product-sku">SKU {selectedVariant?.sku || product.sku || `LNO-${product.id.toUpperCase()}`}</p>
      </div>
    </section>
    <section className="product-story"><div><p className="eyebrow">The idea</p><h2>{experience?.concept || 'Designed around'}</h2><p>{product.description}</p><p className="designer-credit">Designed by {experience?.designer || 'Likenoother Studio'} · Made in Bangkok</p></div><div className="story-art">{ideaMedia?<Image className="idea-image" src={ideaMedia.url} alt={ideaMedia.alt} unoptimized={preview} fill sizes="(max-width: 700px) 100vw, 50vw"/>:<ProductVisual shape={product.shape} color={activeColor.value} />}</div></section>
    <section className="product-details-section" aria-label="Product details">
      <div className="product-details-list">{detailSections.map((section,index)=><details key={`below-${section.title}`} open={index===0}><summary>{section.title}<span>+</span></summary><div>{section.content}</div></details>)}</div>
    </section>
    <section className="maker-strip"><span>01 / DIGITAL FORM</span><span>02 / PRINTED TO ORDER</span><span>03 / FINISHED BY HAND</span><b>13°45′N / 100°30′E</b></section>
    <section className="section"><div className="section-head"><h2>You may also<br /><em>live with.</em></h2><Link href="/shop">View all</Link></div><div className="product-grid related-grid">{related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></section>
  </main>;
}

function ConfigOptionControl({option,value,onChange}:{option:ConfigOption;value?:string;onChange:(value:string)=>void}){return <fieldset className="config-option"><legend>{option.label}</legend><div className={`config-choices${option.kind==='color'?' config-color-choices':''}`}>{option.choices.map(choice => <button type="button" key={choice.value} className={value === choice.value ? 'active' : ''} onClick={() => onChange(choice.value)}>{option.kind==='color'&&<i style={{background:choice.colorValue||(/^(#[0-9a-f]{6})$/i.test(choice.value)?choice.value:'#c8c4bc')}}/>}{option.kind==='color'?formatColorName(choice.name):choice.name}{choice.surcharge ? ` +${formatTHB(choice.surcharge)}` : ''}</button>)}</div></fieldset>}
function GalleryVisual({item,product,color,layers,preview=false,priority=false,thumbnail=false}:{item:ProductMedia|null;product:Product;color:string;layers:ReturnType<typeof getConfiguredLayers>;preview?:boolean;priority?:boolean;thumbnail?:boolean}){const productName=formatProductName(product.name);const sizes=thumbnail?'48px':'(max-width: 700px) 100vw, 62vw';if(layers?.length)return <div className="configured-layer-stage" aria-label={`${productName} in the selected configuration`}>{layers.map((layer,index)=><Image key={layer.id} className="configured-layer" src={layer.url} alt={layer.alt} unoptimized={preview} fill sizes={sizes} priority={priority&&index===0}/>)}</div>;return item?<Image className="uploaded-product-photo" src={item.url} alt={item.alt} unoptimized={preview} fill sizes={sizes} priority={priority}/>:<ProductVisual shape={product.shape} color={color} label={`${productName} product view`}/>}
