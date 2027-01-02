// Exact generic movement bucket maintenance, ordinary peaceful workers
// only. Preserve ordered rows, shared references and layout invalidation.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {types} from '../engine/roster.mjs'
import {felled} from '../engine/gathering.mjs'
import {STRIDE,bucketIndex,resetBuckets,indexTraffic} from '../engine/traffic.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
function legacyReset(index){
 for(const group of index.used)group.length=0
 index.used.length=0
 return index.cells
}
function legacyIndex(world,n){
 const closed=new Set()
 const queues=new Map()
 const index=world.traffic??=bucketIndex()
 const buckets=legacyReset(index)
 for(const a of world.army){
  if(a.hp<=0||a.inside||types[a.k].air||types[a.k].buoy)continue
  // Last tick's movement, for traffic that has to look ahead.
  a.vx=a.x-(a.px??a.x);a.vy=a.y-(a.py??a.y);a.px=a.x;a.py=a.y
  const key=Math.floor(a.x/2.5)+STRIDE*Math.floor(a.y/2.5)
  const group=buckets[key]??=[]
  if(!group.length)index.used.push(group)
  group.push(a)
  // A unit parked on a choke point controls the whole tile. Waiting
  // movers never reserve it. A new order releases the block immediately.
  if(!types[a.k].sea&&a.job==='idle'&&!a.move&&!a.escort&&!a.patrol&&!a.route.length){
   const j=Math.floor(a.x)+n*Math.floor(a.y)
   const solid=t=>{
    const o=world.ids[world.block[t]]
    return o&&!o.plan&&!felled(o)
   }
   const pinched=(a.braced||a.stance==='stand')&&
    ((solid(j-1)&&solid(j+1))||(solid(j-n)&&solid(j+n)))
   if(pinched||solid(j)&&world.ids[world.block[j]]?.k==='gate'||world.ids[world.fields[j]]?.k==='bridge')closed.add(j)
  }
  const l=a.lane
  if(l){
   const k=l.dir
   if(!queues.has(k))queues.set(k,[])
   const d=(a.x-l.x)*l.fx+(a.y-l.y)*l.fy
   const lateral=(a.y-l.y)*l.fx-(a.x-l.x)*l.fy
   l.distance=-d+Math.abs(lateral-.43)
   if(d<-.55)queues.get(k).push(a)
   else {l.rank=0;l.wait=false}
  }
 }
 const last=world.closed
 if((last?.size||0)!==closed.size||[...closed].some(j=>!last.has(j))){
  world.layoutChanged()
  world.roadVersion++
 }
 world.closed=closed
 // Alternate six-second batches when both approaches have traffic.
 // Units already in the throat finish before staging for another turn.
 for(const [dir,q] of queues){
  const gate=world.ids[world.block[Math.abs(dir)]]
  if(gate?.k!=='gate')continue
  const other=queues.get(-dir)
  if(q.length&&(!gate.flow||!other?.length||gate.flow!==dir&&world.tick>=gate.turnAt)){
   if(gate.flow!==dir){gate.flow=dir;gate.turnAt=world.tick+60}
  }
  q.sort((a,b)=>a.lane.distance-b.lane.distance||a.id-b.id)
  for(let i=0;i<q.length;i++){
   q[i].lane.rank=i
   q[i].lane.wait=gate.flow!==dir
  }
 }
}


