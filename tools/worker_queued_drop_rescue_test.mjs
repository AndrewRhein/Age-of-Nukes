// Explicit paid matching camp can resolve a loaded human worker's
// unreachable drop-off without inventing work or skipping queue order.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World,N,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {nearestDrop,dropFor} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=3000)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'timeout '+w.tick)}
const order=(w,u,kind,what='',target=null,extra={})=>w.command(u.i,{kind,what,ids:[u.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false,...extra})
const camp=['farm','lumber','mine'],graph=w=>deserialize(encode(w))
function fixture(seats,r,Engine=World,Recorder=Results){
 const w=new Engine({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,peace:true,era:2,reveal:2,victory:'conquest'},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 const p=w.players[0];let anchor
 for(let y=40;y<N-40&&!anchor;y+=18)for(let x=40;x<N-40;x+=18)if(w.players.every(q=>Math.hypot(q.hq.x-x,q.hq.y-y)>28)){anchor=[x,y];break}
 assert(anchor)
 const [x0,y0]=anchor
 for(let y=y0-16;y<=y0+16;y++)for(let x=x0-16;x<=x0+16;x++)if(x===x0-16||x===x0+16||y===y0-16||y===y0+16){const j=x+y*N;w.land[j]=0;w.terrain[j]=-9}
 w.layoutChanged();for(const q of w.players)q.stock.fill(5000)
 const u=w.add(0,'worker',x0+.5,y0+.5),source=w.node(x0+3,y0,r)
 w.recount();w.results=new Recorder(w)
 const before=p.stock[r];order(w,u,'go','line',source);run(w,()=>u.job==='blocked'&&u.cargo>0)
 assert.equal(u.carry,r);assert.equal(u.task.r,r);assert.equal(u.source,source.id);assert.equal(p.stock[r],before);assert.equal(w.results.rows[0].income[r],0);assert.equal(nearestDrop(w,u),null)
 return {w,p,u,source,r,x:x0+3.5,y:y0+6.5,x0,y0,load:u.cargo,task:structuredClone(u.task)}
}
function queueCamp(f,Price=price){
 const {w,p,u,r,x,y,load,task}=f,stock=p.stock.slice(),cost=Price(p,camp[r])
 order(w,u,'build',camp[r],{x,y},{queue:true})
 const plan=w.owned.find(o=>o.k===camp[r]&&o.i===0&&o.build)
 assert(plan?.plan&&u.route.length===1&&u.route[0].sites.includes(plan.id))
 assert.deepEqual(p.stock,stock.map((n,i)=>n-(cost[i]||0)));assert.equal(u.job,'blocked');assert.equal(u.cargo,load);assert.deepEqual(u.task,task)
 return {plan,cost,paid:p.stock.slice(),build:plan.build}
}
function tailCamp(f){
 const {w,p,u,x0,y0}=f,stock=p.stock.slice(),cost=price(p,'home')
 order(w,u,'build','home',{x:x0-5.5,y:y0+6.5},{queue:true})
 const tail=w.owned.find(o=>o.k==='home'&&o.i===0&&o.plan)
 assert(tail&&u.route.at(-1).sites.includes(tail.id));assert.deepEqual(p.stock,stock.map((n,i)=>n-(cost[i]||0)))
 return {tail,paid:p.stock.slice(),build:tail.build}
}
function startRescue(f,plan,tail=null){
 const {w,u,load,task}=f
 run(w,()=>u.project?.queuedDrop===plan.id)
 assert.equal(u.job,'build');assert.equal(u.target,plan.id);assert.equal(u.cargo,load);assert.deepEqual(u.task,task)
 assert.equal(u.route.length,tail?1:0);if(tail)assert.equal(u.route[0].sites[0],tail.id)
}
function finish(w,ids,r,load,task,paid,tailBuild){
 const u=w.ids[ids.u],plan=w.ids[ids.plan],tail=w.ids[ids.tail],p=w.players[0]
 for(let i=0;i<3500&&p.stock[r]===paid[r];i++){
  step(w)
  assert(tail.plan&&tail.build===tailBuild,'Tail construction cannot begin before held load is delivered')
 }
 assert.equal(p.stock[r],paid[r]+load);assert.equal(w.results.rows[0].income[r],load);assert.equal(u.cargo,0);assert(!plan.build&&dropFor(u,plan,r));assert.equal(u.project?.queuedDrop,undefined)
 assert.equal(u.route[0].sites[0],tail.id);assert.deepEqual(u.task,task)
 run(w,()=>!tail.build)
 assert.equal(p.stock[r],paid[r]+load);assert.equal(w.results.rows[0].income[r],load);assert.deepEqual(u.task,task)
 assert(u.job==='gather'||u.job==='return','Worker resumes its existing explicit gathering patch after tail')
 order(w,u,'stop');for(let i=0;i<10;i++)step(w)
 assert.equal(p.stock[r],paid[r]+load);assert.equal(w.results.rows[0].income[r],load);assert(u.job==='idle'&&!u.project&&!u.task&&!u.route.length)
}
for(const seats of [2,4,12])for(const r of [0,1,2]){
 const f=fixture(seats,r),{w,p,u,load,task}=f,{plan,build}=queueCamp(f),{tail,paid,build:tailBuild}=tailCamp(f)
 startRescue(f,plan,tail);assert.deepEqual(p.stock,paid)
 run(w,()=>plan.build<build&&plan.build>0)
 assert(u.project?.queuedDrop===plan.id&&u.cargo===load&&u.route[0].sites[0]===tail.id&&tail.build===tailBuild)
 const copies=[w,clone(w),decode(encode(w))],ids={u:u.id,plan:plan.id,tail:tail.id}
 for(const c of copies){assert(c.ids[u.id].project?.queuedDrop===plan.id);finish(c,ids,r,load,task,paid,tailBuild)}
 assert.deepEqual(graph(w),graph(copies[1]));assert.deepEqual(graph(w),graph(copies[2]))
 console.log('Pass: '+seats+' seats '+camp[r]+' explicit paid head rescue, actual '+load+' unload before tail, exact assigned patch resume/Stop, mid-project save/clone equal')
}
for(const mode of ['stop','move','delete-before','delete-started','transfer']){
 const f=fixture(2,1),{w,p,u,load,task,x0,y0}=f,{plan,cost,build}=queueCamp(f),{tail,paid}=tailCamp(f)
 startRescue(f,plan,tail)
 if(mode==='delete-started')run(w,()=>!plan.plan&&plan.build<build&&plan.build>0)
 if(mode==='stop'||mode==='move'){
  assert(plan.plan&&plan.planPaid);order(w,u,mode==='stop'?'stop':'go','line',mode==='move'?{x:x0-6.5,y:y0-6.5}:null)
  run(w,()=>u.job==='idle');assert.equal(u.cargo,load);assert(!u.project&&!u.task&&!u.route.length&&plan.plan&&tail.plan)
  order(w,plan,'delete')
  assert.deepEqual(p.stock,paid.map((n,i)=>n+(cost[i]||0)),'Original unstarted paid reservation refunded exactly once')
  for(let i=0;i<100;i++)step(w)
  assert(u.job==='idle'&&u.cargo===load&&tail.plan&&w.results.rows[0].income[1]===0)
 }else{
  if(mode==='transfer'){plan.i=1;w.recount();w.layoutChanged()}else order(w,plan,'delete')
  const after=p.stock.slice()
  run(w,()=>u.job==='blocked')
  assert.equal(u.cargo,load);assert.deepEqual(u.task,task);assert(!u.project&&u.route.length===1&&u.route[0].sites[0]===tail.id)
  for(let i=0;i<100;i++)step(w)
  assert(u.job==='blocked'&&u.cargo===load&&tail.plan&&w.results.rows[0].income[1]===0);assert.deepEqual(p.stock,after)
  if(mode==='delete-before')assert.deepEqual(after,paid.map((n,i)=>n+(cost[i]||0)))
  if(mode==='delete-started'||mode==='transfer')assert.deepEqual(after,paid)
 }
 console.log('Pass: special project '+mode+' marker cleanup, exact cargo/paid refund and retained or canceled explicit queue as appropriate')
}
{
 const f=fixture(2,1),{w,p,u,load,task,x0,y0}=f,{plan,build}=queueCamp(f),{tail,paid,build:tailBuild}=tailCamp(f)
 startRescue(f,plan,tail)
 // New controlled map obstruction before the worker reaches the camp.
 const barrierY=y0+3
 for(let x=x0-15;x<=x0+15;x++){const j=x+barrierY*N;w.land[j]=0;w.terrain[j]=-9}
 w.layoutChanged();for(let i=0;i<150;i++)step(w)
 assert(u.job==='build'&&u.project?.queuedDrop===plan.id&&u.retryAt>w.tick&&u.cargo===load&&plan.build===build&&tail.plan)
 for(let x=x0-15;x<=x0+15;x++){const j=x+barrierY*N;w.land[j]=1;w.terrain[j]=1}
 w.layoutChanged();finish(w,{u:u.id,plan:plan.id,tail:tail.id},1,load,task,paid,tailBuild)
 console.log('Pass: previously reachable explicit rescued project becoming unreachable waits without skipping; restored access completes and delivers before tail.')
}
for(const mode of ['incompatible','unreachable','later','foreign','valid-drop','direct']){
 const f=fixture(2,1),{w,p,u,load,x0,y0}=f
 if(mode==='incompatible'||mode==='later'){
  order(w,u,'build','home',{x:x0-5.5,y:y0+6.5},{queue:true})
  const first=w.owned.find(o=>o.k==='home'&&o.i===0&&o.plan);assert(first&&u.route[0].sites.includes(first.id))
  if(mode==='later')order(w,u,'build','lumber',{x:f.x,y:f.y},{queue:true})
  const queue=u.route.map(v=>v.sites.slice());for(let i=0;i<400;i++)step(w)
  assert(u.job==='blocked'&&u.cargo===load&&first.plan&&queue.flat().every(id=>w.ids[id]?.plan)&&JSON.stringify(u.route.map(v=>v.sites))===JSON.stringify(queue)&&!u.project)
 }else if(mode==='unreachable'){
  order(w,u,'build','lumber',{x:x0-20.5,y:y0+6.5},{queue:true})
  const plan=w.owned.find(o=>o.k==='lumber'&&o.i===0&&o.plan)
  assert(plan&&u.route[0].sites.includes(plan.id));for(let i=0;i<400;i++)step(w);assert(u.job==='blocked'&&u.cargo===load&&plan.plan&&!u.project)
 }else if(mode==='foreign'){
  const foreign=w.add(1,'lumber',x0-6.5,y0+6.5);w.recount();assert(!dropFor(u,foreign,1)&&nearestDrop(w,u)===null)
  const {plan,paid}=queueCamp(f);plan.i=1;w.recount();w.layoutChanged()
  for(let i=0;i<300;i++)step(w)
  assert(u.job==='blocked'&&u.cargo===load&&plan.plan&&!u.project&&p.stock[1]===paid[1])
 }else if(mode==='valid-drop'){
  const {plan,paid}=queueCamp(f),drop=w.add(0,'lumber',x0-6.5,y0+6.5);w.recount();assert(nearestDrop(w,u)===drop)
  run(w,()=>u.job==='return');assert(plan.plan&&u.cargo===load&&u.route[0].sites.includes(plan.id)&&!u.project)
  run(w,()=>p.stock[1]>paid[1]);assert.equal(p.stock[1],paid[1]+load);assert(plan.plan)
 }else{
  const {plan,paid}=queueCamp(f)
  order(w,u,'go','line',plan);assert.equal(u.job,'build');assert.equal(u.target,plan.id);assert.deepEqual(p.stock,paid);assert.equal(u.cargo,load);assert(!u.project?.queuedDrop)
  run(w,()=>p.stock[1]>paid[1]);assert.equal(p.stock[1],paid[1]+load);assert(!plan.build)
 }
 console.log('Pass: '+mode+' ordinary explicit control unchanged; no unsolicited work')
}
if(process.env.AON_WORKER_BASELINE){
 const url=pathToFileURL(resolve(process.env.AON_WORKER_BASELINE)+'/').href
 const old={...(await import(url+'sim.mjs')),...(await import(url+'results.mjs')),...(await import(url+'roster.mjs')),...(await import(url+'save.mjs'))}
 const f=fixture(2,1,old.World,old.Results),{w,p,u,load,task}=f,{plan,paid}=queueCamp(f,old.price)
 for(let i=0;i<100;i++)step(w);assert(plan.plan&&u.job==='blocked'&&u.cargo===load)
 const fresh=decode(old.encode(w)),worker=fresh.ids[u.id],drop=fresh.ids[plan.id]
 assert(!worker.project&&worker.route[0].sites[0]===drop.id)
 run(fresh,()=>worker.project?.queuedDrop===drop.id)
 assert(worker.cargo===load&&worker.route.length===0&&worker.task.r===1)
 run(fresh,()=>fresh.players[0].stock[1]>paid[1])
 assert.equal(fresh.players[0].stock[1],paid[1]+load);assert.equal(fresh.results.rows[0].income[1],load)
 console.log('Pass: true prior saved blocked paid queue decodes and resumes exact existing camp without new purchase; old task/cargo delivered')
}
