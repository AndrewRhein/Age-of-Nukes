// The list of custom civs the client adds behind the built-in nations (civs.gd):
// names, prices and numbers in data/civs.json, and their flags in art/flags-civs.png.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {types,nations,price,builtIn} from '../engine/sim.mjs'
import {spec,offered,doctrine} from '../engine/doctrine.mjs'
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
 const sheet=createCanvas(CELL*4,CELL*Math.max(1,civs.length)),ctx=sheet.getContext('2d')
 const list=civs.map((civ,i)=>{
  const at=builtIn+i,{title,text}=doctrine(at),entry={key:civ.key,name:civ.name,title,text,names:civ.names||{},prices:{},national:{},offered:[]}
  for(const d of Object.values(types)){
   const own=spec({civ:at},d.k),diff=Object.fromEntries(Object.entries(own).filter(([k,v])=>v!==d[k]&&!['prices','names','national','only_for'].includes(k)))
   if(Object.keys(diff).length)entry.national[d.k]=diff
   entry.prices[d.k]=price({civ:at},d.k)
   if(offered(at,d.k))entry.offered.push(d.k)
  }
  const file='civs/'+civ.key+'/flag.png';let cloth=civ.flag||['#5a6b4a','#d8cba8','#5a6b4a']
  if(fs.existsSync(file)){cloth=new Image();cloth.src=fs.readFileSync(file)}
  flag(ctx,i,cloth)
  return entry
 })
 fs.writeFileSync('data/civs.json',JSON.stringify(list))
 fs.writeFileSync('art/flags-civs.png',sheet.toBuffer('image/png'))
 if(nations.length!==builtIn+list.length)throw Error('The list of nations changed while baking')
}
