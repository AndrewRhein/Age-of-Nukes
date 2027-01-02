import {sharedEnabled} from './shared_rules.mjs'
// How a computer player runs its cities: who gathers what, what gets built
// where, new towns, oil fields, trade roads and the market. Every purchase
// is an ordinary command with ordinary prices.
import {types,price} from './roster.mjs'
import {spec} from './doctrine.mjs'
import {T} from './sim.mjs'
import {requirement,income} from './rules.mjs'
import {maintain,restoreSupply,quote as pipeQuote} from './oil.mjs'
import {buildDistance} from './construction.mjs'
import {REACH,access,fieldOwner,sourceFor,dropFor,deliver} from './economy.mjs'
import {capacity} from './gathering.mjs'
import {quote,BASE,LOT} from './market.mjs'
import {linked} from './trade.mjs'
import {foes,gap,armed} from './intel.mjs'
import {depotDemand} from './civilian_depots.mjs'
import {observeDropLoss,recoverDropWork} from './civilian_recovery.mjs'
import {projectedGather,queueScarceShift} from './civilian_resource_mix.mjs'
import {CIVILIAN_STUDIES,civilianResearchGoal,localCivilianResearch} from './civilian_research.mjs'
import {localHandicaps} from './handicaps.mjs'
import {BUILDER,MERCHANT,SCHOLAR,SCHOLAR_FOOD,electiveReserve} from './economic_personality.mjs'
import {localContinuity,laborPenalty,canDefer,nearComplete,queuedCivilianSites} from './civilian_continuity.mjs'
import {regions} from './regions.mjs'
import {finiteFarms,exhaustedField} from './finite_farms.mjs'
import {unifiedRoads,infrastructureQuote} from './infrastructure.mjs'
import {activeLocalPlaytestRoom,localGovernmentCenters} from './local_playtest_rules.mjs'
import {governmentEraSite} from './government_centers.mjs'
import {housingRecoveryBuilders} from './civilian_housing_recovery.mjs'
import {strandedDropPlan} from './civilian_drop_rescue.mjs'
import {pruneCivilianUnload,reconsiderHaul} from './civilian_haul_reallocation.mjs'
import {earlyIslandFishing} from './civilian_early_fishing.mjs'
import {civilianCargoPlanner} from './civilian_cargo_pair.mjs'
import {flowBegin,flowNeed,flowEndCity,flowSiteReceipt,flowMarketReceipt,flowIdleReceipt,flowTransferAllowed,flowTransfer} from './civilian_feasible_flow.mjs'

const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const nearest=(list,o)=>list.reduce((best,a)=>!best||sq(a,o)<sq(best,o)?a:best,null)
const extracting=u=>u.job==='gather'||u.job==='return'
const surface=o=>types[o.k].surface
const edge=w=>Math.sqrt(w.land.length)
export const affordable=(p,k,hold)=>price(p,k).every((v,r)=>!v||p.stock[r]-v>=(hold?.[r]||0))
const elective=(p,k,m)=>p.stock[0]>=(m.economy===BUILDER?100:60)&&affordable(p,k,electiveReserve(m,m.economy===BUILDER?[100,55,30,0,60]:undefined))

// Remember where each resource lies and how far it is from a drop-off.
export function survey(w,p,m,s){
 if(m.surveyed&&w.tick-m.surveyed<100&&m.surveyedLayout===s.drops)return
 m.surveyed=w.tick;m.surveyedLayout=s.drops
 const drops=[0,1,2].map(r=>s.sites.filter(o=>dropFor({i:p.id,carry:r},o)))
 // Any source within 45 tiles of a depot must be inside its resource
 // group's expanded rectangle. Give the rectangle a whole extra tile
 // of margin: borderline/fractional distances still use the exact old
 // squared minimum and sqrt. Small lists or a sprawling group whose
 // rectangle covers half the map retain the simple scan.
 const width=edge(w)
 const bounds=drops.map(list=>{
  if(list.length<8)return null
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const d of list){
   left=Math.min(left,d.x);top=Math.min(top,d.y)
   right=Math.max(right,d.x);bottom=Math.max(bottom,d.y)
  }
  left-=46;top-=46;right+=46;bottom+=46
  const area=Math.max(0,Math.min(width,right)-Math.max(0,left))*Math.max(0,Math.min(width,bottom)-Math.max(0,top))
  return area>width*width*.5?null:{left,top,right,bottom}
 })
 m.sources=[[],[],[]]
 m.deposits=[]
 // With no useful rectangle, keep the original scan itself: no per-node
 // bound lookup in ordinary small cities or wholly sprawling settlements.
 if(!bounds.some(Boolean)){
  for(const a of w.objs){
   if(a.i!==-1||a.r===undefined||a.hp<=0)continue
   let haul=Infinity
   for(const d of drops[a.r])haul=Math.min(haul,(a.x-d.x)**2+(a.y-d.y)**2)
   haul=Math.sqrt(haul)
   if(haul<=45)m.sources[a.r].push({a,haul})
   if(a.r===2)m.deposits.push(a)
  }
  return
 }
 for(const a of w.objs){
  if(a.i!==-1||a.r===undefined||a.hp<=0)continue
  const b=bounds[a.r]
  if(!b||a.x>=b.left&&a.x<=b.right&&a.y>=b.top&&a.y<=b.bottom){
   let haul=Infinity
   for(const d of drops[a.r])haul=Math.min(haul,(a.x-d.x)**2+(a.y-d.y)**2)
   haul=Math.sqrt(haul)
   if(haul<=45)m.sources[a.r].push({a,haul})
  }
  // The next town planner needs every steel deposit, even far from a camp.
  if(a.r===2)m.deposits.push(a)
 }
}
// Interceptors threaten the air wing, not workers or trade convoys.
const groundDanger=t=>types[t.k].only!=='air'
const risky=(m,a)=>m.threats.some(t=>groundDanger(t)&&gap(t,a)<12)

// Share the crews out by what the city is short of. Move people only when
// there is a vacancy, and never throw away a load.
// One bounded initial choice for the opt-in local civilian planner. The
// caller supplies the ordinary work-site quote and issues the actual order;
// this helper neither changes a worker nor reserves a resource.
export const IDLE_LOOKAHEAD=6
export function initialIdleChoice(idle,ranked,workSite,tick){
 const pool=[]
 for(const u of idle){
  if(u.job!=='idle'||u.task||u.move||u.busy||u.cargo||u.route?.length||u.fled>tick||u.defending)continue
  pool.push(u)
  if(pool.length===IDLE_LOOKAHEAD)break
 }
 if(pool.length<2)return null
 // First keep the same resource-deficit ordering. Within that resource,
 // prefer the existing haul/travel/crowding quote over arbitrary roster ID.
 for(const r of ranked){
  let best=null
  for(const u of pool){
   const work=workSite(u,r)
   if(work&&(!best||work.rank<best.rank||work.rank===best.rank&&u.id<best.u.id))best={u,r,a:work.a,rank:work.rank}
  }
  if(best)return best
 }
 return null
}

