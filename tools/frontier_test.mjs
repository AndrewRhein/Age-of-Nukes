import assert from 'node:assert/strict'
import {PlacementView} from "../engine/placement.mjs"
import {World,types,nations} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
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
assert.equal(types.president.damage,0)
strike(93)
assert.equal(a.cd,0)
strike(84)
strike(80)
assert.equal(a.cd,450)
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
run(w,419)
assert.equal(planes().length,0)
assert.equal(a.cd,1)
strike(84)
assert.equal(planes().length,0)
w.step()
strike(84)
assert.equal(planes().length,2)
console.log('Hero trains once per nation, respects sight, releases eight bombs, departs and recharges after 450 ticks')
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
 for(const k of ['horse','cow','cave','wolf'])assert(w.wild.some(v=>v.k===k))
}
const world=match(10),den=world.wild.find(v=>v.k==='cave')
const pack=()=>world.wild.filter(v=>v.home===den.id)
const victim=world.add(0,'worker',pack()[0].x,pack()[0].y)
world.recount();world.step()
assert(victim.hp<victim.max)
pack().forEach(v=>v.hp=0)
world.tick=300
wildlife(world)
assert.equal(pack().length,1)
const tank=world.add(0,'superTank',den.x,den.y+3)
world.recount()
world.command(0,{kind:'up',what:'hunt',ids:[tank.id],target:den.id})
assert.equal(tank.job,'hunt')
run(world,160)
assert(den.hp<=0)
assert(world.players[0].stock[4]>=475)
world.tick=620
wildlife(world)
assert.equal(pack().length,1)
console.log('Cliffs block tanks and foundations, preserve fire. Wolves attack, replenish and stop spawning once the cave is cleared.')
