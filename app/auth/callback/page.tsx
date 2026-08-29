'use client';

import {useEffect,useState} from 'react';
import {getBrowserSupabase} from '@/lib/supabase/client';

function safeDestination(value:string|null){return value?.startsWith('/')&&!value.startsWith('//')?value:'/account'}

export default function AuthCallback(){
  const [message,setMessage]=useState('Completing your secure sign-in…');

  useEffect(()=>{
    let active=true;
    async function complete(){
      const db=getBrowserSupabase();
      if(!db){setMessage('Supabase is not configured.');return}
      const url=new URL(window.location.href);
      const next=safeDestination(url.searchParams.get('next'));
      const hash=new URLSearchParams(url.hash.replace(/^#/,''));
      const accessToken=hash.get('access_token');
      const refreshToken=hash.get('refresh_token');
      const code=url.searchParams.get('code');
      let authError:string|undefined;

      if(accessToken&&refreshToken){
        const{error}=await db.auth.setSession({access_token:accessToken,refresh_token:refreshToken});
        authError=error?.message;
      }else if(code){
        const{error}=await db.auth.exchangeCodeForSession(code);
        authError=error?.message;
      }

      if(authError){window.location.replace(`/account?auth_error=${encodeURIComponent(authError)}`);return}
      const{data:{session}}=await db.auth.getSession();
      if(!session){window.location.replace('/account?auth_error=Sign-in%20session%20was%20not%20created');return}
      const{data:profile}=await db.from('profiles').select('role').eq('id',session.user.id).maybeSingle();
      if(!active)return;
      window.history.replaceState({},document.title,'/auth/callback');
      window.location.replace(profile?.role==='admin'&&next==='/account'?'/admin':next);
    }
    void complete().catch(error=>{if(active)setMessage(error instanceof Error?error.message:'Unable to complete sign-in.')});
    return()=>{active=false};
  },[]);

  return <main className="account-page"><section><p className="eyebrow">Your Likenoother</p><h1>Checking your<br/><em>studio access.</em></h1><p>{message}</p></section></main>
}