// Near-arrival cargo may inform workforce allocation, not any purchase
// or actual stock. Only a live matching return with current short route
// (or unloading reach) is evidence of a virtually imminent delivery.
function approachingStock(w,p,m,crew){
 const room=w.room
 if(!localCivilianResearch(w,p)||room.localPlaytestRulesVersion!==1||room.civilianPlanner!==1||room.mode!==0||room.watch||room.scenario)return null
 const projected=[0,0,0],limit=m.want.map(v=>Number.isFinite(v)?Math.max(0,Math.min(100,v*.25)):0)
 for(const u of crew){
  const r=u.carry
  if(u.i!==p.id||u.hp<=0||u.inside||u.job!=='return'||u.resource!==r||!Number.isInteger(r)||r<0||r>2||
   !Number.isFinite(u.cargo)||u.cargo<=0||u.route.length||u.defending||u.fled>w.tick||projected[r]>=limit[r])continue
  const d=w.ids[u.target]
  if(!d?.b||d.plan||d.ghost||!dropFor(u,d))continue
  const gap=w.gap(u,d),path=u.path?.length
  if(gap>REACH&&(gap>6||u.workLayout!==w.layout||u.routeId!==u.target||!path||path>6))continue
  if(!access(w,u,d))continue
  projected[r]=Math.min(limit[r],projected[r]+u.cargo)
 }
 return projected
}
export function employ(w,p,m,s){
 const crew=s.workers,counts=[0,0,0],assigned=new Map(),idle=[]
 const localRecovery=localContinuity(w,p)
 if(localRecovery)observeDropLoss(w,p,m,s)
 const previous=m.blockedGatherers
 const blocked=m.blockedGatherers=new Map()
 for(const u of crew){
  if(u.civilianUnload)pruneCivilianUnload(w,p,u)
  if(u.job==='idle'&&u.cargo)deliver(w,u)
  const pending=localRecovery?projectedGather(w,u):null
  if(pending){counts[pending.r]++;if(pending.id)assigned.set(pending.id,(assigned.get(pending.id)||0)+1);continue}
  if(extracting(u)){counts[u.resource]++;assigned.set(u.source,(assigned.get(u.source)||0)+1);continue}
  if(u.cargo||u.route.length||u.fled>w.tick||u.defending)continue
  if(u.job==='idle'){idle.push(u);continue}
  if(u.job!=='blocked'||!u.task)continue
  // Give the normal patch retry time to use a reopened route. After six
  // seconds, consider reachable work without dropping the original job
  // unless we can actually send the worker somewhere.
  const last=previous?.get(u.id)
  const since=last?.task===u.task?last.since:w.tick
  blocked.set(u.id,{task:u.task,since})
  if(w.tick-since>=60)idle.push(u)
 }
 const base=crew.length<16?[6,3.6,1]:p.era?[5,2.4,2.8]:[5,3.2,2]
 const approaching=approachingStock(w,p,m,crew)
 const legacyNeed=base.map((v,r)=>v*Math.max(.3,Math.min(2.8,((s.flow?m.flow.base[r]:m.want[r])+150)/((approaching?p.stock[r]+approaching[r]:p.stock[r])+150))))
 const hands=idle.length+counts.reduce((a,b)=>a+b,0)
 const need=s.flow?flowNeed(p,m,s,base,legacyNeed,hands,counts):legacyNeed
 const total=need.reduce((a,b)=>a+b,0)
 const target=m.jobs=need.map(v=>v*hands/total),short=r=>target[r]-counts[r]
 const drops=[0,1,2].map(r=>s.sites.filter(o=>dropFor({i:p.id,carry:r},o)))
 const fields=s.sites.filter(a=>a.k==='field'&&!a.build)
 // Only reuse the exact geometric distance within this synchronous employ
 // call. Worker orders can change claims/renewals, not these field/drop
 // footprints; each candidate still runs the original live eligibility.
 let fieldHauls
 // Finite plots remain real buildings after harvest, but sourceFor must
 // not advertise them as ordinary food. Only a bot's idle allocation may
 // reclaim an orphaned plot. Budget for already committed farmers before
 // assigning another, with no up-front purchase or persistent reservation.
 const reclaim=p.bot&&finiteFarms(w.room)
 const renewals=reclaim?new Set(fields.filter(f=>exhaustedField(w,f)&&fieldOwner(w,f)).map(f=>f.id)):null
 const renewCost=reclaim?price(p,'field'):null
 const priorClaim=u=>reclaim&&renewals.has(u.task?.field)&&fieldOwner(w,w.ids[u.task.field])===u
 const renew=(u,f)=>reclaim&&['idle','blocked'].includes(u.job)&&!u.cargo&&!u.route.length&&
  f.i===p.id&&exhaustedField(w,f)&&!fieldOwner(w,f)&&
  renewCost.every((v,j)=>v*(renewals.size+1-(priorClaim(u)?1:0))<=p.stock[j])
 function workSite(u,r,rawOnly=false){
  if(!drops[r].some(d=>access(w,u,d)))return null
  let best=null,score=Infinity
  const consider=(a,haul)=>{
   if(rawOnly&&a.k!=='supply')return
   const crowd=assigned.get(a.id)||0
   if(a.k==='field'?crowd||fieldOwner(w,a)&&fieldOwner(w,a)!==u:crowd>=(a.r===2?6:a.r===0?3:1))return
   const renewing=r===0&&a.k==='field'&&renew(u,a)
   // Prefer available food to bare soil when the ordinary haul is equal,
   // while retaining the same reachable food-drop and plot requirements.
   const rank=haul*2.2+gap(a,u)*.4+crowd*4+(a.k==='field'?6:0)+(renewing?12:0)
   if(rank<score&&(renewing||sourceFor(u,a,r))&&!risky(m,a)&&access(w,u,a)){best=a;score=rank}
  }
  for(const {a,haul} of m.sources[r])if(haul*2.2<score)consider(a,haul)
  if(r===0&&!rawOnly&&fields.length){
   fieldHauls??=fields.map(f=>Math.min(...drops[0].map(d=>gap(d,f))))
   for(let j=0;j<fields.length;j++)consider(fields[j],fieldHauls[j])
  }
  return best?{a:best,rank:score}:null
 }
 function send(u,r,best=workSite(u,r)?.a){
  if(!best)return false
  const renewing=renew(u,best),oldField=priorClaim(u)?u.task.field:0
  w.order(u,best.x,best.y,best)
  if(u.job!=='gather')return false
  if(oldField&&oldField!==best.id)renewals.delete(oldField)
  if(renewing)renewals.add(best.id)
  blocked.delete(u.id)
  assigned.set(best.id,(assigned.get(best.id)||0)+1);counts[r]++
  return true
 }
 // Opt-in Standalone Standard Solo only: one better initial idle
 // assignment, then the ordinary loop handles everyone else. At most
 // six workers x three resources are quoted; no quadratic matching.
 const idleRoom=w.room
 if(idle.length>1&&p.bot&&(sharedEnabled(idleRoom,'civilianPlanner')||idleRoom.localPlaytestRulesVersion===1&&idleRoom.civilianPlanner===1&&idleRoom.mode===0&&!idleRoom.watch&&!idleRoom.scenario&&localHandicaps(idleRoom))&&
  !idleRoom.conquest&&!idleRoom.regicide&&
  (idleRoom.victory==null||['conquest','hq','time','prosperity'].includes(idleRoom.victory))){
  const choice=initialIdleChoice(idle,[0,1,2].sort((a,b)=>short(b)-short(a)),workSite,w.tick)
  if(choice&&send(choice.u,choice.r,choice.a))idle.splice(idle.indexOf(choice.u),1)
 }
 for(const u of idle)for(const r of [0,1,2].sort((a,b)=>short(b)-short(a)))if(send(u,r)){if(s.flow)flowIdleReceipt(m,s,r);break}
 if(w.tick-(m.moved||0)<40)return
 // Local standard Solo/Watch can choose a closer reachable worker, rather
 // than waiting forever on the first gatherer across a river. Keep the
 // established online and scripted ordering unchanged.
 const room=w.room
 if(p.bot&&(localHandicaps(room)||sharedEnabled(room,'civilianPlanner'))&&!room.conquest&&!room.regicide&&(room.mode==null||room.mode===0)&&
  (room.victory==null||['conquest','hq','time','prosperity'].includes(room.victory))){
  const width=edge(w)
  // Only an explicitly opted-in new local Standard Solo match uses the
  // closer-worker planner. Old saves, Watch, rooms and authored maps keep
  // their previous civilian assignment order.
  const closerWorkers=sharedEnabled(room,'civilianPlanner')||room.localPlaytestRulesVersion===1&&room.civilianPlanner===1&&room.mode===0&&!room.watch&&!room.scenario
  function transfer(to,from){
   const eligible=crew.filter(u=>u.resource===from&&u.job==='gather'&&!u.busy&&!u.cargo&&!u.route.length&&!(u.fled>w.tick)&&!u.defending)
   const first=eligible[0]
   if(!first)return false
   function accept(u,a){
    const old=u.source
    if(!send(u,to,a))return false
    // Vacate the old patch immediately, including during a multi-worker
    // reassignment in this same decision. Never count a load twice.
    const filled=(assigned.get(old)||0)-1
    if(filled>0)assigned.set(old,filled);else assigned.delete(old)
    counts[from]--;m.moved=w.tick
    return true
   }
   // Keep a successful ordinary assignment as before. The extra planning
   // is a fallback, not a reason to reshuffle a working economy.
   const firstWork=workSite(first,to)
   const component=u=>regions(w,u,width,false).labels[Math.floor(u.x)+Math.floor(u.y)*width]
   if(firstWork){
    // Keep the original, valid source and exactly the same ordinary order.
    // A player would usually send an available worker nearby, rather than
    // the oldest worker on the far side of that same connected district.
    if(closerWorkers){
     const bank=component(first)
     let best=first,distance=gap(first,firstWork.a)
     if(bank)for(const u of eligible.slice(1)){
      const d=gap(u,firstWork.a)
      if((d<distance||d===distance&&u.id<best.id)&&component(u)===bank&&access(w,u,firstWork.a)){
       best=u;distance=d
      }
     }
     if(best!==first&&accept(best,firstWork.a))return true
    }
    if(accept(first,firstWork.a))return true
   }
   const groups=new Map()
   const tried=component(first)
   for(const u of eligible.slice(1)){
    const id=component(u)
    if(!id||(!firstWork&&id===tried))continue
    const group=groups.get(id)||[]
    group.push(u);groups.set(id,group)
   }
   // Work and unloading access are shared by each connected component.
   // Try the largest crews first, with a small bound even on fragmented
   // terrain. Once a site is found, send the closest eligible worker on
   // that bank instead of always walking the oldest worker across town.
   const choices=[]
   for(const group of [...groups.values()].sort((a,b)=>b.length-a.length||a[0].id-b[0].id).slice(0,6)){
    const work=workSite(group[0],to)
    if(!work)continue
    let u=group[0],distance=gap(u,work.a)
    const firstDistance=distance
    for(const worker of group.slice(1)){
     const d=gap(worker,work.a)
     if(d<distance||d===distance&&worker.id<u.id){u=worker;distance=d}
    }
    choices.push({u,a:work.a,rank:work.rank+.4*(distance-firstDistance)})
   }
   for(const {u,a} of choices.sort((a,b)=>a.rank-b.rank||a.u.id-b.u.id))
    if(access(w,u,a)&&accept(u,a))return true
   return false
  }
  for(let n=0;n<(crew.length>40?3:1);n++){
   const ranked=[0,1,2].sort((a,b)=>short(b)-short(a))
   let moved=false
   // One saturated or disconnected resource must not prevent another
   // useful reassignment. Both deficit and surplus retain legacy hysteresis.
   for(const to of ranked.filter(r=>short(r)>=1.2)){
    for(const from of [...ranked].reverse().filter(r=>short(r)<=-1.2&&counts[r]>=2)){
     if(transfer(to,from)){moved=true;break}
    }
    if(moved)break
   }
   if(!moved)break
  }
  // A genuine full returning load can reserve its next scarce raw
  // resource after the ordinary immediate transfers had their chance.
  if(localRecovery)queueScarceShift(w,p,m,s,counts,short,workSite)
  // Ordinary inter-resource shortages keep priority over an optional
  // same-resource recovery after a genuinely invalidated drop-off.
  if(localRecovery&&!recoverDropWork(w,p,m,s,assigned,short,a=>!risky(m,a)&&!m.rivalLand?.(a)))
   reconsiderHaul(w,p,m,s,assigned,a=>!risky(m,a)&&!m.rivalLand?.(a))
  return
 }
 const legacyTarget=s.flow?.shift?legacyNeed.map(v=>v*hands/legacyNeed.reduce((a,b)=>a+b,0)):null
 let movementShort=short,adjusted=!!legacyTarget
 for(let n=0;n<(crew.length>40?3:1);n++){
  let [to,,from]=[0,1,2].sort((a,b)=>movementShort(b)-movementShort(a))
  if(adjusted&&!flowTransferAllowed(p,m,s,from,to,counts)){
   adjusted=false;movementShort=r=>legacyTarget[r]-counts[r]
   ;[to,,from]=[0,1,2].sort((a,b)=>movementShort(b)-movementShort(a))
  }
  if(movementShort(to)<1.2||movementShort(from)>-1.2||counts[from]<2)return
  const u=crew.find(a=>a.resource===from&&a.job==='gather'&&!a.busy&&!a.cargo)
  if(!u||!send(u,to))return
  if(s.flow)flowTransfer(m,s,from,to,adjusted)
  counts[from]--;m.moved=w.tick
 }
}

