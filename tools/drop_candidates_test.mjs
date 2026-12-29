import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {deliver,nearestDrop} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const w=new World({players:[{civ:0},{civ:1}],seed:301,map:0})
w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
for(const a of w.owned)w.footprint(a,j=>w.block[j]=a.id)
w.layoutChanged()

const u=w.add(0,'worker',101.5,100)
u.carry=2;u.cargo=17.5
const hq=w.players[0].hq
assert.equal(nearestDrop(w,u),hq) // Prime the cache before the new sites.
const a=w.add(0,'mine',100,100,true)
const b=w.add(0,'mine',103,100)
assert.equal(nearestDrop(w,u),b,'new completed site is visible before recount')
a.build=0;a.plan=false;a.hp=a.max
assert.equal(nearestDrop(w,u),a,'newly finished site wins in original order')
assert.equal(nearestDrop(w,u,a),b,'exclude the selected site')
a.hp=0
assert.equal(nearestDrop(w,u),b,'same-tick destroyed site is not eligible')
a.hp=a.max;a.i=1
assert.equal(nearestDrop(w,u),b,'a rival site is not eligible')
a.i=0
assert.equal(nearestDrop(w,u),a,'live ownership is checked on every query')
u.carry=1
assert.equal(nearestDrop(w,u),hq,'resource acceptance is checked every query')
u.carry=2

// A clone and restored save have different owned arrays and object
// references, not the cached pointers from the original world.
for(const copy of [clone(w),decode(encode(w))]){
 const v=copy.ids[u.id],site=copy.ids[a.id]
 assert.notEqual(site,a)
 assert.equal(nearestDrop(copy,v),site)
 site.hp=0
 assert.equal(nearestDrop(copy,v),copy.ids[b.id])
 assert.equal(nearestDrop(w,u),a)
}
// Match cleanup replaces the array. Even if the length is equal, a
// replacement must not reuse the old candidates.
const count=w.owned.length
w.add(0,'worker',105.5,105.5)
w.owned=w.owned.filter(o=>o!==a)
assert.equal(w.owned.length,count)
assert.equal(nearestDrop(w,u),b)
b.hp=0;hq.hp=0
assert.equal(nearestDrop(w,u),null)
assert.equal(deliver(w,u),false)
assert.equal(u.job,'blocked')
assert.equal(u.cargo,17.5)
const c=w.add(0,'mine',100,100)
assert.equal(deliver(w,u),true)
assert.equal(u.target,c.id)
assert.equal(u.job,'return')
w.work(u)
assert.equal(u.cargo,0)
assert.equal(w.players[0].delivered[2],17.5)
console.log('Pass: hauling candidate membership, completion, ownership, destruction, exclusion, save, clone and same-tick retry')
