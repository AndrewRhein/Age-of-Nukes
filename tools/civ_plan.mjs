// Reads a civ's folder and works out which file stands for which role, and what is
// wrong with it, in words its author can act on. Used by the bake and the checker.
import fs from 'node:fs'
import {groups,stats,perks,specials} from '../engine/civs.mjs'
import {hats,weapons,options} from './figure.mjs'
export const slug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const near=(word,list)=>{
 // Letters to change, add, drop or swap to get from one word to the other.
 const far=(a,b)=>{
  const d=[[...Array(b.length+1).keys()]]
  for(let i=1;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++){
   d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1))
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)
  }}
  return d[a.length][b.length]
 }
 const [best]=list.map(w=>[far(word.toLowerCase(),w.toLowerCase()),w]).sort((a,b)=>a[0]-b[0])
 return best&&best[0]<=Math.max(2,word.length/3)?`. Did you mean "${best[1]}"?`:''
}
const KEYS=['key','name','title','flag','bonuses','perks','specialUnits','without','names','borrow','soldiers','workers','models','buildings']
const isColor=c=>c==='team'||/^#[0-9a-f]{6}$/i.test(c)
// roles: {pictured, modelled, people} lists of ids; nations: names of the built-in ones.
export function planOf(civ,types,roles,nations){
 const wrong=[],dir='civs/'+civ.key+'/',list=d=>{try{return fs.readdirSync(dir+d)}catch{return []}}
 const say=s=>wrong.push(s),known=(where,k,all)=>{if(all.includes(k))return true;say(`${where}: "${k}" is unknown${near(k,all)}`);return false}
 for(const k of Object.keys(civ))known('civ.mjs',k,KEYS)
 if(!civ.name||typeof civ.name!=='string')say('civ.mjs: give the civ a name')
 else{
  if(slug(civ.name)!==civ.key)say(`The folder is called "${civ.key}", but the name "${civ.name}" needs the folder "${slug(civ.name)}"`)
  if(civ.name.length>18)say(`The name "${civ.name}" is longer than 18 letters and will not fit on the screen`)
  if(nations.includes(civ.name))say(`"${civ.name}" is already a built-in nation`)
 }
 const ids=Object.keys(types).filter(k=>!types[k].tech)
 for(const [i,b] of (civ.bonuses||[]).entries()){
  const {who,...by}=b
  if(!who)say(`bonuses, entry ${i+1}: say who gets it, such as who:'infantry'`)
  else for(const k of [who].flat())known('bonuses',k,[...Object.keys(groups),...ids])
  for(const [k,n] of Object.entries(by))if(known('bonuses',k,Object.keys(stats))&&(typeof n!=='number'||n<-90||n>300||!n))say(`bonuses: ${k} must be a percentage between -90 and 300, not ${n}`)
 }
 for(const [k,n] of Object.entries(civ.perks||{}))if(known('perks',k,Object.keys(perks))&&k!=='sharedSight'&&(typeof n!=='number'||n<0||n>100))say(`perks: ${k} must be a number between 0 and 100, not ${n}`)
 for(const k of [civ.specialUnits||[]].flat())known('specialUnits',k,specials)
 for(const k of [civ.without||[]].flat())if(known('without',k,ids)&&['hq','worker','home','farm','field','camp'].includes(k))say(`without: every civ needs its ${types[k].name}`)
 for(const [k,name] of Object.entries(civ.names||{}))if(known('names',k,ids)&&(typeof name!=='string'||!name||name.length>28))say(`names: the name of ${k} must have 1 to 28 letters`)
 const borrow={}
 if(civ.borrow!==undefined){
  const {everything,...own}=typeof civ.borrow==='string'?{everything:civ.borrow}:civ.borrow
  if(everything&&known('borrow',everything,nations))borrow['*']=everything
  for(const [k,n] of Object.entries(own))if(known('borrow',k,ids)&&known('borrow',n,nations))borrow[k]=n
 }
 // people
 const look=(where,v)=>{
  for(const [k,x] of Object.entries(v)){
   if(!known(where,k,options))continue
   if(k==='hat'){if(x)known(where+' hat',x,hats)}
   else if(k==='weapon'){if(x)known(where+' weapon',x,weapons)}
   else if(['height','bulk','belly','beardLength'].includes(k)){if(typeof x!=='number'||x<=0||x>2)say(`${where}: ${k} must be a number up to 2`)}
   else if(k==='extra')x.forEach?.(e=>{if(e.color&&!isColor(e.color))say(`${where}: "${e.color}" is not a colour. Write it like '#7a3b1c', or 'team'`)})
   else if(k!=='longHair'&&k!=='tool'&&x)for(const c of [x].flat())if(!isColor(c))say(`${where}: ${k} "${c}" is not a colour. Write it like '#7a3b1c', or 'team'`)
  }
  return v
 }
 const looks={},{everyone,...single}=civ.soldiers||{},base=everyone&&look('soldiers everyone',everyone)
 for(const k of Object.keys(single))known('soldiers',k,roles.people)
 // Another nation's special troops are not worth a sheet of their own.
 const mine=[civ.specialUnits||[]].flat()
 for(const k of roles.people)if((base||single[k])&&(!specials.includes(k)||mine.includes(k)))looks[k]={...base,...single[k]&&look('soldiers '+k,single[k])}
 const jobs={},{everyone:crew,...trade}=civ.workers||{},boss=crew&&look('workers everyone',crew),kinds=['builder','lumberjack','miner','farmer']
 for(const k of Object.keys(trade))known('workers',k,kinds)
 if(civ.workers)for(const k of kinds)jobs[k]={...boss,...trade[k]&&look('workers '+k,trade[k])}
 // files
 const files=(folder,ends)=>list(folder).filter(f=>!f.startsWith('.')).flatMap(f=>{const e=ends.find(e=>f.endsWith(e));if(!e){if(!f.endsWith('.import'))say(`${folder}/${f}: only ${ends.join(' or ')} files belong here`);return []}return [f.slice(0,-e.length)]})
 const shapes=files('models',['.glb','.js']),pictures=files('buildings',['.png']),models={},buildings={},used=new Set()
 const both=shapes.filter((f,i)=>shapes.indexOf(f)!==i);for(const f of both)say(`models/${f} is there twice, as .glb and as .js`)
 const settings=v=>typeof v==='string'?{file:v}:{...v}
 for(const [k,v] of Object.entries(civ.models||{})){
  if(!known('models',k,roles.modelled))continue
  const c={file:k,...settings(v)};models[k]=c;used.add(c.file)
  if(!shapes.includes(c.file))say(`models: ${k} wants models/${c.file}.glb, which is not there${near(c.file,shapes)}`)
 }
 for(const f of shapes)if(!models[f]&&roles.modelled.includes(f))models[f]={file:f}
 for(const f of shapes)if(!used.has(f)&&!roles.modelled.includes(f))say(`models/${f}: no unit is called "${f}"${near(f,roles.modelled)} (or point a unit at it in civ.mjs under models)`)
 used.clear()
 const {lot,...fixed}=civ.buildings||{}
 for(const [k,v] of Object.entries(fixed)){
  if(!known('buildings',k,roles.pictured))continue
  buildings[k]=[v].flat().map(v=>({file:k,lot,...settings(v)}))
  for(const c of buildings[k]){used.add(c.file);if(!pictures.includes(c.file))say(`buildings: ${k} wants buildings/${c.file}.png, which is not there${near(c.file,pictures)}`)}
 }
 for(const f of pictures.sort()){
  const k=f.replace(/-\d+$/,'')
  if(used.has(f))continue
  if(!roles.pictured.includes(k))say(`buildings/${f}.png: no building is called "${k}"${near(k,roles.pictured)}`)
  else if(!fixed[k])(buildings[k]??=[]).push({file:f,lot})
 }
 for(const f of list(''))if(!['civ.mjs','flag.png','models','buildings'].includes(f)&&!/\.(import|md|txt)$/.test(f)&&!f.startsWith('.')&&f!=='source')say(`"${f}" does not belong in the folder. It takes civ.mjs, flag.png, models/ and buildings/`)
 for(const c of civ.flag||[])if(!isColor(c)||c==='team')say(`flag: "${c}" is not a colour. Write it like '#7a3b1c'`)
 return {key:civ.key,name:civ.name,names:civ.names,looks,jobs,models,buildings,borrow,wrong,own:!!(Object.keys(looks).length+Object.keys(jobs).length+Object.keys(models).length+Object.keys(buildings).length)}
}
