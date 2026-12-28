// What the client shows of the custom civs: names, prices and numbers, worked out
// from the rules of this very build, so a civ made for an older one stays right.
//   node engine/civ_list.mjs --list <file>    writes the list (civs.gd runs this)
import {writeFileSync} from 'node:fs'
import {types,price,builtIn} from './sim.mjs'
import {spec,offered,doctrine} from './doctrine.mjs'
import {civs} from './civs.mjs'
export const civList=()=>civs.map((civ,i)=>{
 const at=builtIn+i,{title,text}=doctrine(at),entry={key:civ.key,name:civ.name,title,text,names:civ.names||{},prices:{},national:{},offered:[]}
 for(const d of Object.values(types)){
  const own=spec({civ:at},d.k),diff=Object.fromEntries(Object.entries(own).filter(([k,v])=>v!==d[k]&&!['prices','names','national','only_for'].includes(k)))
  if(Object.keys(diff).length)entry.national[d.k]=diff
  entry.prices[d.k]=price({civ:at},d.k)
  if(offered(at,d.k))entry.offered.push(d.k)
 }
 return entry
})
if(process.argv[2]==='--list')writeFileSync(process.argv[3],JSON.stringify(civList()))
