// Local match statistics. No commands, changes to the roster or network orders.
// The bridge attaches a fresh recorder to each World, including a rewind.
import {types} from './roster.mjs'
import {T} from './sim.mjs'
import {unavailable} from './rules.mjs'

// Same standing investment as the minimap. Count garrisons and hangars,
// never planned sites, FPVs, stocks or queues. Round each category once.
const weights=new Map(Object.values(types).map(d=>[d.k,{
 side:['Economy','Civil'].includes(d.category)?0:1,
 value:(d.cost||[]).reduce((sum,v)=>sum+v,0)/(d.squad||1)
}]))
const stranded=(w,u)=>u.inside&&!(w.ids[u.inside]?.hp>0)
export function scores(w,i){
 const value=[0,0]
 for(const u of w.owned){
  if(u.i!==i||u.build||u.hp<=0||types[u.k].transient)continue
  if(stranded(w,u))continue
  const weight=weights.get(u.k)
  value[weight.side]+=weight.value
 }
 return value.map(v=>Math.floor(v/10))
}

export const cityBuilding=d=>d.b&&!d.surface&&!['field','wall','reinforced','gate','pipe'].includes(d.k)
const military=d=>!d.b&&!d.transient&&d.category!=='Civil'
const technologies=Object.values(types).filter(d=>d.tech)
function research(p){
 let known=0,possible=0
 for(const d of technologies){
  if(unavailable(p,d))continue
  possible++
  if(p.tech[d.k])known++
 }
 return {known,possible}
}
export class Results{
 constructor(w){
  this.interval=10*T
  this.history=[]
  this.rows=w.players.map(p=>({
   income:[0,0,0,0,0],lost:0,peak:p.used,granted:research(p).known,
   industrial:p.era>=1?0:-1,modern:p.era>=2?0:-1
  }))
  this.record(w)
 }
 earn(i,resource,amount){this.rows[i].income[resource]+=amount}
 deadline(i,investment,timeValue){
  // Preserve the unrounded values used to decide the match.
  Object.assign(this.rows[i],{investment,timeValue})
 }
 loss(u){
  // Elimination clears all assets in one go. Those are not casualties.
  if(u.i>=0&&military(types[u.k])&&this.rows[u.i].end===undefined)this.rows[u.i].lost++
 }
 close(w,p){
  // Called immediately before the defeat sweep or for survivors at full time.
  // Recount here because the regular population counters still describe the
  // preceding tick when a producer is destroyed.
  const row=this.rows[p.id]
  let land=0,air=0,navy=0,workers=0,pop=0,buildings=0
  for(const u of w.owned){
   if(u.i!==p.id||u.build)continue
   const d=types[u.k]
   if(u.hp<=0||stranded(w,u)){this.loss(u);continue}
   if(d.transient)continue
   if(d.b){
    if(cityBuilding(d))buildings++
    continue
   }
   pop+=(d.pop||1)/(d.squad||1)
   if(u.k==='worker')workers++
   if(military(d)){
    if(d.air)air++
    else if(d.sea)navy++
    else land++
   }
  }
  const {known,possible}=research(p)
  const [economy,army]=scores(w,p.id)
  // Squad soldiers each hold a share of their order's population.
  pop=Math.ceil(pop-1e-6)
  Object.assign(row,{end:w.tick,land,air,navy,workers,pop,buildings,economy,army,
   total:economy+army,peak:Math.max(row.peak,pop),era:p.era,known,possible,
   researched:known-row.granted,reason:p.forfeit||(p.dead?'lost the last unit producer':'')})
 }
 record(w){
  // Read resolved sites after damage. A rebuild starts its own clock.
  if(w.wonder)for(const site of w.wonder.sites){
   const row=this.rows[site.i]
   const elapsed=w.tick-(site.ready-w.wonder.duration)
   row.wonderTicks=Math.max(row.wonderTicks||0,elapsed)
  }
  for(const p of w.players){
   const row=this.rows[p.id]
   // Team progress can outlive an individual commander. Keep the longest
   // hold, never a sum of separate captures or time spent contested.
   if(w.hill&&w.hill.side===w.alliance[p.id])row.hillBest=Math.max(row.hillBest||0,w.hill.held)
   if(p.era>=1&&row.industrial<0)row.industrial=w.tick
   if(p.era>=2&&row.modern<0)row.modern=w.tick
   if(!p.dead){
    row.peak=Math.max(row.peak,p.used)
    if(w.win!==-1)this.close(w,p)
   }
  }
  if(w.tick%this.interval&&w.win===-1)return
  // Preserve both endpoints. Double the interval in very long matches.
  if(this.history.length>=360){
   this.history=this.history.filter((_,i)=>i%2===0)
   this.interval*=2
  }
  // Keep the population columns stable. Only the optional final column
  // holds public objective data, so it follows the same sampling and thinning.
  const sample=[w.tick,...w.players.map(p=>p.used)]
  if(w.hill){
   const {side,held,contested}=w.hill
   sample.push({side,held,contested})
  }else if(w.wonder){
   const [first,next]=w.wonder.sites
   sample.push(first?{leader:first.i,ready:first.ready,end:first.end,tied:next?.end===first.end}:{leader:-1})
  }
  this.history.push(sample)
 }
}
