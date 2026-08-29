import { AdminSetup } from '@/components/admin/admin-setup';
import { TeamManager } from '@/components/admin/team-manager';
import { getAdminSession } from '@/lib/admin/auth';
import { getServiceSupabase } from '@/lib/supabase/service';
export default async function TeamPage(){const session=await getAdminSession();if(!session.configured)return <AdminSetup/>;const service=getServiceSupabase();const{data}=service?await service.from('profiles').select('id,email,full_name,role').eq('role','admin').order('created_at'):{data:[]};return <TeamManager initialMembers={data||[]}/>}
