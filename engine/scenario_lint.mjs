// Advisory editor diagnostics on the actual validated tick-zero World.
// No simulation steps, commands, automated fixes, cache/file/relay access.
import {scenarioFairness} from './scenario_world.mjs'
import {access} from './economy.mjs'
import {price,types} from './roster.mjs'
import {spec} from './doctrine.mjs'
import {requirement,unavailable} from './rules.mjs'
import {islandMap} from './islands.mjs'
const resourceNames=['Food','Timber','Steel','Oil','Money']
const tile=o=>[Math.floor(o.x),Math.floor(o.y)]
// Actual land + completed bridge topology ONLY. Ignore potentially removable
// obstacles; this is not a claim that an arbitrary current route is clear.
function startLandGroups(w){
 const n=w.n,labels=new Int32Array(n*n),queue=new Int32Array(n*n),walkable=new Uint8Array(n*n)
 for(let j=0;j<walkable.length;j++){
  const surface=w.ids[w.fields[j]]
  walkable[j]=+(!!w.land[j]||surface?.k==='bridge'&&!surface.build&&surface.hp>0)
 }
 const groups=[],seatGroups=[]
 for(const [seat,[x,y]] of w.bases.entries()){
  const at=Math.floor(x)+Math.floor(y)*n
  if(!walkable[at]){seatGroups[seat]=null;continue}
  let id=labels[at]
  if(!id){
   id=groups.length+1;let end=1;queue[0]=at;labels[at]=id
   const add=j=>{if(j>=0&&j<labels.length&&!labels[j]&&walkable[j]){labels[j]=id;queue[end++]=j}}
   for(let head=0;head<end;head++){
    const j=queue[head],x=j%n
    add(j-n);add(j+n);if(x>0)add(j-1);if(x<n-1)add(j+1)
   }
   groups.push({id:id-1,tiles:end,seats:[]})
  }
  seatGroups[seat]=id-1;groups[id-1].seats.push(seat)
 }
 return {groups,seatGroups}
}
export function scenarioLint(w){
 if(!w?.room?.scenario||w.tick!==0)throw Error('Playability check requires a validated scenario opening.')
 // Economy access lazily caches region labels. Preserve the actual World
 // cache identity and shape, even for V1 openings with no precomputed labels.
 const had=Object.hasOwn(w,'regions'),prior=w.regions
 try{w.regions={...prior};return inspect(w)}
 finally{if(had)w.regions=prior;else delete w.regions}
}
// Optimistic objective reachability. Audience controls visibility, not the
// actual completion predicate. Treat every non-objective condition as
// potentially satisfiable; this detects structural dead ends only, never
// predicts whether a timer, stock, site or region goal will be achieved.
function objectiveDependencies(document,add){
 if(!document)return
 const {objectives,triggers}=document,producers=new Set(),reachable=new Set(),flow=document.version===4
 const enabled=flow?new Set(triggers.filter(t=>t.initiallyEnabled).map(t=>t.id)):null
 const rows=triggers.map(t=>({trigger:t,requires:[...new Set(t.when.filter(c=>c.kind==='objectiveComplete').map(c=>c.objective))],completes:[...new Set(t.effects.filter(e=>e.kind==='complete').map(e=>e.objective))]}))
 for(const row of rows)for(const id of row.completes)producers.add(id)
 // A trigger may have an alternative producer for the same objective. Use
 // a least fixed point rather than walking one arbitrarily chosen producer.
 // Every successful pass adds at least one of the at-most-16 objectives.
 let changed=true
 while(changed){
  changed=false
  for(const row of rows)if((!flow||enabled.has(row.trigger.id))&&row.requires.every(id=>reachable.has(id))){
   for(const id of row.completes)if(!reachable.has(id)){reachable.add(id);changed=true}
   // Optimistic activation graph: ignore disabling and actual event timing.
   if(flow)for(const e of row.trigger.effects)if(e.kind==='setTriggerEnabled'&&e.enabled&&!enabled.has(e.trigger)){enabled.add(e.trigger);changed=true}
  }
 }
 if(flow)for(const row of rows)if(!enabled.has(row.trigger.id)){
  const t=row.trigger
  add('trigger-never-enabled','warning',null,null,'Trigger "'+t.name+'" ['+t.id+'] has no reachable initially enabled activation path.','Enable it at the start or add a reachable Enable trigger effect. This is an optimistic structural check, not a timing prediction.',{triggerId:t.id},row.completes)
 }
 for(const o of objectives)if(!producers.has(o.id)){
  const audience=o.audience==='all'?'all players':'Player '+(o.audience+1)
  add('objective-no-completion','warning',null,null,'Objective "'+o.title+'" ['+o.id+'] ('+audience+') has no trigger that completes it.','Add a Complete objective effect in an appropriate trigger, or remove the unused objective.',{objectiveId:o.id,audience:o.audience},[o.id])
 }
 // Group triggers that share the same unsatisfiable prerequisites. A blocked
 // alternative producer does not make an objective unreachable if another
 // trigger can complete it. Effects other than completion are still blocked.
 const groups=new Map()
 for(const row of rows){
  const missing=row.requires.filter(id=>!reachable.has(id)).sort()
  if(!missing.length)continue
  const key=missing.join(',');if(!groups.has(key))groups.set(key,{missing,rows:[]})
  groups.get(key).rows.push(row)
 }
 for(const {missing,rows:blocked} of groups.values()){
  const affected=[...new Set(blocked.flatMap(row=>row.completes).filter(id=>!reachable.has(id)))].sort()
  const labels=blocked.map(row=>'"'+row.trigger.name+'" ['+row.trigger.id+']').join(', ')
  const triggerIds=blocked.map(row=>row.trigger.id)
  add('objective-dependency-blocked','warning',null,null,(blocked.length===1?'Trigger ':'Triggers ')+labels+' require'+(blocked.length===1?'s':'')+' objective'+(missing.length===1?' ':'s ')+missing.join(', ')+' that cannot be completed from any reachable trigger. Their effects cannot run.','Complete the required objective through a reachable trigger, or revise these prerequisites. Other conditions have not been judged.',{triggerIds,requiredObjectives:missing,unreachableCompletions:affected},[...new Set([...missing,...affected])])
 }
}
function inspect(w){
 const s=w.room.scenario,nearby=w.scenarioLayout?.fairness??scenarioFairness(w,false),{groups,seatGroups}=startLandGroups(w)
 const issues=[],seats=[],alliances=new Set(w.alliance)
 const add=(code,severity,seat,at,message,suggestion,details={},objectives=[])=>issues.push({code,severity,seat,tile:at,objectives,message,suggestion,details})
 const objectives=s.triggers?.objectives??[]
 if(alliances.size<2)add('single-alliance','warning',null,null,'All starting seats share one actual alliance. Normal match settlement awards the win on the first tick, before authored objectives can advance.','Assign at least two opposing actual alliances or add a separate passive opponent; team 0 normally means free-for-all.',{allianceCount:alliances.size},objectives.map(o=>o.id))
 if(groups.length>1){
  const separate=groups.map(g=>g.seats.map(i=>i+1).join(', ')).join(' / ')
  add('separate-land-starts',islandMap(w.room.map)?'info':'warning',null,null,'Starting headquarters lie on '+groups.length+' separate land/bridge-connected areas (seats '+separate+').','This can be intentional for islands or remote cities. If land access is intended, add a dry corridor or compatible bridge, then check again.',{groups:groups.map(g=>({id:g.id,tiles:g.tiles,seats:g.seats.slice()})),terrainOnly:true})
 }
 const workers=Array.from({length:w.players.length},()=>[]),centers=Array.from({length:w.players.length},()=>[])
 for(const o of w.owned)if(o.hp>0&&o.i>=0){
  if(o.k==='worker'&&!o.inside)workers[o.i].push(o)
  if((o.k==='hq'||o.k==='townCenter')&&!o.build)centers[o.i].push(o)
 }
 for(const p of w.players){
  const i=p.id,at=w.bases[i].slice(),r=nearby.rows.find(x=>x.seat===i),crew=workers[i],hubs=centers[i]
  const cost=price(p,'worker'),workerPop=types.worker.pop||1
  const short=resourceNames.map((resource,k)=>({resource,amount:Math.max(0,Math.ceil((cost[k]||0)-(p.stock[k]||0)))})).filter(x=>x.amount>0)
  const producerCount=hubs.filter(o=>w.orders(o).includes('worker')).length
  const allowed=!requirement(p,types.worker,types)&&!w.limitReason(p,'worker')
  const room=p.cap-p.used-p.pending,canQueue=producerCount>0&&allowed&&room>=workerPop&&!short.length
  const unconnected=crew.filter(u=>!hubs.some(h=>access(w,u,h)))
  const nearReport={stock:r.stock.slice(),fields:r.fields,nearest:r.nearest.slice(),oilStock:r.oilStock}
  seats.push({seat:i,tile:at,landGroup:seatGroups[i],workerCount:crew.length,workersWithoutHQRoute:unconnected.length,workerProducers:producerCount,
   population:{used:p.used,pending:p.pending,capacity:p.cap,globalLimit:w.pop,free:room,workerCost:cost,workerCanQueue:canQueue,workerMissingStock:short},nearby:nearReport})
  if(r.workerExit===false)add('no-hq-worker-exit','warning',i,at,'This headquarters has no legal adjacent worker exit.','Clear ground or an obstructing asset next to the headquarters.')
  for(let resource=0;resource<3;resource++)if(!r.stock[resource]&&!(resource===0&&r.fields)){
   const blankCanvas=s.template.kind==='blank'&&!s.resources.length&&!s.sites.length
   add('no-nearby-resource',blankCanvas?'info':'warning',i,at,'No reachable finite '+resourceNames[resource]+' deposit'+(resource===0?' or completed field':'')+' within 24 tiles of this headquarters.','Add a reachable nearby '+resourceNames[resource].toLowerCase()+(resource===0?' source or completed field.':' deposit.')+' Distant resources or intentional scarcity may be valid for this scenario.',{resource:resourceNames[resource],radius:24})
  }
  if(!crew.length){
   if(canQueue)add('no-starting-workers','info',i,at,'This seat begins without a worker but can queue one immediately.','Add a starting worker for immediate building and resource gathering, or keep the minimal opening intentionally.',{workerCanQueue:true})
   else{
    const reasons=[]
    if(!producerCount)reasons.push('no eligible worker producer')
    if(!allowed)reasons.push('worker unavailable')
    if(room<workerPop)reasons.push('no free population')
    if(short.length)reasons.push('insufficient current '+short.map(r=>r.resource.toLowerCase()).join(', '))
    add('worker-training-blocked','warning',i,at,'No starting worker, and a worker cannot be queued immediately: '+reasons.join('; ')+'.','Add a worker, sufficient opening supplies or housing as appropriate. Future income, transport or authored grants may deliberately resolve this.',{workerCanQueue:false,reasons,workerMissingStock:short})
   }
  }else if(room<workerPop)add('opening-population-full','info',i,at,'Starting population leaves no space for another worker order.','If immediate growth is intended, add housing or raise the global population limit if it is binding.',{used:p.used,pending:p.pending,capacity:p.cap,globalLimit:w.pop})
  if(unconnected.length)add('workers-no-hq-route','info',i,tile(unconnected[0]),unconnected.length+' starting worker'+(unconnected.length===1?' has':'s have')+' no current ground route to an owned headquarters or town center.','Remote settlements, transport or separate resource camps may be intentional. Add an accessible town center or clear a ground route if needed.',{workerCount:crew.length,affectedCount:unconnected.length})
 }
 // Same opening fairness comparison as the existing strict validator;
 // retain advisory semantics where the author chose asymmetric starts.
 for(let r=0;r<3;r++){
  if(r===0&&nearby.rows.some(row=>row.fields))continue
  const values=nearby.rows.map(row=>row.stock[r]),lo=Math.min(...values),hi=Math.max(...values)
  if(lo>0&&hi>lo*3)add('nearby-resource-imbalance','warning',null,null,'Nearby reachable '+resourceNames[r]+' stock varies by more than 3× between starts.','Review unequal deposits if balance is intended; an asymmetric scenario may keep this unchanged.',{resource:resourceNames[r],minimum:lo,maximum:hi,stockBySeat:values})
 }
 if(nearby.rows.every(r=>r.fields>0)){
  const fields=nearby.rows.map(r=>r.fields),lo=Math.min(...fields),hi=Math.max(...fields)
  if(hi>3*lo)add('nearby-field-imbalance','warning',null,null,'Nearby reachable completed fields vary by more than 3× between starts.','Review uneven field counts if balanced renewable food is intended.',{minimum:lo,maximum:hi,fieldsBySeat:fields})
 }
 // Canonical trigger validator already handles references and cycles.
 // Structural reachability is independent of current stock/timer/capacity;
 // check it separately from the existing actual permanent site limits.
 objectiveDependencies(s.triggers,add)
 // Never guess whether future stock or timer conditions are achievable.
 for(const tr of s.triggers?.triggers??[]){
  const ids=tr.effects.filter(e=>e.kind==='complete').map(e=>e.objective)
  for(const c of tr.when)if(c.kind==='completedSite'){
   const p=w.players[c.seat],d=spec(p,c.site),initial=p.sites[c.site]||0,limit=d.limit??null
   if(initial<c.atLeast&&((limit!==null&&c.atLeast>limit)||unavailable(p,types[c.site]))){
    const reason=limit!==null&&c.atLeast>limit?'ordinary maximum is '+limit:'site is unavailable to this civilization'
    add('objective-site-limit','warning',c.seat,w.bases[c.seat].slice(),'Trigger "'+tr.name+'" requires '+c.atLeast+' completed '+d.name+' for seat '+(c.seat+1)+', but the '+reason+'.','Lower the objective condition or use an eligible civilian site; review the affected trigger before hosting.',{triggerId:tr.id,site:c.site,required:c.atLeast,initial,limit},ids)
   }
  }
 }
 return {version:1,summary:{warning:issues.filter(i=>i.severity==='warning').length,info:issues.filter(i=>i.severity==='info').length},issues,seats,landGroups:groups,allianceCount:alliances.size,fairnessWarnings:nearby.warnings.slice()}
}
