// Cross-package civilian proof: actual warm source membership + a full
// unload marker, and live route estimates + incoming cargo + finite
// field decisions in a shared planner pulse. Pure optimization must
// reproduce the exact strategy engine's complete saved World graph.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const from=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
async function api(path){
 const load=n=>import(new URL(n+'.mjs',path))
 const [sim,city,economy,gathering,save,cloning,roster]=await Promise.all(['sim','city','economy','gathering','save','clone','roster'].map(load))
 return {...sim,...city,...economy,...gathering,...save,...cloning,price:roster.price}
}
const next=await api(new URL('../engine/',import.meta.url)),old=from?await api(from):next
const graph=(a,w)=>deserialize(a.encode(w))
const same=(a,b,label)=>assert(isDeepStrictEqual(graph(a.api,a.w),graph(b.api,b.w)),label+' complete saved World graph')
function blank(a,seats,seed,flags={}){
 const w=new a.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:i===0})),seed,map:0,size:seats===12?5:seats===4?2:0,mode:0,peace:true,localPlaytestRulesVersion:1,civilianPlanner:1,...flags},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.carcasses=[];w.cliffs=[]
 for(const p of w.players){p.bot=false;w.footprint(p.hq,j=>w.block[j]=p.hq.id)}
 return {api:a,w,p:w.players[0]}
}
function warmUnload(a,seats){
 const f=blank(a,seats,41,{era:0,gatherPace:200}),{w,p}=f,h=p.hq,dir=h.x<w.n/2?1:-1
 const far=w.node(Math.floor(h.x+dir*22),Math.floor(h.y),1),near=w.node(Math.floor(h.x+dir*6),Math.floor(h.y+4),1)
 far.stock=500;near.stock=500
 const worker=w.add(p.id,'worker',far.x-dir*1.7,far.y)
 w.layoutChanged();w.recount();p.stock=[5000,0,5000,0,0];w.order(worker,far.x,far.y,far)
 let t=0
 while(!(p.delivered?.[1]>0)&&t++<1000){
  p.bot=worker.job==='return'&&w.gap(worker,h)<1.3;w.step();p.bot=false
 }
 assert.equal(p.delivered[1],a.capacity(p))
 assert(worker.civilianUnload?.source===far.id&&worker.civilianUnload.task===worker.task)
 // Build the expensive same-tick claims index with 520 civilian rows
 // and ten real resource patch reassignments, *after* the actual unload
 // so the warm cache and marker exist in the same tick.
 for(let j=0;j<520;j++)w.add((j%Math.max(1,seats-1))+1,'worker',3.5+j%26*.3,5.5+Math.floor(j/26)*.3)
 const x=Math.floor(h.x+dir*40),y=Math.floor(h.y+12)
 const depleted=w.node(x,y,1),other=w.node(x+dir,y+1,1)
 // Two alternatives keep these requests on the claim-ranking path.
 const alternate=w.node(x-dir,y+1,1)
 const warm=Array.from({length:10},(_,i)=>w.add(0,'worker',x+.5+i*.1,y-2.5))
 for(const u of warm)w.order(u,depleted.x,depleted.y,depleted)
 depleted.stock=0
 for(const u of warm)a.resumeGather(w,u,depleted)
 assert.deepEqual(new Set(warm.map(u=>u.source)),new Set([other.id,alternate.id]))
 const midpoint=w.node(Math.floor((far.x+near.x)/2),Math.floor((far.y+near.y)/2),1)
 const probe=w.add(0,'worker',midpoint.x+.5,midpoint.y+1),probe2=w.add(0,'worker',midpoint.x-.5,midpoint.y+1)
 w.order(probe,midpoint.x,midpoint.y,midpoint);w.order(probe2,midpoint.x,midpoint.y,midpoint);midpoint.stock=0
 w.recount();p.bot=true
 const m={want:[380,330,220],sources:[[],[{a:far,haul:22},{a:near,haul:7.2}],[]],threats:[]}
 p.mind=m
 const s={sites:[h],workers:[worker],hired:new Set()}
 a.employ(w,p,m,s)
 assert.equal(worker.source,near.id,'real same-resource marker order')
 assert(!worker.civilianUnload&&m.moved===w.tick)
 // The just-moved source membership must immediately affect another
 // ordinary patch pick. The midpoint is equidistant; live claim count
 // favors the newly vacated far patch, not a stale cached row.
 a.resumeGather(w,probe,midpoint)
 assert.equal(probe.source,far.id)
 w.command(p.id,{kind:'stop',ids:[worker.id]})
 assert(!worker.source&&!worker.civilianUnload)
 a.resumeGather(w,probe2,midpoint)
 assert.equal(probe2.source,near.id)
 assert.equal(p.stock[1],a.capacity(p))
 return f
}
for(const n of [2,4,12]){
 const a=warmUnload(old,n),b=warmUnload(next,n)
 same(a,b,n+' warm claims + actual full unload marker + ordinary order/Stop')
 assert(isDeepStrictEqual(graph(next,b.w),graph(next,next.decode(next.encode(b.w)))))
 console.log('Pass: '+n+' seats warmed actual source buckets, real full-unload relocation, same-tick claim-sensitive patch picks and Stop, exact prior strategy graph')
}
function cargoField(a,seats){
 const f=blank(a,seats,151,{era:1,finiteFarmRules:1}),{w,p}=f
 // Controlled inland district; nine live Food collection sites activate
 // the exact scalar route heuristic memo across repeated real returns.
 const h=p.hq;h.x=76;h.y=84
 w.block.fill(0)
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 const farm=w.add(0,'farm',90,84),mine=w.add(0,'mine',105,97),lumber=w.add(0,'lumber',105,104)
 const barns=Array.from({length:7},(_,i)=>w.add(0,'farm',115+(i%4)*9,70+Math.floor(i/4)*9))
 const fields=[w.add(0,'field',94,86),w.add(0,'field',96,88),w.add(0,'field',98,90)]
 assert(fields.every(o=>Number.isFinite(o.fieldCapacity)&&o.stock>0))
 fields[1].stock=0;fields[1].crop=0;fields[1].labor=0
 const food=[w.node(86,84,0),w.node(86,87,0),w.node(89,88,0)],trees=Array.from({length:5},(_,i)=>w.node(99+i,109,1)),ore=w.node(100,98,2)
 food.forEach((v,i)=>v.stock=[52.5,35,35][i])
 const crew=[]
 for(let i=0;i<7;i++){
  const a0=food[i%3],u=w.add(0,'worker',a0.x+.5,a0.y+(Math.floor(i/3)-.5)*.25)
  w.order(u,a0.x,a0.y,a0);u.busy=a.workTicks(p,0)-1;w.work(u);crew.push(u)
  assert.equal(u.job,'return');assert.equal(u.cargo,17.5);assert.equal(u.target,farm.id)
 }
 assert(food.every(v=>v.stock===0))
 for(let i=0;i<5;i++){const v=trees[i],u=w.add(0,'worker',v.x+.5,v.y);w.order(u,v.x,v.y,v);crew.push(u)}
 for(let i=0;i<3;i++){const u=w.add(0,'worker',ore.x+.5,ore.y+i*.2);w.order(u,ore.x,ore.y,ore);crew.push(u)}
 const idle=Array.from({length:3},(_,i)=>w.add(0,'worker',96.5+i*.3,90.5));crew.push(...idle)
 w.recount();p.era=1;w.tick=100;p.stock=[0,5000,0,0,100];p.bot=true
 const size=Math.min(1,p.used/220)
 const m={want:[420+size*900,360+size*380,360+size*700],sources:[food.map(v=>({a:v,haul:4})),trees.map(v=>({a:v,haul:7})),[{a:ore,haul:5}]],threats:[],moved:w.tick}
 p.mind=m
 const s={sites:[h,farm,mine,lumber,...barns,...fields],workers:crew}
 const before=p.stock.slice()
 a.employ(w,p,m,s)
 assert.deepEqual(p.stock,before)
 assert(idle.filter(u=>u.task?.field).length>=1,'actual food field allocation with positive incoming forecast')
 assert(idle.some(u=>u.resource===2),'simultaneous scarce steel allocation')
 assert(crew.slice(0,7).every(u=>u.job==='return'&&u.cargo===17.5))
 f.ids={loads:crew.slice(0,7).map(u=>u.id),field:fields[1].id,idle:idle.map(u=>u.id)}
 return f
}
for(const n of [2,4,12]){
 const a=cargoField(old,n),b=cargoField(next,n)
 same(a,b,n+' actual cargo estimate and incoming forecast + field memo/nearest')
 for(const f of [a,b])for(const p of f.w.players)p.bot=false
 let t=0
 while((a.ids.loads.some(id=>a.w.ids[id].cargo)||b.ids.loads.some(id=>b.w.ids[id].cargo))&&t++<300){
  a.w.step();b.w.step();if(t%5===0)same(a,b,n+' actual parcel delivery '+t)
 }
 for(const f of [a,b]){assert(f.ids.loads.every(id=>!f.w.ids[id].cargo),'all actual cargo returned');assert.equal(f.p.delivered[0],122.5)}
 same(a,b,n+' actual 122.5 conserved deposits')
 console.log('Pass: '+n+' seats current short cargo routes over nine live drops, forecast + finite/field/idle decisions and actual conserved Food; exact prior strategy graph')
}
console.log('Pass: coherent civilian cross-package actual graph and paid resource invariants')
