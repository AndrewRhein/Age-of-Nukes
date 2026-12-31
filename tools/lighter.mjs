// A smaller sprite sheet that looks the same: colours in steps of 4 out of 255,
// soft edges in steps of 8. Drawn grain otherwise fills a third of each file, and
// installed launchers refuse an update over 512 MB (tools/desktop.sh).
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
export function lighter(png){
 const sheet=PNG.sync.read(png),d=sheet.data
 for(let i=0;i<d.length;i+=4){
  const a=d[i+3]
  if(!a){d[i]=d[i+1]=d[i+2]=0;continue}
  for(let k=0;k<3;k++)d[i+k]=Math.min(255,(d[i+k]+2)&~3)
  if(a<255)d[i+3]=Math.max(1,Math.min(255,(a+4)&~7))
 }
 return PNG.sync.write(sheet)
}

// node tools/lighter.mjs <folder>: the same for every picture in a folder, in
// place. Only the release machine does this (tools/desktop.sh), so the drawn
// originals stay in the repository.
if(process.argv[1]===fileURLToPath(import.meta.url)){
 let before=0,after=0
 for(const f of fs.readdirSync(process.argv[2],{recursive:true})){
  if(!f.endsWith('.png'))continue
  const file=path.join(process.argv[2],f),old=fs.readFileSync(file),next=lighter(old)
  before+=old.length;after+=Math.min(old.length,next.length)
  if(next.length<old.length)fs.writeFileSync(file,next)
 }
 console.log('Lighter pictures in '+process.argv[2]+': '+(before/1e6).toFixed(0)+' MB to '+(after/1e6).toFixed(0)+' MB')
}
