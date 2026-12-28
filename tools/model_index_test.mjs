import assert from 'node:assert/strict'
import fs from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {buildModelIndex} from './model_index.mjs'

const atlas=JSON.parse(fs.readFileSync('data/atlas.json','utf8'))
const saved=JSON.parse(fs.readFileSync('data/models.json','utf8'))
const nations=fs.readdirSync('data').filter(f=>/^atlas-.*\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync('data/'+f,'utf8')))
const built=buildModelIndex({...atlas,nations})

// The desktop script saves the checked-out copy before the bake overwrites it.
const beforeBake=process.argv[2]
if(beforeBake){
 const committed=JSON.parse(fs.readFileSync(beforeBake,'utf8'))
 assert(isDeepStrictEqual(committed,saved),
  'The committed data/models.json is stale. Run node tools/bake.mjs and commit the refreshed inventory.')
}
assert.deepEqual(saved,built)
assert.equal(saved.total,saved.models.length)
assert.equal(saved.used+saved.unused,saved.total)
assert.equal(saved.used,saved.models.filter(m=>m.used).length)
assert.deepEqual(saved.unmatched,[])

const ids=new Set(),paths=new Set(),covered=new Set()
const prefixes={G:'vehicle-models/ground-vehicles/',V:'vehicle-models/vehicles/',
 B:'vehicle-models/buildings-us/vehicles/',S:'vehicle-models/building-standard/buildings/',
 N:'vehicle-models/navies/vehicles/',R:'vehicle-models/projectiles/vehicles/',C:'vehicle-models/civilians/vehicles/',P:'tools/',RU:'vehicle-models/',FR:'vehicle-models/',IL:'vehicle-models/',IR:'vehicle-models/',CN:'vehicle-models/',JP:'vehicle-models/',X:'vehicle-models/special/vehicles/'}
for(const model of saved.models){
 assert.match(model.id,/^(?:(?:[GVBNRCPX]|RU|FR|IL|IR|CN|JP)-\d{3}|(?:S|RU|FR|IL|IR|CN)-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)$/)
 assert(!ids.has(model.id),'Duplicate model ID '+model.id)
 ids.add(model.id)
 assert(model.id==='P-025'?model.file==='figures.gd':model.file.startsWith(prefixes[model.id.split('-')[0]]),model.id+' has an unexpected source path')
 assert(fs.existsSync(model.file),model.id+' source is missing: '+model.file)
 assert.equal(model.used,model.uses.length>0)
 // Standard building sources may register several separate model IDs.
 if(/^(?:[GVBNRCX]|RU|FR|IL|IR|CN|JP)-\d{3}$/.test(model.id)){
  assert(!paths.has(model.file),'Source file appears twice: '+model.file)
  paths.add(model.file)
 }
 for(const use of model.uses){
  if(use.nation)assert(nations.some(n=>n.nation===use.nation&&n.catalog[use.key]),model.id+' has no '+use.nation+' role '+use.key)
  if(use.key.startsWith('round:')){assert(atlas.rounds[use.key.slice(6)],model.id+' uses an unknown round');continue}
  // Map art such as the oil field ground has a catalog entry but no game type.
  if(!atlas.types[use.key]){
   assert(atlas.catalog[use.key],model.id+' uses an unknown role '+use.key)
   continue
  }
  assert(!atlas.types[use.key].tech,model.id+' points to technology instead of a model role')
  covered.add(use.key)
 }
}

// A gameplay role can be absent only when it deliberately uses the legacy
// sprite families. Every catalog-backed 3D role must resolve to a model.
const missing=Object.values(atlas.types).filter(d=>!d.tech&&!covered.has(d.k))
const spriteOnlyRoles=new Set(['fishing','boat','landing','corvette','cruiser','tender'])
for(const role of missing){
 assert(spriteOnlyRoles.has(role.k),role.k+' is missing from the model inventory')
 assert(!atlas.catalog[role.k],role.k+' has a catalog model but no inventory usage')
 assert(!atlas.catalog[role.art],role.k+' borrows a catalog model but is missing from its usage')
}

assert.equal(saved.models.filter(m=>m.id.startsWith('G-')).length,
 fs.readdirSync('vehicle-models/ground-vehicles').filter(f=>/^\d+-.*\.js$/.test(f)).length)
assert.equal(saved.models.filter(m=>m.id.startsWith('V-')).length,
 fs.readdirSync('vehicle-models/vehicles').filter(f=>/^\d+-.*\.js$/.test(f)).length)
assert.equal(saved.models.filter(m=>m.id.startsWith('B-')).length,
 fs.readdirSync('vehicle-models/buildings-us/vehicles').filter(f=>/^\d+-.*\.js$/.test(f)).length)
for(const [p,dir] of [['N','navies'],['R','projectiles'],['C','civilians']])
 assert.equal(saved.models.filter(m=>m.id.startsWith(p+'-')).length,
  fs.readdirSync('vehicle-models/'+dir+'/vehicles').filter(f=>/^\d+-.*\.js$/.test(f)).length)

// A nation with its own look has a version of every building that is not paving,
// and every role it lists shows a model from the inventory.
for(const n of nations){
 if(n.catalog.hq)
 for(const d of Object.values(atlas.types))if(d.b&&!d.surface&&d.k!=='field')assert(n.catalog[d.k],n.nation+' has no '+d.k)
 for(const k of Object.keys(n.catalog))assert(saved.models.some(m=>m.uses.some(u=>u.key===k&&u.nation===n.nation))||k==='townCenter',n.nation+' '+k+' has no model')
}
for(const n of nations)assert.equal(saved.models.filter(m=>m.file.startsWith('vehicle-models/'+n.key+'/')).length,
 fs.readdirSync('vehicle-models/'+n.key+'/vehicles').filter(f=>/^\d+-.*\.js$/.test(f)).length)
console.log('Pass: stable model IDs, complete source inventory, refreshed usage and explicit sprite fallbacks')
