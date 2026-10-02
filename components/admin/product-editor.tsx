'use client';
import Link from '@/components/native-link';
import { useRef, useState } from 'react';
import { getBrowserSupabase } from '@/lib/supabase/client';
import { getPublishIssues, type ProductConfigLayerInput, type ProductInput } from '@/lib/admin/product-schema';
import { publishSavedProduct, saveProductDraft } from '@/lib/admin/product-client';

import { withVariantIds, orderVariantMedia } from '@/lib/admin/variant-media';
import { optimizeImage } from '@/lib/image-optimization';
import { VariantPhotos, type EditorMedia } from './variant-photos';

type EditorConfigLayer=ProductConfigLayerInput&{previewUrl?:string};
type ApiResult={error?:string;id?:string;path?:string;token?:string;product?:ProductInput};
const blank:ProductInput={name:'',slug:'',category:'Lighting',shortDescription:'',description:'',basePrice:0,leadTime:'Ships in 10–14 days',dimensions:'',material:'',specifications:[],careInstructions:'',warranty:'',shippingInfo:'Free shipping across Thailand.',designer:'Likenoother Studio',storyConcept:'',process:['Digital form','Printed to order','Finished by hand','Tested in Bangkok'],modularParts:[],options:[],configLayers:[],variants:[{sku:'',colorName:'Chalk',colorValue:'#E9E5DA',size:'Standard',price:0,enabled:true}],media:[],status:'draft',featured:false,isNew:false,seoTitle:'',seoDescription:''};
const slugify=(value:string)=>value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,160);
const lines=(value:string)=>value.split('\n').map(item=>item.trim()).filter(Boolean);

