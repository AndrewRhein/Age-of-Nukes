import {encode,decode} from '../engine/save.mjs'
import assert from 'node:assert/strict'
import {lineQuote,tileFrame} from '../engine/barriers.mjs'
import {accepts,helpRadius,buildDistance} from '../engine/construction.mjs'
import {N,cell} from '../engine/sim.mjs'
import {World,types} from '../engine/sim.mjs'
import {PlacementView} from '../engine/placement.mjs'
import {observeResources} from '../engine/recon.mjs'
import {quote,reserve} from '../engine/oil.mjs'

const start=(options={})=>new World({players:[{civ:0},{civ:1}],seed:301,map:0,...options})
const run=(w,n)=>{while(n--)w.step()}
function arena(options){
 const w=start(options)
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000)
 w.recount()
 return w
}
function issue(w,actors,kind,what='',o={},queue=false){
 w.recount()
 w.command(0,{ids:[actors].flat().map(a=>a.id),kind,what,x:(o.x||0)*100,y:(o.y||0)*100,target:o.id,queue})
}
{
 const w=arena(),vis=new Uint8Array(N*N),map=new PlacementView(w,0,[])
 const publish=(contacts,stable)=>map.update(w,contacts.map(o=>[o.id,o.k,o.i]),vis,[],stable)
 const x=100.5,y=100.5,j=cell(x,y)
 const checks=[{k:'home',x:100,y:100},...['road','reinforced','pipe'].map(k=>({k,x:x+3,y,start:j-3}))]
 const preview=()=>checks.map(c=>map.check(c))
 publish([])
 const empty=preview()
 assert(empty.every(a=>a.valid&&a.uncertain))
 const enemy=w.add(1,'home',100,100)
 const rifle=w.add(1,'rifle',103.5,y)
 w.recount()
 publish([])
 assert.deepEqual(preview(),empty,'Hidden occupancy leaked into a quote')
 assert(!w.site('home',w.snap('home',100,100),0))
 vis.fill(255)
 publish([enemy,rifle])
 const known=preview()
 assert(known.every(a=>!a.uncertain))
 assert(!known[0].valid)
 for(const a of known.slice(1)){
  const live=a.check==='pipe'?quote(w,0,j-3,j+3):lineQuote(w,0,a.check,j-3,j+3,N)
  assert.deepEqual([a.route,a.cost,a.valid],[live.route,live.cost,live.valid])
 }
 // Never retain live HP or position pointers. A new order may even
 // allocate the old ID to a different building during replay.
 vis.fill(108)
 enemy.hp=0
 enemy.x+=20
 publish([])
 assert(!preview()[0].valid)
 assert.deepEqual(preview().at(-1).route,known.at(-1).route)
 assert(map.check({k:'road',x:rifle.x,y}).valid,'A moving unit left a ghost obstruction')
 publish([],enemy.id-1)
 assert.deepEqual(preview(),empty)
 vis.fill(255)
 publish([])
 assert(preview().every(a=>a.valid&&!a.uncertain))
}
{
 const w=arena(),vis=new Uint8Array(N*N).fill(255)
 assert(reserve(w,93,98))
 const map=new PlacementView(w,0,[])
 const pump=w.add(1,'oil',93.5,98.5,true)
 const pad={k:'oil',x:pump.x,y:pump.y}
 const walls=[0,1,2,3].map(t=>w.add(0,'reinforced',105.5,100.5+t))
 const gate={k:'gate',x:105.5,y:101.5}
 const contacts=walls.map(o=>[o.id,o.k,o.i])
 map.update(w,contacts,vis,[[pad.x,pad.y,3500,4800]])
 assert(map.check(pad).valid,'Preview disclosed an unstarted remote pump')
 assert(!w.site('oil',w.snap('oil',pad.x,pad.y),0),'Preview changed authoritative placement')
 const expected=lineQuote(w,0,'gate',0,cell(gate.x,gate.y),N)
 assert(expected.valid)
 assert.deepEqual(map.check(gate).route,expected.route)
 pump.plan=false
 map.update(w,[...contacts,[pump.id,pump.k,pump.i]],vis,[])
 assert(!map.check(pad).valid)
 map.update(w,contacts,vis,[[pad.x,pad.y,0,4800]])
 assert(map.check(pad).valid,'a spent field still takes a pump')
}
{
 // Temporary full vision must not teach a later placement preview about
 // hidden harvesting, demolition, new construction or depleted reserves.
 const w=arena(),vis=new Uint8Array(N*N).fill(255)
 const bush=w.node(70,70,0),tree=w.node(72,70,1),ore=w.node(74,70,2)
 const memory=[bush,tree,ore].map(o=>({id:o.id,tile:cell(o.x,o.y),stage:0}))
 const map=new PlacementView(w,0,memory)
 const old=w.add(1,'home',100,100),newer=w.add(1,'home',110,110)
 const pad={k:'oil',x:93.5,y:98.5}
 assert(reserve(w,93,98))
 const publish=(god,contacts,pads)=>{
  w.players[0].god=god
  const changes=observeResources(w,memory,vis,god)
  map.update(w,contacts.map(o=>[o.id,o.k,o.i]),vis,pads)
  return changes
 }
 const preview=()=>[map.check(pad),...[old,newer].map(o=>map.check({k:'home',x:o.x,y:o.y})),
  map.check({k:'road',x:bush.x,y:bush.y})]
 bush.stock=120
 publish(false,[old],[[pad.x,pad.y,3500,4800]])
 vis.fill(108)
 publish(false,[],[])
 const before=preview()
 assert.deepEqual(before.map(p=>p.valid),[true,false,true,false])
 vis.fill(255)
 delete w.ids[bush.id]
 tree.stock=110
 ore.stock=50
 assert.deepEqual(publish(true,[newer],[[pad.x,pad.y,0,4800]]),
  {lost:[bush.id],restored:[],drain:[[tree.id,1],[ore.id,2]]})
 assert.deepEqual(preview().map(p=>p.valid),[true,true,false,true])
 publish(true,[newer],[])
 vis.fill(108)
 vis[cell(ore.x,ore.y)]=255
 assert.deepEqual(publish(false,[],[]),{lost:[],restored:[bush.id],drain:[[bush.id,1],[tree.id,0]]})
 assert.deepEqual(preview(),before)
 assert.deepEqual(memory.map(m=>m.stage),[1,0,2])
 assert.deepEqual(publish(false,[],[]),{lost:[],restored:[],drain:[]})
 vis.fill(255)
 assert.deepEqual(publish(false,[newer],[[pad.x,pad.y,0,4800]]),
  {lost:[bush.id],restored:[],drain:[[tree.id,1]]})
 assert.deepEqual(preview().map(p=>p.valid),[true,true,false,true])
}
console.log('Pass: fog-safe site and line previews, temporary full vision, pipeline costs, remembered buildings, gates and pump plans')
const go=(w,a,o,queue=false)=>issue(w,a,'go','line',o,queue)
const build=(w,u,k,x,y,start=0,queue=false)=>{
 w.recount()
 w.command(0,{kind:'build',what:k,ids:[u.id],x:x*100,y:y*100,target:start,queue})
}
for(const [span,size] of [[11,3],[4,1],[1,4],[2,2],[1,1]]){
 const o={x:100,y:100,span,size}
 for(const s of [-1,1]){
  assert.equal(buildDistance(o,100+s*(span/2+.5),100),0)
  assert.equal(buildDistance(o,100,100+s*(size/2+.5)),0)
  assert(buildDistance(o,100+s*(span/2+.5),100+size/2+.5)>0)
  assert(buildDistance(o,100,100+s*(size/2+.51))>0)
  assert(buildDistance(o,100,100)>0)
 }
}
for(const [x,y] of [[98.5,98.5],[98.15,100.5],[100.5,100.5]]){
 const w=arena(),u=w.add(0,'worker',x,y),house=w.add(0,'home',100,100,true)
 go(w,u,house)
 const full=house.build
 run(w,1)
 assert(house.plan&&house.build===full)
 for(let tick=0;tick<400&&house.build;tick++){
  const before=house.build
  w.step()
  if(house.build<before){
   const dx=Math.abs(u.x-house.x)-house.size/2,dy=Math.abs(u.y-house.y)-house.size/2
   assert(dx>=0&&dx<=.5&&dy<=0||dy>=0&&dy<=.5&&dx<=0)
  }
 }
 assert.equal(house.build,0)
}
{
 const w=arena(),worker=w.add(0,'worker',94.5,100.5),tank=w.add(0,'tank',100.5,100.5)
 const enemy=w.add(1,'rifle',120.5,100.5);tank.stance='stand'
 build(w,worker,'home',100,100)
 const site=w.owned.at(-1),j=cell(100,100)
 assert(site.plan&&site.k==='home')
 assert(w.walkable(enemy,j)&&!w.can(enemy,site))
 assert(!w.site('home',site,0))
 w.shells.push({due:1,k:'arty',i:1,power:10,x:100,y:100})
 run(w,3)
 assert(site.plan&&site.build===types.home.time*10&&site.hp>0)
 // Our own tank, even on stand ground, makes way for the builder: no
 // warning, no second order needed.
 run(w,70)
 assert(!w.notes.some(n=>n.text.includes('Clear the House')))
 assert(Math.abs(tank.x-100)>=1||Math.abs(tank.y-100)>=1,'tank stepped off the site')
 assert(!site.plan&&!w.walkable(worker,j)&&w.can(enemy,site))
 run(w,260)
 assert.equal(site.build,0)
}
{
 // An allied or enemy unit on the site still blocks it with a warning.
 const w=arena(),worker=w.add(0,'worker',94.5,100.5)
 build(w,worker,'home',100,100)
 const site=w.owned.at(-1),enemy=w.add(1,'rifle',100.5,100.5)
 enemy.stance='passive'
 run(w,240)
 assert(site.plan&&w.notes.some(n=>n.text.includes('Clear the House')))
 assert.equal(enemy.x,100.5)
}
{
 // Idle riflemen parked on a builder's route step aside instead of being
 // walked around, and a soldier standing on the plot clears it.
 const w=arena(),worker=w.add(0,'worker',90.5,100.5)
 const squad=[0,1,2].map(i=>w.add(0,'rifle',94.5+i,100.5))
 const sitter=w.add(0,'rifle',104.5,100.5)
 build(w,worker,'home',104,100)
 const site=w.owned.at(-1)
 run(w,160)
 assert(squad.some(r=>Math.abs(r.y-100.5)>=.5),'a rifleman stepped out of the lane')
 run(w,240)
 assert(!site.plan,'construction started')
 assert(Math.abs(sitter.x-104)>=1||Math.abs(sitter.y-100)>=1,'sitter left the plot')
 assert(!w.notes.some(n=>n.text.includes('Clear the')))
 run(w,360)
 assert.equal(site.build,0)
 for(const r of squad)assert.equal(r.job,'idle')
}
{
 const w=arena(),u=w.add(0,'worker',100.5,100.5)
 build(w,u,'home',100,100)
 // Each finished site leads to the next unfinished one in sight: near,
 // then seen (in sight from near), then next (17 tiles from the first
 // site). Far stays out of sight of all of them.
 const home=w.owned.at(-1),near=w.add(0,'home',105,100,true),seen=w.add(0,'home',111,100,true)
 const next=w.add(0,'home',117,100,true),far=w.add(0,'home',140,100,true)
 const hostile=w.add(1,'home',100,105,true)
 run(w,2400)
 assert(!home.build&&!near.build&&!seen.build&&!next.build,'chained through sites in sight')
 assert(far.plan&&hostile.plan)
 assert(!w.block[cell(u.x,u.y)])
 assert.equal(u.job,'idle')
}
{
 // An explicit order ends the chain: Stop, then the next site stays.
 const w=arena(),u=w.add(0,'worker',100.5,100.5)
 build(w,u,'home',100,100)
 const first=w.owned.at(-1),second=w.add(0,'home',106,100,true)
 for(let t=0;t<1600&&first.build;t++)w.step()
 assert(!first.build&&u.job==='build'&&u.target===second.id)
 issue(w,u,'stop');run(w,480)
 assert(second.plan&&u.job==='idle')
}
{
 // A worker moved away after building does not wander back.
 const w=arena(),u=w.add(0,'worker',100.5,100.5)
 build(w,u,'home',100,100)
 const first=w.owned.at(-1)
 for(let t=0;t<1600&&first.build;t++)w.step()
 go(w,u,{x:80.5,y:100.5})
 const later=w.add(0,'home',84,104,true)
 run(w,800)
 assert(later.plan&&u.job==='idle')
}
for(const [site,r] of [['lumber',1],['mine',2],['farm',0]]){
 const w=arena(),u=w.add(0,'worker',97.5,100.5),idle=w.add(0,'worker',98.5,104.5)
 const node=w.node(104,100,r),v=w.add(0,site,site==='farm'?100.5:100,site==='farm'?100.5:100,true)
 go(w,u,v);run(w,960)
 assert(!v.build&&u.task.r===r&&u.source===node.id&&w.players[0].stock[r]>5000,site)
 assert.equal(idle.job,'idle')
}
{
 const w=arena(),a=w.add(0,'worker',99.5,100.5),b=w.add(0,'worker',99.5,101.5)
 const f=w.add(0,'field',101.5,100.5,true)
 w.add(0,'farm',95.5,100.5)
 go(w,[a,b],f)
 for(let t=0;t<1600&&!w.ids[f.farmer]?.cargo;t++)w.step()
 const owner=w.ids[f.farmer],other=owner===a?b:a
 assert(owner?.cargo&&owner.job==='return')
 go(w,other,f);assert(['idle','move'].includes(other.job)&&!other.task)
 issue(w,owner,'stop');go(w,other,f)
 assert.equal(f.farmer,other.id)
}
for(const vertical of [false,true]){
 const w=arena(),p=w.players[0],u=w.add(0,'worker',96.5,96.5)
 const x=100.5,y=100.5,step=vertical?N:1,j=cell(x,y)
 build(w,u,'reinforced',x+(vertical?0:7),y+(vertical?7:0),j)
 const walls=w.owned.filter(a=>a.k==='reinforced')
 assert.equal(walls.length,8)
 assert.equal(p.stock[1],5000-8*types.reinforced.cost[1])
 run(w,2600)
 assert(walls.every(a=>!a.build))
 const q=lineQuote(w,0,'gate',0,j+step*3,N)
 assert(q.valid&&q.route.length===6)
 build(w,u,'gate',x+(vertical?0:3),y+(vertical?3:0))
 const gate=w.owned.at(-1)
 assert.equal(gate.k,'gate')
 assert.equal(gate.size*gate.span,6)
 assert(q.route.every(t=>!w.walkable(u,t)&&w.ids[w.block[t]].k==='reinforced'))
 run(w,720)
 assert(!gate.build)
 assert.equal(w.owned.filter(a=>a.k==='reinforced').length,2)
 // Only the four middle tiles are the door. The outer two are solid gatehouse towers.
 q.route.forEach((t,i)=>{
  assert.equal(w.block[t],gate.id)
  assert.equal(w.walkable(u,t),i>0&&i<5)
  assert(!w.walkable({k:'rifle',i:1},t))
 })
 assert.equal(p.stock[1],5000-8*types.reinforced.cost[1]-types.gate.cost[1])
 gate.hp=0;run(w,1)
 assert(q.route.every(t=>!w.block[t]&&!w.fields[t]))
}
{
 const w=arena(),u=w.add(0,'worker',90.5,98.5),p=w.players[0]
 w.add(1,'reinforced',100.5,100.5)
 const before=p.stock.slice()
 build(w,u,'gate',100.5,100.5)
 assert.deepEqual(p.stock,before)
 assert(!w.owned.some(o=>o.i===0&&o.plan))
 // A drag with something in the way goes around it with as few extra
 // sections and bends as it can.
 const j=cell(95,100),q=lineQuote(w,0,'reinforced',j,cell(105,100),N)
 assert(q.valid&&q.route.length===13)
 assert.equal(q.route[0],j);assert.equal(q.route.at(-1),cell(105,100))
 assert(q.route.every((t,h)=>!h||[1,N].includes(Math.abs(t-q.route[h-1]))))
 // A drag that ends on the obstacle stops beside it.
 const by=lineQuote(w,0,'reinforced',j,cell(100,100),N)
 assert(by.valid&&by.route.at(-1)===cell(99,100))
 // No way through costs nothing.
 for(let y=0;y<N;y++)w.block[y*N+100]=w.objs.at(-1).id
 build(w,u,'reinforced',105.5,100.5,j)
 assert.deepEqual(p.stock,before)
 assert(!w.owned.some(o=>o.i===0&&o.plan))
}
// What builders do after finishing: drop-offs start matching work, other
// buildings send them to a nearby unfinished site or leave them idle.
assert.deepEqual([accepts('lumber'),accepts('mine'),accepts('farm'),accepts('field'),accepts('market'),accepts('hq')],
 [[1],[2],[0],[0],[0,1,2],[0,1,2]])
