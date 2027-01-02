// Exact built-in civilian multi-depot haul goal shortcut. Independent prior
// engine (optional) or a delegated route that must retain the original
// custom-goal predicate. No change to orders, resources or heap behavior.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const args=process.argv.slice(2),baseline=args.find(a=>!a.startsWith('--'))
const bench=args.includes('--bench')
const currentURL=new URL('../engine/',import.meta.url)
const priorURL=baseline?pathToFileURL(resolve(baseline)+'/'):currentURL
async function api(url){
 const [sim,E,save]=await Promise.all(['sim.mjs','economy.mjs','save.mjs'].map(k=>import(new URL(k,url))))
 return {...sim,E,encode:save.encode,decode:save.decode}
}
const current=await api(currentURL),prior=baseline?await api(priorURL):current
const engines=[prior,current]
function slow(a,index,fn){
 if(index!==0||baseline)return fn()
 const w=a.w,original=w.route,own=Object.hasOwn(w,'route')
 w.route=function(...args){return original.apply(this,args)}
 try{return fn()}finally{if(own)w.route=original;else delete w.route}
}
function graph(a){
 const w=a.w,overrides={}
 for(const k of ['walkable','regionWalkable','gap','route'])if(Object.hasOwn(w,k)){
  overrides[k]=w[k];delete w[k]
 }
 try{return deserialize(a.api.encode(w))}
 finally{Object.assign(w,overrides)}
}
function equal(a,b,label){
 assert(isDeepStrictEqual(graph(a),graph(b)),label+' complete saved graph')
 assert.deepEqual(a.u?.path,b.u?.path,label+' exact ordered path')
 assert.equal(a.u?.target,b.u?.target,label+' exact selected depot')
}
function blank(api,seats=2,size=0){
 const w=new api.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),map:0,size,seed:301,mode:0,peace:true,era:1,pop:2000},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 return w
}
function district(api){
 const w=blank(api)
 for(const p of w.players){p.hq.x=p.id?135:20;p.hq.y=20;w.footprint(p.hq,j=>w.block[j]=p.hq.id)}
 const depots=[w.add(0,'farm',42,46),w.add(0,'farm',64,52),w.add(0,'farm',84,58),w.add(0,'farm',115,58)]
 const field=w.add(0,'field',54,65),u=w.add(0,'worker',54.5,65.5)
 u.job='gather';u.target=field.id;u.task=api.E.assignment(field);u.source=field.id;u.resource=0;u.carry=0;u.cargo=17.5
 w.layoutChanged();w.recount()
 return {api,w,u,field,depots}
}
function reset(a){Object.assign(a.u,{job:'gather',cargo:17.5,carry:0,target:a.field.id})}
function countIds(a,fn){
 const w=a.w,ids=w.ids;let reads=0
 w.ids=new Proxy(ids,{get(o,k,r){reads++;return Reflect.get(o,k,r)}})
 try{fn();return reads}finally{w.ids=ids}
}
const pairWorlds=engines.map(district)
function choose(label,expectPath=true,measure=false){
 const reads=[]
 for(const [i,a] of pairWorlds.entries()){
  reset(a)
  const call=()=>slow(a,i,()=>assert(a.api.E.deliver(a.w,a.u),label+' actual paid cargo dispatch'))
  if(measure)reads.push(countIds(a,call));else call()
  assert.equal(a.u.job,'return');if(expectPath)assert(a.u.path?.length,label+' actual multi-depot route')
 }
 equal(...pairWorlds,label)
 return reads
}
const reads=choose('four ordinary depots',true,true)
assert(reads[0]>reads[1]*1.25,'ordinary built-in goal eliminates actual empty-cell dictionary reads')
console.log('Pass: actual multi-depot paths and ordered world graphs, dictionary reads '+reads.join(' -> '))
for(const a of pairWorlds){
 const {w}=a
 for(let y=0;y<w.n;y++)w.land[a.api.cell(80,y)]=0
 w.closed=new Set([a.api.cell(55,64),a.api.cell(54,63)])
 w.layoutChanged()
}
choose('disconnected bank and closed corner')
assert(pairWorlds[1].u.path.every(j=>j%pairWorlds[1].w.n<80))
for(const a of pairWorlds){
 a.u.x=76.5;a.u.y=58.5
 a.bridge=a.w.add(0,'bridge',80.5,58.5,false);a.w.layoutChanged()
}
choose('finished bridge crossing')
assert(pairWorlds[1].u.path.some(j=>j%pairWorlds[1].w.n>=80),'actual route uses opened bridge')
for(const a of pairWorlds){
 a.bridge.build=5;a.depots[0].hp=0
 a.w.footprint(a.depots[1],j=>{if(a.w.block[j]===a.depots[1].id)a.w.block[j]=0})
 a.depots[1].x+=.25
 a.w.footprint(a.depots[1],j=>a.w.block[j]=a.depots[1].id)
 a.w.layoutChanged()
}
choose('unfinished bridge, lost and relocated depots')
assert(pairWorlds[1].u.path.every(j=>j%pairWorlds[1].w.n<80))
for(const a of pairWorlds){
 a.depots[0].hp=a.depots[0].max;a.w.layoutChanged();a.calls=[]
 const original=a.w.walkable
 a.w.walkable=function(u,j){a.calls.push(j);return j%31!==0&&original.call(this,u,j)}
}
choose('authoritative custom walkability')
assert.deepEqual(pairWorlds[0].calls,pairWorlds[1].calls,'custom predicate exact call sequence')
const customCalls=pairWorlds[0].calls.length
for(const a of pairWorlds)delete a.w.walkable
for(const a of pairWorlds){
 const original=a.w.regionWalkable
 a.w.regionWalkable=function(u){return original.call(this,u)}
}
choose('custom region factory')
for(const a of pairWorlds)delete a.w.regionWalkable
choose('restored ordinary predicate')
const customTraces=[[],[]],customPaths=pairWorlds.map((a,i)=>{
 const goal=(x,y)=>{customTraces[i].push([x,y]);return Math.abs(x-70.5)+Math.abs(y-60.5)}
 return a.w.route(a.u,{x:70.5,y:60.5},.8,true,null,goal)
})
assert.deepEqual(customPaths[0],customPaths[1]);assert.deepEqual(customTraces[0],customTraces[1])
console.log('Pass: bridge/corner/depot mutation and custom callback order ('+customCalls+' walkability and '+customTraces[0].length+' goal calls)')

