import assert from 'node:assert/strict'
import {World,T} from '../engine/sim.mjs'
import {observeDropLoss,recoverDropWork} from '../engine/civilian_recovery.mjs'
import {recoveryFixture} from './civilian_recovery_fixture.mjs'
import {cases} from './ai_worker_continuity_benchmark.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const c=cases[0]
const remove=(w,lost)=>w.command(lost.i,{kind:'delete',ids:[lost.id],what:'',x:0,y:0,target:0})
const steps=(w,n)=>{for(let t=0;t<n;t++)w.step()}
const stepTo=(w,test,max=1000)=>{let n=0;while(!test()&&n++<max)w.step();assert(test(),'No expected recovery in '+max+' ticks')}
// Real ordinary game at a prepared civilian town: the initial completed
// drop is deleted through normal owner command, with other goods/cargo
// unmodified. Record actual unloads and empty/no-work order eligibility.
{
 const {w,p,a,other,lost,crew}=recoveryFixture(World,c)
 const ids=new Set(crew.map(u=>u.id)),unloaded=new Set(),changed=new Set()
 steps(w,50)
 assert(p.mind.recoveryDrops[2].some(o=>o.id===lost.id))
 assert(crew.some(u=>u.job==='gather'&&u.busy>0&&u.source===a.id))
 remove(w,lost)
 const work=w.work,order=w.order,ai=w.ai
 let planning=false
 w.ai=function(q){planning=true;try{return ai.call(this,q)}finally{planning=false}}
 w.work=function(u){
  if(!ids.has(u.id)||u.job!=='return'||!u.cargo||u.carry!==2)return work.call(this,u)
  const q=this.players[u.i],slot=this.tick%(60*T)*3+2,before=q.loads?.[slot]||0
  const value=work.call(this,u)
  if((q.loads?.[slot]||0)>before)unloaded.add(u.id)
  return value
 }
 w.order=function(u,x,y,o,...args){
  const qualifies=planning&&ids.has(u.id)&&u.job==='gather'&&u.resource===2&&u.source===a.id&&o?.id===other.id
  if(qualifies){
   assert(!u.cargo&&!u.busy&&!u.route.length&&!u.defending,'Recovery interrupts genuine work/cargo/queued job')
   assert(unloaded.has(u.id),'Recovered previously invested crew did not first deliver its actual load')
  }
  const result=order.call(this,u,x,y,o,...args)
  if(qualifies&&u.job==='gather'&&u.source===other.id){assert(!changed.has(u.id),'Recovery repeated same worker');changed.add(u.id)}
  return result
 }
 try{stepTo(w,()=>changed.size>=2,1200)}finally{delete w.ai;delete w.work;delete w.order}
 assert(!w.ids[lost.id]||w.ids[lost.id].hp<=0)
 assert(p.delivered[2]>0)
 assert(crew.filter(u=>changed.has(u.id)).every(u=>u.task?.r===2))
}
// Isolated actual worker state, no ordinals fabricated: observe a real
// lost collection point, then prove the recovery helper cannot override
// genuine partial jobs, held cargo or a pending ordered route.
{
 const {w,p,a,other,lost,crew}=recoveryFixture(World,c)
 const m={sources:[[],[],[{a,haul:29},{a:other,haul:8}]]}
 const s={sites:w.owned.filter(o=>o.i===p.id&&o.b),workers:crew}
 observeDropLoss(w,p,m,s)
 remove(w,lost)
 w.tick=100
 observeDropLoss(w,p,m,s)
 assert.equal(m.recoveryWorkers.size,4)
 const [u,v,x,y]=crew
 u.busy=1 // prepared partial-labor state, no income or extraction injected
 v.cargo=1 // prepared guard sentinel, never credited in this unit check
 x.route.push({x:1,y:1})
 y.defending=true
 const before=s.workers.map(q=>[q.source,q.busy,q.cargo,q.route.length,q.job,q.task])
 assert(!recoverDropWork(w,p,m,s,new Map([[a.id,4]]),()=>0,()=>true))
 assert.deepEqual(s.workers.map(q=>[q.source,q.busy,q.cargo,q.route.length,q.job,q.task]),before)
 // No second order after expiry (even if all restrictions clear).
 w.tick=1301;observeDropLoss(w,p,m,s)
 assert.equal(m.recoveryWorkers,undefined)
}
// A disconnected old bank has no reachable surviving drop. Keep the
// existing job intact rather than trying a futile cross-water order.
{
 const {w,p,a,other,lost,crew}=recoveryFixture(World,c)
 const m={sources:[[],[],[{a,haul:29},{a:other,haul:8}]]},s={sites:w.owned.filter(o=>o.i===p.id&&o.b),workers:crew}
 observeDropLoss(w,p,m,s);remove(w,lost);w.tick=100;observeDropLoss(w,p,m,s)
 const split=Math.floor((a.x+other.x)/2)
 for(let y=0;y<w.n;y++)w.land[split+y*w.n]=0
 w.layoutChanged()
 assert(!recoverDropWork(w,p,m,s,new Map([[a.id,4]]),()=>0,()=>true))
 assert(crew.every(u=>u.source===a.id&&u.job==='gather'))
}
// Any real paid raw-accepting replacement near the old patch (including
// a multi-resource Market) should avoid a redundant reassignment.
for(const kind of ['mine','market']){
 const {w,p,a,other,lost,crew}=recoveryFixture(World,c)
 const m={sources:[[],[],[{a,haul:29},{a:other,haul:8}]]},s={sites:w.owned.filter(o=>o.i===p.id&&o.b),workers:crew}
 observeDropLoss(w,p,m,s);remove(w,lost);w.tick=100;observeDropLoss(w,p,m,s)
 let lot
 for(let dx=-6;dx<=6&&!lot;dx++)for(let dy=-6;dy<=6&&!lot;dy++){
  const v=w.snap(kind,a.x+dx,a.y+dy)
  if(w.site(kind,v,p.id)&&Math.hypot(v.x-a.x,v.y-a.y)<=6)lot=v
 }
 assert(lot)
 p.stock[1]=500 // prepared affordability for a normal charged plan
 const before=w.owned.length,stock=p.stock.slice()
 w.command(p.id,{kind:'build',what:kind,ids:[crew[0].id],x:lot.x*100,y:lot.y*100,target:0})
 const replacement=w.owned.slice(before).find(o=>o.k===kind&&o.plan&&o.build)
 assert(replacement?.planPaid)
 assert.deepEqual(p.stock,stock.map((v,r)=>v-(price(p,kind)[r]||0)))
 s.sites.push(replacement)
 assert(!recoverDropWork(w,p,m,s,new Map([[a.id,3]]),()=>0,()=>true))
 assert(crew.slice(1).every(u=>u.source===a.id&&u.job==='gather'))
}
// Snapshot after the actual loss while workers still hold old tasks.
// Plain recovery state/task aliases must survive save, clone and replay
// through later real unloads and one ordinary queued recruitment command.
{
 const {w,p,lost}=recoveryFixture(World,c)
 steps(w,50);remove(w,lost)
 stepTo(w,()=>p.mind.recoveryWorkers?.size>0,80)
 const a=clone(w),b=decode(encode(w)),tl=new Timeline(1,100),at=w.tick,end=at+800
 const cmd={kind:'train',what:'worker',ids:[w.players[1].hq.id],x:0,y:0,target:0}
 tl.add({seat:1,seq:1,stamp:1+at*100,nonce:'ordinary-worker'},cmd)
 const digest=q=>({tick:q.tick,p:q.players.map(v=>[v.stock,v.delivered,v.used,v.pending,v.cap,v.mind?.recoveryDrops,v.mind?.recoveryWorkers]),workers:q.owned.filter(o=>o.k==='worker').map(o=>[o.id,o.i,o.job,o.resource,o.source,o.busy,o.cargo,o.task,o.target,o.x,o.y,o.route])})
 assert.deepEqual(digest(w),digest(a));assert.deepEqual(digest(w),digest(b))
 for(const game of [w,a,b]){
  for(const q of game.players)for(const [id,v] of q.mind?.recoveryWorkers||[])assert.equal(v.task,game.ids[id].task)
  tl.rewind(at);while(game.tick<end){for(const v of tl.due(game.tick))game.command(v.seat,v.c);game.step()}
 }
 assert.deepEqual(digest(w),digest(a));assert.deepEqual(digest(w),digest(b))
}
console.log('Pass: real civilian drop loss, genuine prior unload before reanchor, no cargo/partial/queued/defending override, unreachable/pending replacement safety, expiry, save/clone/Timeline aliases and deterministic replay')
