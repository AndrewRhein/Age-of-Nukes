// Read-only observer of actual local fictional city planning and stock.
// Not a simulator rewrite; game ticks are not wall time/FPS.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases} from './ai_worker_continuity_benchmark.mjs'
const engine=new URL('../engine/',import.meta.url)
const housing=new Set(['home','flats']),halls=new Set(['hq','townCenter'])
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
export async function measure(c,base=engine){
 const {World,T}=await import(new URL('sim.mjs',base))
 const {price}=await import(new URL('roster.mjs',base))
 const w=new World({mode:0,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+i,bot:true,civ:i%4,color:i})),map:c.map,size:c.size,seed:c.seed,peace:true,era:c.era,resources:c.resources,pop:200,victory:'conquest',aiTargets:Array(c.seats).fill(c.aiTarget)})
 const rows=w.players.map(p=>({seat:p.id,capFull:0,underTargetCapFull:0,workerDemandCapFull:0,workerReadyCapFull:0,capFullWithPaidHousing:0,capFullWithoutPaidHousing:0,capFullHouseNearest:0,capFullApartmentNearest:0,
  paidHouses:0,paidApartments:0,housingCompleted:0,housingPending:0,workerOrdersAccepted:0,workersAdded:0,housingTimber:0,housingSteel:0,workerSamples:0,idleSamples:0,blockedSamples:0,delivered:[0,0,0],below50:[0,0,0]}))
 const plans=new Map(),started=new Set(w.owned.filter(o=>o.k==='worker').map(o=>o.id))
 let planning=false
 const ai=w.ai,command=w.command
 w.ai=function(p){planning=true;try{return ai.call(this,p)}finally{planning=false}}
 w.command=function(i,c){
  const building=planning&&c.kind==='build'&&housing.has(c.what),training=planning&&c.kind==='train'&&c.what==='worker',before=this.owned.length
  const prior=training?c.ids.reduce((n,id)=>n+(this.ids[id]?.q||[]).filter(q=>q.k==='worker').length,0):0
  const value=command.call(this,i,c),a=rows[i]
  if(building)for(const o of this.owned.slice(before))if(o.i===i&&o.plan&&o.build&&housing.has(o.k)){
   const receipt=o.planPaid||price(this.players[i],o.k)
   if(o.k==='home')a.paidHouses++;else a.paidApartments++
   a.housingTimber+=receipt[1]||0;a.housingSteel+=receipt[2]||0
   plans.set(o.id,{seat:i,k:o.k,tick:this.tick,done:false})
  }
  if(training){
   const after=c.ids.reduce((n,id)=>n+(this.ids[id]?.q||[]).filter(q=>q.k==='worker').length,0)
   a.workerOrdersAccepted+=Math.max(0,after-prior)
  }
  return value
 }
 try{
  for(let t=0;t<c.ticks;t++){
   w.step()
   const owned=Array.from({length:c.seats},()=>[])
   for(const o of w.owned)if(o.i>=0&&o.hp>0){
    owned[o.i].push(o)
    if(o.k==='worker'&&!started.has(o.id)){started.add(o.id);rows[o.i].workersAdded++}
   }
   for(const [id,v] of plans){const o=w.ids[id];if(!v.done&&o?.hp>0&&!o.build){v.done=true;rows[v.seat].housingCompleted++}}
   for(const p of w.players){
    const a=rows[p.id],own=owned[p.id]
    const workers=own.filter(o=>o.k==='worker')
    if(w.tick%100===0)for(const u of workers){a.workerSamples++;if(u.job==='idle')a.idleSamples++;if(u.job==='blocked')a.blockedSamples++}
    for(let r=0;r<3;r++){if(p.stock[r]<50)a.below50[r]++;a.delivered[r]+=p.loads?.[w.tick%(60*T)*3+r]||0}
    if(p.used+p.pending<p.cap)continue
    a.capFull++
    if(p.used+p.pending>=c.aiTarget)continue
    a.underTargetCapFull++
    const hs=own.filter(o=>housing.has(o.k)&&o.build).sort((x,y)=>x.build-y.build||x.id-y.id)
    if(hs.length){a.capFullWithPaidHousing++;a[hs[0].k==='home'?'capFullHouseNearest':'capFullApartmentNearest']++}
    else a.capFullWithoutPaidHousing++
    const workerTotal=workers.length+own.flatMap(o=>o.q||[]).filter(q=>q.k==='worker').length
    if(workerTotal>=(p.mind?.crew||0))continue
    a.workerDemandCapFull++
    // Observable necessary conditions for an ordinary paid worker order:
    // not a prediction that the planner would definitely choose the
    // worker (research reserves or another queue can still take priority).
    const cost=price(p,'worker')
    if(cost.every((v,r)=>p.stock[r]>=v)&&own.some(o=>halls.has(o.k)&&!o.build&&!o.q?.length))a.workerReadyCapFull++
   }
  }
 }finally{delete w.ai;delete w.command}
 for(const [id,v] of plans)if(!v.done&&w.ids[id]?.hp>0)rows[v.seat].housingPending++
 for(const p of w.players){
  const a=rows[p.id]
  a.workers=w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length
  a.completed=w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0&&!o.build&&!o.plan&&civilian.has(o.k)).length
  a.stock=p.stock.slice();a.cap=p.cap
 }
 const totals=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='seat'&&typeof rows[0][k]==='number').map(k=>[k,rows.reduce((a,v)=>a+v[k],0)]))
 for(const k of ['delivered','below50','stock'])totals[k]=rows[0][k].map((_,r)=>rows.reduce((a,v)=>a+v[k][r],0))
 return {case:c,totals,rows}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 let baseline=null,chosen=cases,ticks
 for(let i=2;i<process.argv.length;i++){
  const k=process.argv[i],v=process.argv[++i]
  if(k==='--baseline'&&v)baseline=pathToFileURL(resolve(v)+'/')
  else if(k==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(k==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=36000)ticks=Number(v)
  else throw Error('Usage: node tools/ai_housing_benchmark.mjs [--baseline unchanged-engine-directory] [--seats 2|4|12] [--ticks N]')
 }
 for(const c of chosen){
  const input={...c,...ticks?{ticks}:{}}
  console.log(JSON.stringify({case:input,...baseline?{baseline:await measure(input,baseline)}:{},candidate:await measure(input)}))
 }
}
