import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
// Optional unchanged engine directory for a paired comparison. No combat,
// renderer or networking. Measure real worker cargo dispatch across a city,
// not FPS or total frame time.
const path=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const OldWorld=path?(await import(new URL('sim.mjs',path))).World:World
const oldEncode=path?(await import(new URL('save.mjs',path))).encode:encode
// Small ordinary cities intentionally exercise the uncached (<8 candidate) path.
const districts=process.env.AON_HAUL_SMALL==='1'?3:20
const split=districts===20&&process.env.AON_HAUL_SPLIT==='1'
const options={players:[{civ:0},{civ:1},{civ:2},{civ:3}],seed:301,map:0,size:5}

function setup(W,route){
 const w=new W(options),crew=[],sites=[]
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const a of w.owned)w.footprint(a,j=>w.block[j]=a.id)
 // Split each city's rows in half without blocking its local depot.
 // Workers on either side must ignore destinations across the water.
 if(split)for(const y of [53,233])w.land.fill(0,y*w.n,(y+1)*w.n)
 w.layoutChanged()
 for(const [i,p] of w.players.entries()){
  const X=40+(i%2)*180,Y=40+Math.floor(i/2)*180
  // A city whose workforce already exists when its collection depots
  // are added. Twenty districts of 25 workers per seat by default, or three dense districts for the small-list fallback.
  for(let j=0;j<500;j++){
   const n=j%districts,x=X+(n%5)*9,y=Y+(n/5|0)*9
   const a=(j/districts|0)%4,offset=(j/districts|0)/4|0,b=(districts===20?offset:offset%6)-3
   const r=route?2.1+(j%3)*.1:1.5
   const u=w.add(i,'worker',x+([0,2].includes(a)?r*(1-a):b*.22),
                            y+([1,3].includes(a)?r*(2-a):b*.22))
   crew.push(u)
  }
  for(let n=0;n<districts;n++)sites.push(w.add(i,'mine',X+(n%5)*9,Y+(n/5|0)*9))
 }
 w.recount()
 assert.equal(crew.length,2000)
 return {w,crew,sites}
}
const cpu=c=>{const t=process.cpuUsage(c);return (t.user+t.system)/1000}
function wave(f,r,route){
 const {w,crew,sites}=f
 w.tick++
 // Include cache reconstruction after the owning array changes and
 // same-tick appended workers. Real World.add is used; no cached routes.
 if(r%7===1)w.owned=w.owned.slice()
 if(r%7===2)w.add(0,'worker',34.5,34.5)
 for(let j=0;j<crew.length;j++){
  const u=crew[j],site=sites[(j/500|0)*districts+(j%500)%districts]
  u.job='gather';u.cargo=17.5;u.carry=2;u.target=site.id;u.task=null;u.source=0
 }
 const initialStock=w.players.map(p=>p.stock[2])
 const before=process.cpuUsage()
 w.recount()
 for(const u of crew)w.work(u)
 if(!route)for(const u of crew)w.work(u)
 const elapsed=cpu(before)
 if(route){
  assert(crew.every((u,j)=>u.job==='return'&&u.cargo===17.5&&u.path?.length&&u.target===sites[(j/500|0)*districts+(j%500)%districts].id),'expected an actual cargo route to its depot')
 }else{
  assert(crew.every(u=>!u.cargo),'expected actual unloading at the adjacent depot')
  assert.deepEqual(w.players.map(p=>p.stock[2]),initialStock.map(s=>s+8750))
 }
 return elapsed
}
const med=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return (s[(n-1)/2|0]+s[n/2|0])/2}
const p95=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.ceil(.95*s.length)-1]}
for(const route of [false,true]){
 const old=setup(OldWorld,route),next=setup(World,route),times=[[],[]],rebuild=[[],[]]
 for(let r=0;r<30;r++){
  const worlds=[old,next],order=r%2?[1,0]:[0,1]
  for(const j of order){
   const t=wave(worlds[j],r,route)
   if(r>=6){times[j].push(t);if(r%7===1)rebuild[j].push(t)}
  }
  // Include all ordered target IDs, precise cargo, paths, stocks, and
  // everything else in the serialized World graph, not just a checksum.
  assert(isDeepStrictEqual(deserialize(oldEncode(old.w)),deserialize(encode(next.w))), 'World diverged after batch '+r)
 }
 console.log({route,split,workers:2000,depots:districts*4,exactSavedGraphs:30,timedWaves:24,medianCpuMs:times.map(med),p95CpuMs:times.map(p95),
  pairedRatio:med(times[1].map((t,i)=>t/times[0][i])),
  arrayRebuildMedianCpuMs:rebuild.map(med)})
}
