// Bakes the art a custom civ brings (civs/<key>/), as tools/bake_nation.mjs does for
// the built-in nations: data/civ-<key>.json, data/meshes-civ-<key>.bin, its
// portraits, soldiers' sheets and buildings. tools/bake.mjs runs this for every civ.
//   node tools/bake_civ.mjs pirates
import fs from 'node:fs'
import {types as all,nations,builtIn} from '../engine/sim.mjs'
import {civs} from '../engine/civs.mjs'
import {cached} from './bake_cache.mjs'
const key=process.argv[2],civ=civs.find(c=>c.key===key)
if(!civ)throw Error('No civs/'+key+'/civ.mjs')
const unit='civ-'+key,out='data/'+unit+'.json'
fs.mkdirSync('art/buildings/'+unit,{recursive:true})
await cached(unit,all,async types=>{
 // Its description counts as an input, not only the pictures and models.
 fs.readFileSync('civs/'+key+'/civ.mjs')
 const [{bakeCiv,pictured,modelled,people},{planOf},{mesher,readMeshes},{pack}]=[await import('./kit.mjs'),await import('./civ_plan.mjs'),await import('./mesher.mjs'),await import('./slim.mjs')]
 const ids=f=>Object.values(types).filter(f).map(d=>d.k)
 const plan=planOf(civ,types,{pictured:ids(pictured),modelled:ids(modelled),people},nations.slice(0,builtIn).map(n=>n[0]))
 if(plan.wrong.length)throw Error('civs/'+key+' cannot be built yet:\n  '+plan.wrong.join('\n  '))
 const {blobs,encode}=mesher(),catalog={}
 if(plan.own)bakeCiv(plan,types,catalog,encode,JSON.parse(fs.readFileSync('data/atlas.json','utf8')).catalog)
 fs.writeFileSync('data/meshes-'+unit+'.bin',blobs.length?pack(readMeshes(Buffer.concat(blobs))):Buffer.alloc(0))
 fs.writeFileSync(out,JSON.stringify({key,nation:civ.name,catalog,borrow:plan.borrow}))
 console.log(civ.name,Object.keys(catalog).length,'own looks')
})