const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
function make(W,n,idle,seats){
 const w=new W({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),size:5,map:0,seed:301,peace:true})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const p of w.players){p.hq.x=12+(p.id%3)*140;p.hq.y=12+(p.id/3|0)*105;w.footprint(p.hq,j=>w.block[j]=p.hq.id)}
 for(let j=0;j<n;j++){
  const p=w.players[j%seats],k=j/seats|0,x=20+(p.id%3)*140+k%25*4,y=20+(p.id/3|0)*105+(k/25|0)*4
  const u=w.add(p.id,'worker',x,y);u.job=idle?'idle':'gather'
 }
 w.layoutChanged();w.recount()
 return w
}
function aliases(w){
 const cells=w.traffic.cells,used=w.traffic.used
 assert.equal(new Set(used).size,used.length)
 for(const group of used){
  assert(group.length>0)
  for(const row of group){
   assert.equal(w.ids[row.id],row,'live unit alias')
   assert.equal(cells[Math.floor(row.x/2.5)+STRIDE*Math.floor(row.y/2.5)],group)
  }
 }
}
function pair(a,b,label){
 legacyIndex(a,a.n);indexTraffic(b,b.n)
 aliases(a);aliases(b)
 assert.deepEqual(deserialize(encode(a)),deserialize(encode(b)),label+' complete saved graph and ordered buckets')
}
{
 const a=make(World,2000,false,4),b=make(World,2000,false,4)
 pair(a,b,'initial')
 for(const w of [a,b]){
  const crew=w.army.filter(o=>o.k==='worker')
  crew[0].x+=7.5;crew[1].y-=5;crew[2].inside=999999;crew[3].hp=0
  const gate=w.add(0,'gate',130,90)
  const bridge=w.add(0,'bridge',135.5,94.5)
  const g=cell(gate.x,gate.y)
  crew[4].x=gate.x;crew[4].y=gate.y;crew[4].job='idle'
  crew[5].x=bridge.x;crew[5].y=bridge.y;crew[5].job='idle'
  crew[6].x=gate.x-2;crew[6].y=gate.y;crew[6].lane={dir:g,x:gate.x,y:gate.y,fx:1,fy:0}
  crew[7].x=gate.x+2;crew[7].y=gate.y;crew[7].lane={dir:-g,x:gate.x,y:gate.y,fx:-1,fy:0}
 }
 pair(a,b,'shifted/dead/inside/idle infrastructure and ordinary lane queue')
 assert(a.closed.size>0)
 for(const w of [a,b]){
  const crew=w.army.filter(o=>o.k==='worker')
  crew[4].x+=10;crew[5].x+=10;crew[6].lane=null;crew[7].lane=null
  crew[2].inside=0;crew[3].hp=crew[3].max
 }
 pair(a,b,'reopened infrastructure, returned worker and empty lane queue')
 console.log('Pass: exact ordered generic traffic cells/live aliases, moved/dead/interior rows, closed gate/bridge, ordinary lane order and resulting layout/roadVersion')
}
{
 const index=bucketIndex(),a=[],b=[],c=[]
 a.push(1,2);b.push(3);c.push(4)
 index.cells[4]=a;index.cells[9]=b;index.cells[18]=c;index.used.push(a,b)
 assert.equal(resetBuckets(index),index.cells)
 assert.equal(index.cells[4],a);assert.equal(index.cells[9],b)
 assert.deepEqual([a,b,c],[[],[],[4]])
 assert.equal(index.used.length,0)
 console.log('Pass: reset preserves every existing group reference and untouched cell')
}
const baseArg=process.argv.find(v=>v.startsWith('--baseline-engine='))
const base=baseArg?pathToFileURL(resolve(baseArg.slice(18))+'/'):null
const OldWorld=base?(await import(new URL('sim.mjs',base))).World:World
const oldEncode=base?(await import(new URL('save.mjs',base))).encode:encode
{
 const a=make(OldWorld,2000,true,4),b=make(World,2000,true,4)
 for(const w of [a,b])for(const u of w.army)if(u.k==='worker')w.order(u,u.x+.5,u.y+.5,null)
 for(let t=1;t<=40;t++){a.step();b.step();if(t%10===0)assert.deepEqual(deserialize(oldEncode(a)),deserialize(encode(b)),'actual worker World graph tick '+t)}
 console.log('Pass: actual 2,000 ordinary worker movement through 40 World ticks, complete saved graphs every10')
}
if(process.argv.includes('--bench')){
 for(const [n,idle,seats] of [[200,false,4],[2000,false,4],[2000,true,4],[2000,false,12],[6000,false,12],[6000,true,12]]){
  const ws=[make(World,n,idle,seats),make(World,n,idle,seats)],samples=[[],[]],fns=[legacyIndex,indexTraffic]
  for(let run=0;run<36;run++){
   for(const k of run%2?[1,0]:[0,1]){
    const w=ws[k],start=process.cpuUsage()
    for(let z=0;z<60;z++)fns[k](w,w.n)
    const t=process.cpuUsage(start);if(run>=8)samples[k].push((t.user+t.system)/60000)
   }
   assert.deepEqual(deserialize(encode(ws[0])),deserialize(encode(ws[1])))
  }
  console.log(JSON.stringify({workers:n,idle,seats,medianCpuMsPerIndex:samples.map(med),ratio:med(samples[1].map((v,i)=>v/samples[0][i])),exactBatches:36}))
 }
}
