// Optional local civilian planner: an inaccessible paid home foundation
// is not credible near-term capacity. Do not cancel or refund it. A tiny
// ordinary accessible top-up is justified only when the live cap binds.
import {access,sourceFor} from './economy.mjs'
import {buildDistance} from './construction.mjs'
import {regions} from './regions.mjs'
import {housingKind} from './housing_planner.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'
import {price} from './roster.mjs'
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const worker=(p,u)=>u.i===p.id&&u.k==='worker'&&u.hp>0&&!u.inside&&!u.support
const free=(w,p,s,u)=>worker(p,u)&&!u.cargo&&!u.route?.length&&!u.follow?.length&&!u.escort&&!u.patrol&&!u.project&&!u.prev&&!u.defending&&!(u.fled>w.tick)&&!s.hired.has(u.id)
const idle=(w,p,s,u)=>free(w,p,s,u)&&u.job==='idle'&&!u.task&&!u.target&&!u.move
// The fallback does not interrupt a real harvest, field task, or load.
const emptyRaw=(w,p,s,u)=>free(w,p,s,u)&&u.job==='gather'&&!u.busy&&!u.task?.field&&[0,1,2].includes(u.resource)&&w.ids[u.source]?.k==='supply'&&sourceFor(u,w.ids[u.source])
export const housingRecoveryRoom=room=>activeLocalPlaytestRoom(room)&&room.civilianPlanner===1&&!room.regicide&&!room.deathMatch

export function housingRecoveryBuilders(w,p,m,s){
 if(!p.bot||p.dead||p.forfeit||w.win!==-1||!housingRecoveryRoom(w.room)||!Number.isFinite(m.limit)||
  p.cap>=m.limit||p.cap-p.used-p.pending>2)return []
 // Protect the existing research/essential budget. No change to hold, no
 // speculative resource reservation, and no cost bypass for the rescue.
 if(price(p,'home').some((v,i)=>v&&p.stock[i]-v<(m.hold?.[i]||0)))return []
 const homes=w.owned.filter(o=>o.i===p.id&&o.hp>0&&o.build&&housingKind(o.k))
 if(!homes.length)return []
 const n=w.n,area=u=>regions(w,u,n,false).labels[Math.floor(u.x)+Math.floor(u.y)*n]||0
 // Include every actual living land worker, not only the builders that
 // happen to be free now: even a presently occupied worker can resume a
 // reachable paid plan later. One representative per component suffices.
 const reps=new Map()
 for(const u of w.owned)if(worker(p,u)){
  const id=area(u);if(id&&!reps.has(id))reps.set(id,u)
 }
 if(!reps.size)return []
 for(const o of homes)for(const u of reps.values())if(access(w,u,o,buildDistance))return []
 // No viable paid near-term capacity. Only a bounded list of eligible
 // existing workers may try normal local lots. Idle workers are preferred
 // over empty raw workers and the old plan remains in place, untouched.
 const available=s.hands.filter(u=>idle(w,p,s,u)||emptyRaw(w,p,s,u))
 return available.sort((a,b)=>Number(!idle(w,p,s,a))-Number(!idle(w,p,s,b))||dist2(a,p.hq)-dist2(b,p.hq)||a.id-b.id).slice(0,4)
}
