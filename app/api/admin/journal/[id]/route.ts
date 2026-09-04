import { revalidatePath } from 'next/cache';
import { requireAdmin, adminErrorResponse } from '@/lib/admin/auth';
import { journalInputSchema } from '@/lib/admin/journal-schema';
import { getAdminJournal, publishAdminJournal, saveAdminJournal } from '@/lib/admin/journal-repository';
import { getServiceSupabase } from '@/lib/supabase/service';

function refresh(slug?:string){revalidatePath('/admin/journal');revalidatePath('/journal');if(slug)revalidatePath(`/journal/${slug}`)}
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db:sessionDb}=await requireAdmin();const db=getServiceSupabase()||sessionDb;const entry=await getAdminJournal(db,id);return entry?Response.json({entry}):Response.json({error:'Journal entry not found.'},{status:404})}catch(error){return adminErrorResponse(error)}}
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db:sessionDb}=await requireAdmin();const db=getServiceSupabase()||sessionDb;const current=await getAdminJournal(db,id);if(!current)return Response.json({error:'Journal entry not found.'},{status:404});const body=await request.json() as Record<string,unknown>;const input=journalInputSchema.parse({...body,id,published:current.published});await saveAdminJournal(db,input);refresh(input.slug);return Response.json({id})}catch(error){return adminErrorResponse(error)}}
export async function POST(_:Request,{params}:{params:Promise<{id:string}>}){try{const{id}=await params;const{db:sessionDb}=await requireAdmin();const db=getServiceSupabase()||sessionDb;const entry=await getAdminJournal(db,id);if(!entry)return Response.json({error:'Journal entry not found.'},{status:404});await publishAdminJournal(db,id);refresh(entry.slug);return Response.json({id,published:true})}catch(error){return adminErrorResponse(error)}}
