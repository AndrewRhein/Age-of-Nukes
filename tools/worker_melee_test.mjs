import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {capacity} from '../engine/gathering.mjs'

assert.equal(capacity({tech:{}}),8.75,'Workers should carry half the base load')
assert.equal(capacity({tech:{tools:true}}),12.5,'Tools should preserve the upgraded load bonus')

const room={players:[{civ:0},{civ:1}],map:0,seed:41,mode:0,peace:false}
const w=new World(room,true)
const p=w.players[0]
w.godMode(p,true)
w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
const worker=w.add(0,'worker',80,100)
const enemy=w.add(1,'rifle',84,100)
enemy.stance='passive';enemy.hp=enemy.max=5000
w.recount()
w.command(0,{kind:'go',ids:[worker.id],target:enemy.id,x:enemy.x*100,y:enemy.y*100})
assert.equal(worker.job,'attack','Worker order must become an attack')
const rangedHp=enemy.hp
w.step()
assert.equal(enemy.hp,rangedHp,'Worker must not damage a target before contact')
let closest=Infinity,hitAt=-1
for(let i=0;i<160;i++){
 w.step()
 closest=Math.min(closest,w.gap(worker,enemy))
 if(enemy.hp<enemy.max&&hitAt<0)hitAt=w.tick
}
assert(closest<.7,'Worker never reached contact distance: '+closest)
assert(hitAt>0,'Worker never landed a contact attack')
assert(worker.fired>0,'Worker did not record a melee swing')

const wall=w.add(1,'bunker',90,100)
wall.build=0;wall.hp=wall.max=5000
const builder=w.add(0,'worker',86,100)
builder.hp=builder.max=5000
w.recount()
w.command(0,{kind:'go',ids:[builder.id],target:wall.id,x:wall.x*100,y:wall.y*100})
assert.equal(builder.job,'attack')
let wallHit=false
for(let i=0;i<180;i++){w.step();if(wall.hp<wall.max){wallHit=true;break}}
assert(wallHit,'Worker could not approach a building edge and attack it')
assert(w.gap(builder,wall)<=.35,'Worker stopped away from the building edge')
console.log('Pass: workers reach mobile and building edges, then land contact attacks')
