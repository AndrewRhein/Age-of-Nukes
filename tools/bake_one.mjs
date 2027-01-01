// Bakes one shared vehicle, aircraft or gun by itself and draws it, without
// touching the game's art (the whole bake takes many minutes):
//   node tools/bake_one.mjs hind out.png [size]
// The picture shows four headings; for a rotorcraft the last two have the rotor turned.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {types} from '../engine/sim.mjs'
import {mesher} from './mesher.mjs'
const [k,out='unit.png',size='420']=process.argv.slice(2),{blobs,encode}=mesher(),catalog={},n=+size
if(!types[k])throw Error('No unit '+k)
const kept=[],grab=m=>{kept.push(m);return encode(m)}
// The bake writes each machine's baked shadow as it goes; leave the real files alone.
const write=fs.writeFileSync;fs.writeFileSync=()=>{}
const {bakeOne}=await import('./kit.mjs'),{raster}=await import('./raster.mjs')
bakeOne(k,types,catalog,grab)
fs.writeFileSync=write
const e=catalog[k]
if(!e)throw Error(k+' is not in a table of tools/kit.mjs')
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const sheet=new PNG({width:n*2,height:n*2}),parts=Object.fromEntries(e.keys.map((p,i)=>[p,e.frames[0][i].slice(1)]))
const turned=(m,a)=>{const v=m.vertices.slice();for(let i=0;i<v.length;i+=3){const x=v[i],z=v[i+1];v[i]=x*Math.cos(a)-z*Math.sin(a);v[i+1]=z*Math.cos(a)+x*Math.sin(a)}return {...m,vertices:v}}
for(let i=0;i<4;i++){
 const batches=Object.fromEntries(e.keys.map((p,j)=>[p,i>1&&p==='rotor'?turned(kept[j],.5):kept[j]]))
 raster(sheet,i,n,batches,parts,i*Math.PI/2+.3,null,1.16)
}
for(let i=0;i<sheet.data.length;i+=4){const a=sheet.data[i+3]/255;for(let c=0;c<3;c++)sheet.data[i+c]=sheet.data[i+c]*a+[104,122,70][c]*(1-a);sheet.data[i+3]=255}
fs.writeFileSync(out,PNG.sync.write(sheet))
const {cast,...rest}=e
console.log(JSON.stringify(rest),'packed',blobs.reduce((n,b)=>n+b.length,0))
