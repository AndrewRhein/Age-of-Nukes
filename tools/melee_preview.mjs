// Bakes the sheets of the units named on the command line (all melee troops if
// none) and lays chosen rows out large: node tools/melee_preview.mjs raider
// Writes art/infantry_<unit>.png and /tmp/melee_<unit>.png.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {bakeMelee} from './kit.mjs'
import {MELEE} from './melee_sprites.mjs'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const names=process.argv.slice(2),catalog=bakeMelee(names.length?names:Object.keys(MELEE))
for(const [k,m] of Object.entries(catalog)){
 const sheet=PNG.sync.read(fs.readFileSync('art/'+m.texture+'.png')),n=sheet.width/m.dirs,z=2,c=m.clips
 const rows=c.work?[[0,...[0,3,6,9].map(i=>c.run+i),c.salute+1,c.cheer,c.cheer+1],[...Array(c.workFrames).keys()].map(i=>c.work+i),[0,2,4,6,8,10].map(i=>c.fall+i)]:[[0,1,4,7,13,14,18,25]]
 const turns=[2,6,14],out=new PNG({width:8*n*z,height:rows.length*turns.length*n*z})
 for(let i=0;i<out.data.length;i+=4){out.data[i]=150;out.data[i+1]=158;out.data[i+2]=120;out.data[i+3]=255}
 rows.forEach((row,r)=>turns.forEach((turn,t)=>row.forEach((pose,x)=>{
  for(let py=0;py<n*z;py++)for(let px=0;px<n*z;px++){
   const s=((pose*n+(py/z|0))*sheet.width+turn*n+(px/z|0))*4,d=(((r*turns.length+t)*n*z+py)*out.width+x*n*z+px)*4,a=sheet.data[s+3]/255
   for(let q=0;q<3;q++)out.data[d+q]=out.data[d+q]*(1-a)+sheet.data[s+q]*a
  }
 })))
 fs.writeFileSync('/tmp/melee_'+k+'.png',PNG.sync.write(out))
}
