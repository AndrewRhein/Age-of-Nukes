import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {indexTraffic,makeWay} from '../engine/traffic.mjs'
import {dressRanks} from '../engine/ranks.mjs'
import {encode,decode} from '../engine/save.mjs'
function fixture(){
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:41})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 for(const p of w.players){p.hq.x=5;p.hq.y=5}
 const tank=w.add(0,'tank',90,100)
 const men=[100,98.96,101.04].map(y=>w.add(0,'rifle',91,y))
 const sq=w.newSquad()
 for(const u of men){u.sq=sq;u.braced=true;u.halt={x:u.x,y:u.y,count:men.length,facing:0,done:true,reached:true,until:0}}
 w.recount();w.tick=100;indexTraffic(w,w.n);return {w,tank,men}
}
{
 const {w,tank,men}=fixture(),u=men[0],h=u.halt
 w.blocker=u
 assert(makeWay(w,tank,.2,0,w.n),'friendly rank gives way')
 assert.equal(u.y,100.21);assert.equal(u.job,'idle');assert.equal(u.braced,true);assert.equal(u.sq,men[1].sq)
 assert.equal(u.halt,h);assert.equal(h.y,100);assert.equal(h.yieldUntil,110)
 w.blocker=u;assert(!makeWay(w,tank,.2,0,w.n),'one nudge per tick')
 dressRanks(w,men,91,100,w.n);assert.equal(u.y,100.21,'do not immediately step back into the blocked lane')
 const save=decode(encode(w)),id=u.id
 for(const world of [w,save]){
  const v=world.ids[id],group=men.map(a=>world.ids[a.id]),hull=world.ids[tank.id]
  hull.x=80;hull.y=80;world.tick=111;indexTraffic(world,world.n)
  dressRanks(world,group,91,100,world.n)
  assert.equal(v.y,100);assert.equal(v.job,'idle');assert.equal(v.braced,true);assert.equal(v.halt.y,100)
 }
}
{
 const {w,tank,men}=fixture(),u=men[0]
 // A shore or invalid destination is never crossed, even when blocked.
 u.y=100.99;u.halt.y=100.99;w.land[Math.floor(u.x)+101*w.n]=0;w.land[Math.floor(u.x)+100*w.n]=1
 w.blocker=u;makeWay(w,tank,.2,0,w.n)
 assert(w.land[Math.floor(u.x)+Math.floor(u.y)*w.n])
 // Explicit orders and non-owned troops are not overwritten by displacement.
 w.order(u,95,103,null,false);w.blocker=u
 const dest=u.dest;assert(!makeWay(w,tank,.2,0,w.n));assert.equal(u.dest,dest)
 u.i=1;u.job='idle';w.blocker=u;assert(!makeWay(w,tank,.2,0,w.n))
}
console.log('Pass: friendly formation displacement is bounded, keeps the slot and explicit orders, respects terrain and replays from save')
