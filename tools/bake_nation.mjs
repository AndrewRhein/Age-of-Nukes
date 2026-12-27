// Bakes the art of one nation with its own look, listed in
// vehicle-models/<nation>/nation.mjs, into files the client loads only when that
// nation is in the match: data/atlas-<nation>.json, data/meshes-<nation>.bin,
// art/shared-<nation>.png, art/tops-<nation>.png and its infantry sheets.
// tools/bake.mjs runs this for every nation; run it alone with
//   node tools/bake_nation.mjs russia
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {types as all,nations} from '../engine/sim.mjs'
import {cached} from './bake_cache.mjs'
// A second argument names soldiers to try out: only their sheets are written.
const key=process.argv[2],only=process.argv[3]?.split(',')
const bake=async types=>{
const {default:nation}=await import(pathToFileURL('vehicle-models/'+key+'/nation.mjs'))
const [{bakeNation},{mesher,readMeshes},{pack}]=[await import('./kit.mjs'),await import('./mesher.mjs'),await import('./slim.mjs')]
const {blobs,seen,encode}=mesher(),catalog={}
bakeNation({...nation,key,only},types,catalog,encode)
if(only)return
for(const k of Object.keys(catalog))if(!types[k])throw Error('Unknown role '+k)
fs.writeFileSync('data/meshes-'+key+'.bin',pack(readMeshes(Buffer.concat(blobs))))
fs.writeFileSync('data/atlas-'+key+'.json',JSON.stringify({key,nation:nation.name,catalog}))
console.log(nation.name,Object.keys(catalog).length,seen.size)
}
if(only)await bake(all)
else{
 await cached(key,all,bake)
 const {nation}=JSON.parse(fs.readFileSync('data/atlas-'+key+'.json','utf8'))
 if(!nations.some(n=>n[0]===nation))throw Error('Nation missing from engine/roster.mjs: '+nation)
}
