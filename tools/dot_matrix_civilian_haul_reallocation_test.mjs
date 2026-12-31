import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Civilian-only ordinary full-load delivery and the opt-in worker planner.
// Terrain and starting stocks are fixtures, all extraction, trips and
// credits are real game simulation and the reassignment is normal employ().
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {World} from '../engine/sim.mjs'
import {access} from '../engine/economy.mjs'
import {capacity} from '../engine/gathering.mjs'
import {employ} from '../engine/city.mjs'
import {reconsiderHaul} from '../engine/civilian_haul_reallocation.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const max=1000
function arena(n=2,flags={},stock=500){
 const w=new World({players:Array.from({length:n},(_,i)=>({civ:i%9})),seed:41,map:0,size:n===12?5:n===4?2:0,mode:0,peace:true,era:0,gatherPace:200,localPlaytestRulesVersion:1,civilianPlanner:1,...flags},true)
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 const p=w.players[0],h=p.hq,dir=h.x<w.n/2?1:-1,far=w.node(Math.floor(h.x+dir*22),Math.floor(h.y),1),near=w.node(Math.floor(h.x+dir*6),Math.floor(h.y+4),1)
 const u=w.add(p.id,'worker',far.x-dir*1.7,far.y)
 far.stock=stock;near.stock=500;w.layoutChanged();w.recount();p.stock=[5000,0,5000,0,0];w.order(u,far.x,far.y,far)
 return {w,p,h,dir,far,near,u}
}
function first(f,bot=true){
 const {w,p,h,u}=f
 for(let i=0;i<max&&!(p.delivered?.[1]>0);i++){
  // Isolated ordinary labor and return; only the genuine delivery step
  // needs a bot seat, so unrelated town purchases cannot alter this case.
  p.bot=bot&&u.job==='return'&&w.gap(u,h)<1.3;w.step();p.bot=false
 }
 assert(p.delivered[1]>0)
 return f
}
function extra(f,w=f.w){
 const u=w.ids[f.u.id],h=w.ids[f.h.id],far=w.ids[f.far.id],near=w.ids[f.near.id]
 return {p:w.players[0],u,far,near,h,m:{want:[380,330,220],sources:[[],[{a:far,haul:22},{a:near,haul:7.2}],[]],threats:[]},s:{sites:[h],workers:[u],hired:new Set()}}
}
function decide(f,w=f.w,edit=()=>{},bot=true){
 const x=extra(f,w);edit(x);x.p.bot=bot;try{employ(w,x.p,x.m,x.s)}finally{x.p.bot=false}
 return x
}
function next(w,start,amount){
 for(let i=0;i<max&&(w.players[0].delivered[1]||0)<amount;i++)w.step()
 assert(w.players[0].delivered[1]>=amount)
 return w.tick-start
}
const graph=w=>deserialize(encode(w))
for(const n of [2,4,12]){
 const f=first(arena(n)),{w,p,h,u,far,near}=f,load=capacity(p)
 assert.equal(p.delivered[1],load);assert.equal(p.stock[1],load);assert.equal(far.stock,500-load)
 assert(u.civilianUnload&&u.civilianUnload.source===far.id&&u.civilianUnload.drop===h.id&&u.civilianUnload.tick===w.tick&&u.civilianUnload.task===u.task)
 assert(!u.cargo&&!u.busy&&u.job==='gather'&&access(w,u,near))
 const start=w.tick,baseline=clone(w),saved=decode(encode(w)),copied=clone(w)
 assert(isDeepStrictEqual(graph(w),graph(saved))&&isDeepStrictEqual(graph(w),graph(copied)))
 for(const game of [w,saved,copied]){
  const stock=game.players[0].stock.slice(),spent=game.players[0].record.spent
  let calls=0;const original=game.route
  // Instrument only the existing projected quote, then remove the test
  // method before saving. The helper must never exceed its twelve bound.
  game.route=function(...args){calls++;return original.call(this,...args)}
  const q=decide(f,game)
  delete game.route
  assert(calls<=12&&calls>=4)
  assert(q.u.source===near.id&&q.u.task.r===1&&q.u.job==='gather'&&!q.u.civilianUnload)
  assert.equal(q.m.moved,start)
  assert.deepEqual(game.players[0].stock,stock);assert.equal(game.players[0].record.spent,spent)
 }
 assert(isDeepStrictEqual(graph(w),graph(saved))&&isDeepStrictEqual(graph(w),graph(copied)))
 let elapsed=0
 for(;elapsed<max&&p.delivered[1]<load*2;elapsed++){for(const game of [w,saved,copied])game.step()}
 assert.equal(p.delivered[1],load*2);assert.equal(p.stock[1],load*2);assert.equal(far.stock,500-load);assert.equal(near.stock,500-load)
 assert(isDeepStrictEqual(graph(w),graph(saved))&&isDeepStrictEqual(graph(w),graph(copied)))
 const slower=next(baseline,start,load*2)
 assert(slower-elapsed>=100,n+' genuine next full load must arrive at least ten seconds earlier')
 assert.equal(baseline.ids[far.id].stock,500-load*2);assert.equal(baseline.ids[near.id].stock,500)
 console.log('Pass:',n,'seats, real full unload marker, deterministic same-resource order and exact conserved loads, ordinary next delivery',slower,'->',elapsed,'ticks')
}
// Real World scheduled AI pulse, not a manually supplied city survey.
for(const n of [2,4,12]){
 const f=first(arena(n)),{w,p,u,near,far}=f,start=w.tick,load=capacity(p),before=clone(w)
 delete before.ids[u.id].civilianUnload
 // Both actual ordinary AI decisions receive identical world resources.
 // Only the recent real unload eligibility differs.
 for(const world of [w,before]){
  world.players[0].bot=true
  do{world.step()}while((world.tick+19*7)%20!==0)
  world.players[0].bot=false
 }
 assert.equal(u.source,near.id);assert.equal(before.ids[u.id].source,far.id)
 assert.equal(p.mind.moved,w.tick);assert.deepEqual(p.stock,before.players[0].stock)
 assert.deepEqual(p.hq.q,before.players[0].hq.q);assert.equal(p.record.spent,before.players[0].record.spent)
 const fast=next(w,start,load*2),slow=next(before,start,load*2)
 assert(slow-fast>=100);assert.equal(p.stock[1],before.players[0].stock[1])
 console.log('Pass:',n,'seats, actual scheduled city AI pulse',p.mind.moved,'normal next delivery',slow,'->',fast,'ticks, same ordinary paid queue')
}
// A busy decision with four genuinely simultaneous full unloads and
// four available nearby sources still makes one ordinary relocation.
{
 const f=arena(),{w,p,h,u,far,near,dir}=f,crew=[u],old=[far],local=[near]
 for(const [dx,dy] of [[-dir,0],[0,1],[0,-1]]){
  const a=w.node(Math.floor(h.x+22*dx),Math.floor(h.y+22*dy),1),b=w.node(Math.floor(h.x+7*dx+4*dy),Math.floor(h.y+7*dy+4*dx),1)
  const worker=w.add(p.id,'worker',a.x-1.7*dx,a.y-1.7*dy)
  a.stock=500;b.stock=500;old.push(a);local.push(b);crew.push(worker);w.order(worker,a.x,a.y,a)
 }
 w.layoutChanged();w.recount()
 for(let i=0;i<max&&!crew.every(v=>v.civilianUnload);i++){
  p.bot=crew.some(v=>v.job==='return'&&w.gap(v,h)<1.3);w.step();p.bot=false
 }
 assert(crew.every(v=>v.civilianUnload&&v.civilianUnload.tick===w.tick&&!v.cargo&&!v.busy))
 assert.equal(p.delivered[1],4*capacity(p))
 const s={sites:[h],workers:crew,hired:new Set()},m={sources:[[],[...old,...local].map(a=>({a,haul:w.gap(a,h)})),[]],threats:[]}
 const claims=new Map(old.map(a=>[a.id,1])),before=crew.map(v=>v.source),stock=p.stock.slice(),spent=p.record.spent
 let calls=0;const original=w.route;w.route=function(...args){calls++;return original.call(this,...args)}
 p.bot=true
 try{
  assert(reconsiderHaul(w,p,m,s,claims,()=>true))
  const count=calls;assert(count<=12&&count>=4)
  assert(!reconsiderHaul(w,p,m,s,claims,()=>true));assert.equal(calls,count)
 }finally{p.bot=false;delete w.route}
 assert.equal(crew.filter((v,i)=>v.source!==before[i]).length,1)
 assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent)
 console.log('Pass: four actual simultaneous full unloads, one ordinary relocation, bounded',calls,'projected routes and no second decision within cadence')
}
// No full delivery, no manual/legacy/Watch/network/scenario marker.
for(const [name,flags,bot,stock] of [
 ['human',{},false,500],['missing-version',{localPlaytestRulesVersion:undefined},true,500],
 ['missing-rule',{civilianPlanner:undefined},true,500],['watch',{watch:true},true,500],
 ['remote',{code:'PRIOR'},true,500],['fixed-mode',{mode:1},true,500],['fixed-victory',{victory:'hill'},true,500],['scenario',{scenario:{version:1}},true,500],
 ['partial',{},true,4]
]){
 // Authored content is not installed into this hand-staged arena; flags
 // are changed after opening, precisely as the marker's scope guard sees.
 const f=arena(2,{},stock);Object.assign(f.w.room,flags);first(f,bot)
 assert(!f.u.civilianUnload,name)
}
// A genuine marker cannot cause an invalid order, consume cargo or defeat
// a queued or already paid ordinary plan. Each row starts with real unload.
for(const mode of ['insufficient','saturated','unreachable','detour','paid','queue','stop','changed','expired','busy','cargo','recovery','cadence']){
 const f=first(arena()),{w,p,u,h,near,far,dir}=f
 let candidate=true
 if(mode==='insufficient')near.stock=2*capacity(p)-.001
 if(mode==='unreachable'||mode==='detour'){
  // A lake begins just beyond the home; near timber sits on its far bank.
  // A gap far to the south keeps only the detour case connected.
  const x=Math.floor(h.x+dir*4),end=mode==='detour'?Math.floor(h.y+25):w.n
  for(let y=0;y<end;y++)w.land[x+y*w.n]=0
  // Old source stands on the opposite bank too; restore its access via
  // the route north by leaving a second distant gap in the detour case.
  // For the connected detour case, use a wall around the candidate alone.
  if(mode==='detour'){
   for(let y=0;y<end;y++)w.land[x+y*w.n]=1
   const cx=Math.floor(near.x),cy=Math.floor(near.y)
   for(let y=cy-5;y<=cy+20;y++)for(let xx=cx-2;xx<=cx+2;xx++)if(y===cy-5||xx===cx-2||xx===cx+2)w.land[xx+y*w.n]=0
  }
  w.layoutChanged()
  if(mode==='unreachable')assert(!access(w,u,near));else assert(access(w,u,near))
 }
 let paid=null
 if(mode==='paid'){
  const builder=w.add(p.id,'worker',far.x-dir*3,far.y+4),site=w.snap('lumber',far.x+dir*5,far.y+3)
  assert(w.site('lumber',site,p.id));w.recount();p.stock[1]=200
  w.command(p.id,{kind:'build',what:'lumber',ids:[builder.id],x:site.x*100,y:site.y*100})
  paid=w.owned.find(a=>a.i===p.id&&a.k==='lumber'&&a.plan&&a.build)
  assert(paid&&paid.planPaid)
 }
 if(mode==='queue'){w.command(p.id,{kind:'go',what:'line',ids:[u.id],x:(h.x+3)*100,y:(h.y+5)*100,queue:true});assert(u.route.length&&!u.civilianUnload)}
 if(mode==='stop'){w.command(p.id,{kind:'stop',ids:[u.id]});assert(!u.civilianUnload&&!u.task&&u.job==='idle');candidate=false}
 if(mode==='changed'){w.order(u,far.x,far.y,far);assert(!u.civilianUnload)}
 if(mode==='expired'){for(let i=0;i<21;i++)w.step();assert(w.tick-f.u.civilianUnload.tick>20)}
 if(mode==='busy')u.busy=1
 if(mode==='cargo'){u.cargo=2;u.carry=1}
 const stock=p.stock.slice(),spent=p.record.spent
 const x=extra(f)
 if(paid)x.s.sites.push(paid)
 if(mode==='recovery')x.m.recoveryWorkers=new Map([[u.id,{resource:1,task:u.task,until:w.tick+100}]])
 if(mode==='cadence')x.m.moved=w.tick-5
 const assigned=new Map([[far.id,1]])
 if(mode==='saturated')assigned.set(near.id,1)
 p.bot=true
 try{
  assert(!reconsiderHaul(w,p,x.m,x.s,assigned,()=>true),mode)
 }finally{p.bot=false}
 if(candidate)assert(u.source!==near.id,mode)
 if(mode==='cargo')assert.equal(u.cargo,2)
 assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent)
 if(mode==='expired')assert(!u.civilianUnload)
}
console.log('Pass: actual marker scope, finite shelf-life, partial/manual/legacy/Watch/scenario, saturation, blocked and connected detour, paid replacement, queue and Stop, changed task, invested labor and old recovery cadence')

for(const seats of [2,4,12])for(const mask of currentSharedMasks){
 const f=arena(seats);markShared(f.w.room,mask,true);first(f,true)
 assert(!f.u.civilianUnload);assert.equal(f.p.delivered[1],capacity(f.p));assert.equal(f.u.source,f.far.id)
 console.log('Shared negative unload marker',seats,mask,f.p.delivered[1])
}