const roomy=k=>types[k].producer?2:1
// Find a building lot around a place. Leave lanes between buildings, wider
// ones at factory doors, and keep ore, orchards and known enemies clear.
export function lot(w,p,m,s,k,at,lo,hi,{dir,spread=Math.PI,tries=46,rank,ok}={}){
 let best=null,score=Infinity,found=0
 const n=edge(w)
 for(let t=0;t<tries&&found<9;t++){
  const a=(dir??0)+(w.random()*2-1)*(dir===undefined?Math.PI:spread)
  const r=Math.sqrt(lo*lo+w.random()*(hi*hi-lo*lo))
  const spot=w.snap(k,at.x+Math.cos(a)*r,at.y+Math.sin(a)*r)
  // Its own soldiers standing there step aside, as they do for a player's site.
  if(spot.x<4||spot.y<4||spot.x>n-4||spot.y>n-4||!w.site(k,spot,p.id))continue
  const wide=(spot.span||spot.size)/2,deep=spot.size/2
  if(k!=='port'&&k!=='dock'&&s.sites.some(b=>{
   if(surface(b)||b.k==='field')return false
   const lane=k==='field'?1:Math.max(roomy(k),roomy(b.k))
   return Math.abs(b.x-spot.x)<(b.span||b.size)/2+wide+lane-.01&&Math.abs(b.y-spot.y)<b.size/2+deep+lane-.01
  }))continue
  if(!['mine','lumber','farm'].includes(k)&&[0,2].some(r=>m.sources[r].some(({a})=>a.k!=='field'&&Math.abs(a.x-spot.x)<wide+2&&Math.abs(a.y-spot.y)<deep+2)))continue
  if(m.guns.some(e=>gap(e,spot)<13))continue
  if(ok&&!ok(spot))continue
  // The first refinery needs room beside its well.
  if(m.wellLot&&k!=='refinery'&&k!=='oil'&&gap(spot,m.wellLot)<7+wide&&Math.abs(spot.x-m.wellLot.x)<8.5&&Math.abs(spot.y-m.wellLot.y)<5+deep)continue
  found++
  const v=rank?rank(spot):r
  if(v<score){best=spot;score=v}
 }
 return best
}

export function builders(w,s,site,most=1,kind=site.k){
 const reach=u=>buildDistance(site,u.x,u.y)
 return s.hands.filter(u=>!s.hired.has(u.id)&&(!localContinuity(w,w.players[u.i])||!u.route.length)&&access(w,u,site,buildDistance))
  .map(u=>[reach(u)+(u.job==='idle'?-4:0)+laborPenalty(w,u,kind),u])
  .sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id).slice(0,most).map(a=>a[1])
}
export function raise(w,p,m,s,k,spot,critical=false){
 const crew=builders(w,s,spot,types[k].time>=16?3:types[k].time>=9?2:1,k)
 if(!crew.length)return false
 const flowBefore=s.flow?{owned:w.owned.length,stock:p.stock.slice()}:null
 const delayed=canDefer(w,p,k,critical)?crew.filter(u=>nearComplete(w,u)):[]
 if(delayed.length){
  const immediate=crew.filter(u=>!delayed.includes(u)),before=w.owned.length
  // Reserve the true paid plan once. Idle/low-progress workers start now;
  // those almost through a raw load append exactly the same civilian site.
  w.command(p.id,{kind:'build',ids:(immediate.length?immediate:delayed).map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100,queue:!immediate.length})
  const site=w.owned.slice(before).find(o=>o.i===p.id&&o.k===k&&o.hp>0&&o.build)
  if(flowBefore)flowSiteReceipt(w,p,m,k,flowBefore.owned,flowBefore.stock)
  if(!site)return false
  if(immediate.length)w.command(p.id,{kind:'go',ids:delayed.map(u=>u.id),what:'line',target:site.id,x:site.x*100,y:site.y*100,queue:true})
 }else{
  w.command(p.id,{kind:'build',ids:crew.map(u=>u.id),what:k,x:spot.x*100,y:spot.y*100})
  if(flowBefore)flowSiteReceipt(w,p,m,k,flowBefore.owned,flowBefore.stock)
  if(!crew.some(u=>u.job==='build'))return false
 }
 for(const u of crew)s.hired.add(u.id)
 s.count[k]=(s.count[k]||0)+1
 s.sites.push({...spot,k,i:p.id,build:1,b:true,ghost:true})
 return true
}

// Lift one almost-finished elective, already paid facility into the
// first free elective slot. Essential construction keeps its actual
// positions; old default, covered tasks and repair order stay unchanged.
function electiveUpkeep(w,p,m,s,covered){
 const r=w.room
 if(!localCivilianResearch(w,p)||r.localPlaytestRulesVersion!==1||r.civilianPlanner!==1||r.mode!==0||r.watch||r.scenario)return s.sites
 const slots=[]
 let best=-1,remaining=Infinity
 for(let i=0;i<s.sites.length;i++){
  const a=s.sites[i]
  if(!['office','market','university'].includes(a.k)||a.i!==p.id||a.hp<=0||!a.build||a.ghost||covered.has(a.id)||risky(m,a))continue
  slots.push(i)
  const total=spec(p,a.k).time*T
  if(a.plan||!Number.isFinite(a.build)||a.build<0||a.build>total*.25||a.build>=remaining)continue
  if(!s.hands.some(u=>!u.cargo&&!u.route.length&&!s.hired.has(u.id)&&access(w,u,a,buildDistance)))continue
  best=slots.length-1;remaining=a.build
 }
 if(best<=0)return s.sites
 const ordered=s.sites.slice(),chosen=s.sites[slots[best]]
 for(let j=best;j>0;j--)ordered[slots[j]]=s.sites[slots[j-1]]
 ordered[slots[0]]=chosen
 return ordered
}
// A full raw load on a verified short return can finish unloading before
// its first explicit, reachable queued market repair. Do not recruit a
// second builder for that functioning noncritical market in this pulse.
function queuedMarketRepairCoverage(w,p,m,workers,covered){
 if(!localCivilianResearch(w,p)||!activeLocalPlaytestRoom(w.room)||w.room.civilianPlanner!==1||p.dead||p.forfeit||p.god||w.win!==-1)return
 for(const u of workers){
  const first=u.route?.[0],r=u.carry
  if(u.i!==p.id||u.k!=='worker'||u.hp<=0||u.inside||u.job!=='return'||u.resource!==r||!Number.isInteger(r)||r<0||r>2||
   u.cargo!==capacity(p)||u.braced||u.abilityOrder||u.defending||u.fled>w.tick||first?.repair!==true||!first.id)continue
  const a=w.ids[first.id],d=w.ids[u.target],src=w.ids[u.source]
  if(covered.has(first.id)||a?.k!=='market'||a.i!==p.id||!a.b||a.build||a.plan||a.ghost||a.hp<a.max*.5||a.hp>=a.max*.72||risky(m,a))continue
  if(src?.k!=='supply'||src.r!==r||!d?.b||d.plan||d.ghost||!dropFor(u,d))continue
  const gap=w.gap(u,d),path=u.path?.length
  if(gap>REACH&&(gap>6||u.workLayout!==w.layout||u.routeId!==u.target||!path||path>6))continue
  if(!access(w,u,d)||!access(w,u,a,buildDistance))continue
  covered.add(a.id)
 }
}
// Finish what was started and mend what was hit before anything new.
export function upkeep(w,p,m,s){
 const local=localContinuity(w,p)
 const covered=new Set(s.workers.flatMap(u=>[
  ...u.job==='build'?[u.target,...u.follow||[],...u.route.flatMap(r=>r.id?[r.id]:r.sites||[])]:[],
  ...local?queuedCivilianSites(w,u):[]
 ]))
 queuedMarketRepairCoverage(w,p,m,s.workers,covered)
 let jobs=0
 for(const started of [true,false])for(const a of started?electiveUpkeep(w,p,m,s,covered):s.sites){
  if(jobs>=3||covered.has(a.id)||a.ghost||Boolean(a.build)!==started||risky(m,a))continue
  if(!started&&(a.hp>=a.max*.72||['pipe','field','road'].includes(a.k)))continue
  const [u]=builders(w,s,a)
  if(!u)continue
  w.order(u,a.x,a.y,a);s.hired.add(u.id);jobs++;covered.add(a.id)
  // One person finishes the rest of an abandoned stretch of road or pipe.
  if(started&&surface(a))for(const b of s.sites){
   if(u.route.length>=16)break
   if(b.k!==a.k||!b.build||covered.has(b.id)||gap(a,b)>18)continue
   w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:b.id,x:b.x*100,y:b.y*100,queue:true});covered.add(b.id)
  }
 }
}

