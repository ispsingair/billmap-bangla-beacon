import { useSuspenseQuery,queryOptions,useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/components/ui/select';
import type { Collector } from '@/lib/data';
import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { createCollectorAccount } from '@/lib/staff.functions';
function CreateCollectorLogin({collectors}:{collectors:Collector[]}){
  const create=useServerFn(createCollectorAccount);const qc=useQueryClient();
  const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [collectorId,setCollectorId]=useState('');const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);try{await create({data:{email,password,collectorId}});toast.success('Collector login created');setEmail('');setPassword('');setCollectorId('');await qc.invalidateQueries({queryKey:['staff-accounts']});}catch(err){toast.error(err instanceof Error?err.message:'Could not create login');}finally{setBusy(false);}}
  return <form onSubmit={submit} className="mb-4 grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-2"><h2 className="col-span-full font-semibold">Create collector login</h2><div><Label htmlFor="nc-email">Email</Label><Input id="nc-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></div><div><Label htmlFor="nc-pass">Password</Label><Input id="nc-pass" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /></div><div><Label>Collector</Label><Select value={collectorId} onValueChange={setCollectorId}><SelectTrigger aria-label="Collector"><SelectValue placeholder="Choose collector" /></SelectTrigger><SelectContent>{collectors.map(c=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div><div className="flex items-end"><Button type="submit" className="w-full" disabled={busy||!collectorId}>{busy?'Creating…':'Create login'}</Button></div></form>;
}
const accountsQuery=queryOptions({queryKey:['staff-accounts'],queryFn:async()=>{const r=await supabase.rpc('list_staff_accounts');if(r.error)throw r.error;return r.data;}});
export function StaffSettings({collectors}:{collectors:Collector[]}) {
  const {data}=useSuspenseQuery(accountsQuery);const qc=useQueryClient();
  async function assign(user:string,value:string){const r=await supabase.rpc('set_staff_role',value==='admin'?{p_user:user,p_role:'admin'}:{p_user:user,p_role:'collector',p_collector:value});if(r.error)return void toast.error(r.error.message);toast.success('Staff assignment saved');await qc.invalidateQueries();}
  return <><CreateCollectorLogin collectors={collectors} /><div className="divide-y">{data.map(u=><div key={u.user_id} className="flex flex-wrap items-center gap-3 py-3"><span className="min-w-0 flex-1 break-all text-sm">{u.email}</span><Select value={u.role==='admin'?'admin':u.collector_id??'pending'} onValueChange={v=>assign(u.user_id,v)}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending" disabled>Awaiting assignment</SelectItem><SelectItem value="admin">Admin</SelectItem>{collectors.map(c=><SelectItem key={c.id} value={c.id}>Collector: {c.name}</SelectItem>)}</SelectContent></Select></div>)}</div></>;
}
