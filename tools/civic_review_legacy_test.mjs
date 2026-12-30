import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import * as recruitment from '../engine/recruitment.mjs'
// UI review pause deliberately does not change the deterministic engine.
// Demonstrate the exact legacy saved-policy behavior without stepping the
// simulation or issuing any non-civilian orders.
const opening=()=>new World({players:[{name:'A',civ:1},{name:'B',civ:2}],map:0,seed:194},true)
const legacy=opening()
const p=legacy.players[0],hq=p.hq
p.stock.fill(5000)
recruitment.set(legacy,p,hq,25)
assert.equal(recruitment.target(hq),25)
const restored=decode(encode(legacy))
const owner=restored.players[0],site=owner.hq
assert.equal(recruitment.target(site),25)
const before=owner.stock.slice()
assert.equal(site.q.length,0)
restored.tick=10
recruitment.tick(restored)
assert.equal(site.q.length,1)
assert.equal(site.q[0].k,'worker')
assert(owner.stock.some((v,i)=>v<before[i]),'Legacy active policy can still use normal paid recruitment')
const queued=site.q.map(o=>({...o}))
const paid=owner.stock.slice()
const reloaded=decode(encode(restored))
const savedOwner=reloaded.players[0],savedSite=savedOwner.hq
assert.deepEqual(savedOwner.stock,paid)
assert.deepEqual(savedSite.q,queued)
assert.equal(recruitment.target(savedSite),25)
// The sole normal review-era UI action sends this existing target-zero
// command. It stops future automation, not work already paid for.
reloaded.command(0,{kind:'up',what:'repeatWorkers',ids:[savedSite.id],x:0,y:0,target:0})
assert.equal(recruitment.target(savedSite),0)
assert.deepEqual(savedSite.q,queued)
assert.deepEqual(savedOwner.stock,paid)
reloaded.tick=20
recruitment.tick(reloaded)
assert.deepEqual(savedSite.q,queued)
assert.deepEqual(savedOwner.stock,paid)
assert.equal(recruitment.target(decode(encode(reloaded)).players[0].hq),0)
console.log('Pass: actual legacy repeat policy survives save, can spend until canceled; existing target-zero command preserves already-paid queue and prevents future automatic orders')