const TAX=4
// The same paid worker target used by the ordinary bot recruitment plan.
// A small local setup must not require more mature workers than its own
// configured economy is ever planning to recruit. Keep the established
// thresholds whenever that target can reach them, and in all older modes.
export function advancementCrew(w,p,m,era=p.era){
 const legacy=era===0?(m.keen?17:20):(m.keen?30:34)
 if(!localContinuity(w,p)||!Number.isFinite(m.limit))return legacy
 const planned=Math.min(m.keen?84:58,Math.floor(m.limit*(m.keen?.4:.36)))
 return Math.min(legacy,Math.max(1,planned))
}
// The next big step to save for. Smaller purchases leave this much alone.
function goal(w,p,m,s){
 const n=s.workers.length,c=s.count
 m.studyGoal=null
 const government=localGovernmentCenters(w.room)?governmentEraSite(w,p):p.sites.hq
 if(government&&!p.era&&n>=advancementCrew(w,p,m,0))return types.ind.cost
 if(government&&p.era===1&&n>=advancementCrew(w,p,m,1)&&(s.done.mill||s.done.camp>1))return types.avi.cost
 if(w.wonder&&!p.wonderId&&p.sites.university)return w.wonder.cost
 if(c.oil&&!c.refinery&&n>=22){
  // Hard ordinary Conquest already pays each nation's actual civilian
  // refinery quote. Reserve that same amount during ordinary recovery;
  // do not save for an undiscounted phantom balance (e.g. Russia).
  const r=w.room
  if(p.bot&&!p.dead&&!p.forfeit&&!p.god&&r.mode===1&&r.conquest===true&&r.hard===true&&
   !r.scenario&&!r.front&&!r.city&&!r.stress&&!r.regicide&&!r.deathMatch&&
   (r.victory==null||['conquest','hq','time','prosperity'].includes(r.victory)))return price(p,'refinery')
  return [0,types.refinery.cost[1],types.refinery.cost[2],0,types.refinery.cost[4]]
 }
 // Local ordinary bots keep one legal civilian productivity budget. The
 // original strategy remains byte-for-byte on online and scripted modes.
 if(localCivilianResearch(w,p))return civilianResearchGoal(w,p,m,s)
 // After essential expansion, a large workforce must be able to save
 // for its first productivity upgrades instead of spending every Food
 // delivery on recruits. Only reserve for a completed, usable facility.
 if(p.era&&n>=30&&m.threats.length<=2)for(const k of ['agricultureII','tools']){
  const d=types[k]
  if(p.tech[k]||c[k]||!s.done[d.facility]||requirement(p,d,types))continue
  if(k==='agricultureII'&&s.workers.filter(u=>u.resource===0&&extracting(u)).length<9)continue
  m.studyGoal=k;return price(p,k)
 }
 return null
}

