// A smaller sprite sheet that looks the same: colours in steps of 4 out of 255,
// soft edges in steps of 8. Drawn grain otherwise fills a third of each file, and
// installed launchers refuse an update over 512 MB (tools/desktop.sh).
import {createRequire} from 'node:module'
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
