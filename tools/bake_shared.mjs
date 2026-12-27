// Bakes the art every nation shares: data/meshes.bin, art/shared.png, art/tops.png,
// the soldiers' sheets and engine/mounts.mjs. tools/bake.mjs runs it and joins
// what it leaves in .bake-shared.json with the game's rules into data/atlas.json.
import fs from 'node:fs'
import {types as all} from '../engine/sim.mjs'
import {cached} from './bake_cache.mjs'
await cached('shared',all,async types=>{
const [{bakeKit},{mesher,readMeshes},{pack},{models,pose}]=[await import('./kit.mjs'),await import('./mesher.mjs'),await import('./slim.mjs'),await import('./models.js')]
const {blobs,seen,encode}=mesher(),catalog={}
const rounds=bakeKit(types,catalog,encode)
for(let [k,m] of Object.entries(models)){
 if(catalog[k])continue
 let frames=[],count=m.person?(k==='worker'?37:13):({tank:6,mill:6,apache:12}[k]||1)
 for(let i=0;i<count;i++){
  const p=pose(k,0,0,Infinity,m.person?Math.max(0,i-1)%12:i,i===0?0:i>12&&i<=24?2:1,i>24,k==='mill'?i:0)
  frames.push(m.compose(p).map(([mesh,yaw,offset,x,y,z])=>[encode(mesh),x,z,y]))
 }
 catalog[k]={name:m.name,center:m.center,span:m.span,s:m.scale*(m.building?1:1.15)/Math.sqrt(800),tip:m.tip||null,pivot:m.pivot||[0,0,0],turret:!!m.turret,frames}
}
const flying=new Set(Object.values(rounds).map(r=>r.mesh))
fs.writeFileSync('data/meshes.bin',pack(readMeshes(Buffer.concat(blobs)),n=>flying.has(n)))
fs.writeFileSync('.bake-shared.json',JSON.stringify({catalog,rounds,meshes:seen.size}))
})
