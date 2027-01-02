// Abstract movement metadata only; no encounter, targeting, or weapon mechanics.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {types,builtIn} from '../engine/sim.mjs'
import {spec} from '../engine/doctrine.mjs'
import {manifest} from './civilian_historical_fixture.mjs'
const atlas=JSON.parse(readFileSync(new URL('../data/atlas.json',import.meta.url),'utf8'))
const speedRows=Object.entries(types).filter(([,d])=>Number.isFinite(d.speed))
assert.deepEqual(speedRows.map(([k])=>k).sort(),Object.keys(manifest.movement).sort())
let accelerated=0,national=0
for(const [k,d] of speedRows){
 const old=manifest.movement[k],changed=!d.b&&!d.tech&&d.category==='Infantry'&&!['dog','scout'].includes(k)
 if(changed)accelerated++
 assert.equal(d.speed,changed?Math.round(old.speed*1300)/1000:old.speed,k)
 assert.equal(atlas.types[k].speed,d.speed,k+' atlas base')
 assert.equal(old.national.length,builtIn)
 for(let civ=0;civ<builtIn;civ++){
  const actual=spec({civ,era:d.age??0},k).speed
  assert.equal(atlas.types[k].national?.[civ]?.speed??d.speed,actual,k+' atlas nation '+civ)
  if(changed)assert(Math.abs(actual-old.national[civ]*1.3)<.002,k+' national movement')
  else assert.equal(actual,old.national[civ],k+' national unchanged')
  national++
 }
}
assert.equal(accelerated,11)
for(const k of ['worker','dog','scout'])assert.equal(types[k].speed,manifest.movement[k].speed)
console.log('Pass: eleven generic foot speeds plus all '+national+' nation movement metadata rows and unchanged other speed controls')
