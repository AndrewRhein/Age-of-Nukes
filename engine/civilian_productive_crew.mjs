// Ordinary Hardest fictional-game productive workforce planner. Choose
// from the exact already-legal ranked crew enumeration. Existing paid
// site, command, cost, count, timing and authority are untouched.
import {rawProgress} from './civilian_continuity.mjs'
import {workTicks} from './gathering.mjs'
import {spec} from './doctrine.mjs'

const ELECTIVE=new Set(['home','flats','office','market','university','townCenter'])
export function productiveCrewAllowed(w,p,m,s,k,critical){
 const r=w.room||{}
 return p.bot&&!p.dead&&!p.forfeit&&!p.god&&w.win===-1&&r.mode===1&&r.conquest===true&&r.hard===true&&!r.peace&&
  !r.scenario&&!r.authored&&!r.front&&!r.city&&!r.stress&&!r.regicide&&!r.deathMatch&&
  (r.victory==null||['conquest','hq','time','prosperity'].includes(r.victory))&&
  !critical&&ELECTIVE.has(k)&&Array.isArray(m?.threats)&&m.threats.length<=2&&!!(s.done?.hq||s.done?.townCenter)&&
  (!['home','flats'].includes(k)||p.cap-p.used-p.pending>=8)
}
function invested(w,p,u){
 return rawProgress(w,u)>0?Math.min(u.busy,workTicks(p,u.resource)):0
}
export function productiveCrew(w,p,ranked,most,ticksPerSecond){
 const original=ranked.slice(0,most),selected=original.slice()
 const speed=spec(p,'worker').speed
 if(!Number.isFinite(speed)||speed<=0||!Number.isFinite(ticksPerSecond)||ticksPerSecond<=0)return selected.map(x=>x[1])
 // The old rank is a nominal proximity/idle heuristic, not a measured
 // path duration. Convert its marginal difference to a comparable nominal
 // travel-time proxy, and compare with actual invested raw work discarded.
 // Preserve original ties, crew size and slot order; no deferred site.
 const cost=ranked.map(([rank,u],i)=>{
  const raw=invested(w,p,u)
  return {rank,u,i,raw,score:rank*ticksPerSecond/speed+raw}
 })
 const used=new Set(original.map(x=>x[1].id)),slots=original.map((_,i)=>cost[i])
 // At most the original crew count improvements; no additional site or
 // worker access/path search. An alternative must be uncommitted and
 // strictly lower actual raw progress AND estimated combined cost.
 for(let n=0;n<slots.length;n++){
  let best=null,benefit=0
  for(let i=0;i<slots.length;i++){
   const old=slots[i]
   if(old.raw<=0||old.i>=original.length)continue
   for(let j=original.length;j<cost.length;j++){
    const alt=cost[j],u=alt.u
    if(used.has(u.id)||u.i!==p.id||u.k!=='worker'||u.hp<=0||u.inside||!['idle','gather'].includes(u.job)||u.cargo||u.route?.length||u.defending||u.fled>w.tick||!(alt.raw<old.raw))continue
    const improvement=old.score-alt.score
    if(improvement>benefit){benefit=improvement;best={i,alt}}
   }
  }
  if(!best)break
  selected[best.i]=ranked[best.alt.i];slots[best.i]=best.alt;used.add(best.alt.u.id)
 }
 return selected.map(x=>x[1])
}
