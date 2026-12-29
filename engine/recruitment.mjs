// Optional, civilian-only recruitment at a completed government building.
// Uses ordinary paid production and never inserts ahead of a manual order.
import {types,price} from './roster.mjs'
import {requirement} from './rules.mjs'
export const TARGETS=[0,10,25,50,100]
const government=u=>u&&u.hp>0&&!u.build&&!u.plan&&['hq','townCenter'].includes(u.k)
export const target=u=>government(u)&&u.repeatWorkers?.owner===u.i&&TARGETS.includes(u.repeatWorkers.target)?u.repeatWorkers.target:0
export function set(w,p,u,wanted){
 if(!government(u)||u.i!==p.id||p.bot||!TARGETS.includes(wanted))return
 if(!wanted)delete u.repeatWorkers
 else if(w.orders(u).includes('worker'))u.repeatWorkers={owner:p.id,target:wanted,status:'Checking next recruitment tick'}
}
export function canceled(w,u,job){
 if(job.k==='worker'&&target(u)){
  delete u.repeatWorkers
  w.note(u.i,'Repeat workers turned off after cancellation.')
 }
}
// One count pass includes passengers and every paid worker order, whether
// manual or automatic. That bounds simultaneous recruitment across sites.
export function count(w,seat){
 let workers=0,queued=0
 for(const u of w.owned)if(u.i===seat&&u.hp>0){
  if(u.k==='worker')workers++
  if(u.b)for(const task of u.q)if(task.k==='worker')queued++
 }
 return {workers,queued}
}
function blocked(w,u,p,totals){
 if(p.dead||p.forfeit)return 'Player unavailable'
 if(p.god)return 'Paused in God mode'
 if(totals.workers+totals.queued>=target(u))return 'Worker target reached'
 if(u.q.length)return u.q[0].left<=0?'Waiting for queue exit':'Waiting for existing orders'
 if(!w.orders(u).includes('worker')||requirement(p,types.worker,types)||w.limitReason(p,'worker'))return 'Worker unavailable'
 if(p.used+p.pending+(types.worker.pop||1)>p.cap)return 'Population full'
 if(price(p,'worker').some((cost,i)=>cost>p.stock[i]))return 'Waiting for resources'
 // Exactly the normal worker exit search, but without spawning a unit.
 if(!w.spawn(u,'worker',true))return 'Worker exit blocked'
 return ''
}
export function tick(w){
 if(w.tick%10)return
 const sites=w.owned.filter(u=>u.repeatWorkers)
 if(!sites.length)return
 const counts=new Map()
 // Owned lists are appended in creation order; sort for explicit tie order.
 for(const u of sites.sort((a,b)=>a.id-b.id)){
  if(!target(u)){delete u.repeatWorkers;continue}
  const p=w.players[u.i]
  if(!p||p.dead||p.forfeit){delete u.repeatWorkers;continue}
  if(!counts.has(u.i))counts.set(u.i,count(w,u.i))
  const totals=counts.get(u.i),reason=blocked(w,u,p,totals)
  if(reason){u.repeatWorkers.status=reason;continue}
  // No separate charge or reservation: the ordinary command performs both.
  w.command(u.i,{kind:'train',what:'worker',ids:[u.id],x:0,y:0,target:0})
  if(u.q.length){totals.queued++;u.repeatWorkers.status='Worker queued'}
 }
}
export function report(u,totals){
 return {target:target(u),workers:totals.workers,queued:totals.queued,status:target(u)?u.repeatWorkers.status:'Off'}
}