for(const k of ['guard','home','camp','armory'])assert.deepEqual(accepts(k),[],k)
{
 // Market: the nearest resource it accepts, whichever kind it is.
 const w=arena(),u=w.add(0,'worker',97.5,100.5)
 const steel=w.node(110,100,2),tree=w.node(104,107,1)
 const v=w.add(0,'market',104,100,true)
 go(w,u,v);run(w,1600)
 assert(!v.build&&u.task?.r===2&&u.source===steel.id&&w.players[0].stock[2]>5000,'market')
 assert.equal(w.players[0].stock[1],5000)
}
{
 // Lumberyard with only steel nearby: never wander off to mine.
 const w=arena(),u=w.add(0,'worker',97.5,100.5)
 w.node(103,100,2)
 const v=w.add(0,'lumber',100,100,true)
 go(w,u,v);run(w,800)
 assert(!v.build&&u.job==='idle'&&!u.task)
 assert.equal(w.players[0].stock[2],5000)
}
{
 // A gatherer ordered straight to build a tower stops there. It does not
 // walk back to its trees, even with a lumberyard beside them.
 const w=arena(),u=w.add(0,'worker',101.5,100.5),tree=w.node(104,100,1)
 w.add(0,'lumber',101,103)
 go(w,u,tree);run(w,160)
 assert.equal(u.task?.r,1)
 build(w,u,'guard',96,96)
 const tower=w.owned.find(a=>a.k==='guard')
 assert(!u.task)
 run(w,960)
 assert(!tower.build,'tower')
 const timber=w.players[0].stock[1]
 run(w,480)
 assert(u.job==='idle'&&!u.task&&u.target===0)
 assert.equal(w.players[0].stock[1],timber)
}
{
 // A tower with an unfinished friendly site nearby: help build it.
 const w=arena(),u=w.add(0,'worker',97.5,96.5)
 build(w,u,'guard',96,96)
 const tower=w.owned.at(-1),site=w.add(0,"home",96+helpRadius(w,u)-2,96,true)
 const tree=w.node(99,99,1)
 run(w,960)
 assert(!tower.build)
 assert(u.job==='build'&&u.target===site.id||!site.build,'help nearby site')
 run(w,800)
 assert(!site.build&&u.job==='idle'&&!u.task)
 assert(tree.stock===tree.initialStock)
}
{
 // Shift-queued construction from a gathering job returns to the patch.
 const w=arena(),u=w.add(0,'worker',101.5,100.5),tree=w.node(104,100,1)
 w.add(0,'lumber',101,103)
 go(w,u,tree);run(w,160)
 build(w,u,'guard',97.5,96.5,0,true)
 const post=w.owned.find(a=>a.k==='guard')
 run(w,1280)
 assert(!post.build&&u.task?.r===1&&['gather','return'].includes(u.job),'queued return')
}
console.log('Pass: drop-offs start matching work, other buildings help nearby or idle, queued work resumes the patch')
// A wall line with a six-tile gate: friendly units cross through the four
// door tiles only, never through the towers; enemies cannot cross at all.
for(const vertical of [false,true]){
 const w=arena(),p=w.players[0],line=100
 for(let t=0;t<N;t++){
  if(t>=97&&t<103)continue
  w.add(0,'reinforced',...vertical?[t+.5,line+.5]:[line+.5,t+.5])
 }
 // Horizontal gates (span 6) run along x and block a wall along x; vertical ones run along y.
 const gate=w.add(0,'gate',...vertical?[100,line+.5]:[line+.5,100],false,vertical?{span:6,size:1}:{span:1,size:6})
 const tiles=[97,98,99,100,101,102].map(t=>vertical?cell(t,line):cell(line,t))
 tiles.forEach((t,i)=>assert.equal(w.block[t],gate.id))
 assert.deepEqual(tiles.map(t=>w.walkable({k:'tank',i:0},t)),[false,true,true,true,true,false])
 const near=vertical?[[97.5,line-6.5],[102.5,line-6.5]]:[[line-6.5,97.5],[line-6.5,102.5]]
 const units=near.map(([x,y],i)=>w.add(0,i?'tank':'rifle',x,y))
 const foe=w.add(1,'rifle',...vertical?[100.5,line-8.5]:[line-8.5,100.5])
 const goal=vertical?{x:100,y:line+8}:{x:line+8,y:100}
 const stepped=new Set()
 for(const a of [...units,foe])w.order(a,goal.x,goal.y)
 for(let t=0;t<400;t++){
  w.step()
  for(const a of units)stepped.add(cell(a.x,a.y))
 }
 for(const a of units)assert((vertical?a.y:a.x)>line+1,a.k+' crossed through the door')
 assert(!stepped.has(tiles[0])&&!stepped.has(tiles[5]),'nobody walked through a gate tower')
 assert(tiles.slice(1,5).some(t=>stepped.has(t)))
 assert((vertical?foe.y:foe.x)<line,'the enemy stays outside')
}
console.log('Pass: site clearance, plan immunity, local projects, resource handoff, exclusive fields, paid walls and six-cell gates with a four-tile door')
// Allies share a gate until it is locked. A locked gate stops everyone,
// owner included, but never traps a unit that is already in the doorway.
{
 const w=arena({players:[{civ:0,team:1},{civ:1,team:1},{civ:0,team:2}]}),line=100
 for(let t=0;t<N;t++)if(t<97||t>=103)w.add(0,'reinforced',line+.5,t+.5)
 const gate=w.add(0,'gate',line+.5,100,false,{span:1,size:6})
 const door=cell(line,100),lock=k=>{w.command(0,{kind:'up',what:k,ids:[gate.id],x:0,y:0});w.step()}
 const own={k:'rifle',i:0},ally={k:'tank',i:1},foe={k:'rifle',i:2}
 const open=()=>[own,ally,foe].map(u=>w.walkable(u,door))
 assert.deepEqual(open(),[true,true,false])
 const crew=[0,1,2].map(i=>w.add(i,'rifle',92.5,98.5+i*1.5))
 const cross=x=>{for(const u of crew){u.stance='passive';w.order(u,x,u.y,null)}for(let t=0;t<170;t++)w.step()}
 // Someone else's order never works the lock.
 w.command(1,{kind:'up',what:'lock',ids:[gate.id],x:0,y:0})
 assert(!gate.locked)
 lock('lock')
 assert.deepEqual(open(),[false,false,false])
 cross(108)
 assert(crew.every(u=>u.x<line),'a locked gate lets nobody through')
 assert(!(gate.openUntil>w.tick),'the door stays shut')
 lock('unlock')
 cross(108)
 assert(crew[0].x>line+1&&crew[1].x>line+1,'an unlocked gate serves the owner and the ally')
 assert(crew[2].x<line,'but not the enemy')
 const inside=w.add(0,'rifle',line+.5,100.5)
 w.recount();lock('lock')
 w.order(inside,95,100,null)
 for(let t=0;t<60;t++)w.step()
 assert(inside.x<line,'a unit caught in the doorway steps out')
 w.order(inside,108,100,null)
 for(let t=0;t<120;t++)w.step()
 assert(inside.x<line+1,'and cannot walk back through')
}
console.log('Pass: gate locks and allied passage')
// An airfield can face any of the four ways. The lot turns with it.
for(const turn of [0,1,2,3]){
 const w=arena(),u=w.add(0,'worker',90.5,90.5)
 w.players[0].stock.fill(9000);w.players[0].era=2;w.recount()
 w.command(0,{kind:'build',what:'airport',ids:[u.id],x:10000,y:10000,target:turn})
 const b=w.owned.at(-1)
 assert.equal(b.k,'airport')
 assert.deepEqual([b.span,b.size],turn%2?[3,11]:[11,3])
 let tiles=0;w.footprint(b,j=>{assert.equal(w.block[j]||w.fields[j],b.id);tiles++})
 assert.equal(tiles,33)
}
console.log('Pass: airfields placed in four directions')
{
 const w=arena(),b=w.add(0,'bomber',96,100),target=w.add(1,'tank',100,100)
 const friend=w.add(0,'tank',101,100),plan=w.add(0,'home',99,100,true)
 const high=w.add(0,'apache',100,100),hp=plan.hp
 w.recount();w.fire(b,target)
 // The bomb falls for most of a second before it hits.
 assert(target.hp===target.max&&friend.hp===friend.max)
 for(let tick=0;tick<9;tick++)w.step()
 assert(target.hp<target.max&&friend.hp<friend.max)
 assert.equal(plan.hp,hp)
 assert.equal(high.hp,high.max)
}
// Sixteen workers used to surround one another on the third panel.
for(const reverse of [false,true]){
 const w=arena(),crew=Array.from({length:16},(_,i)=>w.add(0,'worker',98.5+i%4,98.5+Math.floor(i/4)))
 const p=w.players[0]
 p.era=1
 w.recount()
 const k='reinforced'
 w.command(0,{kind:'build',what:k,ids:crew.map(u=>u.id),x:reverse?9850:10950,y:10050,target:cell(reverse?109:98,100)})
 assert.equal(new Set(crew.map(u=>u.target)).size,12)
 run(w,840)
 assert.equal(w.owned.filter(u=>u.k===k&&!u.build).length,12)
 assert(crew.every(u=>u.job==='idle'&&!w.block[cell(u.x,u.y)]))
}
console.log('Pass: 16 workers clear and complete both directions of a 12-panel wall')
for(const [side,count] of [[5,5],[6,12]]){
 const w=arena(),crew=Array.from({length:side*side},(_,i)=>w.add(0,'worker',98.5+i%side,98.5+Math.floor(i/side)))
 w.recount()
 w.command(0,{kind:'build',what:'reinforced',ids:crew.map(u=>u.id),x:(97.5+count)*100,y:10050,target:cell(98,100)})
 run(w,1040)
 assert.equal(w.owned.filter(u=>u.k==='reinforced'&&!u.build).length,count)
 assert(crew.every(u=>u.job==='idle'&&!w.block[cell(u.x,u.y)]))
}
console.log('Pass: crowded builders make room for the last worker inside a panel')
{
 // The camera looks from +x,+y, so a new match starts every worker on the
 // two headquarters sides that face it, never hidden behind the building.
 const w=start()
 for(const p of w.players){
  const hq=p.hq,half=types.hq.size/2
  const crew=w.owned.filter(u=>u.i===p.id&&u.k==='worker'&&Math.hypot(u.x-hq.x,u.y-hq.y)<6)
  assert.equal(crew.length,8)
  for(const u of crew)assert.ok(u.x>hq.x+half||u.y>hq.y+half,`worker behind headquarters at ${u.x-hq.x},${u.y-hq.y}`)
 }
}

