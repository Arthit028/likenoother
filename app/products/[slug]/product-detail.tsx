'use client';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/native-link';
import { ProductVisual } from '@/components/product-visual';
import { ProductCard } from '@/components/product-card';
import { formatTHB, getConfiguredPrice, type ConfigOption, type Product, type ProductMedia } from '@/lib/catalog';
import { getConfiguredLayers } from '@/lib/configurable-media';
import { useStore } from '@/components/store-provider';

export function ProductDetail({ product, related=[], preview=false }: { product: Product; related?:Product[]; preview?:boolean }) {
  const [color, setColor] = useState(product.colors[0]);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [lightOn, setLightOn] = useState(true);
  const [selections, setSelections] = useState<Record<string, string>>(() => Object.fromEntries((product.options || []).map(option => [option.key, option.choices[0].value])));
  const { add } = useStore();
  const activeColor = useMemo(() => { const option = (product.options || []).find(candidate => candidate.kind === 'color' && (candidate.key === 'main-color' || candidate.key === 'colour' || candidate.key === 'color')); const choice = option ? option.choices.find(candidate => candidate.value === selections[option.key]) : undefined; return choice ? { name: choice.name, value: choice.colorValue || color.value } : color; }, [product.options, selections, color]);
  const price = useMemo(() => getConfiguredPrice(product, selections, activeColor.name), [product, selections, activeColor.name]);
  const configuredLayers = useMemo(() => getConfiguredLayers(product, selections), [product, selections]);
  const hasPartColorOptions = (product.options || []).some(option => option.kind === 'color');
  const experience = product.experience;
  const selectedVariantId=product.variants?.find(variant=>variant.enabled&&variant.colorName===activeColor.name)?.id;
  const gallery=useMemo(()=>{const media=product.media||[];if(!media.length)return [null,null,null] as null[];const defaultHero=media.find(item=>item.role==='hero'&&!item.variantId)||media.find(item=>item.role==='hero');const colorHero=selectedVariantId?media.find(item=>item.role==='hero'&&item.variantId===selectedVariantId):undefined;const hero=colorHero||defaultHero;if(!hero)return media;const heroIndex=media.findIndex(item=>item.role==='hero');return heroIndex<0?media:media.map((item,index)=>index===heroIndex?hero:item)},[product.media,selectedVariantId]);
  const categoryHref = `/shop?category=${product.category.toLowerCase()}`;
  const detailSections=[{title:'Details & dimensions',content:<><p>{product.dimensions}</p><p>{product.description}</p></>},{title:'Materials & care',content:<><p>{product.material}</p><p>{product.careInstructions||'Wipe with a soft, dry cloth. Do not expose to high heat.'}</p></>},{title:'Technical information',content:<ul>{(experience?.technical||product.specifications).map(item=><li key={item}>{item}</li>)}</ul>},{title:'Warranty',content:<p>{product.warranty||'Two-year limited warranty for lighting and one year for non-electrical objects.'}</p>},{title:'Shipping & returns',content:<p>{product.shippingInfo||'Made to order in Bangkok with free shipping across Thailand.'}</p>},{title:'Made-to-order journey',content:<p>ORDER → PRINT → FINISH → TEST → SHIP. Your piece is made in Bangkok after checkout and tracked from our studio to your room.</p>}];

  return <main className="product-page">
    <div className="breadcrumbs"><Link href="/shop">Shop</Link><span>/</span><Link href={categoryHref}>{product.category}</Link><span>/</span><b>{product.name}</b></div>
    <section className="product-main">
      <div className={`desktop-gallery ${lightOn ? 'light-on' : 'light-off'}`} aria-label={`${product.name} product photography`}>
        <div className="gallery-stack-toolbar"><span>01 / {String(gallery.length).padStart(2,'0')} · {lightOn ? 'Light on' : 'Light off'}</span><div className="gallery-controls"><button className={lightOn ? 'active' : ''} onClick={() => setLightOn(true)}>Light on</button><button className={!lightOn ? 'active' : ''} onClick={() => setLightOn(false)}>Light off</button></div></div>
        {gallery.map((item,index)=><div className={`stack-frame stack-frame-${index===0?'hero':index===1?'space':'detail'}`} key={item?.id||index}><GalleryVisual preview={preview} item={item} product={product} color={activeColor.value} layers={index===0?configuredLayers:null}/><span>OBJECT / {item?.role||(['front','in space','material detail'][index]||'detail')}</span></div>)}
      </div>
      <div className={`product-gallery gallery-${view} ${lightOn ? 'light-on' : 'light-off'}`}>
        <GalleryVisual preview={preview} item={gallery[view]||gallery[0]} product={product} color={activeColor.value} layers={view===0?configuredLayers:null}/>
        <span className="gallery-note">View {view + 1} / {gallery.length} · {lightOn ? 'Light on' : 'Light off'}</span>
        <div className="gallery-controls"><button className={lightOn ? 'active' : ''} onClick={() => setLightOn(true)}>Light on</button><button className={!lightOn ? 'active' : ''} onClick={() => setLightOn(false)}>Light off</button></div>
        <div className="thumbnails">{gallery.map((item,n) => <button className={view === n ? 'active' : ''} onClick={() => setView(n)} key={item?.id||n} aria-label={`View ${n + 1}`}><GalleryVisual preview={preview} item={item} product={product} color={n === 2 ? '#e9e5da' : activeColor.value} layers={n===0?configuredLayers:null} /></button>)}</div>
      </div>
      <div className="product-buy">
        <p className="eyebrow">{product.category} / Made to order</p>
        <h1>{product.name}</h1>
        <p className="product-price">{formatTHB(price)}</p>
        <p className="product-short">{product.short}</p>
        {!hasPartColorOptions&&<><div className="option-head"><b>Colour</b><span>{color.name}</span></div><div className="large-swatches">{product.colors.map(c => <button key={c.name} onClick={() => setColor(c)} className={c.name === color.name ? 'active' : ''} style={{ background: c.value }} aria-label={c.name} />)}</div></>}
        {(product.options || []).map(option => <ConfigOptionControl key={option.key} option={option} value={selections[option.key]} onChange={value => setSelections(current => ({ ...current, [option.key]: value }))} />)}
        <div className="buy-row"><div className="quantity"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button><span>{qty}</span><button onClick={() => setQty(qty + 1)} aria-label="Increase quantity">+</button></div><button className="add-button" disabled={preview} onClick={() => {if(!preview)add(product, activeColor.name, qty, selections)}}>{preview?'Preview only':'Add to bag'} <span>↗</span></button></div>
        <p className="delivery-dot">● {product.leadTime} · Free shipping across Thailand</p>
        <p className="product-sku">SKU {product.sku || `LNO-${product.id.toUpperCase()}`}</p>
        {detailSections.map((section,index)=><details key={section.title} open={index===0}><summary>{section.title}<span>+</span></summary><div>{section.content}</div></details>)}
      </div>
    </section>
    {experience?.modular && <section className="modular-system"><div><p className="eyebrow">Modular system / Pivot</p><h2>One system.<br /><em>Many possibilities.</em></h2><p>Build the object from its essential parts, then make it yours. Change the balance without changing the point of view.</p></div><div className="modular-steps">{experience.modular.map((part, i) => <div key={part} className={i === 0 ? 'active' : ''}><span>0{i + 1}</span><b>{part}</b><i /></div>)}</div></section>}
    <section className="product-story"><div><p className="eyebrow">The idea</p><h2>{experience?.concept || 'Designed around'}<br /><em>a softer room.</em></h2><p>{product.description}</p><p className="designer-credit">Designed by {experience?.designer || 'Likenoother Studio'} · Made in Bangkok</p></div><div className="story-art"><ProductVisual shape={product.shape} color={activeColor.value} /></div></section>
    <section className="maker-strip"><span>01 / DIGITAL FORM</span><span>02 / PRINTED TO ORDER</span><span>03 / FINISHED BY HAND</span><b>13°45′N / 100°30′E</b></section>
    <section className="section"><div className="section-head"><h2>You may also<br /><em>live with.</em></h2><Link href="/shop">View all ↗</Link></div><div className="product-grid related-grid">{related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div></section>
  </main>;
}

function ConfigOptionControl({option,value,onChange}:{option:ConfigOption;value?:string;onChange:(value:string)=>void}){return <fieldset className="config-option"><legend>{option.label}</legend><div className={`config-choices${option.kind==='color'?' config-color-choices':''}`}>{option.choices.map(choice => <button type="button" key={choice.value} className={value === choice.value ? 'active' : ''} onClick={() => onChange(choice.value)}>{option.kind==='color'&&<i style={{background:choice.colorValue||(/^(#[0-9a-f]{6})$/i.test(choice.value)?choice.value:'#c8c4bc')}}/>}{choice.name}{choice.surcharge ? ` +${formatTHB(choice.surcharge)}` : ''}</button>)}</div></fieldset>}
function GalleryVisual({item,product,color,layers,preview=false}:{item:ProductMedia|null;product:Product;color:string;layers:ReturnType<typeof getConfiguredLayers>;preview?:boolean}){if(layers?.length)return <div className="configured-layer-stage" aria-label={`${product.name} in the selected configuration`}>{layers.map(layer=><Image key={layer.id} className="configured-layer" src={layer.url} alt={layer.alt} unoptimized={preview} fill sizes="(max-width: 700px) 100vw, 62vw"/>)}</div>;return item?<Image className="uploaded-product-photo" src={item.url} alt={item.alt} unoptimized={preview} fill sizes="(max-width: 700px) 100vw, 62vw"/>:<ProductVisual shape={product.shape} color={color} label={`${product.name} product view`}/>}
