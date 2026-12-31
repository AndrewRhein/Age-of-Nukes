// The Roman source art uses a near-corner view at 30° elevation.
// Check every authored lot and the real baked frame and sun mask, not just metadata.
// node tools/romans_grounding_test.mjs [proof-folder]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createRequire} from 'node:module'
import {inflateSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {types} from '../engine/sim.mjs'
import civ from '../civs/romans/civ.mjs'
import {sheet} from './stages.mjs'
import {roof} from './sun.mjs'
const root=fileURLToPath(new URL('../',import.meta.url)),{PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const proof=process.argv[2]?path.resolve(process.argv[2]):null
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'romans-grounding-')),manifest=[]
// Preserve the actual pre-fix anchor for the optional visual comparisons.
const original={bare_minimum:.977,domus:.980,corner_shop:.977,leaning_house:.979,insula:.985,rome_office:.977,swine_and_dine:.975,log_in:.974,taken_for_granite:.976,olive_press:.975,slickus_maximus:.979,carpe_per_diem:.976,forum:.974,back_in_a_day:.976,in_tents:.968,pilum_high:.974,chariots_of_hire:.975,irony_works:.982,no_open_flamus:.979,winging_it:.978,fishful_thinking:.979,trireme_and_error:.973,siege_the_day:.975,spare_parthians:.975,rigormortus:.976,who_goths_there:.983,moat_point:.975,bird_strike:.977,shore_thing:.973,eureka:.976,hold_the_fortus:.980,quick_fixus:.975}
const samples=new Set(['bare_minimum','domus','insula','carpe_per_diem','who_goths_there','fishful_thinking'])
function front(image,slot=0,side=image.width){
 let y1=0
 for(let y=0;y<image.height;y++)for(let x=0;x<side;x++)if(image.data[4*(y*image.width+slot*side+x)+3]>40)y1=y+1
 return y1
}
function bake(image,size,fit,file){
 const made=sheet(image,size,fit),tile={...made.entry,slot:made.entry.frames.build}
 const cast=roof('test',made.image,tile,[size,size]),mask=inflateSync(fs.readFileSync(cast.path))
 let sum=0,cx=0
 for(let y=0;y<cast.side;y++)for(let x=0;x<cast.side;x++){
  const a=mask[2*(y*cast.side+x)];sum+=a;cx+=a*(x+.5)
 }
 assert(sum>0,file+' missing sun mask')
 const center=(cx/sum/cast.side-.5)*cast.span
 const delta=(front(made.image,tile.slot,tile.side)/tile.side-tile.anchor)*tile.span-size*Math.SQRT2/4
 return {made,tile,cast,mask,delta,center}
}
try{
 fs.mkdirSync(path.join(tmp,'data'));process.chdir(tmp)
 if(proof)fs.mkdirSync(proof,{recursive:true})
 const seen=new Set();let floating=0,maximum=0,minShadow=Infinity
 for(const [k,list] of Object.entries(civ.buildings))for(const f of [list].flat()){
  const file=f.file,size=types[k].size,image=PNG.sync.read(fs.readFileSync(path.join(root,'civs/romans/buildings',file+'.png')))
  assert(!seen.has(file),'duplicate '+file);seen.add(file)
  const [width,x,y]=f.lot,lot=width*image.width,foot=front(image),actualCenter=y*image.height
  assert(Math.abs(actualCenter+lot/4-foot)<.01,file+' lot centre is not one quarter lot width above its actual front edge')
  const before=bake(image,size,{width,x,y:original[file]},file),after=bake(image,size,{width,x,y},file)
  assert(before.delta/size<-.25,file+' old regression did not reproduce')
  assert(Math.abs(after.delta/size)<.015,file+' corrected finished frame is not grounded')
  // A floating roof casts a shadow too far towards the sun's down-light side.
  // Grounded masks must move closer to the actual lot by the measured offset.
  assert(after.center>before.center+size*.12,file+' corrected shadow did not return towards its lot')
  assert.equal(after.tile.side,before.tile.side,file+' changed baked resolution')
  floating=Math.max(floating,Math.abs(before.delta/size));maximum=Math.max(maximum,Math.abs(after.delta/size));minShadow=Math.min(minShadow,(after.center-before.center)/size)
  if(proof&&samples.has(file)){
   const item={file,role:k,size,states:{}}
   for(const [state,b] of [['before',before],['after',after]]){
    const png=file+'-'+state+'.png',shadow=file+'-'+state+'.bin'
    fs.writeFileSync(path.join(proof,png),PNG.sync.write(b.made.image));fs.writeFileSync(path.join(proof,shadow),b.mask)
    item.states[state]={tile:b.tile,cast:b.cast,png,shadow,delta:b.delta,center:b.center}
   }
   manifest.push(item)
  }
 }
 assert.equal(seen.size,Object.keys(original).length,'not all original source variants checked')
 const listed=fs.readdirSync(path.join(root,'civs/romans/buildings')).filter(n=>n.endsWith('.png'))
 assert.equal(seen.size,listed.length,'not all existing Roman PNGs checked')
 assert(listed.every(n=>seen.has(n.slice(0,-4))))
 if(proof)fs.writeFileSync(path.join(proof,'manifest.json'),JSON.stringify(manifest))
 console.log('Pass: '+seen.size+' original Roman source/finished-frame/sun-mask checks; maximum old vertical gap '+floating.toFixed(3)+' lot tiles, corrected residual '+maximum.toFixed(3)+', minimum shadow-centre correction '+minShadow.toFixed(3)+'; original baked resolutions unchanged')
}finally{process.chdir(root);fs.rmSync(tmp,{recursive:true,force:true})}
