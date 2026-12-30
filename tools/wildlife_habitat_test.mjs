import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {wildlife} from '../engine/frontier.mjs'
import {encode,decode} from '../engine/save.mjs'
const make=()=>new World({players:[{name:'A',civ:1},{name:'B',civ:2}],map:10,seed:194},true)
const w=make(), same=make()
assert.deepEqual(w.wild,same.wild)
const den=w.wild.find(v=>v.k==='cave')
assert(den)
const group=()=>w.wild.filter(v=>v.home===den.id)
assert.equal(group().length,2)
w.wild=[den,...group()]
const peaceful=m=>assert(m.wild.every(v=>!m.nearby(v,7).some(a=>a.i>=0&&Math.hypot(a.x-v.x,a.y-v.y)<=7)))
peaceful(w)
const clone=decode(encode(w))
for(const [m,t] of [[w,299],[clone,299],[w,300],[clone,300],[w,600],[clone,600],[w,900],[clone,900]]){
 m.tick=t
 peaceful(m)
 wildlife(m)
 const d=m.wild.find(v=>v.k==='cave')
 assert.equal(m.wild.filter(v=>v.home===d.id).length,t<300?2:3)
}
assert.deepEqual(w.wild,clone.wild)
assert.equal(w.wildId,clone.wildId)
const deadGroup=group()
for(const v of deadGroup)v.hp=0
w.tick=1200;peaceful(w);wildlife(w)
assert.equal(group().length,1)
den.hp=0
w.tick=1500;peaceful(w);wildlife(w)
assert(!w.wild.some(v=>v.k==='cave'))
assert.equal(group().length,1)
// A surrounded habitat waits for its regular cycle; it may use any open
// neighboring cell, but never creates a wildlife row in occupied ground.
// Here occupancy is neutral test data, not a player action.
const blocked=make()
const nest=blocked.wild.find(v=>v.k==='cave')
blocked.wild=[nest]
const neighbors=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>[Math.floor(nest.x+dx),Math.floor(nest.y+dy)])
for(const [x,y] of neighbors){
 assert(blocked.free(x,y))
 blocked.block[y*blocked.n+x]=-1
}
blocked.tick=300;peaceful(blocked);wildlife(blocked)
assert.equal(blocked.wild.length,1)
const [x,y]=neighbors[2]
blocked.block[y*blocked.n+x]=0
blocked.tick=599;peaceful(blocked);wildlife(blocked)
assert.equal(blocked.wild.length,1)
blocked.tick=600;peaceful(blocked);wildlife(blocked)
const newborn=blocked.wild.find(v=>v.home===nest.id)
assert(newborn)
assert(blocked.free(Math.floor(newborn.x),Math.floor(newborn.y)))
assert(Math.hypot(newborn.x-(x+.5),newborn.y-(y+.5))<.2)
console.log('Pass: deterministic wildlife, timed cap, neutral habitat save roundtrip, open exits, replenishment and no birth after den removal')