// Scoped recognition is observational only. A custom wrapper can capture
// the function, but delegating to the canonical method must not opt the
// wrapper into a new predicate. Nested calls restore the outer exact pair.
{
 const a=district(current),nested=district(current),other=a.w.add(0,'worker',55,65)
 let captured
 const original=a.w.route
 a.w.route=function(u,o,range,projected,busy,goal){
  captured=goal
  assert(current.E.activeCivilianHaulGoal(this,u,goal))
  assert(!current.E.activeCivilianHaulGoal(this,other,goal))
  assert(!current.E.activeCivilianHaulGoal(nested.w,nested.u,goal))
  assert(current.E.deliver(nested.w,nested.u))
  assert(current.E.activeCivilianHaulGoal(this,u,goal),'nested ordinary haul restores exact outer context')
  return original.call(this,u,o,range,projected,busy,goal)
 }
 const delegatedReads=countIds(a,()=>assert(current.E.deliver(a.w,a.u)))
 delete a.w.route
 assert(captured&&!current.E.activeCivilianHaulGoal(a.w,a.u,captured),'captured goal loses its brand')
 const reference=district(prior)
 const legacyReads=countIds(reference,()=>slow(reference,0,()=>assert(prior.E.deliver(reference.w,reference.u))))
 assert.equal(delegatedReads,legacyReads,'custom delegated route keeps original predicate calls')
 assert.deepEqual(a.u.path,reference.u.path)
 for(const job of ['idle','blocked','build']){
  const f=district(current);f.u.job=job
  const route=f.w.route
  f.w.route=function(u,o,r,p,b,goal){assert(!current.E.activeCivilianHaulGoal(this,u,goal));return route.call(this,u,o,r,p,b,goal)}
  assert(current.E.deliver(f.w,f.u))
 }
 const f=district(current),route=f.w.route
 let thrown
 f.w.route=function(u,o,r,p,b,goal){thrown=goal;assert(current.E.activeCivilianHaulGoal(this,u,goal));throw Error('custom route throws')}
 assert.throws(()=>current.E.deliver(f.w,f.u),/custom route throws/)
 delete f.w.route
 assert(!current.E.activeCivilianHaulGoal(f.w,f.u,thrown),'brand cleared even on throw')
 assert.equal(f.w.route,route)
 // The bounded scalar cache may reuse exactly the same function across
 // multiple workers/queries. Its active authorization must still be local.
 for(let i=0;i<8;i++)f.w.add(0,'farm',35+8*i,84)
 f.w.layoutChanged();f.w.recount()
 let goals=[]
 f.w.route=function(u,o,r,p,b,goal){
  assert(current.E.activeCivilianHaulGoal(this,u,goal))
  goals.push(goal);return route.call(this,u,o,r,p,b,goal)
 }
 for(let i=0;i<3;i++){
  reset(f);assert(current.E.deliver(f.w,f.u));assert(!current.E.activeCivilianHaulGoal(f.w,f.u,goals.at(-1)))
 }
 assert.equal(goals[1],goals[2],'actual bounded scalar cache reused callback')
 const second=f.w.add(0,'worker',f.u.x,f.u.y)
 Object.assign(second,{job:'gather',cargo:17.5,carry:0,target:f.field.id})
 const shared=goals[2];let reentered=false
 f.w.route=function(u,o,r,p,b,goal){
  assert.equal(goal,shared,'same cached goal identity inside reentrant worker calls')
  assert(current.E.activeCivilianHaulGoal(this,u,goal))
  if(u===f.u){
   assert(!current.E.activeCivilianHaulGoal(this,second,goal))
   assert(current.E.deliver(f.w,second))
   assert(current.E.activeCivilianHaulGoal(this,u,goal),'reentrant same-goal worker restores outer worker')
   assert(!current.E.activeCivilianHaulGoal(this,second,goal))
  }else{
   assert.equal(u,second);reentered=true
   assert(!current.E.activeCivilianHaulGoal(this,f.u,goal))
  }
  return route.call(this,u,o,r,p,b,goal)
 }
 reset(f);assert(current.E.deliver(f.w,f.u));assert(reentered)
 assert(!current.E.activeCivilianHaulGoal(f.w,f.u,shared)&&!current.E.activeCivilianHaulGoal(f.w,second,shared))
 delete f.w.route
 const stale=goals[2],plain=f.w.route(f.u,f.depots[0],.8,true,null,stale)
 assert(!current.E.activeCivilianHaulGoal(f.w,f.u,stale))
 const originalWalkable=f.w.walkable
 let staleCalls=0
 f.w.walkable=function(...args){staleCalls++;return originalWalkable.apply(this,args)}
 assert.deepEqual(f.w.route(f.u,f.depots[0],.8,true,null,stale),plain)
 assert(staleCalls>0)
 delete f.w.walkable
 console.log('Pass: exact scoped world/worker/callback, cached identity, nested delegation, stale and throw cleanup')
}

