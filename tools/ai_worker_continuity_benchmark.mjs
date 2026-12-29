// Read-only instrumentation of real local fictional civilian planning.
// No orders are issued or replaced by the observer. The actual World
// methods and Results recorder execute unchanged on both branches.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const current=new URL('../engine/',import.meta.url)
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
export const cases=[
 {seats:2,map:0,seed:41,size:0,ticks:3600,era:1,resources:2,aiTarget:100},
 {seats:4,map:12,seed:123,size:1,ticks:3000,era:1,resources:2,aiTarget:100},
 {seats:12,map:13,seed:321,size:1,ticks:2000,era:1,resources:2,aiTarget:50}
]
const sum=a=>a.reduce((n,v)=>n+v,0)
const vector=n=>Array(n).fill(0)
export async function measure(c,engine=current){
 const {World,T}=await import(new URL('sim.mjs',engine))
 const {Results}=await import(new URL('results.mjs',engine))
 const {workTicks}=await import(new URL('gathering.mjs',engine))
 const room={mode:0,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+i,bot:true,civ:i%4,color:i})),map:c.map,size:c.size,seed:c.seed,peace:true,era:c.era,resources:c.resources,pop:200,victory:'conquest',aiTargets:Array(c.seats).fill(c.aiTarget)}
 const w=new World(room);w.results=new Results(w)
 const last=new Map(),plans=new Map(),queued=new Map()
 const rows=w.players.map(p=>({seat:p.id,gatherOrders:0,retasks:0,retaskWhileEnRoute:0,retaskWithin80:0,sameDestination:0,rawProgressResets:0,rawProgressDiscarded:0,groupRawProgressResets:0,groupRawProgressDiscarded:0,queueClears:0,queueEntriesLost:0,
  constructionGroupRequests:0,constructionGroupWorkers:0,paidSites:0,paidSitesStarted:0,waitToStartTicks:0,paidSitesPending:0,paidSitesAbandoned:0,
  nearCompleteQueuedWorkers:0,queuedStartedAfterLoad:0,queuedStartedWithoutObservedLoad:0,queuedResolvedByOther:0,queuedPending:0,queuedWaitTicks:0,
  workerSamples:0,idleSamples:0,blockedSamples:0,workerDeliveries:vector(3),below50:vector(3),housingFull:0}))
 let planning=false,group=null
 const ai=w.ai,order=w.order,command=w.command,idle=w.idle,clear=w.clearRoute
 const worker=u=>planning&&u.k==='worker'&&w.players[u.i]?.bot
 const raw=u=>u.job==='gather'&&u.busy>0&&!u.cargo&&[0,1,2].includes(u.resource)&&w.ids[u.source]?.k==='supply'&&w.ids[u.source]?.hp>0
 w.ai=function(p){planning=true;try{return ai.call(this,p)}finally{planning=false}}
 w.idle=function(u){
  if(worker(u)&&raw(u)){
   const a=rows[u.i];a.rawProgressResets++;a.rawProgressDiscarded+=u.busy
   if(group?.has(u.id)){a.groupRawProgressResets++;a.groupRawProgressDiscarded+=u.busy}
  }
  return idle.call(this,u)
 }
 w.clearRoute=function(u){
  if(worker(u)&&u.route?.length){const a=rows[u.i];a.queueClears++;a.queueEntriesLost+=u.route.length}
  return clear.call(this,u)
 }
 w.order=function(u,x,y,o,attack=false){
  const before={job:u.job,source:u.source,busy:u.busy,cargo:u.cargo},src=this.ids[before.source],rec=last.get(u.id)
  const value=order.call(this,u,x,y,o,attack)
  if(worker(u)&&u.job==='gather'){
   const a=rows[u.i];a.gatherOrders++
   if(before.job==='gather'){
    if(before.source===u.source)a.sameDestination++
    else{
     a.retasks++
     if(!before.busy&&!before.cargo&&src?.hp>0){a.retaskWhileEnRoute++;if(rec&&rec.source===before.source&&this.tick-rec.tick<=80)a.retaskWithin80++}
    }
   }
   last.set(u.id,{tick:this.tick,source:u.source})
  }
  return value
 }
 w.command=function(i,c){
  const ownWorkers=planning&&c.ids?.length&&c.ids.every(id=>this.ids[id]?.k==='worker')
  const building=ownWorkers&&c.kind==='build'&&civilian.has(c.what)
  const follow=ownWorkers&&c.kind==='go'&&c.queue&&this.ids[c.target]?.i===i&&civilian.has(this.ids[c.target]?.k)
  const old=group,n=this.owned.length,before=building||follow?c.ids.map(id=>{
   const u=this.ids[id];return {id,route:u.route.length,near:raw(u)&&u.busy/workTicks(this.players[i],u.resource)>=.75}
  }):[]
  if(building&&c.ids.length>1){group=new Set(c.ids);rows[i].constructionGroupRequests++;rows[i].constructionGroupWorkers+=c.ids.length}
  try{
   const value=command.call(this,i,c)
   if(building)for(const o of this.owned.slice(n))if(o.i===i&&civilian.has(o.k)&&o.plan&&o.build){
    plans.set(o.id,{seat:i,tick:this.tick});rows[i].paidSites++
   }
   if((building||follow)&&c.queue)for(const b of before)if(b.near){
    const u=this.ids[b.id]
    for(const q of u.route.slice(b.route)){
     for(const id of q.sites||[q.repair?q.id:0]){
      const o=this.ids[id]
      if(o?.i!==i||!o.build||!civilian.has(o.k))continue
      const key=u.id+':'+id
      if(!queued.has(key)){queued.set(key,{id:u.id,site:id,seat:i,tick:this.tick,loaded:false});rows[i].nearCompleteQueuedWorkers++}
     }
    }
   }
   return value
  }finally{group=old}
 }
 try{
  for(let t=0;t<c.ticks;t++){
   w.step();w.results.record(w)
   for(const [id,plan] of plans){
    const o=w.ids[id]
    if(!o||o.hp<=0){rows[plan.seat].paidSitesAbandoned++;plans.delete(id)}
    else if(!o.plan){rows[plan.seat].paidSitesStarted++;rows[plan.seat].waitToStartTicks+=w.tick-plan.tick;plans.delete(id)}
   }
   for(const [key,q] of queued){
    const u=w.ids[q.id],o=w.ids[q.site],a=rows[q.seat]
    if(u?.job==='return'&&u.cargo>0)q.loaded=true
    if(u?.job==='build'&&u.target===q.site){
     if(q.loaded&&!u.cargo)a.queuedStartedAfterLoad++
     else a.queuedStartedWithoutObservedLoad++
     a.queuedWaitTicks+=w.tick-q.tick;queued.delete(key)
    }else if(!u||u.hp<=0||!o||o.hp<=0||!o.build){a.queuedResolvedByOther++;queued.delete(key)}
   }
   for(const p of w.players){
    const a=rows[p.id]
    for(let r=0;r<3;r++){if(p.stock[r]<50)a.below50[r]++;if(p.loads)a.workerDeliveries[r]+=p.loads[(w.tick%(60*T))*3+r]||0}
    if(p.used+p.pending>=p.cap)a.housingFull++
   }
   if(w.tick%100===0)for(const u of w.owned)if(u.i>=0&&u.k==='worker'&&u.hp>0){
    const a=rows[u.i];a.workerSamples++;if(u.job==='idle')a.idleSamples++;if(u.job==='blocked')a.blockedSamples++
   }
  }
 }finally{for(const k of ['ai','order','command','idle','clearRoute'])delete w[k]}
 for(const p of plans.values())rows[p.seat].paidSitesPending++
 for(const q of queued.values())rows[q.seat].queuedPending++
 for(const p of w.players){
  const a=rows[p.id];a.workers=w.owned.filter(u=>u.i===p.id&&u.k==='worker'&&u.hp>0).length
  a.completed=w.owned.filter(u=>u.i===p.id&&u.b&&u.hp>0&&!u.build&&!u.plan&&civilian.has(u.k)).length
  a.stock=p.stock.slice();a.creditedIncome=w.results.rows[p.id].income.slice()
 }
 const totals=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='seat'&&typeof rows[0][k]==='number').map(k=>[k,sum(rows.map(r=>r[k]))]))
 totals.workerDeliveries=[0,1,2].map(r=>sum(rows.map(a=>a.workerDeliveries[r])))
 totals.below50=[0,1,2].map(r=>sum(rows.map(a=>a.below50[r])))
 totals.idleShare=totals.workerSamples?totals.idleSamples/totals.workerSamples:0
 totals.blockedShare=totals.workerSamples?totals.blockedSamples/totals.workerSamples:0
 totals.meanStartWait=totals.paidSitesStarted?totals.waitToStartTicks/totals.paidSitesStarted:null
 return {case:c,rows,totals}
}
async function cli(){
 let baseline=null,chosen=cases,ticks=0
 for(let i=2;i<process.argv.length;i++){
  const key=process.argv[i],v=process.argv[++i]
  if(key==='--baseline'&&v)baseline=pathToFileURL(resolve(v)+'/')
  else if(key==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(key==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=36000)ticks=Number(v)
  else throw Error('Usage: node tools/ai_worker_continuity_benchmark.mjs [--baseline unchanged-engine-directory] [--seats 2|4|12] [--ticks N]')
 }
 for(const c of chosen){
  const input={...c,...ticks?{ticks}:{}}
  console.log(JSON.stringify({case:input,...baseline?{baseline:await measure(input,baseline)}:{},candidate:await measure(input)}))
 }
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)await cli()
