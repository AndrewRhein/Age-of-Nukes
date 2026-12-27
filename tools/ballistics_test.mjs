import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {dps} from '../engine/counters.mjs'
import {types} from '../engine/roster.mjs'
import {front} from '../engine/conquest.mjs'
const setup=()=>new World({players:[{civ:3},{civ:3}],map:0,seed:24129,conquest:true})
const run=(w,n)=>{while(n--)w.step()}
const attack=(w,u,x,y)=>w.command(0,{kind:'go',ids:[u.id],what:'box bombard',x:x*100,y:y*100})
{
 const w=setup(),gun=w.add(0,'arty',89,95),target=w.add(1,'tank',97,95)
 const ally=w.add(0,'rifle',97,95.4),victim=w.add(1,'rifle',97.1,95.4)
 gun.turret=gun.angle=0
 for(const u of [target,ally,victim])u.stance='passive'
 w.recount()
 attack(w,gun,97,95)
 w.step()
 assert.equal(w.shells.length,1)
 assert.equal(target.hp,target.max)
 assert.equal(gun.job,'bombard')
 target.y+=4;gun.hp=0
 const flight=w.shells[0].due-w.tick
 run(w,flight-1)
 assert.equal(victim.hp,victim.max)
 w.step()
 assert(victim.hp<victim.max)
 assert.equal(target.hp,target.max)
 assert(ally.hp<ally.max)
 assert.equal(w.shells.length,0)
 assert.equal(w.fx.filter(f=>f.impact).length,1)
}
{
 const w=setup(),gun=w.add(0,'mlrs',90,92)
 gun.turret=gun.angle=0;w.recount()
 attack(w,gun,99,92)
 run(w,6)
 const launches=w.fx.filter(f=>f.flight)
 assert.deepEqual(launches.map(f=>f.t),[1,3,5])
 assert.equal(new Set(launches.map(f=>f.ty)).size,3)
 assert.equal(w.shells.length,3)
 w.command(0,{kind:'stop',ids:[gun.id]})
 run(w,45)
 assert.equal(gun.job,'idle')
 assert.equal(w.shells.length,0)
 assert.equal(w.fx.length,0)
}
function fight(){
 const w=setup();front(w)
 const seen=new Set()
 assert.equal(w.players[0].used,w.players[1].used)
 assert(w.players.every(p=>p.used<=p.cap))
 for(let n=0;n<190;n++){
  w.step()
  for(const f of w.fx)if(f.boom||f.flight||f.travel)seen.add(f.k)
 }
 for(const k of ['rifle','tank','arty','mlrs','mortar'])assert(seen.has(k),k)
 return w.army.map(a=>[a.id,a.hp,a.x,a.y])
}
assert.deepEqual(fight(),fight())
console.log('Pass: attack ground, timed hits, evasion, destroyed launcher, three-rocket salvo, stop, deterministic Frontline')


for(const [kind,multiplier] of [['tank',.3],['heavyTank',.3],['rifle',1.8]]){
 const w=setup(),sniper=w.add(0,'sniper',89,95),target=w.add(1,kind,95,95)
 sniper.stance=target.stance='passive'
 w.recount()
 w.fire(sniper,target)
 const {due}=w.hits.find(h=>h.u===sniper)
 run(w,due-w.tick)
 const expected=types.sniper.damage*multiplier
 assert(Math.abs(target.max-target.hp-expected)<1e-6)
 assert(Math.abs(dps('sniper',kind)-expected*10/types.sniper.delay)<1e-6)
}
console.log('Pass: snipers keep their infantry bonus and deal reduced damage to armor')
