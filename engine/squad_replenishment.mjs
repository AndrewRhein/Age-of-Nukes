import {types} from './roster.mjs'
import {exits,hullRadius} from './traffic.mjs'

// For a future ability at a simulation command boundary. No command, power
// or passive heal grants replacements on its own. The caller authorizes
// the effect and supplies its member budget, never a capacity or unit kind.
// Return the new actor IDs only. An empty result costs no IDs or RNG draws.
export function replenishSquad(w,seat,anchorId,amount){
 const p=w.players[seat],anchor=w.ids[anchorId]
 if(!p||p.dead||p.forfeit||w.win!==-1||!Number.isSafeInteger(amount)||amount<=0)return []
 if(!anchor||anchor.i!==seat||anchor.inside||anchor.hp<=0||!anchor.sq||anchor.support)return []
 const {k,sq,squadCapacity:capacity}=anchor
 // Small opening guards and authored groups can have less than a full
 // training order. Do not infer lost capacity from the roster or a corpse.
 if(!types[k]?.squad||!Number.isSafeInteger(capacity)||capacity<2||capacity>types[k].squad)return []
 const nearby=[],members=[]
 let living=0
 for(const u of w.owned){
  if(u.hp<=0)continue
  // An older paid order may still be assembling the remaining files.
  if(u.i===seat&&u.b&&u.q.some(q=>q.sq===sq))return []
  if(u.i===seat&&u.sq===sq){
   living++
   if(u.k!==k||u.squadCapacity!==capacity||living>=capacity)return []
   // Passengers occupy places even though they are absent from w.army.
   if(u.inside)continue
   // Don't split a march, patrol, combat order or queued turn.
   if(u.job!=='idle'||u.route.length||u.patrol||u.escort||u.foe)return []
   members.push(u)
  }
  if(!u.inside&&!u.b&&!types[u.k].air&&!types[u.k].buoy&&
     Math.abs(u.x-anchor.x)<=6&&Math.abs(u.y-anchor.y)<=6)nearby.push(u)
 }
 if(!members.includes(anchor))return []
 const cells=vacancies(w,anchor,members,nearby)
 const ids=[]
 for(const j of cells.slice(0,Math.min(amount,capacity-living))){
  // A fresh actor gets the owner's current doctrine and tier. Keep the
  // formation identity, never reuse a dead target ID or copy a timed buff.
  const u=w.add(seat,k,j%w.n+.5,Math.floor(j/w.n)+.5)
  u.sq=sq;u.squadCapacity=capacity
  u.stance=anchor.stance;u.angle=anchor.rankFacing??anchor.angle
  u.rankFacing=u.angle;u.braced=!!anchor.braced
  if(anchor.home!=null)u.home=anchor.home
  if(anchor.formation)u.formation=anchor.formation
  ids.push(u.id)
 }
 if(ids.length)w.recount()
 return ids
}

// Use the same bounded, four-way exit flood as unloading infantry. Only
// claim clear land (never a gate or bridge), near the surviving formation.
// Unique tile centers are a tile apart, so new files cannot overlap.
function vacancies(w,anchor,members,nearby){
 const n=w.n,r=hullRadius(anchor.k)
 const cx=members.reduce((s,u)=>s+u.x,0)/members.length
 const cy=members.reduce((s,u)=>s+u.y,0)/members.length
 const distance=j=>(j%n+.5-cx)**2+(Math.floor(j/n)+.5-cy)**2
 // A braced squad can surround its own center. Search through its
 // ranks, but keep every soldier in the final clearance check below.
 const blockers=nearby.filter(u=>u.i!==anchor.i||u.sq!==anchor.sq)
 const {cells}=exits(w,anchor,anchor.k,n,4,blockers)
 return cells.filter(j=>{
  if(!w.land[j]||w.block[j]||w.ids[w.fields[j]]?.k==='bridge')return false
  const x=j%n+.5,y=Math.floor(j/n)+.5
  if((x-anchor.x)**2+(y-anchor.y)**2>9)return false
  return nearby.every(u=>{
   const clearance=Math.max(types[u.k].armor?1.4:.85,r+u.radius+(u.ext||0))
   return (x-u.x)**2+(y-u.y)**2>=clearance*clearance
  })
 }).sort((a,b)=>distance(a)-distance(b)||a-b)
}