// A diagonal is six individual cells, including the two towers. The other
// 30 cells of its bounding square are still available to both players.
for(const slope of [-1,1])for(const reverse of [false,true]){
 const w=arena(),u=w.add(0,'worker',96.5,99.5),p=w.players[0]
 const step=N+slope,first=cell(100,100),line=Array.from({length:8},(_,i)=>first+i*step)
 const [a,b]=reverse?[line.at(-1),first]:[first,line.at(-1)]
 const wall=lineQuote(w,0,'reinforced',a,b,N)
 assert.deepEqual(wall.route,reverse?line.slice().reverse():line)
 assert.equal(wall.cost[1],8*types.reinforced.cost[1])
 build(w,u,'reinforced',b%N+.5,Math.floor(b/N)+.5,a)
 run(w,1600)
 assert(line.every(j=>w.ids[w.block[j]]?.k==='reinforced'&&!w.ids[w.block[j]].build))
 assert.equal(lineQuote(w,0,'reinforced',a,b,N).route.length,0)
 const middle=line.slice(1,7)
 const drag=reverse?middle.slice().reverse():middle
 const q=lineQuote(w,0,'gate',drag[0],drag.at(-1),N)
 assert(q.valid)
 assert.deepEqual(q.route,drag)
 assert.deepEqual(lineQuote(w,0,'gate',0,line[3],N).route,middle)
 const spare=line[2]+3*slope
 const other=w.add(1,'reinforced',spare%N+.5,Math.floor(spare/N)+.5)
 const funds=p.stock[1]
 build(w,u,'gate',drag.at(-1)%N+.5,Math.floor(drag.at(-1)/N)+.5,drag[0])
 const gate=w.owned.at(-1)
 assert.equal(gate.k,'gate')
 assert.equal(p.stock[1],funds-types.gate.cost[1])
 assert(middle.every(j=>w.fields[j]===gate.id&&w.ids[w.block[j]].k==='reinforced'))
 assert.equal(w.block[spare],other.id)
 assert(w.gap(other,gate)>1)
 assert(buildDistance(gate,other.x,other.y)>0)
 assert.equal(buildDistance(gate,gate.x+.5*slope+1,gate.y+.5),0)
 run(w,900)
 assert(!gate.build)
 assert(!other.replaced)
 assert.equal(w.block[spare],other.id)
 const view=new PlacementView(w,0,[])
 view.update(w,[[gate.id,'gate',0]],new Uint8Array(N*N).fill(255),[])
 view.prepare()
 assert.equal(view.block[spare],0)
 for(const copy of [w,decode(encode(w))]){
  const g=copy.ids[gate.id]
  const cells=[]
  copy.footprint(g,j=>cells.push(j))
  assert.deepEqual(cells,middle)
  middle.forEach((t,i)=>{
   assert.equal(view.block[t],g.id)
   assert.equal(copy.block[t],g.id)
   assert.equal(copy.walkable(u,t),i>0&&i<5)
   assert(!copy.walkable({i:1,k:'worker'},t))
  })
  copy.command(0,{kind:'up',what:'lock',ids:[g.id]})
  assert(!copy.walkable({i:0,k:'worker'},middle[2]))
 }
 gate.hp=0;run(w,1)
 assert(middle.every(j=>!w.block[j]&&!w.fields[j]))
 assert.equal(w.block[spare],other.id)
}
console.log('Pass: diagonal drag, click inference, oriented gate replacement, placement memory, save and locks')

