// Run after the art bake. Inspect the actual worker sheets without a GPU.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')

let count=0,models=0,directions=0
for(const file of fs.readdirSync('data').filter(f=>/^atlas(-.+)?\.json$/.test(f))){
 const model=JSON.parse(fs.readFileSync('data/'+file)).catalog.worker
 if(!model)continue
 const {dirs,poses,looks,clips}=model
 assert.equal(looks.length,4,file)
 assert.deepEqual(looks.map(l=>l.source.split('-').at(-1)),['builder','lumberjack','miner','farmer'],file+' tool source order')
 assert.equal(new Set(looks.map(l=>l.texture)).size,4,file+' repeats a sheet')
 assert.equal(model.texture,looks[0].texture,file+' default texture')
 assert.equal(model.source,looks[0].source,file+' default source')
 assert.equal(dirs,16,file+' directions')
 assert.equal(clips.idle,0,file+' idle')
 assert.equal(clips.run,clips.idle+1,file+' walk clip')
 assert.equal(clips.carry,clips.run+clips.strides,file+' carry clip')
 assert.equal(clips.work,clips.carry+clips.strides,file+' work clip')
 for(const [job,n] of [['chop',1],['mine',2],['farm',3],['fall',4]])
  assert.equal(clips[job],clips.work+n*clips.workFrames,file+' '+job+' clip')
 // Each physical tool sheet holds one work swing; fall is folded when drawn.
 assert.equal(poses,clips.work+clips.workFrames+clips.fallFrames,file+' folded row count')
 models++
 const loads=[],swings=[]
 for(const {texture} of looks){
  const {width,height,data}=PNG.sync.read(fs.readFileSync('art/'+texture+'.png'))
  const side=width/dirs
  assert(Number.isInteger(side)&&side>2,texture+' square tiles')
  assert.equal(height,poses*side,texture)
  // Check actual pixel movement within each view, not just that the whole
  // sheet changes: a frozen direction would look broken on a busy map.
  const differs=(a,b,dir)=>{
   for(let y=0;y<side;y++){
    const x=4*((a*side+y)*width+dir*side),z=4*((b*side+y)*width+dir*side)
    if(!data.subarray(x,x+4*side).equals(data.subarray(z,z+4*side)))return true
   }
   return false
  }
  for(const [first,n,label] of [[clips.run,clips.strides,'walk'],[clips.carry,clips.strides,'carry'],[clips.work,clips.workFrames,'work']]){
   assert(n>1,texture+' '+label+' clip needs frames')
   for(let dir=0;dir<dirs;dir++){
    assert(Array.from({length:n-1},(_,i)=>first+i+1).some(frame=>differs(first,frame,dir)),texture+' '+label+' frozen in direction '+dir)
    directions++
   }
  }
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
console.log('Pass:',models,'worker families,',count,'frames,',directions,'animated clip directions, ordered job sources and consistent loads')
