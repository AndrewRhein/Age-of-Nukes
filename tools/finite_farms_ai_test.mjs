// Civilian-only planner regression. The same ordinary field order, paid
// construction, crop capacity and delivery path serves both human or bot.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {employ} from '../engine/city.mjs'
import {access,fieldOwner} from '../engine/economy.mjs'
import {price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {fieldYield,finishFieldHarvest,finiteFarms} from '../engine/finite_farms.mjs'
import {encode,decode} from '../engine/save.mjs'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
const graph=w=>deserialize(encode(w))
const sum=a=>a.reduce((x,y)=>x+y,0)
const tick=(w,n)=>{while(n--)w.step()}
const stepUntil=(w,done,max=3000)=>{for(let i=0;i<max;i++){if(done())return i;w.step()}assert.fail('Paid field condition did not resolve')}
const stop=(w,u)=>{w.recount();w.command(u.i,{ids:[u.id],kind:'stop'})}
const world=(count=2,marker=1)=>{
 const room={players:Array.from({length:count},(_,i)=>({civ:i%9})),seed:382,map:0,size:count===12?5:count===4?2:0,era:2,mode:0,peace:true,gatherPace:200}
 if(marker!==null){room.finiteFarmRules=marker;room.localPlaytestRulesVersion=1}
 const w=new World(room)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(3);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const o of w.owned)w.footprint(o,j=>w.block[j]=o.id)
 w.layoutChanged()
 return w
}
function district(w,p,n=2){
 const {x,y}=p.origin,dir=x<w.n-27?1:-1
 const b=w.snap('farm',x+dir*7,y),d=w.add(p.id,'farm',b.x,b.y)
 const fields=[],workers=[]
 for(let i=0;i<n;i++){
  const spot=w.snap('field',x+dir*12,y+4*i)
  assert(w.site('field',spot,p.id),'actual valid plot')
  const f=w.add(p.id,'field',spot.x,spot.y)
  if(finiteFarms(w.room)){f.stock=0;assert(finishFieldHarvest(w,f))}else f.stock=0
  fields.push(f)
  workers.push(w.add(p.id,'worker',spot.x-.75,spot.y+.5))
 }
 w.recount();const m={want:[10000,1,1],sources:[[],[],[]],threats:[]},s={sites:[p.hq,d,...fields],workers}
 return {w,p,d,fields,workers,s,m}
}
function allocate(r,bot=true){
 // Invoke the production allocation with actual bot seat and its real
 // civilian district. Disable other full-match AI decisions afterward so
 // unrelated spending cannot obscure exact field receipt/labor assertions.
 r.p.bot=bot;employ(r.w,r.p,r.m,r.s);r.p.bot=false
}
for(const count of [2,4,12]){
 const w=world(count),rows=[]
 for(const p of w.players){
  if(p.id%3)p.tech.agricultureII=true
  if(p.id%3===2)p.tech.agricultureIII=true
  const r=district(w,p),cost=price(p,'field')
  p.stock=[100,cost[1],0,0,0];const before=p.stock.slice(),spent=p.record.spent
  allocate(r)
  const claimed=r.fields.filter(f=>fieldOwner(w,f))
  assert.equal(claimed.length,1,'budget prevents duplicate pending renewal')
  assert.deepEqual(p.stock,before,'the planner assigns ordinary work, not free or prepaid crop')
  const f=claimed[0],u=fieldOwner(w,f),other=r.fields.find(a=>a!==f)
  assert.equal(u.job,'gather');assert.equal(u.task.field,f.id);assert.equal(u.source,f.id)
  allocate(r);assert.equal(r.fields.filter(f=>fieldOwner(w,f)).length,1,'no duplicate pending assignment on next planner pass')
  const tileIds=[];w.footprint(f,j=>tileIds.push([j,w.fields[j]]))
  rows.push({...r,f,u,other,cost,before,spent,tileIds})
 }
 stepUntil(w,()=>rows.every(r=>r.f.build>0||r.f.stock===fieldYield(r.p)))
 const saved=decode(encode(w));assert(isDeepStrictEqual(graph(w),graph(saved)),'paid farm save round-trip')
 for(let j=0;j<220;j++){w.step();saved.step()}
 assert(isDeepStrictEqual(graph(w),graph(saved)),'deterministic paid farm replay')
 for(const r of rows){
  const {f,u,p,other,cost,before,spent,tileIds}=r
  assert(!f.plan&&!f.build);assert.equal(f.stock,fieldYield(p));assert.equal(f.fieldCapacity,[300,400,500][p.id%3]);assert.equal(u.job,'gather')
  const tiles=[];w.footprint(f,j=>tiles.push([j,w.fields[j]]));assert.deepEqual(tiles,tileIds)
  assert.deepEqual(p.stock.slice(0,4),before.slice(0,4).map((v,j)=>v-(cost[j]||0)));assert.equal(p.record.spent-spent,sum(cost))
  assert.equal(other.stock,0);assert.equal(other.build,0);assert(!fieldOwner(w,other))
  stop(w,u);assert.equal(fieldOwner(w,f),null)
 }
 console.log('Pass:',count,'civilian seats, actual bot orphan reclaim, each affordable once, ordinary paid crop and saved replay')
}
// Unaffordable plot is not an AI job; human has no autonomous reclaim;
// legacy and other unknown marker values cannot introduce the new behavior.
for(const [marker,bot,funds] of [[1,true,false],[1,false,true],[null,true,true],[2,true,true]]){
 const w=world(2,marker),p=w.players[0],r=district(w,p),cost=price(p,'field')
 p.stock=[0,funds?cost[1]:cost[1]-1,0,0,0]
 const before=p.stock.slice(),spent=p.record.spent
 allocate(r,bot);tick(w,70)
 assert(r.workers.every(u=>u.job==='idle'&&!u.task));assert(r.fields.every(f=>!f.build&&f.stock===0&&!fieldOwner(w,f)))
 assert.deepEqual(p.stock.slice(0,4),before.slice(0,4));assert.equal(p.record.spent,spent)
}
// Direct malformed room markers cannot enable local rules in special modes.
for(const flags of [{watch:true},{mode:1},{front:true},{stress:true},{city:true},{conquest:true},{regicide:true},{code:'unchanged'},{scenario:{version:1}}])assert(!finiteFarms({localPlaytestRulesVersion:1,mode:0,finiteFarmRules:1,...flags}))
assert(!finiteFarms({mode:0,finiteFarmRules:1}),"raw marker without common version")
assert(!finiteFarms({localPlaytestRulesVersion:1,finiteFarmRules:1}),"no explicit Standard mode")
// Reachability is required for both food drop-off and empty field. Place
// an impassable water strip between actual start-side builders and plots.
{
 const w=world(2),p=w.players[0],r=district(w,p,1),[f]=r.fields,[u]=r.workers
 const x=Math.floor((f.x+r.d.x)/2);for(let y=0;y<w.n;y++)w.land[x+y*w.n]=0
 u.x=r.d.x;u.y=r.d.y+3;w.layoutChanged();w.recount()
 assert(!access(w,u,f),'fixture is actually disconnected');assert(access(w,u,r.d),'builder has drop-off')
 p.stock=[0,price(p,'field')[1],0,0,0];const before=p.stock.slice()
 allocate(r);assert.equal(u.job,'idle');assert.deepEqual(p.stock,before);assert(!fieldOwner(w,f))
}
// Stop before arrival relinquishes the claim without purchase. A later
// eligible bot worker can use the free plot when the planner runs again.
{
 const w=world(2),p=w.players[0],r=district(w,p,1),[f]=r.fields,[u]=r.workers
 p.stock=[0,price(p,'field')[1],0,0,0];const before=p.stock.slice()
 allocate(r);assert.equal(fieldOwner(w,f),u);stop(w,u)
 assert(!fieldOwner(w,f));tick(w,80);assert(!f.build&&f.stock===0);assert.deepEqual(p.stock.slice(0,4),before.slice(0,4))
 const v=w.add(0,'worker',f.x-.7,f.y+.5);r.s.workers=[v];w.recount();allocate(r)
 assert.equal(fieldOwner(w,f),v);stepUntil(w,()=>f.build>0);assert.equal(f.planPaid[1],price(p,'field')[1]);assert.equal(f.stock,0)
}
console.log('Pass: unaffordable, human, legacy, disconnected and explicit Stop/reassignment are safe')