// A capped town can have two real untaxed housing shares even though its
// usual three-per-office target is satisfied. Only invest surplus goods
// for this partial office when its economy actually needs Money.
function partialOffice(w,p,m,s,liveRoom,pendingRoof){
 const r=w.room
 if(!localCivilianResearch(w,p)||r.localPlaytestRulesVersion!==1||r.civilianPlanner!==1||r.mode!==0||r.watch||r.scenario)return false
 if(!p.era||m.economy===BUILDER||!Number.isFinite(m.limit)||m.limit<=0||p.cap<m.limit||liveRoom<=8||pendingRoof||p.stock[TAX]>=300)return false
 const completed=(s.done.home||0)+3*(s.done.flats||0),offices=s.done.office||0
 if(offices>=14||(s.count.office||0)!==offices||completed-3*offices!==2||income(p,'office')-income(p)<=0)return false
 return elective(p,'office',m)
}
export function agenda(w,p,m,s){
 const list=[],c=s.count,has=k=>c[k]||0,n=s.workers.length,era=p.era
 const home=m.towns[0],front=m.facing,back=front+Math.PI
 const span=Math.min(m.radius,13+Math.sqrt(s.city)*2.5)
 const add=(k,options={})=>list.push({k,at:home,lo:7,hi:span,...options})
 // Spread each district over every town, busiest sites last.
 const town=()=>{
  let best=home,least=Infinity
  for(const t of m.towns){
   if(!t.open)continue
   const load=s.sites.filter(a=>gap(a,t)<17&&!surface(a)).length/(t===home?2.3:1)
   if(load<least){least=load;best=t}
  }
  return best
 }
 const suburb=(k,options={})=>{const t=town();add(k,t===home?options:{...options,at:t,lo:4,hi:15,dir:undefined})}
 if(!has('hq')&&!s.sites.some(a=>a.k==='hq'))list.push({k:'hq',at:s.sites.find(a=>types[a.k].producer&&!a.build)||p.origin,lo:0,hi:16,must:true})

 // Homes come first: they feed the population limit and the treasury.
 const homes=has('home')+3*has('flats')
 const room=p.cap-p.used-p.pending+s.sites.reduce((t,a)=>t+(a.build?types[a.k].capacity||0:0),0)
 const makers=s.sites.filter(a=>types[a.k].producer&&!a.build).length
 const limit=m.limit,roof=p.cap+s.sites.reduce((t,a)=>t+(a.build?types[a.k].capacity||0:0),0)
 // Actual live headroom is not the same as completed-plus-planned housing.
 // A short ordinary House can get a nearly full city growing while an
 // apartment would occupy the same standard crew for much longer.
 const localHousing=localContinuity(w,p)
 const liveRoom=p.cap-p.used-p.pending,pendingRoof=roof-p.cap
 const quick=localHousing&&liveRoom<=8&&pendingRoof===0&&p.cap<limit
 const critical=quick&&liveRoom<=2&&affordable(p,'home')
 // Match the last small capacity deficit to a House instead of buying
 // a full apartment complex beyond the bot's own growth ceiling.
 const smallTopUp=localHousing&&roof<limit&&limit-roof<=8
 const housingKind=()=>!quick&&!smallTopUp&&era&&p.stock[2]>=52&&(p.stock[1]>=132||has('home')>9)?'flats':'home'
 const housing=(elective=false)=>suburb(housingKind(),{dir:back,spread:1.7,...elective?{economyExtra:true}:{},...critical&&!elective?{must:true,quickHousing:true}:{}})

 if(roof<limit&&room<Math.min(40,6+makers*2+n*.12)){housing();if(room<makers+4)housing()}
 // Builder pre-funds a little housing while supplies are available, but
 // never bids over the same existing cap or consumes an essential reserve.
 else if(m.economy===BUILDER&&n>=12&&roof<limit&&room<Math.min(55,18+makers*2+n*.20)&&elective(p,housingKind(),m))housing(true)
 if(!has('camp'))add('camp',{dir:front,spread:1})
 if(w.wonder&&era&&!has('university'))add('university',{dir:back,spread:1.6,must:true})
 // A plot for every farmer the city wants, and a barn for every few plots.
 const berries=m.sources[0].filter(o=>o.haul<14).length*2
 const farmers=Math.min(m.keen?46:34,Math.ceil((m.jobs?.[0]??6)-berries+1))
 if(has('field')<farmers){
  const plots=farmers-has('field')
  for(let j=0;j<Math.min(4,plots);j++)list.push({k:'field',crops:true,must:n<20})
 }
 // A nearly exhausted berry patch is not two sustainable farm jobs.
 // Consider one early paid transition plot after the original agenda,
 // only during real food scarcity. The normal pending/affordability
 // guard prevents a duplicate if an ordinary plot is paid first.
 const berryRoom=w.room
 if(localCivilianResearch(w,p)&&berryRoom.localPlaytestRulesVersion===1&&berryRoom.civilianPlanner===1&&berryRoom.mode===0&&!berryRoom.watch&&!berryRoom.scenario&&
  Number.isFinite(m.want?.[0])&&p.stock[0]<m.want[0]*.6&&berries>0&&farmers-has('field')<4&&!s.sites.some(a=>a.k==='field'&&a.build)){
  const load=capacity(p)
  const available=m.sources[0].reduce((n,{a,haul})=>n+(haul<14&&sourceFor({i:p.id,resource:0},a,0)?Math.min(2,Math.floor(a.stock/load)):0),0)
  const future=Math.min(m.keen?46:34,Math.ceil((m.jobs?.[0]??6)-available+1))
  const reserve=[0,40,0,0,0].map((v,r)=>v+(m.hold?.[r]||0))
  if(available<berries&&has('field')<future&&affordable(p,'field',reserve))list.push({k:'field',crops:true,depotReserve:reserve})
 }
 for(const r of [1,2,0])outpost(w,p,m,s,r,list)
 // Builder may bring forward a supported commercial block, after basic
 // housing and gathering sites. Existing tax rules determine real income.
 const builderOffice=m.economy===BUILDER&&era&&n>=12&&has('office')<14&&has('office')<Math.ceil(((s.done.home||0)+3*(s.done.flats||0))/3)&&elective(p,'office',m)
 if(builderOffice)suburb('office',{hi:Math.min(span,16),economyExtra:true})
 if(!has('guard')&&(w.tick>1500||m.threats.some(groundDanger)||w.room.conquest))add('guard',{dir:front,spread:1.1})
 // On islands the first naval yard is the way off the home island: urgent.
 if(w.islands&&!has('port')&&n>12)add('port',{lo:4,hi:32,must:true})
 const saving=has('oil')&&!has('refinery')
 if((saving||p.stock[4]<500&&n>18||p.stock.slice(0,4).some(v=>v>1500))&&!has('market'))add('market',{must:saving})
 else if(m.economy===MERCHANT&&n>=16&&!has('market')&&elective(p,'market',m))add('market',{economyExtra:true})
 if(n>=12&&!has('oil')&&!m.spent&&p.pad.stock)list.push({k:'oil',exact:p.pad})
 if(saving){
  const pump=s.sites.find(a=>a.k==='oil')
  add('refinery',{at:pump,lo:4,hi:(m.refineryMiss||0)>4?20:10,must:true})
 }
 if(m.siloWarning&&s.sites.filter(a=>a.k==='samSite'&&gap(a,p.hq)<=12).length<2&&era===2)add('samSite',{at:p.hq,lo:4,hi:11,must:true})
 if(era){
  if(!builderOffice&&has('office')<Math.floor(homes/3)&&has('office')<14)suburb('office',{hi:Math.min(span,16)})
  else if(!builderOffice&&partialOffice(w,p,m,s,liveRoom,pendingRoof))suburb('office',{hi:Math.min(span,16),economyExtra:true})
  if(!has('mill'))add('mill',{dir:front,spread:1.2})
  if(!has('armory'))add('armory')
  if(!w.wonder&&!has('university')&&n>22)add('university',{dir:back,spread:2})
  if(has('camp')<2&&n>20)add('camp',{dir:front,spread:1.2})
  if(!has('works')&&n>26)add('works',{dir:front,spread:1.3})
  if(!has('academy')&&n>30&&p.stock[4]>400)add('academy',{dir:front,spread:1.6})
  if(!has('hospital')&&p.used>70)add('hospital',{dir:front,spread:.9})
  if(!has('repair')&&p.used>90&&has('mill'))add('repair',{dir:front,spread:.9})
  if(!has('heliport')&&p.fresh&&n>32&&p.stock[3]>250&&!w.room.peace)add('heliport')
  if(!has('airport')&&p.fresh&&n>32&&p.stock[3]>(w.room.conquest?200:320))add('airport',{lo:9})
  if(!has('garage')&&p.fresh&&n>36&&p.stock[2]>500)add('garage',{dir:front,spread:1.4})
  if(!has('lab')&&p.fresh&&p.used>120)add('lab',{dir:front,spread:.8})
  // More factories only while the ones we have cannot keep up.
  const flood=(k,most,rich)=>{
   const own=s.sites.filter(a=>a.k===k)
   if(own.length&&own.length<most&&rich&&room>6&&own.every(a=>!a.build&&a.q.length))suburb(k,{dir:front,spread:1.5})
  }
  flood('camp',m.keen?7:5,p.stock[0]>650+has('camp')*120&&p.stock[4]>250)
  flood('mill',m.keen?4:3,p.stock[2]>650&&p.stock[3]>350)
  flood('works',2,p.stock[2]>900&&p.stock[3]>450)
  flood('airport',w.islands?3:2,p.stock[2]>1100&&p.stock[3]>700)
  flood('heliport',w.islands?3:2,p.stock[2]>1000&&p.stock[3]>600)
  // Answer what the enemy fields: guns against armor, flak against aircraft.
  const seen=foes(m,e=>!e.b&&armed(e)),air=seen.filter(e=>types[e.k].air).length,tanks=seen.filter(e=>types[e.k].armor).length
  const ships=seen.filter(e=>types[e.k].sea&&e.k!=='boat').length
  for(const t of m.towns)if(t.open){
   const at=k=>s.sites.filter(a=>a.k===k&&gap(a,t)<22).length,main=t===home
   const post=(k,most)=>{if(at(k)<most)add(k,{at:t,lo:main?10:4,hi:main?Math.max(16,span*.8):12,dir:Math.atan2(m.stage.y-t.y,m.stage.x-t.x),spread:main?1.5:2.4})}
   post('guard',Math.min(main?m.keen?4:3:1,1+Math.floor(p.used/90)))
   if(p.stock[2]>1400&&p.stock[1]>1100&&s.age>9){post('fort',main?2:1);post('bunker',main?3:1)}
   if(p.stock[2]>350){
    if(air>1)post(era===2&&air>4&&p.stock[3]>250?'samSite':'flak',main?Math.min(4,1+Math.floor(air/3)):1)
    if(tanks>3&&p.used>60)post('atGun',main?Math.min(4,1+Math.floor(tanks/6)):1)
    if(ships>1&&at('coastal')<(main?3:1))add('coastal',{at:t,lo:4,hi:24})
   }
  }
 }
 if(w.islands&&n>18){
  // Naval yards now fish too: two of them, far apart, for boats and freight.
  if(has('port')<2)add('port',{lo:8,hi:34,rank:a=>-s.sites.filter(b=>b.k==='port').reduce((d,b)=>Math.min(d,gap(a,b)),40)})
  if(era===2&&has('port')&&!has('shipyard')&&p.fresh&&p.stock[2]>700)add('shipyard',{lo:4,hi:34})
 }
 // Spare timber and steel turn into more city, not a bigger pile.
 const target=Math.min(limit,Math.max(60,p.used*1.3+30))
 if(roof<target||roof<limit&&p.stock[1]>900)housing()
 return list
}
// A lumberyard, mining camp or barn beside a rich patch that is a long walk
// from the last one.
function outpost(w,p,m,s,r,list){
 const k=['farm','lumber','mine'][r],here=m.sources[r]
 if(r===0&&(s.count.farm||0)>=1+Math.floor((s.count.field||0)/9))return
 if(r===0){
  if((s.count.farm||0)<1||(s.count.field||0)>=(s.count.farm||0)*9)list.push({k,at:m.towns[0],lo:8,hi:Math.min(m.radius,24),rank:a=>-open(w,a)})
  return
 }
 const crew=s.workers.filter(u=>extracting(u)&&u.resource===r).length
 if(s.sites.some(a=>a.k===k&&a.build)||(s.count[k]||0)>=1+Math.floor(crew/7)||crew<3)return
 let best=null,score=0
 const close=here.filter(o=>o.haul<(r===1?6:5)).length
 if(close>=(r===1?crew*1.5:Math.ceil(crew/5)))return
 if(localContinuity(w,p)){
  // An existing crew must actually have a reason to switch depots.
  // The optional purchase follows the earlier housing/field agenda and
  // never aborts it when unaffordable; preserve the current timber reserve.
  const demand=depotDemand(w,p,s,r,a=>!risky(m,a)&&!m.rivalLand(a))
  if(demand.anchors.length){
   const reserve=[0,35,0,0,0].map((v,i)=>Math.max(v,m.hold?.[i]||0))
   if(affordable(p,k,reserve))for(const {a} of demand.anchors)list.push({
    k,at:a,lo:1.5,hi:6,tries:30,ok:spot=>demand.benefit(spot)>=9,rank:spot=>-demand.benefit(spot),depotReserve:reserve,
   })
   return
  }
  // The first facility is still valuable for its ordinary study line,
  // even before enough active long-haul workers can be measured. Later
  // extensions must serve actual workers rather than hypothetical crews.
  if(s.count[k])return
 }
 for(const o of here){
  if(o.haul<(r===1?7:6)||o.haul>38||risky(m,o.a)||m.rivalLand(o.a))continue
  let rich=0
  for(const v of here)if(Math.abs(v.a.x-o.a.x)<5&&Math.abs(v.a.y-o.a.y)<5)rich++
  const v=Math.min(rich,r===1?16:4)/(o.haul+gap(o.a,m.towns[0])*.6+14)
  if(v>score){score=v;best=o.a}
 }
 if(best)list.unshift({k,at:best,lo:1.5,hi:6,must:true})
}
// Free ground around a spot, to put barns where the fields will fit.
function open(w,a){
 let n=0
 for(let y=-7;y<=7;y+=2)for(let x=-7;x<=7;x+=2)if(w.free(Math.floor(a.x)+x,Math.floor(a.y)+y))n++
 return n
}
function plot(w,p,m,s){
 const barns=s.sites.filter(a=>!a.build&&dropFor({i:p.id,carry:0},a))
 let best=null,score=Infinity
 for(const b of barns){
  if(gap(b,m.towns[0])>60||risky(m,b))continue
  const spot=lot(w,p,m,s,'field',b,3,11,{tries:26,rank:a=>gap(a,b)})
  if(!spot)continue
  const v=gap(spot,b)+(b.k==='farm'?0:2.5)
  if(v<score){score=v;best=spot}
 }
 return best
}

// A disconnected paid housing plan cannot serve the current population
// bottleneck. Try one normal House near a genuinely eligible existing
// worker, preserving the old paid lot and the existing essential reserve.
export function recoverHousing(w,p,m,s){
 for(const u of housingRecoveryBuilders(w,p,m,s)){
  const spot=lot(w,p,m,s,'home',u,3,10,{tries:24,ok:site=>access(w,u,site,buildDistance)&&!risky(m,site)&&!m.rivalLand?.(site)})
  if(spot&&raise(w,p,m,{...s,hands:[u]},'home',spot,true))return true
 }
 return false
}

// This decision only selects an actually idle empty builder. The same
// ordinary paid construction routine is used; laden workers stay assigned.
export function rescueDropOff(w,p,m,s){
 const plan=strandedDropPlan(w,p,s,spot=>!risky(m,spot)&&!m.rivalLand?.(spot))
 if(!plan)return false
 return raise(w,p,m,{...s,hands:[plan.builder]},plan.k,plan.spot,true)
}

