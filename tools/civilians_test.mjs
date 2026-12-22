import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {gathering,workTicks} from '../engine/gathering.mjs'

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
const workers=w=>w.owned.filter(u=>u.i===0&&u.k==='worker')
for(const opts of [{},{city:true},{conquest:true}]){
 const w=start(opts)
 run(w,80)
 assert(workers(w).length>=8&&workers(w).every(u=>u.job==='idle'&&!u.task&&!u.cargo))
}
{
 const w=start(),h=w.players[0].hq
 const n=workers(w).length
 issue(w,h,'train','worker')
 run(w,types.worker.time*10+3)
 assert.equal(workers(w).length,n+1)
 assert.equal(workers(w).at(-1).job,'idle')
 const f=w.owned.find(o=>o.i===0&&o.k==='field')
 go(w,h,f);issue(w,h,'train','worker')
 run(w,types.worker.time*10+3)
 assert.equal(workers(w).at(-1).task?.field,f.id)
}
{
 const w=arena(),crew=[98,99,100].map(x=>w.add(0,'worker',x+.5,97.5))
 const trees=[99,100,101].map(x=>w.node(x,100,1))
 w.node(100,99,2)
 go(w,crew,trees[1])
 assert.deepEqual(new Set(crew.map(u=>u.source)),new Set(trees.map(o=>o.id)))
 assert(crew.every(u=>u.task.x===100.5))
}
{
 const w=arena(),u=w.add(0,'worker',99.5,100.5),p=w.players[0]
 const a=w.node(100,100,1),b=w.node(108,100,1),far=w.node(113,100,1),steel=w.node(102,100,2)
 w.add(0,'lumber',97,101)
 a.stock=14;b.stock=9
 go(w,u,a);run(w,450)
 assert.equal(p.stock[1],5023)
 assert.equal(u.job,'idle')
 assert(!u.task&&far.stock===150&&steel.stock===1100)
}
{
 const w=arena(),u=w.add(0,'worker',99.5,100.5),f=w.add(0,'field',101.5,100.5,true)
 w.add(0,'farm',96.5,100.5)
 go(w,u,f);run(w,80)
 assert(!f.build&&!f.crop&&u.job==='idle')
 const other=w.add(0,'field',102.5,105.5,true)
 go(w,u,other);go(w,u,other,true)
 run(w,550)
 assert.equal(f.crop,0)
 assert.equal(u.task.field,other.id)
 assert(w.players[0].stock[0]>=5042)
 issue(w,u,'stop')
 const crop=other.crop
 run(w,100)
 assert.equal(other.crop,crop)
 assert(!u.task&&u.job==='idle')
}
{
 const w=arena(),u=w.add(0,'worker',99.5,100.5),a=w.node(100,100,1),b=w.node(101,101,2)
 const d=w.add(0,'lumber',97,101)
 go(w,u,a);run(w,10);d.hp-=20;go(w,u,d);run(w,20)
 assert(d.hp===d.max&&u.task?.r===1)
 go(w,u,b,true);run(w,30)
 assert.equal(w.players[0].stock[1],5014)
 assert.equal(u.task?.r,2)
 go(w,u,{x:100,y:95});run(w,60)
 assert(!u.task&&u.job==='idle')
 d.hp-=10;go(w,u,d);run(w,60)
 assert.equal(u.job,'idle')
}
for(const kind of ['gather','build']){
 const w=arena(),u=w.add(0,'worker',99.5,100.5)
 const dest=kind==='gather'?w.node(106,100,1):w.add(0,'home',106,100,true)
 const wall=Array.from({length:208},(_,y)=>w.add(0,'wall',102.5,y+.5))
 go(w,u,dest);run(w,90)
 assert.equal(u.x,99.5,'an inaccessible job led the worker into a wall')
 assert.equal(u.job,kind==='build'?'build':'blocked')
 assert(dest.build||dest.stock===150)
 wall[100].hp=0;run(w,130)
 assert(kind==='build'?!dest.build:dest.stock<150)
}
// A new wall during a haul must redirect the load immediately, even
// when the worker already has a path to the first camp.
{
 const w=arena(),u=w.add(0,'worker',100.5,99.5)
 const near=w.add(0,'mine',111,100),far=w.add(0,'mine',86,100)
 u.carry=2;u.cargo=9
 go(w,u,near);run(w,5)
 assert(u.path.length&&u.target===near.id)
 for(let y=0;y<208;y++)w.add(0,'wall',107.5,y+.5)
 w.step()
 assert(u.target===far.id&&u.cargo===9)
 run(w,130)
 assert.equal(w.players[0].stock[2],5009)
}
console.log('Pass: idle starts, rallies, local jobs, field orders, repairs, shift, stop and blockades')

