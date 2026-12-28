// Run after the art bake. Inspect the actual worker sheets without a GPU.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')

let count=0
for(const file of fs.readdirSync('data').filter(f=>/^atlas(-.+)?\.json$/.test(f))){
 const model=JSON.parse(fs.readFileSync('data/'+file)).catalog.worker
 if(!model)continue
 const {dirs,poses,looks,clips}=model
 assert.equal(looks.length,4,file)
 const loads=[],swings=[]
 for(const {texture} of looks){
  const {width,height,data}=PNG.sync.read(fs.readFileSync('art/'+texture+'.png'))
  const side=width/dirs
  assert.equal(height,poses*side,texture)
  const rows=(first,n)=>data.subarray(4*width*side*first,4*width*side*(first+n))
  loads.push(rows(clips.carry,clips.strides))
  const swing=rows(clips.work,clips.workFrames)
  assert(!swings.some(other=>other.equals(swing)),texture+' repeats another tool')
  swings.push(swing)
  const filled=new Uint8Array(poses*dirs)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   if(!data[4*(width*y+x)+3])continue
   if(x%side===0||y%side===0||x%side===side-1||y%side===side-1)
    assert.fail(texture+' touches the frame edge at '+x+', '+y)
   filled[Math.floor(y/side)*dirs+Math.floor(x/side)]=1
  }
  assert(filled.every(Boolean),texture+' has an empty frame')
  count+=filled.length
 }
 // Same builder supporting a sack for food and steel, planks for timber.
 assert(loads[0].equals(loads[2])&&loads[0].equals(loads[3]),file+' changes outfit between loads')
 assert(!loads[0].equals(loads[1]),file+' has no timber load')
}
assert(count>0)
console.log('Pass:',count,'worker frames, distinct swings and consistent loads')