export function develop(w,p,m,s){
 if(!s.hands.length)return
 upkeep(w,p,m,s)
 const local=localContinuity(w,p)
 const jobs=()=>s.workers.filter(u=>u.job==='build'||local&&queuedCivilianSites(w,u).length>0).length
 const most=Math.max(1,Math.min(m.keen?12:9,Math.floor(s.workers.length/4)))
 // Building takes four times as long as it used to, so the builders are often
 // all busy. Urgent sites (a missing headquarters, air defense for a silo
 // under threat) still start then; everything else waits its turn.
 const urgent=jobs()>=most
 if(!urgent&&recoverHousing(w,p,m,s))return
 if(!urgent&&rescueDropOff(w,p,m,s))return
 if(!urgent&&w.tick-(m.oilAt||0)>=40){m.oilAt=w.tick;if(oilworks(w,p,m,s))return}
 let raised=0
 const tried=new Set()
 // Money for a later step is not touched by a cheap purchase now, except
 // the few that everything else depends on.
 const purse=m.hold?.slice()
 for(const v of agenda(w,p,m,s)){
  if(raised>=(s.workers.length>30?3:2)||jobs()>=most+(urgent?2:0))break
  if(urgent&&!v.must)continue
  const key=v.k+(v.at?.x??'')
  if(v.depotReserve&&s.sites.some(a=>a.k===v.k&&a.build))continue
  if(v.quickHousing&&s.sites.some(a=>['home','flats'].includes(a.k)&&a.build))continue
  if(tried.has(key))continue
  if(requirement(p,types[v.k],types)||types[v.k].age>p.era)continue
  if(v.economyExtra&&!elective(p,v.k,m)||v.depotReserve&&!affordable(p,v.k,v.depotReserve)){tried.add(key);continue}
  const basic=v.must||['home','flats','field','farm','camp'].includes(v.k)
  if(!affordable(p,v.k,basic?null:purse)){
   // Wait for the thing that matters most instead of buying around it.
   if(v.must&&v.k!=='refinery'){m.hold??=types[v.k].cost;break}
   tried.add(key);continue
  }
  let spot=v.exact||(v.crops?plot(w,p,m,s):lot(w,p,m,s,v.k,v.at,v.lo,v.hi,v))
  // A crowded rear district can lock out Logistics. Keep the same placement
  // rules but try the full town perimeter before giving up on research.
  if(!spot&&v.k==='university')spot=lot(w,p,m,s,v.k,v.at,v.lo,m.radius)
  if(!spot||!raise(w,p,m,s,v.k,spot,v.must)){
   if(v.k==='refinery')m.refineryMiss=(m.refineryMiss||0)+1
   tried.add(key);continue
  }
  raised++
 }
}

// Wells, pipes and repairs. The first field is by the headquarters; later
// ones follow the towns out, and every pump joins the same network.
function oilworks(w,p,m,s){
 const hands=s.hands.filter(u=>!s.hired.has(u.id)&&(!localContinuity(w,p)||!u.route.length))
 // A raid on the opening well must not interrupt repairs in another town.
 if(restoreSupply(w,p,s.sites,hands,a=>!risky(m,a)))return true
 if(risky(m,p.pad))return false
 const under=s.sites.some(o=>['oil','refinery','pipe'].includes(o.k)&&o.build)
 if(under)return false
 const refineries=s.sites.filter(a=>a.k==='refinery'&&!a.build),pumps=s.sites.filter(a=>a.k==='oil'&&!a.build)
 m.spent=!p.pad.stock
 if(!refineries.length){
  if(!pumps.length&&m.spent&&s.workers.length>12){
   const u=nearest(hands,p.pad);return !!u&&maintain(w,p,s.own,u)&&u.job==='build'
  }
  return false
 }
 const n=edge(w),cell=a=>Math.floor(a.x)+n*Math.floor(a.y)
 for(const o of pumps){
  if(o.linked||(o.tried||0)>w.tick)continue
  let best=null
  for(const r of [...refineries,...pumps.filter(a=>a.linked)].sort((a,b)=>sq(a,o)-sq(b,o)).slice(0,3)){
   if(gap(o,r)>52)continue
   const q=pipeQuote(w,p.id,cell(o),cell(r))
   if(q.valid&&(!best||q.route.length<best.length))best={end:cell(r),r,length:q.route.length}
  }
  o.tried=w.tick+300
  if(!best)continue
  const crew=builders(w,s,o,2)
  if(!crew.length)continue
  w.command(p.id,{kind:'build',what:'pipe',ids:crew.map(u=>u.id),target:cell(o),x:best.r.x*100,y:best.r.y*100})
  if(crew.some(u=>u.job==='build'))return true
 }
 const live=pumps.filter(o=>w.reserves.get(cell(o))?.stock).length
 const want=Math.min(m.keen?6:4,2+Math.floor(s.age/5))
 if(live>=want||s.workers.length<26||!affordable(p,'oil',m.hold))return false
 let pad=null,score=Infinity
 for(const a of w.reserves.values()){
  if(!a.stock||m.rivalLand(a)||risky(m,a))continue
  const d=Math.min(...m.towns.map(t=>gap(t,a))),line=Math.min(...refineries.map(r=>gap(r,a)),...pumps.filter(o=>o.linked).map(o=>gap(o,a)))
  if(d>46||line>50||d+line>=score||!w.site('oil',{...a,size:3}))continue
  score=d+line;pad=a
 }
 if(!pad)return false
 return raise(w,p,m,s,'oil',{x:pad.x,y:pad.y,size:3})
}

// Found a town where steel, oil and timber lie together and no rival is
// closer. It gets its own homes, fields, guards and town center.
export function expand(w,p,m,s){
 for(const t of m.towns.slice(1)){
  const hall=w.ids[t.id]
  if(hall?.hp>0){t.open=!hall.build}
  else if(t.id){t.lost=true}
 }
 m.towns=m.towns.filter(t=>!t.lost)
 const halls=m.towns.length-1,most=m.keen?3:2
 if(halls>=most||s.age<4.5+halls*4||s.workers.length<26+halls*12||w.tick<(m.surveyAt||0)||m.threats.some(groundDanger))return
 const room=w.room
 const ambitious=p.bot&&!p.dead&&!p.forfeit&&!p.god&&room.mode===1&&room.conquest===true&&room.hard===true&&
  !room.scenario&&!room.front&&!room.city&&!room.stress&&!room.regicide&&!room.deathMatch&&
  (room.victory==null||['conquest','hq','time','prosperity'].includes(room.victory))
 const cost=types.townCenter.cost
 if(!cost.every((v,r)=>p.stock[r]>=v+(m.hold?.[r]||0)*(r===4?0:1))||p.stock[4]<cost[4])return
 // No available civilian builder is a transient shortage, not evidence
 // that a valuable resource anchor can never host a town. Defer before
 // survey RNG or the established genuinely failed-site blacklist.
 const hands=ambitious?s.hands.filter(u=>!u.cargo&&!u.route.length&&!s.hired.has(u.id)):null
 if((ambitious||localCivilianResearch(w,p)&&room.localPlaytestRulesVersion===1&&room.civilianPlanner===1&&room.mode===0&&!room.watch&&!room.scenario)&&
  !(hands?hands.length:s.hands.some(u=>!u.cargo&&!u.route.length&&!s.hired.has(u.id))))return
 m.surveyAt=w.tick+200
 let best=null,score=0
 const ranked=ambitious?[]:null,pads=[...w.reserves.values()].filter(a=>a.stock)
 for(const a of [...m.deposits,...pads]){
  const d=Math.min(...m.towns.map(t=>gap(t,a)))
  if(d<25||gap(a,p.origin)>95||m.rivalLand(a)||m.taken.has(a.id))continue
  let value=0
  for(const b of m.deposits)if(Math.abs(b.x-a.x)<11&&Math.abs(b.y-a.y)<11)value+=b.stock
  for(const b of pads)if(gap(a,b)<17)value+=4200
  const v=Math.min(value,26000)/(gap(a,p.origin)+20)
  if(ranked&&v>0)ranked.push({a,v})
  if(v>score){score=v;best=a}
 }
 if(!best){m.surveyAt=w.tick+1200;return}
 let spot=lot(w,p,m,s,'townCenter',best,4,10,{tries:70}),crew=s,selected=best
 const reserve=ambitious?[80,140,90,0,100].map((v,r)=>v+(m.hold?.[r]||0)):null
 if(ambitious&&(!spot||!builders(w,s,spot).length)&&!w.limitReason(p,'townCenter')&&affordable(p,'townCenter',reserve)){
  // The first legal lot can be across an impassable channel, or its
  // entire footprint may be blocked. Recover only this already-funded
  // settlement opportunity, keeping essential next purchases plus a
  // modest working cushion. Search the same cluster or at most two
  // distinct alternatives from the original civilian resource ranking.
  const rng=w.random.state,ok=site=>!m.rivalLand(site)&&hands.some(u=>access(w,u,site,buildDistance))
  let fallback=spot?lot(w,p,m,s,'townCenter',best,4,10,{tries:40,ok}):null
  if(!fallback){
   const checked=[best]
   ranked.sort((a,b)=>b.v-a.v)
   for(const {a} of ranked){
    if(checked.length>=3)break
    if(checked.some(b=>gap(a,b)<10))continue
    checked.push(a)
    fallback=lot(w,p,m,s,'townCenter',a,4,10,{tries:40,ok})
    if(fallback){selected=a;break}
   }
  }
  // The bounded alternative search is deterministic, but merely looking
  // for a second lot must not perturb the dice used by other settlements.
  // Only the ordinary paid building command can change gameplay state.
  w.random.state=rng
  if(fallback){spot=fallback;crew={...s,hands}}
 }
 if(!spot||!raise(w,p,m,crew,'townCenter',spot)){m.taken.add(best.id);return}
 if(selected!==best)m.taken.add(best.id)
 const hall=w.owned.at(-1)
 m.towns.push({x:spot.x,y:spot.y,id:hall.id,open:false})
}

