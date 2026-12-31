import assert from 'node:assert/strict'
import {World,N,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {nearestDrop,dropFor} from '../engine/economy.mjs'
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=3000)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'timeout '+w.tick)}
const order=(w,u,kind,what='',target=null,extra={})=>w.command(u.i,{kind,what,ids:[u.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false,...extra})
const camp=['farm','lumber','mine']
function fixture(seats,r){
 const w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,peace:true,era:2,reveal:2,victory:'conquest'},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 const p=w.players[0];let anchor
 for(let y=40;y<N-40&&!anchor;y+=18)for(let x=40;x<N-40;x+=18)if(w.players.every(q=>Math.hypot(q.hq.x-x,q.hq.y-y)>28)){anchor=[x,y];break}
 assert(anchor,'actual isolated work area away from every seat HQ')
 const [x0,y0]=anchor
 for(let y=y0-16;y<=y0+16;y++)for(let x=x0-16;x<=x0+16;x++)if(x===x0-16||x===x0+16||y===y0-16||y===y0+16){const j=x+y*N;w.land[j]=0;w.terrain[j]=-9}
 w.layoutChanged()
 for(const q of w.players)q.stock.fill(5000)
 const u=w.add(0,'worker',x0+.5,y0+.5),source=w.node(x0+3,y0,r)
 w.recount();w.results=new Results(w)
 const before=p.stock[r];order(w,u,'go','line',source)
 run(w,()=>u.job==='blocked'&&u.cargo>0)
 assert.equal(u.carry,r);assert.equal(u.task.r,r);assert.equal(u.source,source.id);assert.equal(p.stock[r],before);assert.equal(w.results.rows[0].income[r],0);assert.equal(nearestDrop(w,u),null)
 return {w,p,u,source,r,x:x0+3.5,y:y0+6.5,x0,y0,load:u.cargo,task:structuredClone(u.task)}
}
function queueCamp(f){
 const {w,p,u,r,x,y,load,task}=f,stock=p.stock.slice(),cost=price(p,camp[r])
 order(w,u,'build',camp[r],{x,y},{queue:true})
 const plan=w.owned.find(o=>o.k===camp[r]&&o.i===0&&o.build)
 assert(plan?.plan&&u.route.length===1&&u.route[0].sites.includes(plan.id),'actual paid Shift plan reserved by worker')
 assert.deepEqual(p.stock,stock.map((n,i)=>n-(cost[i]||0)))
 assert.equal(u.job,'blocked');assert.equal(u.cargo,load);assert.deepEqual(u.task,task)
 return {plan,cost,paid:p.stock.slice(),build:plan.build}
}
for(const seats of [2,4,12])for(const r of [0,1,2]){
 const f=fixture(seats,r),{w,p,u,load,task}=f,{plan,cost,paid,build}=queueCamp(f)
 for(let i=0;i<1000;i++)step(w)
 assert(plan.plan&&plan.build===build&&u.route[0].sites.includes(plan.id)&&u.job==='blocked'&&u.cargo===load&&u.retryLayout===w.layout)
 assert.deepEqual(u.task,task);assert.deepEqual(p.stock,paid);assert.equal(w.results.rows[0].income[r],0);assert.equal(nearestDrop(w,u),null)
 console.log(seats+' seats '+camp[r]+' paid Shift foundation '+plan.id+' remains unstarted '+build+' after 1000 ticks; actual held '+load+' and queue cannot resolve missing drop.')
 // Same exact paid plan as an ordinary direct user order (no new purchase)
 // proves it is reachable, eligible and can resolve the actual old load.
 order(w,u,'go','line',plan)
 assert.equal(u.job,'build');assert.equal(u.target,plan.id);assert.deepEqual(p.stock,paid);assert.equal(u.cargo,load)
 run(w,()=>p.stock[r]>paid[r],3000)
 assert(!plan.build&&dropFor(u,plan,r)&&p.stock[r]===paid[r]+load&&w.results.rows[0].income[r]===load)
 console.log('Control direct right-click existing paid '+camp[r]+' builds without second charge and actual '+load+' deposits exactly once.')
}
{
 const f=fixture(2,1),{w,p,u,load}=f,{plan,paid,build}=queueCamp(f)
 order(w,u,'stop');assert(u.job==='idle'&&u.task===null&&u.route.length===0&&u.cargo===load)
 const other=w.add(0,'worker',f.x+5,f.y);w.recount();order(w,other,'go','line',plan)
 run(w,()=>!plan.build)
 assert.equal(u.job,'idle');assert.equal(u.task,null);assert.equal(u.cargo,load);assert.deepEqual(p.stock,paid)
 console.log('Control explicit Stop releases paid queue and remains idle carrying load after another worker completes same camp; no unsolicited deposit.')
}
{
 const f=fixture(2,2),{w,p,u,load}=f
 const foreign=w.add(1,'mine',f.x+6,f.y);w.recount()
 assert(!dropFor(u,foreign,2)&&nearestDrop(w,u)===null)
 const {plan,paid}=queueCamp(f)
 for(let i=0;i<300;i++)step(w)
 assert(u.job==='blocked'&&u.cargo===load&&plan.plan&&p.stock[2]===paid[2])
 console.log('Control foreign completed drop cannot receive owner cargo or unblock paid queue.')
}
for(const mode of ['incompatible','unreachable','later','move','valid-drop']){
 const f=fixture(2,1),{w,p,u,load,x0,y0}=f
 if(mode==='incompatible'||mode==='later'){
  order(w,u,'build','home',{x:x0-5.5,y:y0+6.5},{queue:true})
  const first=w.owned.find(o=>o.k==='home'&&o.i===0&&o.plan)
  assert(first&&u.route[0].sites.includes(first.id))
  if(mode==='later')order(w,u,'build','lumber',{x:f.x,y:f.y},{queue:true})
  const queue=u.route.map(v=>v.sites.slice())
  for(let i=0;i<400;i++)step(w)
  assert(u.job==='blocked'&&u.cargo===load&&first.plan&&queue.flat().every(id=>w.ids[id]?.plan)&&JSON.stringify(u.route.map(v=>v.sites))===JSON.stringify(queue))
 }else if(mode==='unreachable'){
  // Own paid matching plan outside the isolated work area, not reachable.
  const outside={x:x0-20.5,y:y0+6.5}
  order(w,u,'build','lumber',outside,{queue:true})
  const plan=w.owned.find(o=>o.k==='lumber'&&o.i===0&&o.plan)
  assert(plan&&u.route[0].sites.includes(plan.id))
  for(let i=0;i<400;i++)step(w)
  assert(u.job==='blocked'&&u.cargo===load&&plan.plan)
 }else if(mode==='move'){
  const {plan,paid}=queueCamp(f)
  order(w,u,'go','line',{x:x0-6.5,y:y0-6.5})
  run(w,()=>u.job==='idle')
  assert.equal(u.cargo,load);assert.equal(u.task,null);assert.equal(u.route.length,0)
  for(let i=0;i<100;i++)step(w)
  assert(plan.plan&&p.stock[1]===paid[1])
 }else{
  const {plan,paid}=queueCamp(f)
  const drop=w.add(0,'lumber',x0-6.5,y0+6.5);w.recount()
  assert(dropFor(u,drop,1)&&nearestDrop(w,u)===drop)
  run(w,()=>u.job==='return')
  assert(plan.plan&&u.cargo===load&&u.route[0].sites.includes(plan.id))
  run(w,()=>p.stock[1]>paid[1])
  assert.equal(p.stock[1],paid[1]+load);assert(plan.plan)
 }
 console.log('Control '+mode+' preserves explicit queue priority and no unsolicited work.')
}
console.log('Pass: baseline explicit paid queued own matching drop construction deadlocks loaded worker in controlled disconnected civilian geometry, direct same plan and Stop/owner controls.')
