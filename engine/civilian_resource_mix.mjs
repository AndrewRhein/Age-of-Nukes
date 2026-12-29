// A returning fictional RTS worker may reserve the next ordinary raw
// gathering job, never sacrificing an actual load or replacing a queue.
import {dropFor,sourceFor} from './economy.mjs'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const raw=r=>[0,1,2].includes(r)
// The existing route itself is authoritative, not a second private job
// record. Count its destination once while the original load is unloading
// (and during the one idle dispatch tick). A blocked cargo does not become
// fictitious available future labor.
export function projectedGather(w,u){
 if(u.route.length!==1)return null
 const q=u.route[0]
 if(!q.patch||q.patch.field||!raw(q.patch.r)||q.patch.r===u.resource)return null
 if(!(u.job==='return'&&u.cargo>0&&dropFor(u,w.ids[u.target])||u.job==='idle'&&!u.cargo))return null
 const source=w.ids[q.id]
 return {r:q.patch.r,id:sourceFor(u,source,q.patch.r)?source.id:0}
}
export function queueScarceShift(w,p,m,s,counts,short,workSite){
 if(w.tick-(m.moved||0)<40)return false
 // Strong real stock pressure only, after the existing direct transfer
 // already had its chance. Avoid optional queues for modest imbalances.
 const targets=[0,1,2].filter(r=>short(r)>=2&&p.stock[r]<Math.max(50,(m.want?.[r]||0)*.6)).sort((a,b)=>short(b)-short(a)||a-b)
 // Projected crew surplus alone is not permission to abandon another
 // truly scarce stock. This optional queue requires a healthy source
 // balance; the ordinary direct planner remains unchanged.
 const surplus=[0,1,2].filter(r=>short(r)<=-2&&counts[r]>=2&&p.stock[r]>=Math.max(100,(m.want?.[r]||0)*.5))
 if(!targets.length||!surplus.length)return false
 const returning=s.workers.filter(u=>surplus.includes(u.resource)&&u.job==='return'&&u.cargo>0&&u.carry===u.resource&&!u.route.length&&!u.defending&&!(u.fled>w.tick)&&dropFor(u,w.ids[u.target]))
  .sort((a,b)=>gap(a,w.ids[a.target])-gap(b,w.ids[b.target])||a.id-b.id).slice(0,6)
 for(const r of targets){
  const choices=[]
  for(const u of returning){
   const work=workSite(u,r,true)
   if(work)choices.push({u,a:work.a,rank:work.rank+gap(u,w.ids[u.target])*.5})
  }
  for(const {u,a} of choices.sort((x,y)=>x.rank-y.rank||x.u.id-y.u.id||x.a.id-y.a.id)){
   if(u.route.length)continue
   // This is the same one-worker Shift-queued raw gathering action the
   // player can take. The simulation dispatches it after a normal unload.
   w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:a.id,x:a.x*100,y:a.y*100,queue:true})
   // An accepted ordinary reservation ends this decision even if an
   // unforeseen route shape is returned. Never append a second order.
   if(!u.route.length)continue
   m.moved=w.tick
   return true
  }
 }
 return false
}
