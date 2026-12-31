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

// Check the committed building bake in both directions. Godot exports
// unreferenced sheets too. Custom packs have their own manifests.
function textures(model,prefix,found=new Set()){
 if(model&&typeof model==='object'){
  if(model.texture?.startsWith(prefix))found.add(model.texture.slice(prefix.length))
  for(const child of Object.values(model))textures(child,prefix,found)
 }
 return found
}
const sheets=new Set()
for(const {key,catalog} of [atlas,...nations]){
 for(const [role,model] of Object.entries(catalog))assert(model.kit,(key||'shared')+' has an unsupported model for '+role)
 if(!catalog.hq)continue
 const suffix=key?'-'+key:''
 const sprites=JSON.parse(fs.readFileSync('data/building-sprites'+suffix+'.json','utf8'))
 const expected=new Set(Object.values(sprites).map(s=>s.texture))
 assert.deepEqual(textures(catalog,'b:'),expected,'Catalog and building sheets disagree for '+(key||'shared'))
 for(const {game,texture} of Object.values(sprites)){
  assert(game==='oilfield'||atlas.types[game]?.b,'Retired building sheet: '+texture)
  assert(textures(catalog[game],'b:').has(texture),
   'Unused building sheet: '+texture)
  const file=texture+'.png'
  assert(!sheets.has(file),'Duplicate building sheet: '+file)
  sheets.add(file)
  for(const path of [file,file+'.import'])assert(fs.existsSync('art/buildings/'+path),'Missing '+path)
 }
}
for(const path of fs.readdirSync('art/buildings',{recursive:true})){
 const file=path.replaceAll('\\','/')
 if(!file.startsWith('civ-')&&/\.png(\.import)?$/.test(file))
  assert(sheets.has(file.replace(/\.import$/,'')),'Orphaned building art: '+file)
}

// The infantry PNGs are generated locally. Check any import metadata
// that ships in the repository, including job, hero and wildlife variants.
const infantry=textures([atlas,...nations].map(a=>a.catalog),'infantry_')
for(const file of fs.readdirSync('art')){
 const match=/^infantry_(.+)\.png\.import$/.exec(file)
 if(match&&!file.includes('_civ-'))assert(infantry.has(match[1]),'Orphaned infantry import: '+file)
}

const ids=new Set(),paths=new Set(),covered=new Set()
const prefixes={G:'vehicle-models/ground-vehicles/',V:'vehicle-models/vehicles/',
 B:'vehicle-models/buildings-us/vehicles/',S:'vehicle-models/building-standard/buildings/',
 N:'vehicle-models/navies/vehicles/',R:'vehicle-models/projectiles/vehicles/',C:'vehicle-models/civilians/vehicles/',P:'tools/',RU:'vehicle-models/',FR:'vehicle-models/',IL:'vehicle-models/',IR:'vehicle-models/',CN:'vehicle-models/',JP:'vehicle-models/',X:'vehicle-models/special/vehicles/'}
for(const model of saved.models){
 assert.match(model.id,/^(?:(?:[GVBNRCPX]|RU|FR|IL|IR|CN|JP)-\d{3}|(?:S|RU|FR|IL|IR|CN)-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)$/)
 assert(!ids.has(model.id),'Duplicate model ID '+model.id)
 ids.add(model.id)
 assert(model.file.startsWith(prefixes[model.id.split('-')[0]]),model.id+' has an unexpected source path')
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

for(const d of Object.values(atlas.types)){
 if(d.tech)continue
 assert(covered.has(d.k),d.k+' is missing from the model inventory')
 assert(atlas.catalog[d.k]||atlas.catalog[d.look],d.k+' has no playable model')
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
console.log('Pass: stable model IDs, playable roles and',sheets.size,'building sheets')
