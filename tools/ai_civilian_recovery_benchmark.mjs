// Real World benchmark. Generated mode is ordinary peaceful Watch;
// generated-loss deletes one ordinary completed depot deterministically;
// staged-loss uses an explicitly prepared authored-like civilian town.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases} from './ai_worker_continuity_benchmark.mjs'
import {recoveryRoom,recoveryFixture} from './civilian_recovery_fixture.mjs'
const engine=new URL('../engine/',import.meta.url),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
export async function measure(c,mode='generated',base=engine){
 const {World,T}=await import(new URL('sim.mjs',base))
 const {dropFor}=await import(new URL('economy.mjs',base))
 const fixture=mode==='staged-loss'?recoveryFixture(World,c):null
 const w=fixture?.w||new World(recoveryRoom(c))
 const rows=w.players.map(p=>({seat:p.id,cargo:[0,0,0],below50:[0,0,0],workerSamples:0,idleSamples:0,blockedSamples:0,unloads:0,unloadDistance:0}))
 const affected=new Map(),recovery={sameResourceOrders:0,unloads:0,cargo:0,unloadDistance:0,oldSourceUnloads:0,newSourceUnloads:0}
 let loss=null,planning=false
 const work=w.work,order=w.order,ai=w.ai
 w.ai=function(p){planning=true;try{return ai.call(this,p)}finally{planning=false}}
 w.work=function(u){
  const p=this.players[u.i],r=u.carry,src=this.ids[u.source],drop=this.ids[u.target]
  if(u.k!=='worker'||u.job!=='return'||!u.cargo||![0,1,2].includes(r))return work.call(this,u)
  const slot=this.tick%(60*T)*3+r,before=p.loads?.[slot]||0
  const value=work.call(this,u),gain=(p.loads?.[slot]||0)-before
  if(gain>0&&src&&drop){
   const a=rows[u.i];a.unloads++;a.unloadDistance+=gap(src,drop)
   const v=affected.get(u.id)
   if(v?.resource===r&&loss){
    recovery.unloads++;recovery.cargo+=gain;recovery.unloadDistance+=gap(src,drop)
    if(src.id===v.source)recovery.oldSourceUnloads++;else recovery.newSourceUnloads++
   }
  }
  return value
 }
 w.order=function(u,x,y,o,...args){
  const v=affected.get(u.id),previous=u.source,r=u.resource,eligible=planning&&v?.resource===r&&u.job==='gather'&&o&&o.r===r&&o.k==='supply'&&previous!==o.id
  const result=order.call(this,u,x,y,o,...args)
  if(eligible&&u.job==='gather'&&u.source===o.id)recovery.sameResourceOrders++
  return result
 }
 function remove(site,crew,r){
  loss={tick:w.tick,id:site.id,seat:site.i,kind:site.k,workers:crew.map(u=>u.id)}
  for(const u of crew)affected.set(u.id,{source:u.source,resource:r})
  w.command(site.i,{kind:'delete',ids:[site.id],what:'',x:0,y:0,target:0})
 }
 try{
  for(let t=0;t<c.ticks;t++){
   if(fixture&&t===50)remove(fixture.lost,fixture.crew,2)
   if(mode==='generated-loss'&&t===Math.floor(c.ticks*.56)){
    const choices=w.owned.filter(o=>o.hp>0&&!o.build&&['lumber','mine'].includes(o.k)).map(o=>{
     const r=o.k==='lumber'?1:2,workers=w.owned.filter(u=>u.i===o.i&&u.k==='worker'&&u.resource===r&&['gather','return'].includes(u.job)&&w.ids[u.source]?.hp>0)
     const drops=w.owned.filter(d=>dropFor({i:o.i,carry:r},d))
     return {o,r,crew:workers.filter(u=>drops.every(d=>gap(w.ids[u.source],o)<=gap(w.ids[u.source],d)))}
    }).sort((a,b)=>b.crew.length-a.crew.length||a.o.id-b.o.id)
    const v=choices[0];if(v?.crew.length)remove(v.o,v.crew,v.r)
   }
   w.step()
   for(const p of w.players){
    const a=rows[p.id]
    for(let r=0;r<3;r++){a.cargo[r]+=p.loads?.[w.tick%(60*T)*3+r]||0;if(p.stock[r]<50)a.below50[r]++}
   }
   if(w.tick%100===0)for(const u of w.owned)if(u.k==='worker'&&u.hp>0){
    const a=rows[u.i];a.workerSamples++;if(u.job==='idle')a.idleSamples++;if(u.job==='blocked')a.blockedSamples++
   }
  }
 }finally{delete w.work;delete w.order;delete w.ai}
 for(const p of w.players){
  const a=rows[p.id];a.workers=w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length
  a.completed=w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0&&!o.build&&!o.plan&&civilian.has(o.k)).length
  a.stock=p.stock.slice()
 }
 const totals=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='seat'&&typeof rows[0][k]==='number').map(k=>[k,rows.reduce((a,v)=>a+v[k],0)]))
 for(const k of ['cargo','below50','stock'])totals[k]=rows[0][k].map((_,r)=>rows.reduce((a,v)=>a+v[k][r],0))
 totals.meanUnloadDistance=totals.unloads?totals.unloadDistance/totals.unloads:null
 recovery.meanUnloadDistance=recovery.unloads?recovery.unloadDistance/recovery.unloads:null
 return {case:c,mode,loss,totals,recovery,rows}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 let baseline=null,chosen=cases,mode='generated',ticks
 for(let i=2;i<process.argv.length;i++){
  const k=process.argv[i],v=process.argv[++i]
  if(k==='--baseline'&&v)baseline=pathToFileURL(resolve(v)+'/')
  else if(k==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(k==='--mode'&&['generated','generated-loss','staged-loss'].includes(v))mode=v
  else if(k==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>50&&Number(v)<=36000)ticks=Number(v)
  else throw Error('Usage: node tools/ai_civilian_recovery_benchmark.mjs [--baseline unchanged-engine-directory] [--seats 2|4|12] [--mode generated|generated-loss|staged-loss] [--ticks N]')
 }
 for(const c of chosen){
  const input={...c,ticks:ticks??(mode==='staged-loss'?2000:c.ticks)}
  console.log(JSON.stringify({case:input,mode,...baseline?{baseline:await measure(input,mode,baseline)}:{},candidate:await measure(input,mode)}))
 }
}
