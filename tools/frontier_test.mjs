import assert from 'node:assert/strict'
import {PlacementView} from "../engine/placement.mjs"
import {World,types,nations,sight} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {STRIKE_COOLDOWN} from '../engine/hero_power_status.mjs'
import {wildlife} from '../engine/frontier.mjs'
const match=(map=8,civ=1)=>new World({players:[{name:'A',civ},{name:'B',civ:2}],map,seed:194},true)
const run=(w,n)=>{while(n--)w.step()}
const assignments=w=>w.players.map(p=>p.heroModel)
const lobby={players:Array.from({length:12},(_,i)=>({name:String(i),civ:1,bot:i>0})),map:0,size:4,seed:194}
const opening=new World(lobby)
assert.equal(new Set(assignments(opening)).size,12)
assert.deepEqual(assignments(opening),assignments(new World(lobby)))
assert.notDeepEqual(assignments(opening),assignments(new World({...lobby,seed:195})))
assert.deepEqual(assignments(opening),assignments(decode(encode(opening))))
for(const p of opening.players){
 const heroes=opening.owned.filter(u=>u.i===p.id&&u.k==='president')
 assert.equal(heroes.length,1)
 assert.equal(heroes[0].home,p.hq.id)
 assert(p.heroModel>=189&&p.heroModel<=225)
}
for(let civ=0;civ<nations.length;civ++){
 const w=match(0,civ),p=w.players[0]
 assert(w.orders(p.hq).includes('president'),nations[civ][0])
 const hero=w.owned.find(u=>u.i===0&&u.k==='president')
 const model=p.heroModel
 w.godMode(p,true)
 w.command(0,{kind:'train',ids:[p.hq.id],what:'president'})
 assert.equal(p.hq.q.length,0)
 hero.hp=0
 w.step()
 for(let j=0;j<2;j++)w.command(0,{kind:'train',ids:[p.hq.id],what:'president'})
 assert.equal(p.hq.q.length,1)
 run(w,12)
 assert.equal(w.owned.filter(u=>u.i===0&&u.k==='president').length,1)
 assert.equal(p.heroModel,model)
}
const w=match(),a=w.owned.find(u=>u.i===0&&u.k==='president')
a.x=a.y=75
w.recount()
const strike=x=>w.command(0,{kind:'up',what:'airstrike',ids:[a.id],x:x*100,y:7500})
assert(types.president.melee&&types.president.damage>0)
strike(93)
assert.equal(a.cd,0)
strike(84)
strike(80)
assert.equal(a.cd,STRIKE_COOLDOWN)
const planes=()=>w.owned.filter(u=>u.support)
assert.equal(planes().length,2)
assert(!w.selection(0,{ids:planes().map(u=>u.id)}).length)
run(w,15)
const copy=decode(encode(w))
for(const m of [w,copy]){
 run(m,15)
 const bombs=m.fx.filter(f=>f.bomb)
 assert.equal(bombs.length,8)
 assert(bombs.every(f=>Math.hypot(f.tx-84,f.ty-75)<.26))
}
run(w,STRIKE_COOLDOWN-31)
assert.equal(planes().length,0)
assert.equal(a.cd,1)
strike(84)
assert.equal(planes().length,0)
w.step()
strike(84)
assert.equal(planes().length,2)
console.log('Hero trains once per nation, respects sight, releases eight bombs, departs and recharges after 1200 ticks')

