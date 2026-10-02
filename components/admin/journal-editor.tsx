/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
'use client';

import Image from 'next/image';
import Link from '@/components/native-link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { JournalInput } from '@/lib/admin/journal-schema';
import type { JournalPhoto, JournalLayoutStyle } from '@/lib/journal-layout';
import { getBrowserSupabase } from '@/lib/supabase/client';
import { optimizeImage } from '@/lib/image-optimization';

const blank:JournalInput={slug:'',title:'',excerpt:'',body:'',body2:'',body3:'',tag:'Studio',color:'#07566d',published:false,featured:false,layoutStyle:'editorial-flow',photos:[]};
const slugify=(value:string)=>value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,160);
const layouts:Array<{value:JournalLayoutStyle;name:string;description:string}>=[
  {value:'editorial-flow',name:'Editorial flow',description:'Large opening image, text and photos in a measured vertical rhythm.'},
  {value:'split-story',name:'Split story',description:'Images and text alternate across two columns on larger screens.'},
  {value:'gallery-led',name:'Gallery led',description:'A strong image grid opens the story before the written sections.'},
];

export function JournalEditor({initial}:{initial?:JournalInput}){
  const router=useRouter();
  const[entry,setEntry]=useState<JournalInput>(initial||blank);
  const[saving,setSaving]=useState(false);
  const[uploadingIndex,setUploadingIndex]=useState<number|null>(null);
  const[deleting,setDeleting]=useState(false);
  const[message,setMessage]=useState('');
  const[draggingIndex,setDraggingIndex]=useState<number|null>(null);
  const[previews,setPreviews]=useState<Record<string,string>>({});
  const set=<K extends keyof JournalInput>(key:K,value:JournalInput[K])=>setEntry(current=>({...current,[key]:value}));

  async function uploadPhoto(index:number,file:File|null){
    const uploadId=entry.id||slugify(entry.slug||entry.title);
    if(!file||uploadingIndex!==null)return;
    if(!uploadId){setMessage('Add a title before uploading photos.');return}
    const db=getBrowserSupabase();
    if(!db){setMessage('Supabase is not configured.');return}
    setUploadingIndex(index);setMessage('');
    try{
      const optimized=await optimizeImage(file,'journal');
      const uploadFile=optimized.file;
      const response=await fetch('/api/admin/media/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({productId:uploadId,fileName:uploadFile.name,contentType:uploadFile.type,size:uploadFile.size,assetType:'journal'})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Could not prepare upload.');
      const{error}=await db.storage.from('product-media').uploadToSignedUrl(result.path,result.token,uploadFile,{contentType:uploadFile.type});
      if(error)throw error;
      const photo:JournalPhoto={storagePath:result.path,alt:entry.photos[index]?.alt||entry.title||`Journal photo ${index+1}`,caption:entry.photos[index]?.caption||''};
      const previousPath=entry.photos[index]?.storagePath;
      const previousPreview=previousPath?previews[previousPath]:undefined;
      if(previousPreview)URL.revokeObjectURL(previousPreview);
      setEntry(current=>{const photos=[...current.photos];if(index<photos.length)photos[index]=photo;else photos.push(photo);return{...current,photos,coverStoragePath:photos[0]?.storagePath}});
      setPreviews(current=>({...current,[result.path]:URL.createObjectURL(uploadFile)}));
      setMessage(`Photo ${index+1} uploaded${optimized.optimized?' · resized/compressed to 2K':''}. Save the draft to keep it.`);
    }catch(error){setMessage(error instanceof Error?error.message:'Photo upload failed.')}finally{setUploadingIndex(null)}
  }

  function updatePhoto(index:number,patch:Partial<JournalPhoto>){setEntry(current=>({...current,photos:current.photos.map((photo,photoIndex)=>photoIndex===index?{...photo,...patch}:photo)}))}
  function removePhoto(index:number){const path=entry.photos[index]?.storagePath;const preview=path?previews[path]:undefined;if(preview)URL.revokeObjectURL(preview);setEntry(current=>{const photos=current.photos.filter((_,photoIndex)=>photoIndex!==index);return{...current,photos,coverStoragePath:photos[0]?.storagePath}});if(path)setPreviews(current=>{const next={...current};delete next[path];return next})}

  async function save(publish=false){
    if(saving)return;
    setSaving(true);setMessage('');
    try{
      let id=entry.id;
      const response=await fetch(id?`/api/admin/journal/${id}`:'/api/admin/journal',{method:id?'PATCH':'POST',headers:{'content-type':'application/json'},body:JSON.stringify(entry)});
      const result=await response.json();
      if(!response.ok||!result.id)throw new Error(result.error||'Could not save the journal entry.');
      id=result.id;
      if(!entry.id){set('id',id);window.history.replaceState(null,'',`/admin/journal/${id}`)}
      if(publish){const published=await fetch(`/api/admin/journal/${id}`,{method:'POST'});if(!published.ok)throw new Error((await published.json()).error||'Could not publish the journal entry.');set('published',true);setMessage('Journal entry published and visible on the storefront.')}else setMessage('Draft saved. It is not visible to customers.');
    }catch(error){setMessage(error instanceof Error?error.message:'The request failed.')}finally{setSaving(false)}
  }

  async function removeEntry(){
    if(!entry.id||deleting||saving||uploadingIndex!==null||!window.confirm('Delete this journal entry? This cannot be undone.'))return;
    setDeleting(true);
    try{const response=await fetch(`/api/admin/journal/${entry.id}`,{method:'DELETE'});if(!response.ok)throw new Error((await response.json()).error||'Could not delete the journal entry.');router.push('/admin/journal');router.refresh()}
    catch(error){setMessage(error instanceof Error?error.message:'The request failed.');setDeleting(false)}
  }

  return <section className="product-editor journal-editor">
    <header className="editor-header"><div><p className="eyebrow">Journal editor</p><h1>{entry.id?'Edit story':'Add a story.'}</h1></div><div className="editor-actions"><Link href="/admin/journal">Back to journal</Link><button type="button" disabled={saving||uploadingIndex!==null||deleting} onClick={()=>save()}>{saving?'Saving…':'Save draft'}</button><button className="admin-publish" type="button" disabled={saving||uploadingIndex!==null||deleting} onClick={()=>save(true)}>{entry.published?'Update published':'Publish'}</button>{entry.id&&<button className="admin-danger" type="button" disabled={saving||uploadingIndex!==null||deleting} onClick={removeEntry}>{deleting?'Deleting…':'Delete journal'}</button>}</div></header>
    {message&&<p className="admin-message" role="status">{message}</p>}
    <div className="editor-grid">
      <div className="editor-main">
        <section className="editor-section"><header><div><p className="editor-kicker">01</p><h2>Story details</h2></div></header><label className="admin-field"><span>Title</span><input required value={entry.title} onChange={event=>{set('title',event.target.value);if(!entry.id)set('slug',slugify(event.target.value))}}/></label><label className="admin-field"><span>Excerpt</span><textarea rows={4} required value={entry.excerpt} onChange={event=>set('excerpt',event.target.value)}/><small>A concise introduction used on journal cards and below the title.</small></label></section>
        <section className="editor-section"><header><div><p className="editor-kicker">02</p><h2>Article content</h2></div><p className="editor-section-note">Body text is optional. Empty sections close up automatically.</p></header><label className="admin-field"><span>Body 1 <em>Optional</em></span><textarea rows={10} value={entry.body} onChange={event=>set('body',event.target.value)}/></label><label className="admin-field"><span>Body 2 <em>Optional</em></span><textarea rows={8} value={entry.body2} onChange={event=>set('body2',event.target.value)}/></label><label className="admin-field"><span>Body 3 <em>Optional</em></span><textarea rows={8} value={entry.body3} onChange={event=>set('body3',event.target.value)}/></label></section>
        <section className="editor-section journal-media-section"><header><div><p className="editor-kicker">03</p><h2>Story photos</h2></div><p className="editor-section-note">Up to eight. Photo 1 is the journal cover.</p></header><div className="journal-photo-grid">{Array.from({length:8},(_,index)=>{const photo=entry.photos[index];const enabled=Boolean(photo)||index===entry.photos.length;const src=photo&&(previews[photo.storagePath]||`/api/admin/journal-media?path=${encodeURIComponent(photo.storagePath)}`);return <article className={`journal-photo-slot${photo?' has-photo':''}${draggingIndex===index?' is-dragging':''}`} key={photo?.storagePath||index} onDragEnter={event=>{event.preventDefault();if(enabled)setDraggingIndex(index)}} onDragOver={event=>{event.preventDefault();if(enabled)setDraggingIndex(index)}} onDragLeave={event=>{if(event.currentTarget===event.target)setDraggingIndex(null)}} onDrop={event=>{event.preventDefault();setDraggingIndex(null);if(enabled)void uploadPhoto(index,event.dataTransfer.files?.[0]||null)}}><div className="journal-photo-preview">{src?<Image src={src} alt="" fill sizes="(max-width: 800px) 100vw, 33vw" unoptimized/>:<span>{String(index+1).padStart(2,'0')}</span>}</div><div className="journal-photo-fields"><b>Photo {index+1}</b>{photo&&<><label className="admin-field"><span>Alternative text</span><input value={photo.alt} onChange={event=>updatePhoto(index,{alt:event.target.value})}/></label><label className="admin-field"><span>Caption <em>Optional</em></span><input value={photo.caption||''} onChange={event=>updatePhoto(index,{caption:event.target.value})}/></label></>}</div><div className="journal-photo-actions"><label className={`media-upload compact${!enabled?' is-disabled':''}`}><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={!enabled||uploadingIndex!==null||!slugify(entry.slug||entry.title)} onChange={event=>{void uploadPhoto(index,event.target.files?.[0]||null);event.target.value=''}}/><b>{uploadingIndex===index?'Uploading…':photo?'Replace':'Add photo +'}</b><small>{enabled?'Drop an image here or choose a file.':'Add the previous photo first.'}</small></label>{photo&&<button type="button" className="journal-photo-remove" onClick={()=>removePhoto(index)}>Remove</button>}</div></article>})}</div></section>
      </div>
      <aside className="editor-side">
        <section className="editor-section"><header><div><p className="editor-kicker">04</p><h2>Layout</h2></div></header><div className="journal-layout-options">{layouts.map(layout=><label className="journal-layout-option" key={layout.value}><input type="radio" name="layout" value={layout.value} checked={entry.layoutStyle===layout.value} onChange={()=>set('layoutStyle',layout.value)}/><span className={`layout-diagram ${layout.value}`} aria-hidden="true"><i/><i/><i/><i/></span><b>{layout.name}</b><small>{layout.description}</small></label>)}</div></section>
        <section className="editor-section"><header><div><p className="editor-kicker">05</p><h2>Publishing</h2></div></header><label className="admin-field"><span>Slug</span><input required value={entry.slug} onChange={event=>set('slug',slugify(event.target.value))}/></label><label className="admin-field"><span>Tag</span><input required value={entry.tag} onChange={event=>set('tag',event.target.value)}/></label><p className="admin-field-note">The first story photo supplies the cover image and card colour.</p><label className="admin-check"><input type="checkbox" checked={Boolean(entry.featured)} onChange={event=>set('featured',event.target.checked)}/><span>Show on main page</span></label><p className="admin-field-note"><b>Status:</b> {entry.published?'Published':'Draft'}</p></section>
      </aside>
    </div>
  </section>
}