// ---- Trade ----------------------------------------------------------------
// A failed original dry lot search can spend a few typed mixed quotes,
// but never launch hundreds of extra corridor searches per planner pulse.
const MIXED_LOT_QUOTES=8
// Two markets a good distance apart, a road between them and a column of
// trucks. The far end sits in another town, or out behind the city.
export function freight(w,p,m,s){
 if(w.islands)return seaFreight(w,p,m,s)
 const merchant=m.economy===MERCHANT
 if(!p.era||s.workers.length<(merchant?20:24)||s.age<4||m.hold===types.ind.cost)return
 // Earlier freight investment is elective rather than a new demand that
 // can drain a developing town. Continue any active route normally.
 if(merchant&&!m.trade?.a&&!m.trade?.b&&s.age<5.5&&!elective(p,'market',m))return
 const t=m.trade??={}
 const live=id=>w.ids[id]?.hp>0&&w.ids[id]
 let a=live(t.a),b=live(t.b)
 if(t.a&&!a)t.a=0
 if(t.b&&!b){t.b=0;t.road=0}
 const place=(at,lo,hi,options)=>{
  const spot=lot(w,p,m,s,'market',at,lo,hi,options)
  return spot&&raise(w,p,m,s,'market',spot)?w.owned.at(-1).id:0
 }
 const home=m.towns[0]
 // The market the city already has is as good an end as any.
 if(b&&!t.a){
  const partners=s.sites.filter(v=>v.k==='market'&&v!==b&&gap(v,b)>=22).sort((v,u)=>gap(v,b)-gap(u,b))
  a=partners.find(v=>roadway(w,p,v,b))
  if(!a&&mixedFreightAllowed(w,p))a=partners.find(v=>mixedRoadway(w,p,v,b))
  if(a)t.a=a.id
 }
 if((!t.b||!t.a)&&(w.tick<(t.wait||0)||!affordable(p,'market',m.hold)))return
 if(!t.b){
  m.haul=0
  if(s.age<(merchant?4.5:5.5))return
  if(merchant&&s.age<5.5&&!elective(p,'market',m))return
  t.wait=w.tick+200
  // A long haul pays best. Prefer our other towns, then the side of the map
  // the enemy has to cross our city to reach.
  const n=edge(w),rivals=w.players.filter(q=>!q.dead&&!w.allied(q.id,p.id)),spots=[]
  for(let i=0;i<20;i++)for(const r of [50,42,34]){
   const at={x:home.x+Math.cos(i*Math.PI/10)*r,y:home.y+Math.sin(i*Math.PI/10)*r}
   if(at.x<9||at.y<9||at.x>n-9||at.y>n-9||m.rivalLand(at))continue
   const town=m.towns.some((v,j)=>j&&v.open&&gap(v,at)<15)
   spots.push({at,v:r*.5+Math.min(80,...rivals.map(q=>gap(q.origin,at)))*.5+(town?22:0)+w.random()*6})
  }
  // Only where a road can reach: a pipeline or a river can wall a lot off.
  const from=a?[a]:s.sites.filter(v=>v.k==='market'&&!v.ghost&&!v.build)
  // After repeated failed routes the existing market may be boxed in.
  // Start a new pair instead; the second anchor must still reach it.
  const ok=from.length&&(t.tries||0)<3?spot=>from.some(v=>roadway(w,p,v,spot)):undefined
  // Work down the list over successive tries, so a few blocked favourites
  // can't keep the road from ever being built.
  const ranked=spots.sort((x,y)=>y.v-x.v),from5=((t.tries=(t.tries||0)+1)-1)%4*5
  const shortlist=ranked.slice(from5,from5+5)
  for(const {at} of shortlist)if((t.b=place(at,0,9,{tries:24,ok})))break
  // Try the exact old market search first; only a failed dry search may
  // consider a mixed alternative in the explicit local bot scope.
  if(!t.b&&ok&&mixedFreightAllowed(w,p)){
   let left=MIXED_LOT_QUOTES
   const mixedOk=spot=>from.some(v=>left>0&&(--left,mixedRoadway(w,p,v,spot)))
   for(const {at} of shortlist){if(!left||(t.b=place(at,0,9,{tries:24,ok:mixedOk})))break}
  }
  if(t.b)t.tries=0
  // Walled in: next time start from a market somewhere else.
  if(!t.b&&a)t.a=0
  return
 }
 if(!b)return
 if(!t.a){
  const dir=Math.atan2(b.y-home.y,b.x-home.x)
  t.wait=w.tick+100
  const hi=Math.max(14,Math.min(34,gap(home,b)-23)),options={dir,spread:1.4,tries:120,rank:v=>gap(v,b)*.35+gap(v,home)}
  t.a=place(home,9,hi,{...options,ok:v=>!!roadway(w,p,v,b)})
  if(!t.a&&mixedFreightAllowed(w,p)){
   let left=MIXED_LOT_QUOTES
   t.a=place(home,9,hi,{...options,ok:v=>left>0&&(--left,!!mixedRoadway(w,p,v,b))})
  }
  // No reachable lot at home for this partner: give it up and look again.
  if(t.a)t.miss=0
  else if((t.miss=(t.miss||0)+1)>3){t.miss=0;t.b=0}
  return
 }
 if(!a||a.build||b.build)return
 if(!linked(w,a,b)){
  if(w.tick<(t.wait||0)||m.threats.some(groundDanger))return
  if(s.sites.some(o=>o.build&&(o.k==='road'||mixedFreightAllowed(w,p)&&o.k==='bridge'&&o.roadCorridor))){t.wait=w.tick+50;return}
  t.wait=w.tick+400
  const path=freightRoadway(w,p,a,b)
  // No way through, or it keeps getting cut: look for another pair of sites.
  // With no way at all, a pipeline or the city has walled one end in.
  if(!path||(t.failed||0)>4){t.failed=0;t.b=0;t.a=0;return}
  const fresh=path.fresh
  const roadReserve=merchant?electiveReserve(m):m.hold
  if(path.mixed){
   // The complete, actual typed corridor must be affordable over the same
   // existing elective reserve. A blocked/short quote is not a failed
   // purchase; wait without replacing partners or reserving foundations.
   if(!path.quote.valid||!path.quote.cost.every((c,r)=>p.stock[r]>=c+(roadReserve?.[r]||0))){t.wait=w.tick+60;return}
   const idle=s.hands.filter(u=>u.i===p.id&&u.k==='worker'&&u.job==='idle'&&!u.busy&&!u.task&&!u.move&&!u.cargo&&!u.route?.length&&!u.follow?.length&&!u.project&&!u.fieldReplantWait&&!(u.fled>w.tick)&&!u.defending)
   const crew=builders(w,{...s,hands:idle},a,Math.max(2,Math.min(5,Math.ceil(fresh/12))),'road')
   if(!crew.length){t.wait=w.tick+60;return}
   const n=edge(w),to=path.to
   // One ordinary authoritative plan, not a sequence that can charge a
   // partial corridor. Existing builder access/labor/receipt paths own it.
   if(!w.command(p.id,{kind:'buildInfrastructure',what:'road',ids:crew.map(u=>u.id),target:path.from,x:(to%n+.5)*100,y:(Math.floor(to/n)+.5)*100,queue:false})){t.wait=w.tick+60;return}
   t.failed=(t.failed||0)+1
   for(const u of crew)s.hired.add(u.id)
   return
  }
  if(!types.road.cost.every((c,r)=>p.stock[r]>=c*fresh+(roadReserve?.[r]||0))){t.wait=w.tick+60;return}
  t.failed=(t.failed||0)+1
  const crew=builders(w,s,a,Math.max(2,Math.min(5,Math.ceil(fresh/12))))
  if(!crew.length)return
  let first=true
  for(const [from,to] of path.legs){
   const n=edge(w)
   w.command(p.id,{kind:'build',what:'road',ids:crew.map(u=>u.id),target:from,x:(to%n+.5)*100,y:(Math.floor(to/n)+.5)*100,queue:!first})
   first=false
  }
  for(const u of crew)s.hired.add(u.id)
  return
 }
 t.failed=0;t.open=true
 const most=m.haul=Math.min(m.keen?16:10,Math.floor(s.workers.length/4),Math.floor(gap(a,b)/2.6))
 if(!(a.rally?.id===b.id))w.command(p.id,{kind:'go',ids:[a.id],what:'line',target:b.id,x:b.x*100,y:b.y*100})
 const trucks=s.own.filter(u=>u.k==='trade')
 for(const u of trucks)if(u.job==='idle')w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:b.id,x:b.x*100,y:b.y*100})
 if((s.count.trade||0)<most&&!a.q.length&&(merchant?elective(p,'trade',m):affordable(p,'trade',m.hold))&&p.used+p.pending<(merchant?Math.min(p.cap,m.limit):p.cap))
  w.command(p.id,{kind:'train',ids:[a.id],what:'trade',x:0,y:0})
}
// Both explicit local rules and an actual computer player are required.
// The original dry plan remains the first choice, even with both enabled.
export const mixedFreightAllowed=(w,p)=>!!p?.bot&&!p.god&&activeLocalPlaytestRoom(w.room)&&unifiedRoads(w.room)&&w.room.civilianPlanner===1
export function freightRoadway(w,p,a,b){
 const dry=roadway(w,p,a,b)
 return dry||!mixedFreightAllowed(w,p)?dry:mixedRoadway(w,p,a,b)
}
function mixedRoadway(w,p,a,b){
 const n=edge(w),cell=o=>Math.floor(o.x)+Math.floor(o.y)*n,from=cell(a),to=cell(b)
 const quote=infrastructureQuote(w,p.id,from,to,n)
 // A prospective pair may not yet have funds or a clear plate. Retain its
 // genuine geometrical route; the completed-market attempt will re-quote.
 // Never change the dry-only route planner or add a new dry alternative.
 if(!quote.bridgeCount||!quote.segments.length||!(quote.valid||quote.reason==='supplies'||quote.reason==='occupied'))return null
 return {mixed:true,from,to,fresh:quote.segments.length,quote}
}
// Cheapest route for a road: open ground, few bends, off the city's lanes.
export function roadway(w,p,a,b){
 // One step is a whole plate: two tiles on the even grid. Each plate is
 // named by its upper left tile.
 const n=edge(w),dirs=[2,2*n,-2,-2*n],faces=[1,n,-1,-n]
 const at=j=>w.ids[w.fields[j]]
 const own=j=>{const v=at(j);return v&&v.i===p.id&&(v.k==='road'||v.k==='bridge')}
 const plate=j=>j-(j%n&1)-(Math.floor(j/n)&1)*n
 const open=j=>{
  const x=j%n,y=Math.floor(j/n)
  if(!(x>4&&y>4&&x<n-6&&y<n-6))return false
  if(own(j))return true
  for(const t of [j,j+1,j+n,j+n+1])if(!w.land[t]||w.block[t]||w.oilLand[t]||w.fields[t])return false
  return true
 }
 const lo=[Math.min(a.x,b.x)-24,Math.min(a.y,b.y)-24],hi=[Math.max(a.x,b.x)+24,Math.max(a.y,b.y)+24]
 const inside=j=>j%n>=lo[0]&&j%n<=hi[0]&&j/n>=lo[1]&&j/n<=hi[1]
 const cost=new Map(),from=new Map(),queue=[]
 const push=(key,c,prev)=>{
  if(cost.has(key)&&cost.get(key)<=c)return
  cost.set(key,c);from.set(key,prev);(queue[c]??=[]).push(key)
 }
 const ends=new Set()
 w.footprint(b,j=>{for(const d of faces)ends.add(plate(j+d))})
 w.footprint(a,j=>faces.forEach((d,i)=>{const t=plate(j+d);if(open(t))push(t*4+i,own(t)?1:4,-1)}))
 for(let c=0;c<queue.length;c++)for(let q=0;q<(queue[c]?.length||0);q++){
  const key=queue[c][q]
  if(cost.get(key)!==c)continue
  const j=Math.floor(key/4),i=key%4
  if(ends.has(j)){
   const cells=[]
   for(let k=key;k!==-1;k=from.get(k)){const t=Math.floor(k/4);if(cells.at(-1)!==t)cells.push(t)}
   cells.reverse()
   const legs=[]
   for(let h=0;h<cells.length;){
    let e=h+1
    const step=cells[h+1]-cells[h]
    while(e<cells.length&&cells[e]-cells[e-1]===step&&e-h<50)e++
    e--
    legs.push([cells[h],cells[Math.max(e,h)]])
    if(e<=h)break
    if(e===cells.length-1)break
    h=e
   }
   return {legs,cells,fresh:cells.filter(t=>!own(t)).length}
  }
  for(let d=0;d<4;d++){
   if((d+2)%4===i)continue
   const t=j+dirs[d]
   if(!inside(t)||!open(t))continue
   let near=0
   for(const e of dirs)if(w.block[t+e]||w.block[t+e+1+n])near=2
   push(t*4+d,c+(own(t)?1:4)+(d===i?0:9)+near,key)
  }
 }
 return null
}
function seaFreight(w,p,m,s){
 if(s.workers.length<18){earlyIslandFishing(w,p,m,s);return}
 const ends=s.sites.filter(a=>a.k==='port'&&!a.build)
 // With the fishing dock folded into the naval yard, the warship yard nearest
 // home keeps building the navy; the farthest one fishes and ships freight.
 if(ends.length<2){earlyIslandFishing(w,p,m,s);return}
 const dock=ends.slice().sort((a,b)=>gap(b,p.hq||b)-gap(a,p.hq||a))[0]
 const other=ends.filter(a=>a!==dock&&gap(a,dock)>=8).sort((a,b)=>gap(b,dock)-gap(a,dock))[0]
 const cargoPlanner=civilianCargoPlanner(w,p,ends,dock,other)
 // Boats that fish keep the city fed without any more land.
 const boats=s.own.filter(u=>u.k==='fishing')
 for(const u of boats)if(u.job==='idle')w.command(p.id,{kind:'up',ids:[u.id],what:'fish',x:0,y:0})
 for(const u of s.own)if(u.k==='cargo'&&u.job==='idle'&&other){
  const target=cargoPlanner?cargoPlanner.destination(u):other
  if(target)w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:target.id,x:target.x*100,y:target.y*100})
 }
 if(p.used+p.pending>=p.cap)return
 for(const a of [dock].filter(a=>!a.q.length)){
  if((s.count.fishing||0)<(m.keen?12:8)&&affordable(p,'fishing',m.hold))w.command(p.id,{kind:'train',ids:[a.id],what:'fishing',x:0,y:0})
  else if(other&&p.era&&(s.count.cargo||0)<(m.keen?6:4)&&affordable(p,'cargo',m.hold)){
   const choice=cargoPlanner?cargoPlanner.productionChoice():{port:a,fallback:false}
   if(!choice)continue
   const producer=choice.port,before=producer.q.length
   w.command(p.id,{kind:'train',ids:[producer.id],what:'cargo',x:0,y:0})
   if(choice.fallback){
    const q=producer.q.at(-1),cost=price(p,'cargo')
    if(producer.q.length>before&&q.k==='cargo'&&q.paid?.length===cost.length&&q.paid.every((v,r)=>v===cost[r]))s.count.cargo=(s.count.cargo||0)+1
    continue
   }
  }else continue
  s.count.fishing=(s.count.fishing||0)+1
 }
}

