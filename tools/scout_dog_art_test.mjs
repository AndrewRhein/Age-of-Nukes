// Run after the stock art bake; never hand-author the generated metadata.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const files=[['','fr-dog'],['-france','fr-dog'],['-russia','ru-dog'],['-israel','il-dog'],['-iran','ir-dog']]
const clips={idle:0,run:1,strides:8,strideLength:1.7,sniff:9,sniffFrames:4,fall:13,fallFrames:6}
let shared,count=0
for(const [suffix,source] of files){
 const dog=JSON.parse(fs.readFileSync('data/atlas'+suffix+'.json')).catalog.dog
 const texture='infantry_dog'+suffix.replace('-','_')
 assert.equal(dog.source,source);assert.equal(dog.texture,texture)
 assert.deepEqual(dog.clips,clips);assert.deepEqual(dog.footprint,[.6,.25]);assert.equal(dog.dirs,16);assert.equal(dog.poses,19);assert.equal(dog.span,1.055);assert.equal(dog.anchor,.5947867298578199)
 if(!suffix)assert(Number.isInteger(dog.studyMesh))
 const bytes=fs.readFileSync('art/'+texture+'.png'),{width,height,data}=PNG.sync.read(bytes),side=width/dog.dirs
 if(!suffix)shared=bytes
 if(suffix==='-france')assert(bytes.equals(shared),'Shared and authored French dog must be identical')
 assert(Number.isInteger(side));assert.equal(height,dog.poses*side)
 const filled=new Uint8Array(dog.dirs*dog.poses)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[4*(y*width+x)+3]){
  assert(x%side!==0&&y%side!==0&&x%side!==side-1&&y%side!==side-1,texture+' touches frame border')
  filled[Math.floor(y/side)*dog.dirs+Math.floor(x/side)]=1
 }
 assert(filled.every(Boolean),texture+' contains blank frames');count+=filled.length
 const differs=(a,b,dir)=>{
  for(let y=0;y<side;y++){
   const p=4*((a*side+y)*width+dir*side),q=4*((b*side+y)*width+dir*side)
   if(!data.subarray(p,p+4*side).equals(data.subarray(q,q+4*side)))return true
  }return false
 }
 for(let dir=0;dir<dog.dirs;dir++){
  assert(differs(clips.idle,clips.run,dir),texture+' idle/run duplicates')
  assert(differs(clips.idle,clips.sniff,dir),texture+' idle/sniff duplicates')
  for(const [start,n] of [[clips.run,clips.strides],[clips.sniff,clips.sniffFrames]])assert(Array.from({length:n-1},(_,i)=>start+i+1).some(frame=>differs(start,frame,dir)),texture+' frozen pose')
 }
}
const index=JSON.parse(fs.readFileSync('data/models.json'))
const old=index.models.find(x=>x.id==='P-024'),modern=index.models.find(x=>x.id==='FR-073')
assert(old&&!old.used&&!old.uses.length,'Archived P-024 must retain its identity but no default use')
assert(modern&&modern.used&&modern.file==='vehicle-models/france/vehicles/73-fr-dog.js')
assert(modern.uses.some(x=>x.key==='dog'&&!x.nation)&&modern.uses.some(x=>x.key==='dog'&&x.nation==='France'))
console.log('Pass:',count,'authored dog frames, exact shared/French art, four national bindings and stable IDs')
