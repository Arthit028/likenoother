'use client';

import {useEffect,useState} from 'react';

const storageKey='likenoother-cookie-preference';

export function CookieNotice(){
  const[choice,setChoice]=useState<string|null>('loading');
  useEffect(()=>{const timer=window.setTimeout(()=>setChoice(localStorage.getItem(storageKey)),0);return()=>window.clearTimeout(timer)},[]);
  function choose(value:'essential'|'analytics'){
    localStorage.setItem(storageKey,value);
    setChoice(value);
  }
  if(choice)return null;
  return <details className="cookie-note" open><summary>Privacy</summary><div><p>We use essential storage for your bag and optional analytics only with your consent.</p><button type="button" onClick={()=>choose('essential')}>Essential only</button><button type="button" onClick={()=>choose('analytics')}>Allow analytics</button></div></details>
}
