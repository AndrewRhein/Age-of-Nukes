import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {workTicks,capacity} from '../engine/gathering.mjs'
import {builders,raise} from '../engine/city.mjs'
import {localContinuity,rawProgress,laborPenalty,queuedCivilianSites,canDefer} from '../engine/civilian_continuity.mjs'
import {clone} from '../engine/clone.mjs'
import {decode,encode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const room={players:[{civ:0,bot:true,name:'Civilian bot'},{civ:2,bot:false,name:'Other'}],map:0,size:0,seed:194,mode:0,era:1,resources:2,peace:true,victory:'conquest'}
function arena(flags={}){
 const w=new World({...room,...flags},true),p=w.players[0],h=p.hq
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players){q.stock.fill(5000);w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 const source=w.node(Math.floor(h.x+8),Math.floor(h.y),2)
 const worker=w.add(0,'worker',source.x-1,source.y)
 w.layoutChanged();w.recount();w.order(worker,source.x,source.y,source)
 // Prepared ordinary near-complete extraction state, not injected cargo.
 worker.busy=workTicks(p,2)-8
 return {w,p,h,source,worker}
}
const planState=(w,crew)=>({hands:crew,hired:new Set(),workers:crew,sites:w.owned.filter(u=>u.i===0&&u.b),count:{}})
function legal(w,k,h){
 for(let dx=5;dx<18;dx++)for(let dy=5;dy<18;dy++){
  const spot=w.snap(k,h.x+dx,h.y+dy);if(w.site(k,spot,0))return spot
 }
 throw Error('No legal '+k+' site')
}
const stepTo=(w,condition,max=500)=>{let t=0;while(!condition()&&t++<max)w.step();assert(condition(),'Condition did not occur within '+max+' ticks')}
const digest=w=>({tick:w.tick,p:w.players.map(p=>({stock:p.stock,delivered:p.delivered,spent:p.record.spent})),u:w.owned.filter(u=>u.k==='worker'||u.k==='office').map(u=>[u.id,u.i,u.k,u.hp,u.x,u.y,u.job,u.source,u.cargo,u.busy,u.target,u.route,u.follow,u.build,u.plan])})
// One worker, no spare immediate member: a legal paid plan survives
// without an early order replacement or synthetic resource credit.
{
 const {w,p,h,source,worker}=arena()
 assert(localContinuity(w,p)&&rawProgress(w,worker)>.75)
 const spot=legal(w,'office',h),s=planState(w,[worker]),initial=p.stock.slice(),old=w.owned.length,busy=worker.busy,stock=source.stock
 assert(raise(w,p,{},s,'office',spot),'Queued paid site not recognized')
 assert.equal(w.owned.length,old+1)
 const site=w.owned.at(-1),id=site.id,uid=worker.id
 assert.equal(site.k,'office');assert(site.plan);assert.deepEqual(site.planPaid,price(p,'office'))
 assert.deepEqual(p.stock,initial.map((v,i)=>v-(site.planPaid[i]||0)))
 assert.equal(worker.job,'gather');assert.equal(worker.busy,busy);assert.equal(worker.cargo||0,0)
 assert.deepEqual(queuedCivilianSites(w,worker),[id])
 assert.equal(builders(w,s,spot,1,'office').length,0)
 const copy=clone(w),saved=decode(encode(w))
 for(const game of [w,copy,saved]){
  const u=game.ids[uid],plan=game.ids[id]
  stepTo(game,()=>u.cargo>0,80)
  assert.equal(u.cargo,capacity(game.players[0]));assert.equal(game.ids[source.id].stock,stock-u.cargo)
  assert(plan.plan,'Sole deferred worker built before finishing normal load')
  stepTo(game,()=>u.job==='build'&&u.target===id,220)
  assert.equal(u.cargo||0,0,'Queued project began before unloading actual cargo')
  assert(game.players[0].delivered[2]>=capacity(game.players[0]),'No genuine returned Steel cargo')
  assert.equal(u.route.length,0)
  assert(game.owned.filter(o=>o.i===0&&o.k==='office'&&o.x===plan.x&&o.y===plan.y).length===1)
 }
 assert.deepEqual(digest(w),digest(copy));assert.deepEqual(digest(w),digest(saved))
}
// Mixed crew: idle worker starts the actual foundation, the near-finished
// worker appends the same existing site. Never charge a second blueprint.
{
 const {w,p,h,worker}=arena(),idle=w.add(0,'worker',h.x+4,h.y+5),spot=legal(w,'office',h)
 w.recount()
 const s=planState(w,[worker,idle]),stock=p.stock.slice(),old=w.owned.length,progress=worker.busy
 assert.equal(builders(w,s,spot,1,'office')[0],idle,'Idle worker did not receive preference')
 assert(raise(w,p,{},s,'office',spot))
 const site=w.owned.at(-1)
 assert.equal(w.owned.length,old+1);assert.equal(idle.job,'build');assert.equal(idle.target,site.id)
 assert.equal(worker.job,'gather');assert.equal(worker.busy,progress)
 assert.deepEqual(queuedCivilianSites(w,worker),[site.id])
 assert.equal(worker.route[0].repair,true)
 assert.deepEqual(p.stock,stock.map((v,i)=>v-(site.planPaid[i]||0)))
 const fresh=planState(w,[worker]);assert.equal(builders(w,fresh,spot,1,'office').length,0,'Assigned queue offered for replacement')
 stepTo(w,()=>worker.job==='build'&&worker.target===site.id,250)
 assert(p.delivered[2]>=capacity(p))
}
// A live deferred-only reservation covers its own site before the queued
// worker reaches it. The next real planner turn may use a spare worker
// elsewhere, but must not overwrite the reserved crew or duplicate it.
{
 const {w,p,h,worker}=arena(),spare=w.add(0,'worker',h.x+4,h.y+5)
 w.recount()
 const spot=legal(w,'office',h)
 assert(raise(w,p,{},planState(w,[worker]),'office',spot))
 const site=w.owned.at(-1),progress=worker.busy
 assert.deepEqual(queuedCivilianSites(w,worker),[site.id])
 w.ai(p)
 assert.equal(worker.job,'gather');assert.equal(worker.busy,progress)
 assert.deepEqual(queuedCivilianSites(w,worker),[site.id])
 assert(!(spare.job==='build'&&spare.target===site.id),'Upkeep claimed an already reserved elective site')
 assert.equal(w.owned.filter(o=>o.i===0&&o.k==='office').length,1,'Planning duplicated a paid elective reservation')
}
// Essential housing/recovery stays immediate. Ordinary nonlocal/fixed and
// human workers retain their established behavior and never gain a privilege.
for(const flags of [{},{code:'room'},{mode:1,conquest:true},{city:true}]){
 const {w,p,h,worker}=arena(flags)
 const spot=legal(w,'home',h),s=planState(w,[worker])
 assert(raise(w,p,{},s,'home',spot,true))
 assert.equal(worker.job,'build');assert.equal(worker.route.length,0)
 if(Object.keys(flags).length){assert(!localContinuity(w,p));assert.equal(laborPenalty(w,worker,'home'),0)}
}
{
 const {w,p,h}=arena(),worker=w.add(1,'worker',w.players[1].hq.x+4,w.players[1].hq.y)
 assert(!localContinuity(w,w.players[1]));assert.equal(laborPenalty(w,worker,'office'),0)
 p.cap=p.used+p.pending+3;assert(!canDefer(w,p,'home'))
}
// Actual independent late Timeline replay across the same initialized
// prepared local AI city. Existing shared command/route state persists.
{
 const {w,p,h,worker}=arena(),spot=legal(w,'office',h)
 assert(raise(w,p,{},planState(w,[worker]),'office',spot))
 const first=clone(w),late=clone(w),tl=new Timeline(1,100)
 const command={kind:'train',what:'worker',ids:[w.players[1].hq.id],x:0,y:0,target:0}
 tl.add({seat:1,seq:1,stamp:100,nonce:'normal-worker'},command)
 const play=(game,end)=>{while(game.tick<end){for(const o of tl.due(game.tick))game.command(o.seat,o.c);game.step()}}
 play(first,110);tl.rewind(0);play(late,110)
 assert.deepEqual(digest(first),digest(late))
}
console.log('Pass: real paid elective civilian group reservation, uninterrupted ordinary raw load and delivered cargo before building, mixed immediate/queued members, one invoice, queue protection, urgent and unsupported scope, save/clone/Timeline replay')