// Continue from the exact actual delivery order and its save/restore.
choose('post-control actual delivery')
const restored=current.decode(current.encode(pairWorlds[1].w))
for(let i=0;i<180;i++){
 slow(pairWorlds[0],0,()=>pairWorlds[0].w.step())
 pairWorlds[1].w.step();restored.step()
 if((i+1)%20===0){
  equal(...pairWorlds,'continued tick '+(i+1))
  assert(isDeepStrictEqual(graph(pairWorlds[1]),deserialize(current.encode(restored))),'save continuation')
 }
}
assert(pairWorlds[1].w.players[0].delivered[0]>=17.5,'actual ordinary paid unload arrives')
console.log('Pass: actual paid civilian unload and 180 ticks exact independent save continuation')

if(bench){
 assert(baseline,'Provide independent exact baseline engine directory for timing')
 function turnover(api,seats){
  const w=blank(api,seats,5),rows=[]
  for(const p of w.players){
   const i=p.id,X=10+(i%3)*140,Y=10+(i/3|0)*105
   p.hq.x=X;p.hq.y=Y;p.stock=[500,5000,5000,500,5000];w.footprint(p.hq,j=>w.block[j]=p.hq.id)
   for(let j=0;j<21;j++)w.add(i,'flats',X+5+j*5,Y+1)
   for(let j=0;j<5;j++)w.add(i,'farm',X+10+j*15,Y+6)
   const fields=[],crew=[]
   for(let j=0;j<200;j++){
    const f=w.add(i,'field',X+5+(j%20)*5,Y+14+(j/20|0)*5)
    f.crop=99-j%3;f.labor=j%16;fields.push(f)
   }
   for(let j=0;j<500;j++){
    let x=X+2+(j%25)*4+.5,y=Y+72+(j/25|0)*1.2
    if(j<200){x=fields[j].x+.5;y=fields[j].y+.5}
    crew.push(w.add(i,'worker',x,y))
   }
   rows.push({fields,crew})
  }
  w.layoutChanged();w.recount()
  assert(w.players.every(p=>p.used<=p.cap))
  for(const {fields,crew} of rows)for(let j=0;j<crew.length;j++){
   const u=crew[j]
   if(j<200){const f=fields[j];w.order(u,f.x,f.y,f);assert.equal(u.job,'gather')}
   else if(j<350)w.order(u,u.x,u.y-35)
  }
  return {api,w}
 }
 const cpu=fn=>{const start=process.cpuUsage();fn();const d=process.cpuUsage(start);return(d.user+d.system)/1000}
 const med=a=>{const b=a.slice().sort((x,y)=>x-y);return(b[(b.length-1)>>1]+b[b.length>>1])*.5}
 const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]
 for(const seats of [4,12]){
  const results=[]
  for(let round=0;round<4;round++){
   const worlds=engines.map(a=>turnover(a,seats)),times=[[],[]]
   for(let tick=0;tick<100;tick++){
    for(const i of (round+tick)%2?[1,0]:[0,1])times[i].push(cpu(()=>worlds[i].w.step()))
    if((tick+1)%20===0)equal(...worlds,'turnover complete graph '+seats+' seats tick '+(tick+1))
   }
   const delivered=worlds.map(a=>a.w.players.map(p=>p.delivered[0]))
   assert.deepEqual(delivered[0],delivered[1]);assert(delivered[0].every(n=>n>0))
   const row={total:times.map(a=>a.reduce((s,x)=>s+x,0)),p50:times.map(med),p95:times.map(p95),delivered:delivered[0]}
   results.push(row);console.log(JSON.stringify({seats,round,...row}))
  }
  const ratio=k=>med(results.map(r=>r[k][1]/r[k][0]))
  console.log(JSON.stringify({seats,workers:seats*500,pairs:4,ticksPerWorld:100,wholeCpuMs: [0,1].map(i=>med(results.map(r=>r.total[i]))),pairedWholeCpu:ratio('total'),pairedTickP50:ratio('p50'),pairedTickP95:ratio('p95'),note:'staged actual peaceful civilian turnover, CPU only, not game FPS'}))
 }
}
