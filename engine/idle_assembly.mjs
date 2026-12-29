// Game-only NPC idle group scheduling. Keep existing squads together when
// they are wholly available for an ordinary staging move; this does not
// choose destinations, initiate new activities or change movement rules.
import {types} from './roster.mjs'
import {localHandicaps} from './handicaps.mjs'

const BUDGET=14
export const localIdleAssembly=room=>localHandicaps(room)&&!room.conquest&&!room.regicide&&
 (room.mode==null||room.mode===0)&&(room.victory==null||['conquest','hq','time','prosperity'].includes(room.victory))

// No queued/retained order is overwritten. The existing caller already
// filters mission members and other unavailable game entities.
const ready=(u,tick)=>u.hp>0&&!u.inside&&!u.support&&u.job==='idle'&&!types[u.k].air&&!u.foe&&!(u.nextMuster>tick)&&
 !u.route?.length&&!u.escort&&!u.patrol&&!u.braced

export function idleAssemblyBatch(w,p,troops,far){
 const late=troops.filter(u=>ready(u,w.tick)&&far(u))
 if(!late.length)return []
 const wanted=new Set(late.filter(u=>u.sq).map(u=>u.sq))
 if(!wanted.size)return late.slice(0,BUDGET)

 // Include every live squad member, even one missing from the caller's
 // free pool. A partially occupied squad waits for its existing jobs or
 // ongoing training to finish instead of acquiring a conflicting order.
 const available=new Set(troops.filter(u=>ready(u,w.tick)).map(u=>u.id))
 const groups=new Map(),unfinished=new Set()
 for(const u of w.owned){
  if(u.i!==p.id||u.hp<=0)continue
  if(u.b){
   for(const q of u.q)if(wanted.has(q.sq)&&(q.made||0)<(types[q.k]?.squad||0))unfinished.add(q.sq)
  }else if(wanted.has(u.sq)){
   let group=groups.get(u.sq)
   if(!group)groups.set(u.sq,group=[])
   group.push(u)
  }
 }
 const result=[],seen=new Set()
 // Keep the original candidate order and budget. The currently declared
 // squad size may exceed the old budget by one; allow one intact group
 // by itself, never an unbounded batch or a split squad.
 for(const u of late){
  if(!u.sq)result.push(u)
  else if(!seen.has(u.sq)){
   seen.add(u.sq)
   const group=groups.get(u.sq)
   if(!group||unfinished.has(u.sq)||group.some(v=>!available.has(v.id)))continue
   const declared=types[u.k]?.squad||BUDGET
   const intactAlone=!result.length&&group.length<=declared
   if(result.length+group.length>BUDGET&&!intactAlone)continue
   // The initial far member remains first, so the caller's existing
   // staging offset calculation uses that same candidate ID.
   result.push(u,...group.filter(v=>v.id!==u.id))
  }
  if(result.length>=BUDGET)break
 }
 return result
}
