import { revalidatePath } from 'next/cache';
import { requireAdmin, adminErrorResponse } from '@/lib/admin/auth';
import { journalInputSchema } from '@/lib/admin/journal-schema';
import { listAdminJournal, saveAdminJournal } from '@/lib/admin/journal-repository';
import { getServiceSupabase } from '@/lib/supabase/service';

export async function GET(){try{const{db:sessionDb}=await requireAdmin();const db=getServiceSupabase()||sessionDb;return Response.json({entries:await listAdminJournal(db)})}catch(error){return adminErrorResponse(error)}}
export async function POST(request:Request){try{const{db:sessionDb}=await requireAdmin();const db=getServiceSupabase()||sessionDb;const body=await request.json() as Record<string,unknown>;const input=journalInputSchema.parse({...body,published:false});const id=await saveAdminJournal(db,input);revalidatePath('/admin/journal');return Response.json({id},{status:201})}catch(error){return adminErrorResponse(error)}}
