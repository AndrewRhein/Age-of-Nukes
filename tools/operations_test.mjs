import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {operations} from '../engine/operations.mjs'
import {observe} from '../engine/recon.mjs'
import {damage} from '../engine/dispatch.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
function setup(teams=false){
 const w=new World({map:0,seed:56,players:teams?[{civ:0,team:1},{civ:1,team:2},{civ:2,team:1}]:[{civ:0},{civ:1}]})
 const p=w.players[0]
 p.record.damage=700000
 const cast=(k,x=p.origin.x,y=p.origin.y)=>w.command(0,{kind:'up',ids:[],what:'pp!'+k,x:x*100,y:y*100})
 for(const k of Object.keys(operations))assert(w.command(0,{kind:'up',ids:[],what:'pp+'+k}),k)
 return {w,p,cast,...p.origin}
}
const run=(w,n)=>{while(n-->0)w.step()}
{
 const {w,p,x,y,cast}=setup(),q=w.players[1]
 assert(!cast('emp',q.origin.x,q.origin.y))
 assert(cast('recon',q.origin.x,q.origin.y))
 const vision=new Uint8Array(w.n*w.n)
 observe(w,p,vision)
 assert(vision[Math.floor(q.origin.y)*w.n+Math.floor(q.origin.x)])
 const tank=w.active.find(u=>u.i===1&&u.k==='tank')
 assert(cast('emp',tank.x,tank.y))
 assert(!cast('emp',tank.x,tank.y))
 assert.equal(tank.empUntil,90)
 assert(cast('smoke'))
 const mine=w.active.find(u=>u.i===0&&u.k==='tank')
 const worker=w.active.find(u=>u.i===0&&u.k==='worker')
 assert(!w.can(tank,worker))
 const rifle=w.active.find(u=>u.i===1&&u.k==='rifle')
 assert(!w.can(rifle,worker),'Smoke conceals distant infantry targets independently of EMP')
 assert(cast('blitz',mine.x,mine.y));assert.equal(mine.blitzUntil,200)
 mine.hp-=100
 assert(cast('nano',mine.x,mine.y))
 const before=p.stock[4]
 assert(cast('stimulus'));assert(p.stock[4]>before)
 assert(cast('boom'));assert.equal(worker.boomUntil,300)
 const count=w.reserves.size
 assert(!cast('oilFind',x,y))
 let found=false
 for(let a=-10;a<=10&&!found;a++)for(let b=-10;b<=10&&!found;b++)found=!!cast('oilFind',x+a,y+b)
 assert(found);assert.equal(w.reserves.size,count+1)
 const hp=mine.hp
 run(w,10);assert(mine.hp>hp)
 run(w,131);assert(w.can(rifle,worker),'Smoke expired')
 run(w,60);vision.fill(0);observe(w,p,vision)
 assert(!vision[Math.floor(q.origin.y)*w.n+Math.floor(q.origin.x)])
}
{
 const {w,p,cast}=setup(),q=w.players[1]
 const {x,y}=q.origin
 assert(cast('recon',x,y))
 assert(cast('propaganda',x,y))
 const mob=w.active.filter(u=>u.riot)
 assert.equal(mob.length,8)
 const soldier=w.active.find(u=>u.i===1&&u.k==='rifle')
 assert(!w.can(soldier,mob[0]))
 const hp=mob[0].hp
 damage(w,mob[0],99,1,soldier.id)
 assert.equal(mob[0].hp,hp)
 const fire=(game,attack)=>game.command(1,{kind:'go',what:'line ',ids:[soldier.id],target:mob[0].id,attack,x:x*100,y:y*100})
 fire(w,false);assert(!mob[0].riot.open)
 const a=decode(encode(w)),b=clone(w)
 for(const game of [a,b]){
  fire(game,true)
  assert(game.can(game.ids[soldier.id],game.ids[mob[1].id]))
  assert(!game.can(game.ids[soldier.id],game.players[1].hq))
  run(game,40)
  assert(mob.some(u=>!game.ids[u.id]||game.ids[u.id].hp<u.hp))
 }
 assert.deepEqual(a.active.map(u=>u.hp),b.active.map(u=>u.hp))
 run(w,100)
 assert(mob.every(u=>u.hp===hp))
 assert(w.active.some(u=>u.i===1&&!u.riot&&u.hp<u.max))
 run(w,151);assert(!w.active.some(u=>u.riot))
}
{
 const {w,cast}=setup(),q=w.players[1]
 const {x,y}=q.origin
 assert(cast('recon',x,y));assert(cast('quake',x,y));assert(cast('firestorm',x,y))
 assert(cast('tornado',x,y))
 const storm=w.battleEvents.at(-1)
 assert(!storm.hurricane)
 const hp=q.hq.hp
 run(w,10);assert(q.hq.hp<hp&&storm.x>x)
 const water=w.land.findIndex(v=>!v)
 w.players[0].god=true
 assert(cast('tornado',water%w.n+.5,Math.floor(water/w.n)+.5))
 assert(w.battleEvents.at(-1).hurricane)
}
{
 const {w,cast}=setup()
 const {x,y}=w.players[1].origin
 const a=w.add(1,'worker',x+15,y),b=w.add(1,'worker',x+16.6,y),c=w.add(1,'worker',x+18.2,y)
 const armor=w.add(1,'tank',x+13,y+2)
 w.recount()
 assert(cast('recon',x+12,y))
 assert(cast('covid',x+10.3,y))
 assert(a.covid&&!b.covid&&!c.covid&&!armor.covid)
 const severe=a.covid.severe
 run(w,10);assert(b.covid&&!c.covid)
 run(w,10);assert.equal(c.covid.t,20)
 const saved=decode(encode(w))
 run(w,280)
 assert(!a.covid&&b.covid&&c.covid)
 assert(Math.abs(a.hp/a.max-(severe?.40:.91))<.00001)
 run(w,20);run(saved,300)
 for(const u of [a,b,c]){
  assert(!u.covid)
  assert.equal(u.hp,saved.ids[u.id].hp)
 }
}
{
 const {w,cast}=setup()
 const {x,y}=w.players[1].origin
 const a=w.add(1,'worker',x+15,y),b=w.add(1,'tank',x+16,y),c=w.add(1,'tank',x+17,y)
 w.recount()
 assert(cast('recon',x+15,y))
 const random=w.random
 w.random=()=>.049
 assert(cast('propaganda',x+15,y))
 assert(a.riot.molotov)
 w.random=random
 w.step()
 assert(b.hp<b.max&&c.hp<c.max)
 assert(a.riot.flame)
}
{
 const {w,p,cast}=setup(true)
 const {x,y}=w.players[1].origin
 const enemy=w.add(1,'worker',x+15,y)
 const mine=w.add(0,'worker',x+16.5,y)
 const ally=w.add(2,'worker',x+18,y)
 const far=w.add(0,'worker',x+24,y)
 for(const unit of [enemy,mine,ally,far])unit.stance='passive'
 w.recount()
 assert(cast('recon',x+14,y))
 assert(cast('covid',x+15,y))
 assert(enemy.covid&&!mine.covid&&!ally.covid)
 run(w,10);assert(mine.covid&&!ally.covid)
 run(w,10);assert(ally.covid&&mine.hp<mine.max)
 run(w,10);assert(ally.hp<ally.max&&!far.covid)
 assert(Math.abs(p.record.damage-700000-3*enemy.max*(enemy.covid.severe?.6:.09)/30)<1e-6)
}
console.log('Pass: friendly spread, COVID duration and chain, Molotov splash, player powers, fog, storms, oil, riots, authorization, saves and cooldowns')
