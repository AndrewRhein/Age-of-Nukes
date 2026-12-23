import assert from 'node:assert/strict'
import {lineQuote} from '../engine/barriers.mjs'
import {buildDistance} from '../engine/construction.mjs'
import {N,cell} from '../engine/sim.mjs'
import {World,types} from '../engine/sim.mjs'

const start=(options={})=>new World({players:[{civ:0},{civ:1}],seed:301,map:0,...options})
const run=(w,n)=>{while(n--)w.step()}
function arena(){
 const w=start()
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
 for(let tick=0;tick<100&&house.build;tick++){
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
 run(w,70)
 assert(site.plan&&site.build===types.home.time*10&&site.hp>0)
 assert(w.notes.some(n=>n.text.includes('Clear the House')))
 assert.equal(tank.x,100.5)
 go(w,tank,{x:106,y:100})
 run(w,24)
 assert(!site.plan&&site.build&&!w.walkable(worker,j)&&w.can(enemy,site))
 run(w,80)
 assert.equal(site.build,0)
}
{
 const w=arena(),u=w.add(0,'worker',100.5,100.5)
 build(w,u,'home',100,100)
 const home=w.owned.at(-1),near=w.add(0,'home',105,100,true),far=w.add(0,'home',111,100,true)
 const hostile=w.add(1,'home',100,105,true)
 run(w,220)
 assert(!home.build&&!near.build&&far.plan&&hostile.plan)
 assert(!w.block[cell(u.x,u.y)])
 assert.equal(u.job,'idle')
}
for(const [site,r] of [['lumber',1],['mine',2],['farm',0]]){
 const w=arena(),u=w.add(0,'worker',97.5,100.5),idle=w.add(0,'worker',98.5,104.5)
 const node=w.node(104,100,r),v=w.add(0,site,site==='farm'?100.5:100,site==='farm'?100.5:100,true)
 go(w,u,v);run(w,240)
 assert(!v.build&&u.task.r===r&&u.source===node.id&&w.players[0].stock[r]>5000,site)
 assert.equal(idle.job,'idle')
}
{
 const w=arena(),a=w.add(0,'worker',99.5,100.5),b=w.add(0,'worker',99.5,101.5)
 const f=w.add(0,'field',101.5,100.5,true)
 w.add(0,'farm',95.5,100.5)
 go(w,[a,b],f);run(w,128)
 const owner=w.ids[f.farmer],other=owner===a?b:a
 assert(owner?.cargo&&owner.job==='return')
 go(w,other,f);assert.equal(other.job,'idle')
 issue(w,owner,'stop');go(w,other,f)
 assert.equal(f.farmer,other.id)
}
for(const vertical of [false,true]){
 const w=arena(),p=w.players[0],u=w.add(0,'worker',96.5,96.5)
 const x=100.5,y=100.5,step=vertical?N:1,j=cell(x,y)
 build(w,u,'wall',x+(vertical?0:5),y+(vertical?5:0),j)
 const walls=w.owned.filter(a=>a.k==='wall')
 assert.equal(walls.length,6)
 assert.equal(p.stock[1],5000-6*12)
 run(w,280)
 assert(walls.every(a=>!a.build))
 const q=lineQuote(w,0,'gate',0,j+step*2,N)
 assert(q.valid&&q.route.length===4)
 build(w,u,'gate',x+(vertical?0:2),y+(vertical?2:0))
 const gate=w.owned.at(-1)
 assert.equal(gate.k,'gate')
 assert.equal(gate.size*gate.span,4)
 assert(q.route.every(t=>!w.walkable(u,t)&&w.ids[w.block[t]].k==='wall'))
 run(w,180)
 assert(!gate.build)
 assert.equal(w.owned.filter(a=>a.k==='wall').length,2)
 for(const t of q.route){
  assert.equal(w.block[t],gate.id)
  assert(w.walkable(u,t)&&!w.walkable({k:'rifle',i:1},t))
 }
 assert.equal(p.stock[1],5000-6*12-types.gate.cost[1])
 gate.hp=0;run(w,1)
 assert(q.route.every(t=>!w.block[t]&&!w.fields[t]))
}
{
 const w=arena(),u=w.add(0,'worker',90.5,98.5),p=w.players[0]
 w.add(1,'wall',100.5,100.5)
 const before=p.stock.slice()
 build(w,u,'wall',105.5,100.5,cell(95,100))
 build(w,u,'gate',100.5,100.5)
 assert.deepEqual(p.stock,before)
 assert(!w.owned.some(o=>o.i===0&&o.plan))
}
console.log('Pass: site clearance, plan immunity, local projects, resource handoff, exclusive fields, paid walls and four-cell gates')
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
 const k=reverse?'reinforced':'wall'
 w.command(0,{kind:'build',what:k,ids:crew.map(u=>u.id),x:reverse?9850:10950,y:10050,target:cell(reverse?109:98,100)})
 assert.equal(new Set(crew.map(u=>u.target)).size,12)
 run(w,210)
 assert.equal(w.owned.filter(u=>u.k===k&&!u.build).length,12)
 assert(crew.every(u=>u.job==='idle'&&!w.block[cell(u.x,u.y)]))
}
console.log('Pass: 16 workers clear and complete both directions of a 12-panel wall')
for(const [side,count] of [[5,5],[6,12]]){
 const w=arena(),crew=Array.from({length:side*side},(_,i)=>w.add(0,'worker',98.5+i%side,98.5+Math.floor(i/side)))
 w.recount()
 w.command(0,{kind:'build',what:'wall',ids:crew.map(u=>u.id),x:(97.5+count)*100,y:10050,target:cell(98,100)})
 run(w,225)
 assert.equal(w.owned.filter(u=>u.k==='wall'&&!u.build).length,count)
 assert(crew.every(u=>u.job==='idle'&&!w.block[cell(u.x,u.y)]))
}
console.log('Pass: crowded builders make room for the last worker inside a panel')