for(const [k,site,r] of [['trade','market',2],['cargo','dock',4]]){
 const w=arena(),p=w.players[0]
 if(k==='cargo')w.land.fill(0)
 const a=w.add(0,site,91.5,100.5),b=w.add(0,site,111.5,100.5)
 const u=w.add(0,k,94.5,100.5)
 u.home=a.id;w.recount();run(w,80)
 assert.equal(p.stock[r],5000)
 go(w,u,b);run(w,10)
 assert.equal(p.stock[r],5000)
 run(w,190)
 assert(p.stock[r]>5000)
 issue(w,u,'stop');const n=p.stock[r];run(w,100)
 assert.equal(p.stock[r],n)
}
{
 const w=arena(),p=w.players[0],u=w.add(0,'fishing',95,101)
 w.land.fill(0);w.recount();run(w,30)
 assert.equal(p.stock[0],5000)
 issue(w,u,'up','fish');run(w,30);issue(w,u,'stop');run(w,30)
 assert.equal(p.stock[0],5006)
}
console.log('Pass: fishing and both trade routes require orders and stop on command')

for(const [civ,[key,,site]] of gathering.entries()){
 const w=arena(),p=w.players[0],a=w.add(0,site,93,100),b=w.add(0,site,100,100)
 p.civ=civ
 const first=key+'II',second=key+'III'
 const train=(a,k)=>issue(w,a,'train',k)
 train(a,first)
 assert.equal(a.q.length,0)
 p.era=2
 train(a,second)
 assert.equal(a.q.length,0)
 p.era=1
 const initial=[...p.stock]
 train(a,first);train(b,first)
 assert.equal(a.q.length,1)
 assert.equal(b.q.length,0)
 assert(p.stock[4]<initial[4])
 issue(w,a,'cancel')
 assert.deepEqual(p.stock,initial)
 train(a,first);run(w,139)
 assert(!p.tech[first]);run(w,1)
 assert(p.tech[first]&&!w.orders(b).includes(first))
 train(b,second);assert.equal(b.q.length,0)
 p.era=2
 train(b,second);run(w,190)
 assert(p.tech[second]&&!w.orders(a).includes(second))
 if(civ<3)for(const r of [0,1,2])assert.equal(workTicks(p,r),civ===r?16:25)
}
for(const [tier,ticks] of [25,20,16].entries()){
 for(const r of [0,1,2,'field']){
  const w=arena(),p=w.players[0],u=w.add(0,'worker',100.5,100.5)
  const o=r==='field'?w.add(0,'field',100.5,100.5):w.node(101,100,r)
  go(w,u,o)
  if(tier)p.tech[gathering[o.r][0]+(tier===1?'II':'III')]=true
  if(tier===2)p.tech.tools=true
  run(w,ticks*(r==='field'?4:1)-1)
  assert(!u.cargo)
  run(w,1)
  assert.equal(u.cargo,tier===2?20:14)
 }
}
{
 const w=start({conquest:true}),p=w.players[0],a=w.owned.find(o=>o.i===0&&o.k==='refinery')
 assert.equal(p.flow,4)
 issue(w,a,'train','extractionII');run(w,140)
 assert.equal(p.flow,5)
 p.era=2
 issue(w,a,'train','extractionIII');run(w,190)
 assert.equal(p.flow,6)
 const before=p.stock[3]
 p.pad.stock=7
 run(w,10);assert.equal(p.flow,1)
 run(w,20)
 assert.equal(p.stock[3],before+7)
 assert.equal(p.pad.stock,0);assert.equal(p.flow,0)
}
{
 const w=start({players:[{civ:0},{civ:1,bot:true}],conquest:true,peace:true})
 run(w,1500)
 assert(gathering.some(([key])=>w.players[1].tech[key+'II']))
}
console.log('Pass: four gathering lines, costs, refunds, prerequisites, labor, yields, finite reserves and bot research')
