// Town centers, flame weapons, guard towers against helicopters, the
// weaker attack drone and the population ceiling.
import assert from 'node:assert/strict'
import {arrive} from '../engine/ballistics.mjs'
import {World,types,POP,cell} from '../engine/sim.mjs'
import {dropFor} from '../engine/economy.mjs'

const seats=n=>Array.from({length:n},(_,i)=>({name:'P'+i,civ:3}))
function arena(extra={}){
 const w=new World({players:seats(2),seed:17,map:0,...extra})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock=[9000,9000,9000,9000,9000]
 w.recount()
 return w
}
const run=(w,n)=>{for(let i=0;i<n;i++)w.step()}

// Town center: an extra headquarters with its own name and a build limit.
{
 const d=types.townCenter
 assert.equal(d.name,'Town center')
 assert.equal(d.size,types.hq.size)
 assert(d.cost[1]>types.hq.cost[1]&&d.limit===4)
 assert.deepEqual(d.train,['worker','dog'])
 const w=arena(),p=w.players[0]
 const tc=w.add(0,'townCenter',80.5,80.5)
 w.recount()
 for(const r of [0,1,2])assert(dropFor({i:0,carry:r},tc),'drop '+r)
 assert(w.orders(tc).includes('worker')&&!w.orders(tc).includes('ind'),'eras advance only at the HQ')
 w.command(0,{kind:'train',ids:[tc.id],what:'worker',x:0,y:0})
 run(w,types.worker.time*10+2)
 assert(w.owned.some(u=>u.k==='worker'&&u.home===tc.id),'no worker from the town center')
 // A worker unloads at the town center like at the HQ.
 const u=w.add(0,'worker',84.5,80.5)
 u.carry=1;u.cargo=10;w.recount()
 w.command(0,{kind:'go',ids:[u.id],target:tc.id,x:tc.x*100,y:tc.y*100})
 const timber=p.stock[1]
 run(w,60)
 assert.equal(p.stock[1],timber+10)
 // Build limit: plans count. Four in all, then refused.
 const builder=w.add(0,'worker',120.5,120.5)
 w.recount()
 for(let n=0;n<4;n++)w.command(0,{kind:'build',ids:[builder.id],what:'townCenter',x:(100+n*7)*100,y:12000,queue:true})
 assert.equal(w.owned.filter(o=>o.k==='townCenter').length,4)
 assert.match(w.limitReason(p,'townCenter'),/Limit of 4/)
 const money=p.stock.slice()
 w.command(0,{kind:'build',ids:[builder.id],what:'townCenter',x:15000,y:15000,queue:true})
 assert.equal(w.owned.filter(o=>o.k==='townCenter').length,4)
 assert.deepEqual(p.stock,money)
}
console.log('Pass: town center drop-off, workers, no era research, build limit')

// Headquarters victory: losing the HQ is survivable while a finished town
// center stands; losing both is not. An unfinished town center does not count.
{
 const w=new World({players:seats(2),map:0,seed:2,victory:'hq'}),[a,b]=w.players
 const tc=w.add(1,'townCenter',b.hq.x+9,b.hq.y)
 w.recount()
 b.hq.hp=0
 run(w,2)
 assert.equal(w.win,-1);assert(!b.dead)
 tc.build=40
 run(w,1)
 assert(b.dead&&w.win===0)
}
{
 const w=new World({players:seats(2),map:0,seed:2,victory:'hq'}),b=w.players[1]
 const tc=w.add(1,'townCenter',b.hq.x+9,b.hq.y)
 w.recount()
 b.hq.hp=0;run(w,2)
 tc.hp=0;run(w,2)
 assert(b.dead&&w.win===0)
}
// Conquest: a town center is a unit producer, so it sustains the nation.
{
 const w=new World({players:seats(2),map:0,seed:2}),b=w.players[1]
 for(const o of w.owned)if(o.i===1&&types[o.k].producer)o.hp=0
 w.add(1,'townCenter',b.hq.x+9,b.hq.y)
 run(w,3)
 assert(!b.dead)
}
console.log('Pass: town centers count as headquarters for victory and conquest')

// Guard towers measure range from their walls, so they reach a helicopter
// hovering at its own maximum range and shoot it down.
for(const k of ['apache','lift']){
 const w=arena(),g=w.add(0,'guard',100,100)
 // Apache range 7.1 from the tower's edge: 8.1 from its center.
 const h=w.add(1,k,108.1,100)
 h.stance='passive'
 w.recount()
 run(w,200)
 assert(h.hp<=0,k+' survived the guard tower')
}
console.log('Pass: guard towers engage attack and transport helicopters in range')

// Flame weapons: short range, strong against infantry and structures,
// weak against armor, no anti-air.
{
 for(const k of ['flamer','flameTank']){
  const d=types[k]
  assert(d.flame&&d.range<4&&!d.anti,k)
 }
 assert.equal(types.flamer.facility,'camp')
 assert.equal(types.flameTank.facility,'mill')
 assert(types.flamer.cost[0]>=types.flamer.cost.slice(1).reduce((a,b)=>a+b)*4,'infantry cost is mostly food')
 const hit=(k,target)=>{
  const w=arena(),u=w.add(0,k,100,100),t=w.add(1,target,100+types[k].range-.2+(types[target].b?types[target].size/2:0),100)
  t.hp=t.max=1e6;t.stance='passive'
  w.recount()
  w.fire(u,t)
  assert.equal(t.hp,1e6,'the flames have not reached it yet')
  w.tick+=20;arrive(w)
  return 1e6-t.hp
 }
 for(const k of ['flamer','flameTank']){
  const base=types[k].damage
  assert.equal(Math.round(hit(k,'rifle')),Math.round(base*1.8))
  assert.equal(Math.round(hit(k,'home')),Math.round(base*2))
  assert.equal(Math.round(hit(k,'tank')),Math.round(base*.4))
 }
 const w=arena(),f=w.add(0,'flamer',100,100),jet=w.add(1,'apache',101,100)
 w.recount()
 assert(!w.can(f,jet))
}
console.log('Pass: flamethrower infantry and flame tank damage, range and targets')

// Attack drones are weaker, slower to fire and cheaper than before.
{
 const d=types.strikeDrone
 assert(d.hp<=50&&d.damage<=20&&d.delay>=30)
 assert(d.cost.reduce((a,b)=>a+b)<=70)
}
// The default population ceiling is 2,000 and the setup screen may ask for it.
{
 assert.equal(POP,2000)
 assert.equal(new World({players:seats(2),map:0,seed:1}).pop,2000)
 assert.equal(new World({players:seats(2),map:0,seed:1,pop:2000}).pop,2000)
 assert.equal(new World({players:seats(2),map:0,seed:1,pop:5000}).pop,2000)
 const g=new World({players:seats(2),map:0,seed:1,god:true},true)
 assert.equal(g.players[0].cap,2000)
}
console.log('Pass: weaker attack drones and a 2,000 population ceiling')
