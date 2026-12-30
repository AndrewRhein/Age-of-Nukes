// Opt-in finite-field prototype. Every action below is ordinary civilian
// construction, research, gathering or delivery. No live protocol changes.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {World} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {capacity} from '../engine/gathering.mjs'
import {fieldOwner} from '../engine/economy.mjs'
import {FINITE_FARM_RULES,fieldYield} from '../engine/finite_farms.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const times=10
const graph=w=>deserialize(encode(w))
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a),graph(b)),why)
const amount=a=>a.reduce((n,v)=>n+v,0)
const steps=(w,n)=>{while(n--)w.step()}
function until(w,condition,max=30000,observe=()=>{}){
 for(let i=0;i<max;i++){if(condition())return i;w.step();observe()}
 assert.fail('Civilian field condition did not resolve after '+max+' ticks')
}
function issue(w,i,actors,kind,what='',o={},queue=false){
 w.recount();w.command(i,{ids:[actors].flat().map(a=>a.id),kind,what,x:Math.round((o.x||0)*100),y:Math.round((o.y||0)*100),target:o.id,queue})
}
function arena(count,pace=100){
 const w=new World({players:Array.from({length:count},(_,i)=>({civ:i%9})),seed:301,map:0,size:count===12?5:count===4?2:0,era:2,mode:0,gatherPace:pace,localPlaytestRulesVersion:1,finiteFarmRules:FINITE_FARM_RULES})
 // Actual generated starts, then isolate a peaceful, legal civilian test
 // district for every seat. Flat test ground is not a generated-map claim.
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(3);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const a of w.owned)w.footprint(a,j=>w.block[j]=a.id)
 w.layoutChanged()
 const rows=[]
 for(const p of w.players){
  p.stock.fill(5000)
  const {x,y}=p.origin,dir=x<w.n-25?1:-1
  const spot=w.snap('field',x+dir*12,y),barn=w.snap('farm',x+dir*7,y),university=w.snap('university',x+dir*7,y+7)
  assert(w.site('farm',barn,p.id));const d=w.add(p.id,'farm',barn.x,barn.y)
  assert(w.site('university',university,p.id));const uni=w.add(p.id,'university',university.x,university.y)
  assert(w.site('field',spot,p.id))
  const u=w.add(p.id,'worker',spot.x-.75,spot.y+.5)
  rows.push({p,d,uni,u,spot})
 }
 w.recount()
 return {w,rows}
}
function purchase(w,p,a,k){
 const before=p.stock.slice(),spent=p.record.spent,cost=price(p,k)
 issue(w,p.id,a,'train',k)
 assert(a.q.some(q=>q.k===k),'actual research purchase '+k)
 assert.deepEqual(p.stock,before.map((v,j)=>v-(cost[j]||0)),k+' exact cost')
 assert.equal(p.record.spent-spent,amount(cost))
}
function build(w,row){
 const {p,u,spot}=row,cost=price(p,'field'),before=p.stock.slice(),spent=p.record.spent
 issue(w,p.id,u,'build','field',spot)
 const f=w.owned.find(o=>o.k==='field'&&o.i===p.id&&o.x===spot.x&&o.y===spot.y)
 assert(f&&f.plan&&f.build>0&&f.stock===0&&f.fieldCapacity===0)
 assert.deepEqual(f.planPaid,cost)
 assert.deepEqual(p.stock,before.map((v,j)=>v-(cost[j]||0)),'actual configured field price')
 assert.equal(p.record.spent-spent,amount(cost))
 row.f=f;row.cost=cost
 return f
}
function footprint(w,f){const a=[];w.footprint(f,j=>a.push([j,w.fields[j]]));return a}
function rowAt(w,row){return {p:w.players[row.p.id],u:w.ids[row.u.id],f:w.ids[row.f.id],d:w.ids[row.d.id]}}
function stepBoth(worlds,n){for(let j=0;j<n;j++)for(const w of worlds)w.step()}
function sameAll(worlds,why){for(const w of worlds.slice(1))same(worlds[0],w,why)}
{
 const {w,rows:[r]}=arena(2)
 const {p,u,d}=r,f=build(w,r),cost=r.cost
 until(w,()=>!f.build&&u.job==='gather',2400)
 assert.equal(f.fieldCapacity,300);assert.equal(f.stock,300)
 assert.equal(f.farmer,u.id)
 const originalTiles=footprint(w,f)
 // Stop to prove that existing planted yield does not increase when the
 // player actually pays for and completes both food research levels.
 issue(w,p.id,u,'stop');purchase(w,p,d,'agricultureII')
 until(w,()=>p.tech.agricultureII,1000)
 purchase(w,p,d,'agricultureIII')
 until(w,()=>p.tech.agricultureIII,1000)
 assert.equal(fieldYield(p),500)
 assert.equal(f.fieldCapacity,300);assert.equal(f.stock,300)
 assert.equal(capacity(p),17.5)
 const extra=w.add(0,'worker',r.spot.x+2.8,r.spot.y)
 p.stock[1]=cost[1]-1
 const food=p.stock[0],spent=p.record.spent
 issue(w,p.id,u,'go','line',f)
 // A competing explicit farmer cannot steal the worker's occupied plot.
 issue(w,p.id,extra,'go','line farm',f)
 assert.equal(fieldOwner(w,f),u)
 assert.notEqual(extra.task?.field,f.id)
 let seenFinal=false
 const timber=p.stock[1]
 until(w,()=>u.fieldReplantWait===true,30000,()=>{
  assert.equal(w.ids[f.id],f);assert.deepEqual(footprint(w,f),originalTiles)
  assert.equal(p.record.spent,spent,'no replant before returning to the plot')
  if(!f.stock&&u.cargo){seenFinal=true;assert.equal(u.cargo,2.5,'last partial load');assert.equal(p.stock[0]-food,297.5);assert.equal(u.target,d.id,'normal nearest Barn delivery')}
 })
 assert(seenFinal);assert.equal(f.stock,0);assert.equal(f.crop,0)
 assert.equal(u.cargo,0);assert.equal(p.stock[0]-food,300);assert.equal(p.stock[1],timber)
 assert.equal(u.task.field,f.id);assert.equal(u.job,'blocked');assert(w.gap(u,f)<=.8)
 // Save and clone an actual waiting farm; blocked supply checks must not
 // pay or harvest. Stop explicitly releases the old farmer's claim.
 const copies=[w,clone(w),decode(encode(w))]
 sameAll(copies,'waiting save and clone graph')
 for(let j=0;j<90;j++){stepBoth(copies,1);assert(copies.every(c=>c.ids[u.id].job==='blocked'&&c.ids[u.id].fieldReplantWait===true),'stable supply wait, no gather flicker')}
 sameAll(copies,'unaffordable retries replay exactly')
 assert.equal(p.record.spent,spent);assert.equal(p.stock[0]-food,300)
 const stopped=clone(w),st=rowAt(stopped,r)
 issue(stopped,0,st.u,'stop');st.p.stock[1]+=cost[1];steps(stopped,120)
 assert.equal(st.f.stock,0);assert.equal(st.f.build,0);assert.equal(st.p.record.spent,spent)
 assert.equal(st.u.task,null);assert.equal(fieldOwner(stopped,st.f),null)
 const substitute=stopped.ids[extra.id]
 issue(stopped,0,substitute,'go','line',st.f)
 until(stopped,()=>st.f.plan&&st.f.build>0,5000)
 assert.equal(st.f.farmer,substitute.id);assert.equal(st.p.record.spent-spent,amount(cost))
 // The assigned worker gets normal supplies now. Replay the same command-
 // free steps from save and clone, and observe the exact new reservation.
 for(const c of copies)c.players[0].stock[1]+=1
 for(let j=0;j<120&&!f.plan;j++)stepBoth(copies,1)
 assert(f.plan&&f.build===spec(p,'field').time*times);assert.equal(f.stock,0)
 assert.equal(f.fieldCapacity,0);assert.deepEqual(f.planPaid,cost)
 assert.equal(p.record.spent-spent,amount(cost));assert.equal(p.stock[1],0)
 assert.equal(u.job,'build');assert.equal(u.task.field,f.id);assert.deepEqual(footprint(w,f),originalTiles)
 sameAll(copies,'paid replant plan replay')
 // Existing Delete refund reverses exactly the unstarted paid receipt.
 const cancelled=clone(w),can=rowAt(cancelled,r)
 issue(cancelled,0,can.f,'delete')
 assert.equal(can.p.stock[1],cost[1]);assert.equal(can.p.record.spent,spent)
 steps(cancelled,1);assert(!cancelled.ids[f.id]);assert.equal(can.u.cargo||0,0)
 // Stop during paid replant does not secretly refund or buy again.
 const paused=clone(w),pa=rowAt(paused,r)
 issue(paused,0,pa.u,'stop');steps(paused,80)
 assert.equal(pa.f.build,spec(pa.p,'field').time*times);assert.equal(pa.f.stock,0)
 assert.equal(pa.p.record.spent-spent,amount(cost))
 issue(paused,0,pa.u,'go','line',pa.f)
 until(paused,()=>!pa.f.build,2400)
 assert.equal(pa.f.fieldCapacity,500);assert.equal(pa.f.stock,500)
 assert.equal(pa.p.record.spent-spent,amount(cost))
 // The normal full construction duration runs; no free food until done.
 const plantingTick=w.tick
 let appliedLabor=0
 while(f.build&&w.tick-plantingTick<1000){
  const before=f.build;stepBoth(copies,1);const delta=before-f.build;assert(delta===0||delta===1,'normal single-builder labor, not a fast reset');appliedLabor+=delta
  if(f.build)assert.equal(f.stock,0)
 }
 assert.equal(appliedLabor,spec(p,'field').time*times);assert(w.tick-plantingTick>=appliedLabor)
 assert(!f.build&&!f.plan&&!f.planPaid);assert.equal(f.fieldCapacity,500);assert.equal(f.stock,500)
 assert.equal(u.task.field,f.id);assert.equal(u.job,'gather')
 sameAll(copies,'completed upgraded crop replay and save parity')
 assert.equal(p.stock[0]-food,300);assert.equal(p.record.spent-spent,amount(cost))
 // A second complete cycle partially extracts the next crop, with the
 // same stable plot, no extra purchase before its next exhaustion.
 until(w,()=>p.stock[0]-food>=335,5000)
 assert.equal(p.stock[0]-food,335);assert.equal(f.stock,465);assert.equal(p.record.spent-spent,amount(cost))
 assert.deepEqual(footprint(w,f),originalTiles)
 // A second completed crop incurs a second renewal cost, not a free
 // stock reset. The new paid plot still occupies the same field ID.
 p.stock[1]+=cost[1]
 until(w,()=>f.plan&&f.build>0,30000)
 assert.equal(p.stock[0]-food,800);assert.equal(p.record.spent-spent,amount(cost)*2)
 assert.equal(p.stock[1],0);assert.equal(f.stock,0);assert.equal(u.cargo,0)
 assert.equal(w.ids[f.id],f);assert.deepEqual(footprint(w,f),originalTiles)
 console.log('Pass: actual paid 300 crop, 2.5 final load, no free food, same site wait/retry, Stop, substitute, refund, ordinary build duration, paid Food researches and 500 next crop, save/clone/replay')
}
for(const count of [4,12]){
 const {w,rows}=arena(count,200)
 for(const r of rows){
  if(r.p.id%3)purchase(w,r.p,r.d,'agricultureII')
  if(r.p.id%2)purchase(w,r.p,r.uni,'tools')
 }
 until(w,()=>rows.every(r=>(! (r.p.id%3)||r.p.tech.agricultureII)&&(!(r.p.id%2)||r.p.tech.tools)),1600)
 for(const r of rows)if(r.p.id%3===2)purchase(w,r.p,r.d,'agricultureIII')
 until(w,()=>rows.every(r=>r.p.id%3!==2||r.p.tech.agricultureIII),1600)
 for(const r of rows){build(w,r);r.food=r.p.stock[0];r.spent=r.p.record.spent;r.wood=r.p.stock[1];r.planted=false;r.done=false;r.tiles=footprint(w,r.f)}
 until(w,()=>rows.every(r=>r.done),30000,()=>{
  for(const r of rows){
   if(r.done)continue
   const {f,p,u,cost}=r,cap=[300,400,500][p.id%3]
   if(!r.planted&&!f.build){r.planted=true;assert.equal(f.fieldCapacity,cap)}
   if(r.planted){
    assert.deepEqual(footprint(w,f),r.tiles)
    assert(p.stock[0]-r.food<=cap,'no harvest beyond original crop before replant')
    if(f.stock===0&&u.cargo)assert(u.cargo<=capacity(p))
    if(f.build){assert.equal(p.record.spent-r.spent,amount(cost));assert.equal(p.stock[1],r.wood-cost[1]);assert.equal(p.stock[0]-r.food,cap);assert.equal(f.stock,0);r.replant=true}
    else if(r.replant){
     assert.equal(f.fieldCapacity,cap);assert.equal(f.stock,cap)
     assert.equal(p.stock[0]-r.food,cap)
     assert.equal(p.record.spent-r.spent,amount(cost))
     issue(w,p.id,u,'stop');r.done=true
    }
   }
  }
 })
 console.log('Pass:',count,'seats, actual paid upgrades and 17.5/25 carry, all 300/400/500 first crops and paid same-ID replacement, normal Stop and no second charge')
}
{
 // An explicit queued, already-paid new field must win after delivering
 // the old plot's final food; it is not an excuse to charge the old plot.
 const {w,rows:[r]}=arena(2,200)
 const {p,u}=r,f=build(w,r),cost=r.cost
 until(w,()=>!f.build&&u.job==='gather',2400)
 const oldId=f.id
 const initial=p.stock[0],spent=p.record.spent
 until(w,()=>f.stock<=17.5&&u.cargo===0&&u.job==='gather',30000)
 const queuedSpot=w.snap('field',f.x+4,f.y)
 assert(w.site('field',queuedSpot,0))
 issue(w,0,u,'build','field',queuedSpot,true)
 const queued=w.owned.find(o=>o.i===0&&o.k==='field'&&o.id!==oldId)
 assert(queued?.plan&&u.route.length>0);assert.equal(p.record.spent-spent,amount(cost))
 until(w,()=>!queued.build,5000)
 assert.equal(f.stock,0);assert.equal(f.build,0);assert.equal(p.stock[0]-initial,300)
 assert.equal(p.record.spent-spent,amount(cost));assert.equal(queued.stock,300)
 // Existing Shift-site semantics preserve the original gather assignment
 // and resume it only after finishing the explicitly purchased project.
 assert.equal(u.task.field,oldId)
 until(w,()=>f.plan&&f.build>0,5000)
 assert.equal(p.record.spent-spent,amount(cost)*2);assert.equal(queued.stock,300);assert.equal(p.stock[0]-initial,300)
 console.log('Pass: final deposit, actual already-paid queued field takes priority, original task resumes afterward with one normal replant payment')
}
