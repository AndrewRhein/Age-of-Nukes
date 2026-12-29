// Compare actual paid civilian depots and gross worker unloading in the
// same generated local peaceful games. Timing is game ticks, never FPS.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases} from './ai_worker_continuity_benchmark.mjs'
const engine=new URL('../engine/',import.meta.url)
const vector=()=>[0,0,0]
const kinds=new Set(['mine','lumber'])
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
export async function measure(c,base=engine){
 const {World,T}=await import(new URL('sim.mjs',base))
 const w=new World({mode:0,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+i,bot:true,civ:i%4,color:i})),map:c.map,size:c.size,seed:c.seed,peace:true,era:c.era,resources:c.resources,pop:200,victory:'conquest',aiTargets:Array(c.seats).fill(c.aiTarget)})
 const logs=new Map(),rows=w.players.map(p=>({seat:p.id,deliveries:vector(),below50:vector(),workerSamples:0,idleSamples:0,blockedSamples:0,housingFull:0,unloads:0,distanceSum:0}))
 const work=w.work,command=w.command
 w.command=function(i,c){
  const before=this.owned.length
  const r=c.what==='mine'?2:1
  // Snapshot before the real command, which may itself reassign nearby
  // harvesters to build the depot and would bias the crew-nearness count.
  const sources=c.kind==='build'&&kinds.has(c.what)?this.owned.filter(u=>u.i===i&&u.hp>0&&u.k==='worker'&&['gather','return'].includes(u.job)&&u.resource===r).map(u=>this.ids[u.source]).filter(a=>a?.hp>0):[]
  const value=command.call(this,i,c)
  if(c.kind==='build'&&kinds.has(c.what))for(const o of this.owned.slice(before))if(o.i===i&&o.k===c.what&&o.plan&&o.build){
   logs.set(o.id,{id:o.id,k:o.k,seat:o.i,tick:this.tick,nearAssigned:sources.filter(a=>Math.hypot(a.x-o.x,a.y-o.y)<10).length,complete:null,unloads:0,goods:0})
  }
  return value
 }
 w.work=function(u){
  const p=this.players[u.i],r=u.carry,target=this.ids[u.target],src=this.ids[u.source]
  if(u.k!=='worker'||u.job!=='return'||!u.cargo||r<0||r>2)return work.call(this,u)
  const index=this.tick%(60*T)*3+r,before=p.loads?.[index]||0
  const value=work.call(this,u)
  const gain=(p.loads?.[index]||0)-before
  if(gain>0){
   const log=logs.get(target?.id),row=rows[u.i]
   if(log){log.unloads++;log.goods+=gain}
   if(src&&target){row.unloads++;row.distanceSum+=Math.hypot(src.x-target.x,src.y-target.y)}
  }
  return value
 }
 try{
  for(let t=0;t<c.ticks;t++){
   w.step()
   for(const [id,a] of logs){const o=w.ids[id];if(o?.hp>0&&!o.build&&a.complete===null)a.complete=w.tick}
   for(const p of w.players){
    const a=rows[p.id]
    for(let r=0;r<3;r++){if(p.stock[r]<50)a.below50[r]++;a.deliveries[r]+=p.loads?.[w.tick%(60*T)*3+r]||0}
    if(p.used+p.pending>=p.cap)a.housingFull++
   }
   if(w.tick%100===0)for(const u of w.owned)if(u.k==='worker'&&u.hp>0){
    const a=rows[u.i];a.workerSamples++;if(u.job==='idle')a.idleSamples++;if(u.job==='blocked')a.blockedSamples++
   }
  }
 }finally{delete w.work;delete w.command}
 for(const p of w.players){
  const a=rows[p.id]
  a.workers=w.owned.filter(u=>u.i===p.id&&u.k==='worker'&&u.hp>0).length
  a.completed=w.owned.filter(u=>u.i===p.id&&u.b&&u.hp>0&&!u.build&&!u.plan&&civilian.has(u.k)).length
  a.stock=p.stock.slice()
 }
 const depots=[...logs.values()],sum=(list,k)=>list.reduce((a,v)=>a+v[k],0)
 const totals=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='seat'&&typeof rows[0][k]==='number').map(k=>[k,sum(rows,k)]))
 totals.deliveries=[0,1,2].map(r=>rows.reduce((a,p)=>a+p.deliveries[r],0))
 totals.below50=[0,1,2].map(r=>rows.reduce((a,p)=>a+p.below50[r],0))
 totals.meanUnloadDistance=totals.unloads?totals.distanceSum/totals.unloads:null
 totals.paidDepots=depots.length
 totals.completedDepots=depots.filter(a=>a.complete!==null).length
 totals.crewlessPlans=depots.filter(a=>!a.nearAssigned).length
 totals.completedUnused=depots.filter(a=>a.complete!==null&&!a.unloads).length
 totals.depotUnloads=sum(depots,'unloads');totals.depotGoods=sum(depots,'goods')
 return {case:c,totals,rows,depots}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 let baseline=null,chosen=cases,ticks
 for(let i=2;i<process.argv.length;i++){
  const key=process.argv[i],v=process.argv[++i]
  if(key==='--baseline'&&v)baseline=pathToFileURL(resolve(v)+'/')
  else if(key==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(key==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=36000)ticks=Number(v)
  else throw Error('Usage: node tools/ai_depot_benchmark.mjs [--baseline unchanged-engine-directory] [--seats 2|4|12] [--ticks N]')
 }
 for(const c of chosen){
  const input={...c,...ticks?{ticks}:{}}
  console.log(JSON.stringify({case:input,...baseline?{baseline:await measure(input,baseline)}:{},candidate:await measure(input)}))
 }
}
