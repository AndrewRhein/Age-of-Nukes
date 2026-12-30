// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {spec} from '../engine/doctrine.mjs'
import {price} from '../engine/roster.mjs'
import {brief} from '../engine/dispatch.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {count as recruitmentCount} from '../engine/recruitment.mjs'
import {report as prosperityReport} from '../engine/prosperity.mjs'
const setup={players:[{civ:0,team:1},{civ:1,team:1},{civ:2,team:2}],seed:301,map:0}
const w=new World(setup,true),p=w.players[0],q=w.players[1]
w.objs=w.players.map(v=>v.hq);w.owned=w.objs.slice()
w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
w.reserves.clear();w.layoutChanged();p.stock.fill(5000);q.stock.fill(5000)
const hero=w.add(0,'president',96.5,98.5),worker=w.add(0,'worker',98.76,100.5)
const alliedHero=w.add(1,'president',96.5,91.5)
const issue=(seat,actors,kind,what='',o={})=>{
 w.recount()
 return w.command(seat,{ids:[actors].flat().map(a=>a.id),kind,what,x:(o.x||0)*100,y:(o.y||0)*100,target:o.id||0,queue:false})
}
const invoke=(seat=0,actor=hero)=>issue(seat,actor,'up','communityWorkday')
const status=(seat=0,world=w)=>brief(world,seat).hero.workday
w.recount()
assert.match(status().blocked,/level 2/)
assert(!invoke());assert(!p.workday)
p.heroXp=75
assert.equal(status().blocked,'')
assert(!invoke(0,worker));assert(!invoke(0,[hero,worker]));assert(!invoke(0,alliedHero));assert(!p.workday)
hero.job='move';assert(!invoke());assert.match(status().blocked,/Stop/)
hero.job='idle';hero.hit=w.tick;assert(!invoke())
hero.hit=w.tick-50
// Relayed orders may arrive late. Rebuild from a checkpoint preceding the
// command, then compare with a fresh client receiving the same timeline.
{
 const start=clone(w),timeline=new Timeline(0,100),predicted=clone(start)
 const command={ids:[hero.id],kind:'up',what:'communityWorkday',x:0,y:0,target:0}
 const item={seat:0,seq:1,nonce:'workday',stamp:100}
 const advance=(game,until)=>{
  while(game.tick<until){
   for(const o of timeline.due(game.tick))game.command(o.seat,o.c)
   game.step()
  }
  return game
 }
 advance(predicted,3)
 const checkpoint=clone(predicted)
 advance(predicted,20)
 assert(!predicted.players[0].workday)
 assert.equal(timeline.add(item,command),4)
 assert.equal(timeline.add(item,command),-1)
 timeline.rewind(3)
 const corrected=advance(checkpoint,20)
 timeline.rewind()
 const rejoined=advance(start,20)
 assert.deepEqual(corrected.players[0].workday,rejoined.players[0].workday)
 assert.deepEqual(status(0,corrected),status(0,rejoined))
 assert.equal(status(0,corrected).remaining,184)
 assert.equal(status(0,corrected).cooldown,1484)
}
assert(invoke());assert.equal(status().remaining,200);assert.equal(status().cooldown,1500);assert(status().active)
assert.equal(status(1).remaining,0);assert.equal(q.workday,undefined)
const stamp={...p.workday}
assert(!invoke());assert.deepEqual(p.workday,stamp)
assert.equal(p.heroXp,75);assert.equal(hero.cd||0,0)

// Actual build order charges its normal price. Compare a replay clone,
// loaded save and an otherwise identical control without the power.
const stock=p.stock.slice(),cost=price(p,'home')
issue(0,worker,'build','home',{x:100,y:100})
const home=w.owned.at(-1)
assert.equal(home.k,'home');assert(home.plan)
assert.deepEqual(p.stock,stock.map((n,i)=>n-(cost[i]||0)))
let previous=home.build,progressed=false
for(let t=0;t<30;t++){
 w.step()
 if(home.build<previous){assert.equal(previous-home.build,1.5);progressed=true;break}
}
assert(progressed,'Worker never reached valid construction')
assert(!home.plan)
const control=clone(w);delete control.players[0].workday
const resumed=decode(encode(w)),replay=clone(w)
for(const game of [w,control,resumed,replay]){
 const h=game.ids[home.id],before=h.build,hp=h.hp
 for(let t=0;t<20;t++)game.step()
 const expected=game===control?20:30
 assert.equal(before-h.build,expected)
 assert(Math.abs(h.hp-hp-expected*h.max*.88/(spec(game.players[0],'home').time*10))<1e-6)
}
assert.deepEqual(status(0,resumed),status());assert.deepEqual(status(0,replay),status())
assert.equal(resumed.ids[home.id].hp,home.hp);assert.equal(replay.ids[home.id].hp,home.hp)

// Valid work continues at ordinary pace while the hero moves, is hit,
// boarded, or too far away. It resumes while resting and within range.
function labor(amount){
 const before=home.build;w.step();assert.equal(before-home.build,amount)
}
hero.job='move';hero.dest={x:hero.x+2,y:hero.y};labor(1);assert(!status().active)
w.idle(hero);hero.hit=w.tick;labor(1);assert(!status().active)
hero.hit=w.tick-50;labor(1.5);assert(status().active)
hero.x=70;hero.y=70;labor(1)
hero.x=96.5;hero.y=98.5
hero.inside=p.hq.id;labor(1);assert(!status().active)
hero.inside=0
while(w.tick<stamp.until)w.step()
assert.equal(status().remaining,0);assert(!status().active)
assert(!invoke());assert.equal(p.workday.ready,stamp.ready)
while(home.build>0)w.step()
assert.equal(home.hp,home.max)

