// Bakes the art every nation shares: data/meshes.bin, art/shared.png, art/tops.png,
// the soldiers' sheets and engine/mounts.mjs. tools/bake.mjs runs it and joins
// what it leaves in .bake-shared.json with the game's rules into data/atlas.json.
import fs from 'node:fs'
import {types as all} from '../engine/sim.mjs'
import {cached} from './bake_cache.mjs'
await cached('shared',all,async types=>{
const [{bakeKit},{mesher,readMeshes},{pack}]=[await import('./kit.mjs'),await import('./mesher.mjs'),await import('./slim.mjs')]
const {blobs,seen,encode}=mesher(),catalog={}
const rounds=bakeKit(types,catalog,encode)
fs.writeFileSync('data/meshes.bin',pack(readMeshes(Buffer.concat(blobs)),rounds))
fs.writeFileSync('.bake-shared.json',JSON.stringify({catalog,rounds,meshes:seen.size}))
})
