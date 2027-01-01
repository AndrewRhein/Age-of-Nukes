import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {DENS,HUNTERS,CARCASS_FOOD,wildlife,hunt} from '../engine/frontier.mjs'
import {types} from '../engine/roster.mjs'
// Wolf caves, bear dens and boar wallows: each map gets a mix, each den keeps
// its own kind of animal near it, the animals defend it, it breeds no more
// once destroyed, and clearing it pays the player who did.
let kinds=new Set()
for(const seed of [194,195,196,197]){
 const w=new World({players:[{name:'A',civ:1},{name:'B',civ:2}],map:8,seed},true)
 for(const v of w.wild)kinds.add(v.k)
 for(const d of w.wild.filter(v=>DENS[v.k]))
  for(const a of w.wild.filter(a=>a.home===d.id))assert.equal(a.k,DENS[d.k].beast,'a den keeps its own animals')
}
for(const k of ['cave','bearDen','boarDen','wolf','bear','boar'])assert(kinds.has(k),'maps place '+k)
assert(CARCASS_FOOD.bear>CARCASS_FOOD.wolf&&HUNTERS.bear.bite>HUNTERS.wolf.bite,'a bear is a bigger fight and a bigger meal')

const w=new World({players:[{name:'A',civ:1},{name:'B',civ:2}],map:8,seed:194},true)
const den=w.wild.find(v=>v.k==='bearDen')
assert(den,'a bear den to test')
// It breeds back up to its number while it stands.
for(const a of w.wild.filter(a=>a.home===den.id))a.hp=0
for(let t=0;t<700;t++){wildlife(w);w.tick++}
const bears=()=>w.wild.filter(a=>a.home===den.id&&a.hp>0)
assert(bears().length>=1&&bears().every(a=>a.k==='bear'),'the den replaces its bears')
// A soldier next to it is attacked.
const p=w.players[0],rifle=w.add(0,'rifle',den.x+2,den.y+1.5)
const bear=bears()[0];bear.x=rifle.x+.6;bear.y=rifle.y
const before=rifle.hp
rifle.stance='passive'
w.recount()
for(let t=0;t<60&&rifle.hp>=before;t++)w.step()
assert(rifle.hp<before,'a bear defends its den')
// Destroying the den pays and stops the breeding.
const money=p.stock[4]
den.hp=1
const gun=w.add(0,'rifle',den.x+1.4,den.y);gun.quarry=den.id
for(let t=0;t<200&&den.hp>0;t++){hunt(w,gun,types.rifle);w.tick++}
assert(den.hp<=0,'the den was destroyed')
assert.equal(p.stock[4]-money>=DENS.bearDen.reward-1,true,'clearing a bear den pays '+DENS.bearDen.reward)
for(const a of bears())a.hp=0
for(let t=0;t<700;t++){wildlife(w);w.tick++}
assert.equal(bears().length,0,'a destroyed den breeds no more')
console.log('Pass: wolf caves, bear dens and boar wallows place, breed, defend, pay and stop once cleared')
