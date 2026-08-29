'use client';
import { useState } from 'react';
type Member={id:string;email:string|null;full_name:string|null;role:string};
type TeamResponse={members?:Member[];error?:string;invited?:boolean};
export function TeamManager({initialMembers}:{initialMembers:Member[]}){
  const[email,setEmail]=useState('');const[members,setMembers]=useState(initialMembers);const[message,setMessage]=useState('');
  async function load(){const response=await fetch('/api/admin/team');const data=await response.json() as TeamResponse;if(response.ok)setMembers(data.members||[]);else setMessage(data.error||'Team members could not be loaded.')}
  async function invite(event:React.FormEvent){event.preventDefault();setMessage('');const response=await fetch('/api/admin/team',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email})});const data=await response.json() as TeamResponse;if(!response.ok){setMessage(data.error||'Invitation could not be sent.');return}setEmail('');setMessage(data.invited?'Invitation sent.':'Admin access updated.');await load()}
  return <section className="admin-team"><header><p className="eyebrow">Access</p><h1>Team</h1><p>All listed admins can edit and publish products.</p></header><form onSubmit={invite}><label>Email address<input type="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="teammate@example.com"/></label><button className="admin-primary">Invite admin</button></form>{message&&<p className="admin-message">{message}</p>}<div className="admin-panel"><h2>Approved admins</h2>{members.map(member=><div className="team-row" key={member.id}><span>{member.full_name||member.email}</span><small>{member.email}</small><b>{member.role}</b></div>)}</div></section>
}
