import assert from 'node:assert/strict'
import {arrive} from '../engine/ballistics.mjs'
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


for(const [kind,multiplier] of [['tank',.3*.18],['heavyTank',.3*.18],['rifle',1.8]]){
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
console.log('Pass: snipers keep their infantry bonus and the new vehicle resilience stacks with their armor weakness')

// A tank shell can catch nearby foot soldiers. Squad members take
// reduced blast damage, and vehicles and buildings take no extra hits.
{
 const direct=types.tank.damage*10/types.tank.delay
 assert(dps('tank','worker')>dps('tank','rifle'))
 assert(dps('tank','rifle')>direct)
 for(const k of ['heavyTank','flats'])assert.equal(dps('tank',k),direct)
}
console.log('Pass: commanders account for tank blast against foot soldiers only')

// A burst hits only enemies in the same layer when the round arrives.
for(const kind of ['tank','apache','sub']){
 const w=new World({players:[{civ:3,team:1},{civ:2,team:2},{civ:1,team:1}],map:0,seed:24129})
 const fort=w.add(0,'fort',90.5,95.5)
 const add=(k,x=0,i=1)=>Object.assign(w.add(i,k,98+x,95),k==='sub'?{depth:'submerged'}:{})
 const target=add(kind),near=add(kind,1)
 const safe=[add(kind,1.25),add(kind,.5,0),add(kind,.5,2)]
 for(const k of ['tank','apache','sub'])if(k!==kind)safe.push(add(k,.6))
 const parked=add('jet',.45),surfaced=add('sub',.75)
 parked.landed=true
 surfaced.depth='surface'
 const hit=[near]
 if(kind==='tank')hit.push(parked,surfaced)
 else safe.push(parked,surfaced)
 w.recount()
 assert(w.can(fort,target))
 w.fire(fort,target)
 w.tick=w.hits[0].due-1
 arrive(w)
 for(const v of [target,...hit])assert.equal(v.hp,v.max)
 w.tick++
 arrive(w)
 assert.equal(target.hp,target.max-54)
 for(const v of hit)assert.equal(v.hp,v.max-54*.38,v.k)
 for(const v of safe)assert.equal(v.hp,v.max,v.k)
}
console.log('Pass: Fortress burst timing, radius, team safety and impact layers')
