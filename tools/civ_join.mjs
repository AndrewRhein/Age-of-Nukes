// What the client needs of the custom civs besides their models (civs.gd): their
// names, prices and numbers in data/civs.json, and their flags in art/flag-civ-<key>.png.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {nations,builtIn} from '../engine/sim.mjs'
import {civList} from '../engine/civ_list.mjs'
import {civs} from '../engine/civs.mjs'
const {createCanvas,Image}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('@napi-rs/canvas')
const CELL=160
// Four frames of a waving flag on a pole, like art/flags.webp.
function flag(ctx,row,cloth){
 const W=100,H=66,src=createCanvas(W*4,H*4),s=src.getContext('2d')
 s.imageSmoothingQuality='high'
 if(Array.isArray(cloth))cloth.forEach((c,i)=>{s.fillStyle=c;s.fillRect(0,i*H*4/cloth.length,W*4,H*4/cloth.length+1)})
 else s.drawImage(cloth,0,0,W*4,H*4)
 for(let f=0;f<4;f++){
  const X=f*CELL,Y=row*CELL
  const pole=ctx.createLinearGradient(X+38,0,X+45,0);pole.addColorStop(0,'#2e1a10');pole.addColorStop(.4,'#7a4a2c');pole.addColorStop(1,'#24130b')
  ctx.fillStyle=pole;ctx.fillRect(X+38,Y+20,7,132)
  ctx.fillStyle='#c89a35';ctx.beginPath();ctx.arc(X+41.5,Y+14,5.5,0,7);ctx.fill();ctx.fillRect(X+37,Y+20,9,6)
  for(let x=0;x<W;x++){
   const t=x/W,a=t*7.2-f*1.57,lift=Math.sin(a)*6*Math.min(1,t*2),slope=Math.cos(a)*Math.min(1,t*2)
   ctx.drawImage(src,x*4,0,4,H*4,X+45+x*.98,Y+33+lift,1.6,H)
   ctx.fillStyle=slope>0?`rgba(255,250,235,${.2*slope})`:`rgba(20,12,8,${-.38*slope})`
   ctx.fillRect(X+45+x*.98,Y+33+lift,1.02,H)
  }
 }
}
export function joinCivs(){
 const list=civList()
 fs.writeFileSync('data/civs.json',JSON.stringify(list))
 for(const civ of civs){
  const sheet=createCanvas(CELL*4,CELL),file='civs/'+civ.key+'/flag.png';let cloth=civ.flag||['#5a6b4a','#d8cba8','#5a6b4a']
  if(fs.existsSync(file)){cloth=new Image();cloth.src=fs.readFileSync(file)}
  flag(sheet.getContext('2d'),0,cloth)
  fs.writeFileSync('art/flag-civ-'+civ.key+'.png',sheet.toBuffer('image/png'))
 }
 if(nations.length!==builtIn+list.length)throw Error('The list of nations changed while baking')
}