// Complete the strike itself for every national HQ, including custom packs.
// Sensor upgrades increase personal sight. Full-map vision alone does not.
function call(w,h,x=h.x,y=h.y,i=h.i){
 w.command(i,{kind:'up',what:'airstrike',ids:[h.id],x:Math.round(x*100),y:Math.round(y*100)})
}
const support=(w,i)=>w.owned.filter(u=>u.i===i&&u.support)
for(let civ=0;civ<nations.length;civ++){
 const w=match(0,civ),p=w.players[0],name=nations[civ][0]
 w.godMode(p,true)
 const hero=()=>w.owned.find(u=>u.i===0&&u.k==='president')
 if(!hero()){
  w.command(0,{kind:'train',ids:[p.hq.id],what:'president'})
  w.step()
 }
 const h=hero()
 assert.equal(h.home,p.hq.id,name)
 const sign=h.x<w.n/2?1:-1
 const edge=h.x+sign*sight(h,p)
 call(w,h,edge+sign*.01)
 assert.equal(h.cd,0,name+' accepted a strike beyond personal sight')
 p.tech.sensors=true
 const x=h.x+sign*sight(h,p)
 call(w,h,x,h.y,1)
 assert.equal(h.cd,0,name+' accepted another player’s command')
 call(w,h,x)
 const pair=support(w,0)
 assert.equal(pair.length,2,name)
 assert(pair.every(u=>u.k==='heavyBomber'&&u.support.x===x&&u.support.y===h.y),name)
 run(w,30)
 const bombs=w.fx.filter(f=>f.bomb)
 for(const plane of pair)assert.equal(bombs.filter(f=>f.from===plane.id).length,4,name)
 assert.equal(h.cd,STRIKE_COOLDOWN-30,name)
}
console.log('Pass: two heavy bombers at personal sight range for all '+nations.length+' capitals')
{
 // A replacement normally trains in 25 seconds. Losing the hero must
 // neither reset the 120-second timer nor start a second one at respawn.
 const w=match(0),p=w.players[0]
 const hero=(m,i)=>m.owned.find(u=>u.i===i&&u.k==='president')
 const h=hero(w,0)||w.spawn(p.hq,'president')
 const other=hero(w,1)||w.spawn(w.players[1].hq,'president')
 w.recount()
 call(w,h)
 assert.equal(h.cd,STRIKE_COOLDOWN)
 h.hp=0
 w.step()
 call(w,other)
 assert.equal(support(w,1).length,2,'another seat inherited the cooldown')
 p.stock.fill(5000)
 w.command(0,{kind:'train',ids:[p.hq.id],what:'president'})
 assert.equal(p.hq.q[0].k,'president')
 run(w,80)
 assert(!hero(w,0))
 for(const m of [w,decode(encode(w))]){
  run(m,360-m.tick)
  const next=hero(m,0)
  assert(next,'expected a replacement during the cooldown')
  assert.equal(next.cd,STRIKE_COOLDOWN-m.tick,'retraining bypassed the strike cooldown')
  call(m,next)
  assert.equal(support(m,0).length,0)
  run(m,STRIKE_COOLDOWN-1-m.tick)
  assert.equal(next.cd,1)
  call(m,next)
  assert.equal(support(m,0).length,0)
  m.step()
  call(m,next)
  assert.equal(support(m,0).length,2)
 }
}
console.log('Pass: replacement strike recharges on the original tick across save and reload')
for(const map of [8,9,10]){
 const w=match(map)
 assert(w.cliffs.length>1)
 assert.deepEqual(w.cliffs,match(map).cliffs)
 const ridge=w.cliffs[0], [x,y]=ridge[3], [a,b]=ridge[4],dx=b-y,dy=x-a
 const u=w.add(0,'rifle',x+dx*2,y+dy*2)
 const to={x:x-dx*2,y:y-dy*2}
 w.recount()
 w.command(0,{kind:'go',ids:[u.id],x:Math.round(to.x*100),y:Math.round(to.y*100)})
 for(let t=0;t<170;t++){
  w.step()
  assert.notEqual(w.block[Math.floor(u.y)*w.n+Math.floor(u.x)],-1,'Rifleman crossed cliff')
 }
 assert(Math.hypot(u.x-to.x,u.y-to.y)<.6,'No route around the end of the cliff')
 assert(!w.walkable({k:'heavyTank',i:0},Math.floor(y)*w.n+Math.floor(x)))
 assert(!w.site('wall',{x,y,size:1},0))
 const preview=new PlacementView(w,0,[])
 preview.update(w,[],new Uint8Array(w.n*w.n).fill(255),[])
 assert(!preview.check({k:"home",x,y}).valid,"Cliff was missing from placement preview")
 const guard=w.add(0,'guard',x-dx*3,y-dy*3),target=w.add(1,'rifle',x+dx*3,y+dy*3)
 w.recount();w.step()
 assert(w.fx.some(f=>f.from===guard.id&&f.to===target.id))
 for(const k of ['horse','cow','sheep','cave','wolf'])assert(w.wild.some(v=>v.k===k))
 // Cows and sheep graze near their pasture; wild horses roam.
 assert(w.wild.filter(v=>v.k==='cow'||v.k==='sheep').every(v=>v.pasture))
 assert(w.wild.filter(v=>v.k==='horse').every(v=>!v.pasture))
 for(let t=0;t<600;t++)w.step()
 for(const v of w.wild)if(v.pasture&&v.hp>0)assert(Math.hypot(v.x-v.pasture.x,v.y-v.pasture.y)<7,v.k+' wandered off its pasture')
}
// Keep both ordinary automatic defense and an explicitly passive
// cave-clearing unit. The rebalanced game vehicle can clear the den
// sooner and subsequently dispatch the already-replenished wolf.
for(const passive of [false,true]){
 const world=match(10),den=world.wild.find(v=>v.k==='cave')
 const pack=()=>world.wild.filter(v=>v.home===den.id)
 const victim=world.add(0,'worker',pack()[0].x,pack()[0].y)
 world.recount();world.step()
 assert(victim.hp<victim.max)
 pack().forEach(v=>v.hp=0)
 world.tick=300
 wildlife(world)
 assert.equal(pack().length,1)
 const wolf=pack()[0],next=den.next
 const tank=world.add(0,'superTank',den.x,den.y+3)
 if(passive)tank.stance='passive'
 world.recount()
 world.command(0,{kind:'up',what:'hunt',ids:[tank.id],target:den.id})
 assert.equal(tank.job,'hunt')
 run(world,160)
 const cleared=()=>{
  assert(den.hp<=0)
  assert(!world.wild.some(v=>v.id===den.id),'Destroyed den must be removed')
  assert.equal(world.block[Math.floor(den.y)*world.n+Math.floor(den.x)],0)
  assert.equal(den.next,next,'Destroyed den must never schedule another spawn')
  assert(world.players[0].stock[4]>=475)
 }
 cleared()
 const remaining=()=>{
  assert.deepEqual(pack().map(v=>v.id),passive?[wolf.id]:[],'Only the original replenished wolf may remain')
  const food=(world.carcasses||[]).filter(v=>v.id===wolf.id)
  if(passive){
   assert(wolf.hp>0)
   assert.equal(food.length,0)
  }else{
   assert(wolf.hp<=0)
   assert.equal(food.length,1)
   assert.equal(food[0].food,45,'Ordinary defense leaves the existing wolf as finite food, not a new spawn')
  }
 }
 remaining()
 world.tick=620
 wildlife(world)
 cleared()
 remaining()
}
console.log('Cliffs block tanks and foundations, preserve fire. Wolves attack, replenish and stop spawning once the cave is cleared; original survivors or their carcasses remain identifiable.')