// The opt-in local civilian planner may finish a legal current study
// with one ordinary market lot, retaining the complete study and cash
// reserves. No general cash-floor relaxation or speculative sales.
function studyShortfall(w,p,m,s,market){
 const room=w.room,key=m.studyGoal
 if(!localCivilianResearch(w,p)||room.localPlaytestRulesVersion!==1||room.civilianPlanner!==1||room.mode!==0||room.watch||room.scenario)return
 if(!CIVILIAN_STUDIES.includes(key)||m.studyPlan?.key!==key||m.studyPlan.last!==w.tick||p.tech[key]||s.count[key]||market.i!==p.id||market.hp<=0||market.plan||market.ghost)return
 const cost=price(p,key),hold=m.hold
 if(!Array.isArray(hold)||hold.length!==cost.length||!hold.every((v,r)=>v===cost[r]+(r===0&&m.economy===SCHOLAR?SCHOLAR_FOOD:0)))return
 if(!s.sites.some(a=>a.k===types[key].facility&&a.i===p.id&&a.hp>0&&!a.build&&!a.plan&&!a.ghost&&!a.q.length&&w.orders(a).includes(key)))return
 const missing=[0,1,2,3].filter(r=>p.stock[r]<hold[r])
 if(missing.length!==1)return
 const r=missing[0],q=quote(w.market,r)
 if(hold[r]-p.stock[r]>LOT||w.market.price[r]>=BASE[r]*2.2||p.stock[TAX]-q.buy<(hold[TAX]||0)+80)return
 return r
}
// The shared market: sell what piles up, buy what holds the plan back.
export function exchange(w,p,m,s){
 const market=s.sites.find(a=>a.k==='market'&&!a.build)
 if(!market)return
 const trade=what=>{const before=s.flow?p.stock.slice():null;w.command(p.id,{kind:'up',ids:[market.id],what});if(before)flowMarketReceipt(m,s,what,before,p.stock)}
 const shortfall=studyShortfall(w,p,m,s,market)
 if(shortfall!==undefined){trade('buy'+shortfall);return}
 const saving=m.hold&&m.hold[TAX]>p.stock[TAX]
 const floor=[0,1,2,3].map(r=>Math.max(saving?m.want[r]*.6:m.want[r]*1.15,(m.hold?.[r]||0)+60))
 for(let i=0;i<(m.keen?4:3);i++){
  // Goods the next step needs, then an empty store that stops everything.
  const cushion=saving&&m.hold[TAX]>2000?Infinity:Math.max(200,(m.hold?.[TAX]||0)+120)
  // Merchant tries the genuine Food shortage first, still respecting
  // ordinary live prices and the same protected Money/next-step reserve.
  if(m.economy===MERCHANT&&p.stock[0]<80&&p.stock[TAX]-quote(w.market,0).buy>=cushion&&w.market.price[0]<BASE[0]*2.2){trade('buy0');continue}
  const short=[0,1,2,3].map(r=>{
   const line=Math.max(m.hold?.[r]||0,r===3?p.era&&s.done.mill?180:0:m.want[r]*(m.economy===MERCHANT?(r===0?.42:.35):.3))
   return {r,gap:(line-p.stock[r])/(line||1)}
  }).filter(v=>v.gap>0&&p.stock[TAX]-quote(w.market,v.r).buy>=cushion&&w.market.price[v.r]<BASE[v.r]*2.2).sort((a,b)=>b.gap-a.gap)[0]
  if(short){trade('buy'+short.r);continue}
  const spare=[0,1,2,3].filter(r=>p.stock[r]>=floor[r]+100&&(r!==3||p.stock[3]>1500))
   .map(r=>({r,v:(p.stock[r]-floor[r])/floor[r]*w.market.price[r]/BASE[r]})).sort((a,b)=>b.v-a.v)[0]
  if(!spare)return
  const deep=p.stock[spare.r]>floor[spare.r]*2.2
  if(saving||p.stock[TAX]<600||deep&&w.market.price[spare.r]>BASE[spare.r]*.55)trade('sell'+spare.r)
  else return
 }
}

export function runCity(w,p,m,s){
 survey(w,p,m,s)
 m.guns=foes(m,e=>(e.b||w.tick-e.t<200)&&armed(e)&&groundDanger(e))
 m.wellLot=!s.count.refinery&&p.pad.stock?p.pad:null
 if(w.wonder&&!p.wonderId&&w.wonder.cost.every((v,j)=>p.stock[j]>=v)){
  const site=s.sites.find(a=>a.k==='university'&&!a.build&&!a.plan)
  if(site)w.command(p.id,{kind:'up',what:'wonder',ids:[site.id],x:0,y:0})
 }
 m.hold=goal(w,p,m,s)
 if(m.studyPlan&&!m.studyGoal)delete m.studyPlan
 const size=Math.min(1,p.used/220)
 m.want=p.era?[420+size*900,360+size*380,360+size*700]:[380,330,220]
 if(m.hold)for(const r of [0,1,2])m.want[r]=Math.max(m.want[r],m.hold[r]*1.25)
 flowBegin(w,p,m,s)
 exchange(w,p,m,s)
 expand(w,p,m,s)
 develop(w,p,m,s)
 freight(w,p,m,s)
 employ(w,p,m,s)
 flowEndCity(w,p,m,s)
 s.income=income(p)
}
