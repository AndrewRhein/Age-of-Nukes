// QA-only baseline for generic civilian movement bookkeeping. Actual seeded map,
// neutral worker movement, no automated bot planner or combat orders.
import assert from 'node:assert/strict'
import {Session} from 'node:inspector'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {World} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
const n=Number(process.argv[2]),mode=process.argv[3];assert([500,2000,4000].includes(n)&&['idle','move'].includes(mode))
const options={players:Array.from({length:4},(_,i)=>({name:'Civilian '+i,civ:i%4,color:i,bot:false})),seed:301,map:0,size:5,mode:0,era:1,peace:true,pop:2000}
const workers=w=>w.owned.filter(u=>u.k==='worker'&&u.hp>0)
function fixture(){
 const w=new World(structuredClone(options))
 assert.equal(w.n,448)
 // Preserve generated terrain/resources and completed buildings, keep only
 // civilian worker actors in this staged CPU fixture.
 w.owned=w.owned.filter(o=>o.b||o.k==='worker')
 const keep=new Set(w.owned);w.objs=w.objs.filter(o=>o.i<0||keep.has(o));w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 const all=[]
 for(const p of w.players){
  const spots=[]
  for(let y=Math.max(1,Math.floor(p.hq.y)-40);y<Math.min(w.n-1,Math.floor(p.hq.y)+40);y++)for(let x=Math.max(1,Math.floor(p.hq.x)-40);x<Math.min(w.n-1,Math.floor(p.hq.x)+40);x++){
   const j=x+y*w.n
   if(w.land[j]&&!w.block[j]&&Math.hypot(x+.5-p.hq.x,y+.5-p.hq.y)>8)spots.push({x:x+.5,y:y+.5})
  }
  assert(spots.length>=n/4*2,'ordinary map has enough legal cells')
  const crew=w.owned.filter(u=>u.i===p.id&&u.k==='worker')
  for(let j=crew.length;j<n/4;j++){
   const pos=spots[Math.floor(j*spots.length/(n/4))]
   crew.push(w.add(p.id,'worker',pos.x,pos.y))
  }
  for(let j=0;j<crew.length;j++){
   const u=crew[j]
   const to=spots[(Math.floor(j*spots.length/(n/4))+Math.floor(spots.length/2))%spots.length]
   all.push({u,to})
  }
 }
 w.recount();assert.equal(workers(w).length,n)
 if(mode==='move')for(const {u,to} of all)w.order(u,to.x,to.y)
 return {w,all}
}
const same=(a,b)=>assert(isDeepStrictEqual(deserialize(encode(a)),deserialize(encode(b))),'same-source graph mismatch')
const pos=f=>f.all.map(({u})=>[u.x,u.y])
const moving=f=>f.all.filter(({u})=>u.job==='move'||u.move||u.path?.length).length
const changed=(before,f)=>f.all.reduce((s,{u},i)=>s+(u.x!==before[i][0]||u.y!==before[i][1]),0)
const measure=f=>{const c=process.cpuUsage(),t=performance.now();f.w.step();const d=process.cpuUsage(c);return {cpu:(d.user+d.system)/1000,wall:performance.now()-t}}
const stats=v=>{const a=[...v].sort((x,y)=>x-y);return {p50:+((a[(a.length-1)>>1]+a[a.length>>1])/2).toFixed(3),p95:+a[Math.ceil(a.length*.95)-1].toFixed(3),max:+a.at(-1).toFixed(3)}}
const fs=[fixture(),fixture()];same(fs[0].w,fs[1].w)
const first=pos(fs[0])
for(let i=0;i<60;i++)for(const j of i%2?[1,0]:[0,1])fs[j].w.step()
same(fs[0].w,fs[1].w)
const start=pos(fs[0]),warmMoving=moving(fs[0]),warmChanged=changed(first,fs[0])
const times=[[],[]],walls=[[],[]],active=[]
for(let i=0;i<80;i++){
 for(const j of i%2?[1,0]:[0,1]){const t=measure(fs[j]);times[j].push(t.cpu);walls[j].push(t.wall)}
 if(i%10===9)active.push({tick:fs[0].w.tick,active:moving(fs[0])})
}
same(fs[0].w,fs[1].w)
console.log(JSON.stringify({phase:'AA',n,mode,warmTicks:60,pairedSamples:80,warmMoving,warmChanged,active,sampleChanged:changed(start,fs[0]),cpuMs:times.map(stats),wallMs:walls.map(stats),pairedRatio:stats(times[1].map((x,i)=>x/Math.max(.001,times[0][i]))),tick:fs[0].w.tick}))
// Separate profile; sample overhead is not included in A/A timings.
const f=fixture();for(let i=0;i<60;i++)f.w.step()
const before=pos(f),session=new Session();session.connect()
const post=(m,p={})=>new Promise((resolve,reject)=>session.post(m,p,(e,v)=>e?reject(e):resolve(v)))
await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:500});await post('Profiler.start')
for(let i=0;i<100;i++)f.w.step()
const {profile}=await post('Profiler.stop');session.disconnect()
const map=new Map(profile.nodes.map(o=>[o.id,o])),parents=new Map()
for(const o of profile.nodes)for(const c of o.children||[])parents.set(c,o.id)
const names=new Set(['neighbors','indexTraffic','resetBuckets','bucketIndex','clearStep','steer','detour','passing','stalled','crewTraffic','gateStep','makeWay','walkable','path','pathfind','findPath','astar','recount','cell','step','stepUnit'])
const key=o=>{const {functionName:name,url}=o.callFrame;if(!names.has(name)||!url.includes('/engine/'))return null;return url.split('/').at(-1)+':'+name}
const self=new Map(),inclusive=new Map(),sampled=profile.samples.length
let gc=0
for(const id of profile.samples){
 let node=map.get(id);if(node?.callFrame.functionName==='(garbage collector)')gc++
 const k=node&&key(node);if(k)self.set(k,(self.get(k)||0)+1)
 const visited=new Set()
 while(node){const p=key(node);if(p&&!visited.has(p)){visited.add(p);inclusive.set(p,(inclusive.get(p)||0)+1)}node=map.get(parents.get(node.id))}
}
const out=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([name,count])=>({name,count,pct:+(100*count/sampled).toFixed(2)}))
const positions={};for(const o of profile.nodes){const k=key(o);if(!['traffic.mjs:steer','traffic.mjs:neighbors','traffic.mjs:indexTraffic','traffic.mjs:resetBuckets'].includes(k))continue;for(const p of o.positionTicks||[]){const q=positions[k]??={};q[p.line]=(q[p.line]||0)+p.ticks}}
console.log(JSON.stringify({phase:'position-ticks',n,mode,positions}))
console.log(JSON.stringify({phase:'profile',n,mode,sampled,gc,gcPct:+(100*gc/sampled).toFixed(2),profileMoving:moving(f),profileChanged:changed(before,f),self:out(self),inclusive:out(inclusive)}))
console.log('Pass: actual neutral worker movement baseline, exact same-source saved World state, measured separate profiler')