// Death and replacement preserve cooldown, never the active boost. A legacy
// save without the new fields still loads with a ready rank-two hero.
hero.hp=0;w.recount()
const replacement=w.spawn(p.hq,'president');assert(replacement);w.recount()
assert.equal(status().remaining,0);assert.match(status().blocked,/Ready in/)
assert(!invoke(0,replacement))
const legacy=clone(w);delete legacy.players[0].workday
assert.equal(status(0,decode(encode(legacy))).blocked,'')
w.tick=stamp.ready;assert(invoke(0,replacement))
const nextStamp={...p.workday}
replacement.hp=0;w.recount()
const second=w.spawn(p.hq,'president');assert(second);w.recount()
assert.equal(status().remaining,0)
assert(!invoke(0,second));assert.deepEqual(p.workday,nextStamp)

// Scope and block checks use the actual labor engine, not merely a formula.
w.tick=nextStamp.ready;second.x=96.5;second.y=98.5;assert(invoke(0,second))
const project=(seat,k,x,y,kind='worker')=>{
 const s=w.add(seat,k,x,y,true);const u=w.add(seat,kind,x-s.size/2-.24,y+.5)
 u.job='build';u.target=s.id;u.dest={x,y};w.recount()
 return {s,u}
}
const own=project(0,'home',94,100),ally=project(1,'home',97,93)
const barracks=project(0,'camp',100,91),center=project(0,'townCenter',104,100)
const engineer=project(0,'home',92,94,'engineer'),far=project(0,'home',80,80)
const block=project(0,'home',95,104)
const obstruction=w.add(1,'worker',95,104)
const repair=w.add(0,'home',92,104);repair.hp-=100
const repairer=w.add(0,'worker',90.76,104.5);repairer.job='build';repairer.target=repair.id
w.recount()
const list=[own,ally,barracks,center,engineer,far,block]
const before=list.map(({s})=>s.build),repairHp=repair.hp
for(const {u} of list)w.work(u)
w.work(repairer)
assert.deepEqual(list.map(({s},i)=>before[i]-s.build),[1.5,1,1,1,1,1,0])
assert(block.s.plan);assert.equal(obstruction.x,95)
assert.equal(repair.hp-repairHp,4)
console.log('Pass: rank unlock, private cooldown, paid construction, 50% labor and HP, pause/expiry, save and replay, replacement, ownership, civilian scope, blocked plans and unchanged repair ticks')

// The race records genuine deliveries, never activation, construction labor,
// initial handicapped stock, or an accelerated completion by itself.
{
 const game=new World({...setup,victory:'prosperity',minutes:90,handicaps:[25,100,400],gatherPace:150},true)
 const player=game.players[0]
 assert(!game.allowGod)
 assert.deepEqual(prosperityReport(game).earned,[0,0,0])
 game.objs=game.players.map(v=>v.hq);game.owned=game.objs.slice()
 game.ids=Object.fromEntries(game.objs.map(a=>[a.id,a]))
 game.land.fill(1);game.fields.fill(0);game.block.fill(0);game.oilLand.fill(0)
 game.reserves.clear();game.layoutChanged();player.stock.fill(5000);player.heroXp=75
 const leader=game.add(0,'president',96.5,98.5),builder=game.add(0,'worker',98.76,100.5)
 game.recount()
 assert(game.command(0,{ids:[leader.id],kind:'up',what:'communityWorkday',x:0,y:0,target:0}))
 game.command(0,{ids:[builder.id],kind:'build',what:'home',x:10000,y:10000,target:0})
 const site=game.owned.at(-1)
 assert.equal(site.k,'home')
 assert.equal(player.gatherPace,150)
 assert(game.command(0,{ids:[site.id],kind:'up',what:'buildPriority',x:0,y:0,target:1}))
 assert.equal(site.buildPriority,true)
 const starting=site.build
 for(let t=0;t<20;t++)game.step()
 assert(site.build<starting)
 assert.equal(site.buildPriority,true)
 assert.deepEqual(prosperityReport(game).earned,[0,0,0],'Paid construction or Workday counted as earned race income')
 // Automatic recruitment reserves and pays normally without scoring points.
 const government=player.hq
 const beforeRecruit=player.stock.slice(),beforeCount=recruitmentCount(game,0)
 const workerPrice=price(player,'worker')
 game.command(0,{ids:[government.id],kind:'up',what:'repeatWorkers',x:0,y:0,target:10})
 for(let t=0;t<10;t++)game.step()
 assert.equal(recruitmentCount(game,0).queued,beforeCount.queued+1)
 assert.equal(government.q[0].k,'worker')
 assert.deepEqual(player.stock,beforeRecruit.map((n,i)=>n-(workerPrice[i]||0)))
 assert.deepEqual(prosperityReport(game).earned,[0,0,0],'Paid repeat recruitment counted as earned race income')
 game.command(0,{ids:[government.id],kind:'up',what:'repeatWorkers',x:0,y:0,target:0})
 // A real worker delivery remains exactly the ordinary stewardship payment.
 const {hq}=player
 leader.x=hq.x+4.5;leader.y=hq.y-1.5
 const carrier=game.add(0,'worker',hq.x+3.5,hq.y+.5)
 carrier.job='return';carrier.target=hq.id;carrier.cargo=10;carrier.carry=0
 game.recount()
 for(let t=0;t<80&&carrier.cargo;t++)game.step()
 assert.equal(carrier.cargo,0)
 assert.equal(prosperityReport(game).earned[0],10.5)
 assert.equal(player.heroXp,85)
}
console.log('Pass: combined Prosperity accounting excludes Workday and starting stock, genuine delivery keeps its normal earned value')
