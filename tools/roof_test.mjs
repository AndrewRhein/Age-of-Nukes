// Compare a sprite of a square lot with its known 3D shadow bounds.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {inflateSync} from 'node:zlib'
import {roof} from './sun.mjs'

const cwd=process.cwd(),temp=fs.mkdtempSync(path.join(os.tmpdir(),'roof-'))
function project(height){
 const size=384,span=12,half=2.5
 const image={width:2*size,data:Buffer.alloc(2*size*size*4)}
 // Orthographic view of a block from the game's 30 degree camera.
 // Use the second frame, with an empty neighbor in the first.
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.abs(((x+.5)/size-.5)*span),up=(.5-(y+.5)/size)*span
  const reach=half*Math.SQRT2-r
  if(reach>=0&&up>=-reach*.5&&up<=reach*.5+height*Math.sqrt(.75))
   image.data[4*(y*image.width+size+x)+3]=255
 }
 const cast=roof('block',image,{cols:2,slot:1,span,anchor:.5},[2*half,2*half])
 const pixels=inflateSync(fs.readFileSync(cast.path)),step=cast.span/cast.side
 let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity,area=0
 for(let i=0;i<cast.side**2;i++){
  if(pixels[2*i]<128)continue
  const x=(i%cast.side+.5-cast.side/2)*step,z=(Math.floor(i/cast.side)+.5-cast.side/2)*step
  left=Math.min(left,x);right=Math.max(right,x)
  back=Math.min(back,z);front=Math.max(front,z)
  area+=step*step
 }
 // Sun direction matches the mesh baker. Allow one texel for sampling.
 const expected=[-half-height/1.55,half,-half,half+height*.42/1.55]
 for(const [i,v] of [left,right,back,front].entries())
  assert.ok(Math.abs(v-expected[i])<=step,`Height ${height}, edge ${i}: ${v} vs ${expected[i]}`)
 assert.ok(area>=.9*(2*half)**2,'The footprint must stay filled')
}
try{
 process.chdir(temp)
 fs.mkdirSync('data')
 for(const height of [0,1,3])project(height)
 console.log('Pass: flat lots and raised roofs follow the 3D sun direction and scale')
}finally{
 process.chdir(cwd)
 fs.rmSync(temp,{recursive:true,force:true})
}
