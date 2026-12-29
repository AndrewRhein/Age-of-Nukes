import assert from 'node:assert/strict'
import {World,T} from '../engine/sim.mjs'
import {projectedGather,queueScarceShift} from '../engine/civilian_resource_mix.mjs'
import {mixFixture} from './civilian_mix_fixture.mjs'
import {cases} from './ai_worker_continuity_benchmark.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const c=cases[0]
const stepTo=(w,test,max=1000)=>{let n=0;while(!test()&&n++<max)w.step();assert(test(),'No expected raw civilian queue event in '+max+' ticks')}
// Real authored-like starting town, genuine extraction before activation,
// and actual normal bot command. Never inject cargo or a completed load.
{
 const {w,p,crew,ready,immediateBefore}=mixFixture(World,c)
 assert(ready>=2)
 const old=new Map(crew.filter(u=>u.job==='return'&&u.cargo>0).map(u=>[u.id,{cargo:u.cargo,source:u.source,target:u.target,r:u.resource}]))
 const gross=p.delivered?.[2]||0
 w.ai(p)
 const u=crew.find(u=>projectedGather(w,u))
 assert(u,'No actual Shift-queued raw resource after strong shortage')
 const prev=old.get(u.id),next=projectedGather(w,u)
 assert(prev&&next.r!==prev.r)
 assert.equal(u.job,'return');assert.equal(u.cargo,prev.cargo);assert.equal(u.source,prev.source);assert.equal(u.target,prev.target)
 assert.equal(u.route.length,1);assert.equal(u.route[0].patch.r,next.r)
 const source=w.ids[next.id],hp=source.hp;source.hp=0
 assert.deepEqual(projectedGather(w,u),{r:next.r,id:0},'Do not reserve a dead source as if it were occupied')
 source.hp=hp
 assert.equal(p.delivered?.[2]||0,gross,'Queue gave income before unloading')
 w.ai(p) // same actual macro tick cannot append a second command
 assert.equal(u.route.length,1)
 // The queue is not fictional future manpower when a genuine cargo is
 // stranded; the real blocked path remains authoritative.
 const job=u.job;u.job='blocked';assert.equal(projectedGather(w,u),null);u.job=job
 const work=w.work
 let unloaded=0
 w.work=function(worker){
  const q=this.players[worker.i],slot=this.tick%(60*T)*3+prev.r,before=q.loads?.[slot]||0
  const value=work.call(this,worker)
  if(worker===u)unloaded+=Math.max(0,(q.loads?.[slot]||0)-before)
  return value
 }
 try{stepTo(w,()=>u.job==='gather'&&u.resource===next.r,160)}finally{delete w.work}
 assert(unloaded>=prev.cargo,'Queued change began before real old cargo was delivered')
 assert.equal(u.cargo,0);assert.equal(u.route.length,0);assert.equal(projectedGather(w,u),null)
 // Leave the already dispatched ordinary worker job alone in the
 // controlled completion fixture. Attribute the next genuine raw unload
 // to this same worker, not another worker of the same seat.
 p.bot=false
 const actual=w.work
 let deliveredNew=0
 w.work=function(worker){
  const q=this.players[worker.i],slot=this.tick%(60*T)*3+next.r,before=q.loads?.[slot]||0
  const value=actual.call(this,worker)
  if(worker===u)deliveredNew+=Math.max(0,(q.loads?.[slot]||0)-before)
  return value
 }
 try{stepTo(w,()=>deliveredNew>0,1000)}finally{delete w.work}
 assert(deliveredNew>0)
}
// A weaker shortage or pre-existing player-equivalent route must not
// produce any extra queued action. Direct helper sees real loaded workers.
{
 const {w,p,crew}=mixFixture(World,c)
 const returning=crew.filter(u=>u.job==='return'&&u.cargo>0)
 assert(returning.length>=2)
 const m={want:[420,360,360],moved:0},s={workers:returning}
 const food=w.objs.find(o=>o.i<0&&o.r===0&&o.hp>0)
 assert(food)
 const work=()=>({a:food,rank:0})
 assert(!queueScarceShift(w,p,m,s,[0,0,12],r=>r===0?1:-1,work),'Modest imbalance should not reserve labor')
 const steel=p.stock[2];p.stock[2]=40
 assert(!queueScarceShift(w,p,m,s,[0,0,12],r=>r===0?5:r===2?-5:0,work),'Projected surplus with an actually scarce source cannot queue')
 p.stock[2]=steel
 for(const u of returning)w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:food.id,x:food.x*100,y:food.y*100,queue:true})
 assert(returning.every(u=>u.route.length===1&&projectedGather(w,u)?.r===0))
 const before=returning.map(u=>u.route[0])
 assert(!queueScarceShift(w,p,m,s,[0,0,12],r=>r===0?5:r===2?-5:0,work))
 assert(returning.every((u,i)=>u.route.length===1&&u.route[0]===before[i]))
}
// The actual normal route survives serialization and copy while the old
// cargo is still on board, and both replays execute the same next job.
{
 const {w,p,crew}=mixFixture(World,c)
 w.ai(p)
 assert(crew.some(u=>projectedGather(w,u)))
 const copy=clone(w),saved=decode(encode(w)),at=w.tick,end=at+280,tl=new Timeline(1,100)
 const cmd={kind:'train',what:'worker',ids:[w.players[1].hq.id],x:0,y:0,target:0}
 tl.add({seat:1,seq:1,stamp:1+at*100,nonce:'ordinary-worker'},cmd)
 const digest=q=>({tick:q.tick,p:q.players.map(v=>[v.stock,v.delivered,v.used,v.pending]),workers:q.owned.filter(o=>o.k==='worker').map(o=>[o.id,o.i,o.job,o.resource,o.source,o.busy,o.cargo,o.task,o.target,o.x,o.y,o.route,projectedGather(q,o)])})
 assert.deepEqual(digest(w),digest(copy));assert.deepEqual(digest(w),digest(saved))
 for(const game of [w,copy,saved]){
  tl.rewind(at);while(game.tick<end){for(const v of tl.due(game.tick))game.command(v.seat,v.c);game.step()}
 }
 assert.deepEqual(digest(w),digest(copy));assert.deepEqual(digest(w),digest(saved))
}
console.log('Pass: actual loaded worker queues one scarce raw patch, old cargo unchanged until actual unload, next gathering and delivery, no weak/duplicate/blocked projection, save/clone/Timeline replay')
