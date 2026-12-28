// Run from the project root with the vehicle-model dependencies installed.
// Pass --godot to exercise the dispatcher and body pool with the same bake.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {projectiles} from './kit.mjs'
import {mesher,readMeshes} from './mesher.mjs'
import {pack,readSlim} from './slim.mjs'

const {blobs,encode}=mesher()
const rounds=projectiles(encode)
const packed=pack(readMeshes(Buffer.concat(blobs)),rounds)
const meshes=readSlim(packed)

// Compare the far silhouette to the full mesh at the same subpixel offset.
// A nonempty index buffer alone does not guarantee a single covered pixel.
// Aim local +X along the flight, then project at the game's 30° elevation.
function silhouette({count,data,ends},scale,yaw,pitch,ox,oy){
 const u=Math.sin(yaw),v=Math.cos(yaw),c=Math.cos(pitch),s=Math.sin(pitch)
 const pixels=new Set()
 const X=[],Y=[]
 let far=0
 for(let i=0;i<count;i+=3){
  for(let j=0;j<3;j++){
   const k=3*(i+j),x=data[k]*c-data[k+1]*s,y=data[k]*s+data[k+1]*c,z=data[k+2]
   X[j]=(x*u+z*v)*scale+ox
   Y[j]=((x*v-z*u)*.5-y*Math.sqrt(.75))*scale+oy
  }
  const dx=X[1]-X[0],dy=Y[1]-Y[0],ex=X[2]-X[0],ey=Y[2]-Y[0],det=dx*ey-dy*ex
  if(Math.abs(det)>1e-8){
   const right=Math.max(...X),bottom=Math.max(...Y)
   for(let y=Math.ceil(Math.min(...Y));y<=bottom;y++)for(let x=Math.ceil(Math.min(...X));x<=right;x++){
    const a=((x-X[0])*ey-(y-Y[0])*ex)/det,b=((y-Y[0])*dx-(x-X[0])*dy)/det
    if(a>=0&&b>=0&&a+b<=1)pixels.add(y*256+x)
   }
  }
  if(i+3===ends[0])far=pixels.size
 }
 return [far,pixels.size]
}

// Representative launcher-scaled lengths in tiles from projectiles.gd.
for(const [key,length] of [['bomb',.3816],['shell',.2475],['mortar',.22]]){
 const shot=rounds[key],mesh=meshes[shot.mesh]
 const pitches=key==='bomb'?[-1.39,-1.03,-.68,-.34,0]:[-1.14,-.57,0,.57,1.14]
 const scale=Math.sqrt(800)*1.632*length/shot.length
 let visible=0,missing=0,covered=0,full=0
 for(let i=0;i<12;i++)for(const pitch of pitches)for(const x of [.21,.71])for(const y of [.33,.83]){
  const [far,reference]=silhouette(mesh,scale,i*Math.PI/6,pitch,x,y)
  if(!reference)continue
  visible++
  if(!far)missing++
  covered+=far
  full+=reference
 }
 console.log(key,missing,'missing of',visible,'views, coverage',Math.round(100*covered/full)+'%')
 assert(visible>=230&&missing===0&&covered>=full*.9,key+' lost its silhouette')
 assert(mesh.ends[0]<mesh.count,key+' bypassed mesh reduction')
}
const bullet=meshes[rounds.bullet.mesh]
assert(bullet.ends[0]<bullet.ends[2],'Keep automatic fire inexpensive')

if(process.argv.includes('--godot')){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aon-rounds-'))
 try{
  fs.writeFileSync(path.join(dir,'meshes.bin'),packed)
  fs.writeFileSync(path.join(dir,'rounds.json'),JSON.stringify(rounds))
  execFileSync('godot',['--headless','-s','tools/flight_budget_test.gd'],{
   env:{...process.env,AON_FLIGHT_FIXTURE:dir},stdio:'inherit'
  })
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
