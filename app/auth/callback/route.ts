import { NextResponse } from 'next/server';
import { getServerSupabase } from '@/lib/supabase/server';

export async function GET(request:Request){
  const url=new URL(request.url);
  const code=url.searchParams.get('code');
  const next=url.searchParams.get('next');
  const destination=next&&next.startsWith('/')?next:'/account';
  const db=await getServerSupabase();
  if(code&&db){
    const{error}=await db.auth.exchangeCodeForSession(code);
    if(error)return NextResponse.redirect(new URL(`/account?auth_error=${encodeURIComponent(error.message)}`,url.origin));
  }
  return NextResponse.redirect(new URL(destination,url.origin));
}