// Reuse a real cave with its original block and ID. Isolate it from the
// rest of the pack so we can check both sides of the contact rule.
function clearing(){
 const w=match(10),den=w.wild.find(v=>v.k==='cave')
 const wolf=w.wild.find(v=>v.home===den.id)
 w.wild=[den]
 return {w,den,wolf}
}
{
 const {w,den}=clearing()
 const {x,y}=den
 // This seed leaves an open approach east of the first cave.
 const crew=Array.from({length:6},(_,i)=>w.add(0,'worker',x+4+i*.7,y))
 w.recount()
 w.command(0,{kind:'up',what:'hunt',target:den.id,ids:crew.map(u=>u.id)})
 run(w,25)
 const copy=decode(encode(w))
 for(const m of [w,copy])run(m,125)
 for(const u of crew){
  assert(u.fired,'worker stalled behind the first cave attacker')
  assert(Math.hypot(u.x-x,u.y-y)<=u.radius+.79,'swung out of reach')
  const v=copy.ids[u.id]
  assert.deepEqual([v.x,v.y,v.fired],[u.x,u.y,u.fired])
 }
 assert.equal(copy.wild[0].hp,den.hp)
 // A full crew finishing on the same tick gets exactly one reward.
 const cash=w.players[0].stock[4]
 den.hp=1
 for(const u of crew)u.cd=0
 w.step()
 assert.equal(w.players[0].stock[4],cash+175)
 assert(w.free(Math.floor(x),Math.floor(y)))
 w.tick=den.next
 wildlife(w)
 assert.equal(w.wild.length,0,'cleared cave replenished its pack')
}
for(const order of ['idle','hunt','chase']){
 const {w,den,wolf}=clearing()
 const x=den.x+1.5,y=den.y+.5
 Object.assign(wolf,{x:x-.125,y:y-.125})
 w.wild.push(wolf)
 w.add(1,'reinforced',x+.5,y-.5)
 w.add(1,'reinforced',x-.5,y+.5)
 const offset=order==='chase'?1.125:.125
 const u=w.add(0,'worker',x+offset,y+offset)
 w.recount()
 if(order==='hunt')w.command(0,{kind:'up',what:'hunt',target:wolf.id,ids:[u.id]})
 w.step()
 assert.equal(wolf.hp,wolf.max,'worker struck through a closed corner on '+order)
 assert.equal(u.hp,u.max,'wolf bit through a closed corner')
 assert(wolf.x<x&&wolf.y<y,'wolf slipped between touching walls')
}
{
 const {w,den}=clearing()
 const {x,y}=den
 w.add(0,'reinforced',x+1,y)
 w.tick=den.next
 wildlife(w)
 const pack=()=>w.wild.filter(v=>v.home===den.id)
 assert.equal(pack().length,1,'blocking only the east exit stopped replenishment')
 assert(w.free(Math.floor(pack()[0].x),Math.floor(pack()[0].y)))
 for(const [dx,dy] of [[0,1],[-1,0],[0,-1]])w.add(0,'reinforced',x+dx,y+dy)
 w.tick=den.next
 wildlife(w)
 assert.equal(pack().length,1,'spawned a wolf inside a wall')
}
console.log('Cave attackers spread out, closed corners stop bites and swings, and wolves use open exits')
