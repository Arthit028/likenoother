'use client';

import { useEffect } from 'react';
import { getBrowserSupabase } from '@/lib/supabase/client';

export function AuthHashHandler(){
  useEffect(()=>{
    if(window.location.pathname==='/auth/callback')return;
    if(!window.location.hash.includes('access_token='))return;
    const db=getBrowserSupabase();
    if(!db)return;
    let redirected=false;
    const finish=async(session:{user:{id:string}})=>{
      if(redirected)return;
      redirected=true;
      window.history.replaceState({},document.title,window.location.pathname);
      const{data:profile}=await db.from('profiles').select('role').eq('id',session.user.id).maybeSingle();
      window.location.replace(profile?.role==='admin'?'/admin':'/account');
    };
    const{data:{subscription}}=db.auth.onAuthStateChange((_event,session)=>{if(session)void finish(session)});
    void db.auth.getSession().then(({data})=>{if(data.session)void finish(data.session)});
    return()=>subscription.unsubscribe();
  },[]);
  return null;
}