// Seal the whole map so an accidental shortcut across touching corners
// cannot be mistaken for routing around the end of a short wall.
for(const slope of [-1,1]){
 const w=arena({players:[{civ:0,team:1},{civ:1,team:1},{civ:0,team:2}]})
 const mid=N/2
 const side=(x,y)=>x-mid-slope*(y-mid)
 for(let y=0;y<N;y++)if(y<mid-3||y>=mid+3){
  const panel=w.add(0,'reinforced',mid+slope*(y+.5-mid),y+.5)
  if(y===mid-6)assert(tileFrame(w,panel,cell(panel.x,panel.y),N)>=16)
 }
 const gate=w.add(0,'gate',mid,mid,false,{span:6,size:6,diagonal:slope})
 const frame=()=>tileFrame(w,gate,cell(mid,mid),N)
 const closed=slope===1?12:13
 assert.equal(frame(),closed)
 const crew=[0,1,2].map(i=>w.add(i,'rifle',mid-7.5,mid-1.5+i))
 const cross=()=>{
  for(const u of crew){u.stance='passive';w.order(u,mid+8,u.y,null)}
  let opened=false
  for(let t=0;t<200;t++){w.step();if(frame()===(closed|2))opened=true}
  return opened
 }
 const lock=what=>w.command(0,{kind:'up',what,ids:[gate.id]})
 w.recount()
 lock('lock')
 assert(!cross())
 assert(crew.every(u=>side(u.x,u.y)<0))
 lock('unlock')
 assert(cross())
 assert.deepEqual(crew.map(u=>side(u.x,u.y)>0),[true,true,false])
}
console.log('Pass: neither diagonal leaks, allied passage opens the gate without admitting enemies')
