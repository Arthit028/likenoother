'use client';
/* eslint-disable @next/next/no-img-element */
import { useState, type Dispatch, type SetStateAction } from 'react';
import type { ProductInput, ProductMediaInput } from '@/lib/admin/product-schema';
import { orderVariantMedia } from '@/lib/admin/variant-media';

export type EditorMedia = ProductMediaInput & {previewUrl?:string};
type Props = {
  variantId?:string; media:EditorMedia[]; variants:ProductInput['variants'];
  setMedia:Dispatch<SetStateAction<EditorMedia[]>>;
  upload:(files:FileList|null,variantId?:string)=>Promise<void>;
  remove:(index:number)=>void; disabled:boolean;
};

export function VariantPhotos({variantId,media,variants,setMedia,upload,remove,disabled}:Props){
  const [dragged,setDragged]=useState<number|null>(null);
  const [dropActive,setDropActive]=useState(false);
  const group=media.map((item,index)=>({item,index})).filter(({item})=>item.variantId===variantId&&item.role!=='idea');
  const name=variants.find(v=>v.id===variantId)?.colorName||'Shared';
  function move(from:number,to:number){
    setMedia(current=>{
      const indices=current.flatMap((item,index)=>item.variantId===variantId?[index]:[]);
      const source=indices.indexOf(from),target=indices.indexOf(to);
      if(source<0||target<0)return current;
      const ordered=indices.map(index=>current[index]);
      ordered.splice(target,0,ordered.splice(source,1)[0]);
      const copy=[...current];indices.forEach((index,i)=>{copy[index]=ordered[i]});
      return orderVariantMedia(copy);
    });
  }
  return <div className="variant-photos">
    <label className={`media-upload${dropActive?' media-upload-dragging':''}`} onDragEnter={event=>{event.preventDefault();if(!disabled)setDropActive(true)}} onDragOver={event=>{event.preventDefault();if(!disabled)setDropActive(true)}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setDropActive(false)}} onDrop={event=>{event.preventDefault();setDropActive(false);if(!disabled)void upload(event.dataTransfer.files,variantId)}}>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" aria-label={`Add ${name} photos`} disabled={disabled} onChange={event=>{void upload(event.target.files,variantId);event.target.value=''}}/>
      <b>{disabled?'Adding photos…':dropActive?'Drop photos here':`Add ${name} photos +`}</b><small>{dropActive?'Release to upload':`Choose or drag and drop JPG, PNG, WebP or AVIF · 12 MB each`}</small>
    </label>
    {!group.length&&<p className="editor-field-help">No photos here yet.{variantId?' Shared photos will be used until you add colour photos.':''}</p>}
    <div className="media-list">{group.map(({item,index},position)=><div className="media-item" key={item.id||item.storagePath} draggable={!disabled} onDragStart={()=>setDragged(index)} onDragEnd={()=>setDragged(null)} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();if(dragged!==null){move(dragged,index);setDragged(null)}}}>
      <div className="media-thumb">{(item.previewUrl||item.id)&&<img src={item.previewUrl||`/api/media/${item.id}`} alt={item.altText} loading="lazy"/>}</div>
      <label className="admin-field"><span>Photo belongs to</span><select aria-label={`${item.altText} colour`} value={item.variantId||''} onChange={event=>setMedia(current=>orderVariantMedia(current.map((photo,i)=>i===index?{...photo,variantId:event.target.value||undefined}:photo)))}><option value="">Shared — every colour</option>{variants.map(v=><option key={v.id} value={v.id}>{v.colorName}{v.enabled?'':' (disabled)'}</option>)}</select></label>
      {position===0?<b>Hero · first photo</b>:<select aria-label="Photo role" value={item.role==='hero'?'detail':item.role} onChange={event=>setMedia(current=>current.map((photo,i)=>i===index?{...photo,role:event.target.value as ProductMediaInput['role']}:photo))}>{['front','side','detail','lifestyle','packaging'].map(role=><option key={role} value={role}>{role}</option>)}</select>}
      <textarea aria-label="Photo description / alt text" rows={2} value={item.altText} onChange={event=>setMedia(current=>current.map((photo,i)=>i===index?{...photo,altText:event.target.value}:photo))}/>
      <div><button type="button" aria-label="Move photo earlier" disabled={position===0} onClick={()=>move(index,group[position-1].index)}>↑</button><button type="button" aria-label="Move photo later" disabled={position===group.length-1} onClick={()=>move(index,group[position+1].index)}>↓</button><button type="button" onClick={()=>remove(index)}>Delete</button></div>
    </div>)}</div>
  </div>;
}