export function ProductEditor({initial,published=false,firstVariantId}:{initial?:ProductInput;published?:boolean;firstVariantId?:string}){
  const[product,setProduct]=useState<ProductInput>(()=>withVariantIds(initial||{...blank,variants:blank.variants.map(variant=>({...variant,id:firstVariantId}))}));const[media,setMedia]=useState<EditorMedia[]>(initial?.media||[]);const[configLayers,setConfigLayers]=useState<EditorConfigLayer[]>(initial?.configLayers||[]);const[layerOptionKey,setLayerOptionKey]=useState(initial?.options?.[0]?.key||'');const[layerChoiceValue,setLayerChoiceValue]=useState(initial?.options?.[0]?.choices?.[0]?.value||'');const[saving,setSaving]=useState(false);const[uploading,setUploading]=useState(false);const[message,setMessage]=useState(published?'Product published. It is now visible in the storefront':'');
  const[hasError,setHasError]=useState(false);const[saved,setSaved]=useState(false);const[layerDragging,setLayerDragging]=useState(false);const[ideaDragging,setIdeaDragging]=useState(false);const actionInFlight=useRef(false);const messageRef=useRef<HTMLDivElement>(null);
  const publishIssues=getPublishIssues({...product,media});
  const set=<K extends keyof ProductInput>(key:K,value:ProductInput[K])=>setProduct(current=>({...current,[key]:value}));
  async function persistDraft(){
    const draft=await saveProductDraft({...product,media:orderVariantMedia(media),configLayers});
    setProduct(draft);setMedia(draft.media);setConfigLayers(draft.configLayers);setSaved(true);
    window.history.replaceState(null,'',`/admin/products/${draft.id}`);
    return draft;
  }
  async function runAction(action:()=>Promise<void>){
    if(actionInFlight.current||uploading)return;
    actionInFlight.current=true;setSaving(true);setMessage('');setHasError(false);setSaved(false);
    try{await action()}catch(error){setHasError(true);setMessage(error instanceof Error?error.message:'The request failed. Please try again.')}finally{actionInFlight.current=false;setSaving(false);requestAnimationFrame(()=>messageRef.current?.focus())}
  }
  async function save(event:React.FormEvent){
    event.preventDefault();
    await runAction(async()=>{await persistDraft();setMessage('Draft saved. Find it anytime under Products → Drafts. It is not visible to customers.');});
  }
  async function preview(){
    await runAction(async()=>{const draft=product.status==='published'?product:await persistDraft();window.location.assign(`/admin/products/${draft.id}/preview`);});
  }
  async function upload(files:FileList|null,variantId?:string,role:ProductInput['media'][number]['role']='detail'){
    if(!files?.length||uploading)return;
    const productId=product.id||slugify(product.slug);
    if(!productId){setMessage('Add a product name and slug before uploading images.');return}
    if(media.length+files.length>40){setMessage('A product can have up to 40 photos.');return}
    const db=getBrowserSupabase();if(!db){setMessage('Supabase is not configured.');return}
    setUploading(true);setMessage('');setHasError(false);
    let added=0;let optimizedCount=0;
    try{
      for(const file of Array.from(files)){
        const optimized=await optimizeImage(file,'product');
        const uploadFile=optimized.file;
        if(optimized.optimized)optimizedCount++;
        const signed=await fetch('/api/admin/media/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({productId,fileName:uploadFile.name,contentType:uploadFile.type,size:uploadFile.size,assetType:role==='idea'?'idea':'gallery'})});
        const result=await signed.json() as ApiResult;
        if(!signed.ok||!result.path||!result.token)throw new Error(result.error||`Could not upload ${file.name}.`);
        const{error}=await db.storage.from('product-media').uploadToSignedUrl(result.path,result.token,uploadFile,{contentType:uploadFile.type});if(error)throw error;
        const name=product.variants.find(v=>v.id===variantId)?.colorName;
        const item:EditorMedia={variantId,storagePath:result.path,altText:`${product.name||'Product'}${name?' — '+name:''} — ${file.name.replace(/\.[^.]+$/,'')}`.slice(0,240),position:0,role,previewUrl:URL.createObjectURL(uploadFile)};
        setMedia(current=>orderVariantMedia(role==='idea'?[...current.filter(existing=>existing.role!=='idea'),item]:[...current,item]));added++;
      }
      setMessage(`${added} photo(s) added${optimizedCount?` · ${optimizedCount} resized/compressed to 2K`:''}. Save to keep your changes.`);
    }catch(error){setHasError(true);setMessage(`${error instanceof Error?error.message:'Upload failed.'} ${added?added+' photo(s) were added; save them before retrying.':''}`)}
    finally{setUploading(false)}
  }
  async function uploadConfigLayer(files:FileList|null){
    if(!files?.length)return;
    const option=product.options.find(item=>item.key===layerOptionKey);const choice=option?.choices.find(item=>item.value===layerChoiceValue);const productId=product.id||slugify(product.slug);
    if(!productId){setMessage('Add a product name and slug before uploading layers.');return}if(!option||!choice){setMessage('Choose a layer option and color first.');return}
    if(configLayers.some(layer=>layer.optionKey===option.key&&layer.choiceValue===choice.value)){setMessage('A layer already exists for this option and color. Delete it before uploading a replacement.');return}
    const file=files[0];if(!['image/png','image/webp'].includes(file.type)){setMessage('Layers must be transparent PNG or WebP files.');return}
    setUploading(true);setLayerDragging(false);setMessage('');
    let previewUrl='';
    try{
      const optimized=await optimizeImage(file,'config-layer');
      const uploadFile=optimized.file;
      const dimensions={width:optimized.width,height:optimized.height};
      if(dimensions.width!==dimensions.height)throw new Error('Layer images must use a square canvas. No auto-cropping is applied.');
      previewUrl=URL.createObjectURL(uploadFile);
      const db=getBrowserSupabase();if(!db)throw new Error('Supabase is not configured.');
      const signed=await fetch('/api/admin/media/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({productId,fileName:uploadFile.name,contentType:uploadFile.type,size:uploadFile.size,assetType:'config-layer',optionKey:option.key,choiceValue:choice.value})});const result=await signed.json() as ApiResult;if(!signed.ok||!result.path||!result.token)throw new Error(result.error||`Could not upload ${file.name}.`);
      const{error}=await db.storage.from('product-media').uploadToSignedUrl(result.path,result.token,uploadFile,{contentType:uploadFile.type});if(error)throw error;
      const layer:EditorConfigLayer={storagePath:result.path,altText:`${product.name||'Product'} ${option.label} ${choice.name} layer`,optionKey:option.key,choiceValue:choice.value,layerOrder:product.options.findIndex(item=>item.key===option.key),canvasWidth:dimensions.width,canvasHeight:dimensions.height,previewUrl};
      setConfigLayers(current=>[...current,layer]);setMessage(`Layer added for ${option.label}: ${choice.name}${optimized.optimized?' · resized/compressed to 1600px':''}. Save the product to keep it.`);
    }catch(error){if(previewUrl)URL.revokeObjectURL(previewUrl);setMessage(error instanceof Error?error.message:'Layer could not be uploaded.')}finally{setUploading(false)}
  }
  async function removeConfigLayer(index:number){const layer=configLayers[index];if(layer.id&&!window.confirm('Remove this preview layer permanently?'))return;if(layer.id){const response=await fetch(`/api/admin/config-media/${layer.id}`,{method:'DELETE'});if(!response.ok){const data=await response.json() as ApiResult;setMessage(data.error||'Layer could not be removed.');return}}if(layer.previewUrl)URL.revokeObjectURL(layer.previewUrl);setConfigLayers(current=>current.filter((_,i)=>i!==index))}
  function removeMedia(index:number){
    const item=media[index];if(!window.confirm('Remove this photo from the product when you save?'))return;
    if(item.previewUrl)URL.revokeObjectURL(item.previewUrl);
    setMedia(current=>orderVariantMedia(current.filter((_,i)=>i!==index)));
  }
  const ideaMedia=media.find(item=>item.role==='idea');
  function removeVariant(index:number){
    const variant=product.variants[index];
    if(!window.confirm('Remove this colour? Its photos will move to Shared photos. Changes apply when you save.'))return;
    set('variants',product.variants.filter((_,i)=>i!==index));
    setMedia(current=>orderVariantMedia(current.map(item=>item.variantId===variant.id?{...item,variantId:undefined}:item)));
  }
  function moveVariant(index:number,direction:-1|1){
    const nextIndex=index+direction;
    if(nextIndex<0||nextIndex>=product.variants.length)return;
    const variants=[...product.variants];
    [variants[index],variants[nextIndex]]=[variants[nextIndex],variants[index]];
    set('variants',variants);
  }
  async function publish(published:boolean){
    await runAction(async()=>{
      if(published&&publishIssues.length)throw new Error(publishIssues.join(' '));
      const draft=published?await persistDraft():product;
      if(!draft.id)throw new Error('Save this product first.');
      await publishSavedProduct(draft.id,published);
      setProduct(current=>({...current,status:published?'published':'draft'}));setSaved(!published);
      setMessage(published?'Product published. It is now visible in the storefront.':'Product unpublished. Find it under Products → Drafts.');
    });
  }
  async function duplicate(){if(!product.id)return;setSaving(true);try{const response=await fetch(`/api/admin/products/${product.id}/duplicate`,{method:'POST'});const data=await response.json() as ApiResult;if(!response.ok||!data.id)throw new Error(data.error||'Product could not be duplicated.');window.location.assign(`/admin/products/${data.id}`)}catch(error){setMessage(error instanceof Error?error.message:'Product could not be duplicated.')}finally{setSaving(false)}}
  async function archive(){if(!product.id||!window.confirm('Archive this product? It will disappear from the storefront.'))return;const response=await fetch(`/api/admin/products/${product.id}`,{method:'DELETE'});if(response.ok)window.location.assign('/admin/products');else setMessage('Product could not be archived.')}
  return <form className="product-editor" onSubmit={save} onKeyDown={event=>{if(event.key===' ')event.stopPropagation()}} noValidate>
    <header className="editor-header"><div><p className="eyebrow">{product.id?'Edit product':'New product'}</p><h1>{product.name||'Untitled object'}</h1><span className={`admin-status status-${product.status}`}>{product.status}</span></div>
      <div className="editor-actions"><Link href="/admin/products?status=draft">Back to drafts</Link>
        <button type="button" onClick={preview} disabled={saving||uploading}>{product.status==='published'?'Preview saved product':'Save & preview'}</button>
        <button type="submit" disabled={saving||uploading}>{saving?'Working…':'Save draft'}</button>
        {product.status!=='published'?<button type="button" className="admin-publish" onClick={()=>publish(true)} disabled={saving||uploading}>{product.id?'Publish':'Save & publish'}</button>:<button type="button" onClick={()=>publish(false)} disabled={saving||uploading}>Unpublish</button>}
      </div>
    </header>
    {message&&<div ref={messageRef} tabIndex={-1} className={`admin-message${hasError?' admin-message-error':''}`} role={hasError?'alert':'status'}><p>{message}</p>{saved&&product.id&&<div className="admin-message-links"><Link href="/admin/products?status=draft">View saved drafts →</Link><Link href={`/admin/products/${product.id}/preview`}>Preview saved draft →</Link></div>}{product.status==='published'&&<Link href={`/products/${product.slug}`}>View live product →</Link>}</div>}
    <div className="editor-save-note"><p>Save draft keeps this product private. Save & preview shows your latest saved changes.</p><p>Draft requirements: name, valid slug, short description (8–240 characters), full description (20+ characters), and one variant with a SKU.</p>{product.status==='published'&&<p>Save draft removes this product from the storefront until you publish it again. Preview shows the currently saved product.</p>}{publishIssues.length>0&&<p>Before publishing: {publishIssues.join(' ')}</p>}</div>
    <fieldset className="editor-fields" disabled={saving||uploading}><div className="editor-grid"><div className="editor-main">
      <EditorSection title="Product identity"><div className="field-grid"><Field label="Name"><input required value={product.name} onChange={e=>{const name=e.target.value;setProduct(current=>({...current,name,slug:current.id?current.slug:slugify(name)}))}}/></Field><Field label="Slug"><input required value={product.slug} onChange={e=>set('slug',slugify(e.target.value))}/></Field><Field label="Category"><select value={product.category} onChange={e=>set('category',e.target.value as ProductInput['category'])}><option>Lighting</option><option>Objects</option></select></Field><Field label="Base price (THB)"><input required type="number" min="0" step="1" value={product.basePrice} onChange={e=>set('basePrice',Number(e.target.value))}/></Field><Field label="Lead time"><input required value={product.leadTime} onChange={e=>set('leadTime',e.target.value)}/></Field><Field label="Designer"><input value={product.designer} onChange={e=>set('designer',e.target.value)}/></Field></div></EditorSection>
      <EditorSection title="Story and description"><Field label="Story headline (The idea)"><input value={product.storyConcept} onChange={e=>set('storyConcept',e.target.value)}/></Field><Field label="Short description"><textarea required rows={2} maxLength={240} aria-describedby="short-description-help" value={product.shortDescription} onChange={e=>set('shortDescription',e.target.value)}/><small className="admin-field-note" id="short-description-help">Required: 8–240 characters. Example: “A sculptural table lamp with an adjustable arm.” <b>{product.shortDescription.trim().length}/240</b></small></Field><Field label="Full description"><textarea required rows={6} aria-describedby="full-description-help" value={product.description} onChange={e=>set('description',e.target.value)}/><small className="admin-field-note" id="full-description-help">Required: at least 20 characters. Add the product story, use, or materials.</small></Field><label className={`media-upload${ideaDragging?' media-upload-dragging':''}`} onDragEnter={event=>{event.preventDefault();if(!uploading)setIdeaDragging(true)}} onDragOver={event=>{event.preventDefault();if(!uploading)setIdeaDragging(true)}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setIdeaDragging(false)}} onDrop={event=>{event.preventDefault();setIdeaDragging(false);if(!uploading)void upload(event.dataTransfer.files,undefined,'idea')}}><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label="Add idea image" disabled={uploading} onChange={event=>{void upload(event.target.files,undefined,'idea');event.target.value=''}}/><b>{uploading?'Adding image…':ideaDragging?'Drop idea image here':'Add idea image +'}</b><small>Optional JPG, PNG, WebP or AVIF · one image · optimized to 2K</small></label>{ideaMedia&&<div className="idea-media-preview"><img loading="lazy" decoding="async" src={ideaMedia.previewUrl||(ideaMedia.id?`/api/media/${ideaMedia.id}`:'')} alt={ideaMedia.altText}/><button type="button" onClick={()=>removeMedia(media.indexOf(ideaMedia))}>Remove idea image</button></div>}</EditorSection>
      <EditorSection title="Product details"><div className="field-grid"><Field label="Dimensions"><input value={product.dimensions} onChange={e=>set('dimensions',e.target.value)}/></Field><Field label="Material"><input value={product.material} onChange={e=>set('material',e.target.value)}/></Field></div><Field label="Technical specifications — one line each"><textarea rows={5} value={product.specifications.join('\n')} onChange={e=>set('specifications',lines(e.target.value))}/></Field><div className="field-grid"><Field label="Care"><textarea rows={4} value={product.careInstructions} onChange={e=>set('careInstructions',e.target.value)}/></Field><Field label="Warranty"><textarea rows={4} value={product.warranty} onChange={e=>set('warranty',e.target.value)}/></Field></div><Field label="Shipping information"><textarea rows={3} value={product.shippingInfo} onChange={e=>set('shippingInfo',e.target.value)}/></Field></EditorSection>
      <EditorSection title="Colours and photos" action={<button type="button" onClick={()=>set('variants',[...product.variants,{id:crypto.randomUUID(),sku:'',colorName:'New colour',colorValue:'#C8C4BC',size:'Standard',price:product.basePrice,enabled:true}])}>Add colour +</button>}>
        <p className="editor-field-help">Each colour has its own SKU, price and photos. First photo = hero. Availability is made to order; disable a colour to stop selling it.</p>
        {product.variants.map((variant,index)=><section className="variant-editor" key={variant.id}>
          <h3><i style={{background:variant.colorValue}}/><span>{variant.colorName||'Unnamed colour'}</span><span className="variant-order-controls" aria-label={`Reorder ${variant.colorName||'colour'}`}><button type="button" aria-label="Move colour up" onClick={()=>moveVariant(index,-1)} disabled={index===0}>↑</button><button type="button" aria-label="Move colour down" onClick={()=>moveVariant(index,1)} disabled={index===product.variants.length-1}>↓</button></span></h3>
          <div className="field-grid">
            <Field label="Colour name"><input required value={variant.colorName} onChange={e=>set('variants',product.variants.map((v,i)=>i===index?{...v,colorName:e.target.value}:v))}/></Field>
            <Field label="Colour swatch"><input type="color" value={variant.colorValue} onChange={e=>set('variants',product.variants.map((v,i)=>i===index?{...v,colorValue:e.target.value.toUpperCase()}:v))}/></Field>
            <Field label="SKU"><input required value={variant.sku} onChange={e=>set('variants',product.variants.map((v,i)=>i===index?{...v,sku:e.target.value}:v))}/></Field>
            <Field label="Price (THB)"><input type="number" min="0" step="1" value={variant.price} onChange={e=>set('variants',product.variants.map((v,i)=>i===index?{...v,price:Number(e.target.value)}:v))}/></Field>
          </div>
          <details><summary>Size / existing variant details</summary><Field label="Size"><input value={variant.size} onChange={e=>set('variants',product.variants.map((v,i)=>i===index?{...v,size:e.target.value}:v))}/></Field></details>
          <label className="variant-enabled"><input type="checkbox" checked={variant.enabled} onChange={e=>set('variants',product.variants.map((v,i)=>i===index?{...v,enabled:e.target.checked}:v))}/> Available to order</label>
          <VariantPhotos variantId={variant.id} media={media} variants={product.variants} setMedia={setMedia} upload={upload} remove={removeMedia} disabled={uploading}/>
          <button type="button" disabled={product.variants.length===1} onClick={()=>removeVariant(index)}>Remove colour</button>
        </section>)}
      </EditorSection>
      <details className="editor-advanced"><summary>Advanced customisation (optional)</summary>
      <EditorSection title="Customisation options" action={<button type="button" onClick={()=>set('options',[...product.options,{key:`option-${product.options.length+1}`,label:'New option',kind:'select',choices:[{name:'Standard',value:'standard'}]}])}>Add option +</button>}>{product.options.length===0?<p className="editor-empty">Optional. Add controls such as configuration, cord or finish. Set an option to Color when it controls a physical part.</p>:product.options.map((option,optionIndex)=><div className="option-editor" key={`${option.key}-${optionIndex}`}><div className="field-grid"><Field label="Option label"><input value={option.label} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,label:e.target.value}:o))}/></Field><Field label="Option key"><input value={option.key} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,key:slugify(e.target.value)}:o))}/></Field><Field label="Control type"><select value={option.kind||'select'} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,kind:e.target.value as 'select'|'color'}:o))}><option value="select">Choice buttons</option><option value="color">Color selector</option></select></Field></div>{option.choices.map((choice,choiceIndex)=><div className="choice-row" key={choiceIndex}><input aria-label="Choice name" value={choice.name} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,choices:o.choices.map((c,n)=>n===choiceIndex?{...c,name:e.target.value}:c)}:o))}/><input aria-label="Choice value" value={choice.value} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,choices:o.choices.map((c,n)=>n===choiceIndex?{...c,value:slugify(e.target.value)}:c)}:o))}/>{option.kind==='color'&&<input aria-label="Choice color" type="color" value={choice.colorValue||'#C8C4BC'} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,choices:o.choices.map((c,n)=>n===choiceIndex?{...c,colorValue:e.target.value.toUpperCase()}:c)}:o))}/>}<input aria-label="Surcharge" type="number" min="0" placeholder="Surcharge" value={choice.surcharge||0} onChange={e=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,choices:o.choices.map((c,n)=>n===choiceIndex?{...c,surcharge:Number(e.target.value)||undefined}:c)}:o))}/><button type="button" disabled={option.choices.length===1} onClick={()=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,choices:o.choices.filter((_,n)=>n!==choiceIndex)}:o))}>×</button></div>)}<div className="option-actions"><button type="button" onClick={()=>set('options',product.options.map((o,i)=>i===optionIndex?{...o,choices:[...o.choices,{name:'New choice',value:`choice-${o.choices.length+1}`,...(option.kind==='color'?{colorValue:'#C8C4BC'}:{})}]}:o))}>Add choice +</button><button type="button" onClick={()=>set('options',product.options.filter((_,i)=>i!==optionIndex))}>Remove option</button></div></div>)}</EditorSection>
      </details>
      <EditorSection title="SEO"><Field label="SEO title"><input maxLength={160} value={product.seoTitle} onChange={e=>set('seoTitle',e.target.value)}/></Field><Field label="SEO description"><textarea rows={3} maxLength={320} value={product.seoDescription} onChange={e=>set('seoDescription',e.target.value)}/></Field></EditorSection>
    </div><aside className="editor-side"><EditorSection title="Shared photos"><p className="editor-field-help">Shown with every colour. Move existing photos to their colour using the selector below. Use shared photos for dimensions, packaging and general details.</p><VariantPhotos media={media} variants={product.variants} setMedia={setMedia} upload={upload} remove={removeMedia} disabled={uploading}/></EditorSection><details className="editor-advanced"><summary>Advanced preview layers</summary><EditorSection title="Combination preview layers"><p className="editor-field-help">Upload transparent PNG or WebP layers on one square canvas (for example 1600 × 1600). Layers must already be aligned; the system will not auto-crop or reposition them.</p>{product.options.length===0?<p className="editor-empty">Add options first, then mark part colors as Color selectors.</p>:<><div className="field-grid"><Field label="Part option"><select value={layerOptionKey} onChange={e=>{const key=e.target.value;setLayerOptionKey(key);setLayerChoiceValue(product.options.find(option=>option.key===key)?.choices[0]?.value||'')}}>{product.options.map(option=><option key={option.key} value={option.key}>{option.label}</option>)}</select></Field><Field label="Part color"><select value={layerChoiceValue} onChange={e=>setLayerChoiceValue(e.target.value)}>{(product.options.find(option=>option.key===layerOptionKey)?.choices||[]).map(choice=><option key={choice.value} value={choice.value}>{choice.name}</option>)}</select></Field></div><label className={`media-upload${layerDragging?' media-upload-dragging':''}`} onDragOver={event=>{event.preventDefault();if(!uploading)setLayerDragging(true)}} onDragLeave={()=>setLayerDragging(false)} onDrop={event=>{event.preventDefault();if(!uploading)uploadConfigLayer(event.dataTransfer.files)}}><input type="file" accept="image/png,image/webp" onChange={e=>uploadConfigLayer(e.target.files)} disabled={uploading}/><b>{uploading?'Adding layer…':layerDragging?'Drop layer here':'Add layer +'}</b><small>One layer per part color · transparent PNG/WebP · square canvas · optimized to 1600px</small></label><LayerPreview layers={configLayers}/><div className="config-layer-list">{configLayers.map((layer,index)=>{const option=product.options.find(item=>item.key===layer.optionKey);const choice=option?.choices.find(item=>item.value===layer.choiceValue);return <div className="config-layer-row" key={layer.id||`${layer.optionKey}-${layer.choiceValue}`}><div className="config-layer-thumb"><img loading="lazy" decoding="async" src={layer.previewUrl|| (layer.id?`/api/config-media/${layer.id}`:'')} alt="" /></div><div><b>{option?.label||layer.optionKey} · {choice?.name||layer.choiceValue}</b><small>{layer.canvasWidth} × {layer.canvasHeight}px · layer {layer.layerOrder+1}</small></div><button type="button" onClick={()=>removeConfigLayer(index)}>Delete</button></div>})}</div></>}</EditorSection></details><EditorSection title="Visibility"><label className="toggle-row"><input type="checkbox" checked={product.featured} onChange={e=>set('featured',e.target.checked)}/> Feature on homepage</label><label className="toggle-row"><input type="checkbox" checked={product.isNew} onChange={e=>set('isNew',e.target.checked)}/> Mark as new</label></EditorSection>{product.id&&<EditorSection title="More actions"><button className="wide-action" type="button" disabled={saving||uploading} onClick={duplicate}>Duplicate product</button><button className="wide-action danger" type="button" disabled={saving||uploading} onClick={archive}>Archive product</button></EditorSection>}</aside></div></fieldset>
  </form>
}

function EditorSection({title,action,children}:{title:string;action?:React.ReactNode;children:React.ReactNode}){return <section className="editor-section"><header><h2>{title}</h2>{action}</header>{children}</section>}
function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="admin-field"><span>{label}</span>{children}</label>}
function LayerPreview({layers}:{layers:EditorConfigLayer[]}){if(!layers.length)return <p className="editor-empty">No layers uploaded yet. The storefront will keep using the complete hero photo.</p>;return <div className="config-layer-preview" aria-label="Layer composite preview">{[...layers].sort((a,b)=>a.layerOrder-b.layerOrder).map(layer=><img loading="lazy" decoding="async" key={layer.id||`${layer.optionKey}-${layer.choiceValue}`} src={layer.previewUrl||(layer.id?`/api/config-media/${layer.id}`:'')} alt="" />)}</div>}
