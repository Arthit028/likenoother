import { getServerSupabase } from '@/lib/supabase/server';

export class AdminAuthError extends Error {
  constructor(message:string, public status:number){super(message)}
}

export async function requireAdmin(){
  const db=await getServerSupabase();
  if(!db)throw new AdminAuthError('Supabase is not configured.',503);
  const{data:{user},error}=await db.auth.getUser();
  if(error||!user)throw new AdminAuthError('Sign in is required.',401);
  const{data:profile}=await db.from('profiles').select('role,email,full_name').eq('id',user.id).single();
  if(profile?.role!=='admin')throw new AdminAuthError('Admin access is required.',403);
  return{db,user,profile};
}

export async function getAdminSession(){
  const db=await getServerSupabase();
  if(!db)return{configured:false as const,db:null,user:null,profile:null};
  const{data:{user}}=await db.auth.getUser();
  if(!user)return{configured:true as const,db,user:null,profile:null};
  const{data:profile}=await db.from('profiles').select('role,email,full_name').eq('id',user.id).single();
  return{configured:true as const,db,user,profile};
}

export function adminErrorResponse(error:unknown){
  const status=error instanceof AdminAuthError?error.status:400;
  const message=error&&typeof error==='object'&&'message' in error&&typeof error.message==='string'?error.message:'The request could not be completed.';
  return Response.json({error:message},{status});
}
