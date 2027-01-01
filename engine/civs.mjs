// Custom civilizations. Each one is a folder civs/<key>/ holding civ.mjs, a plain
// description that this file turns into a nation. They come after the built-in
// nations, in the order of their folder names. How to make one: civs/README.md.
//
// From source the folders are read directly. The installed game has none of its
// own: civs.gd names a folder in AGE_OF_NUKES_CIVS that holds <key>.json for every
// civ it has fetched. Those are plain data, never code (tools/civ_pack.mjs).
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'

const home=new URL('../civs/',import.meta.url),fetched=process.env.AGE_OF_NUKES_CIVS
const list=folder=>{try{return fs.readdirSync(folder).sort()}catch{return []}}
export const civs=[]
if(fetched)for(const f of list(fetched)){if(/^[a-z][a-z0-9-]*\.json$/.test(f))civs.push({...JSON.parse(fs.readFileSync(path.join(fetched,f),'utf8')),key:f.slice(0,-5)})}
// CIVS=none builds the game without them (tools/desktop.sh).
else if(process.env.CIVS!=='none')for(const key of list(fileURLToPath(home)))if(/^[a-z]/.test(key)&&fs.existsSync(new URL(key+'/civ.mjs',home)))civs.push({key,...(await import(new URL(key+'/civ.mjs',home))).default})

// Groups a bonus can name in `who`, besides single unit and building ids.
const ids=(...list)=>d=>list.includes(d.k)
export const groups={
 everything:()=>true,
 units:d=>!d.b,
 buildings:d=>!!d.b,
 infantry:d=>d.category==='Infantry',
 vehicles:d=>d.category==='Vehicles',
 tanks:ids('lightTank','tank','heavyTank','superTank','flameTank','walker','char2c'),
 artillery:ids('arty','mlrs','superArty','tyulpan','dongfeng'),
 antiair:ids('aa','flak','sam','samSite'),
 planes:d=>!!d.air&&d.facility==='airport',
 helicopters:ids('apache','lift','hind'),
 drones:ids('drone','fpv','strikeDrone','shahed','operator'),
 ships:d=>!!d.sea&&!d.b,
 submarines:ids('sub','missileSub'),
 defenses:ids('guard','bunker','atGun','flak','samSite','coastal','fort','reinforced','gate'),
 factories:ids('mill','works','garage','airport','heliport','port','shipyard'),
}
const groupNames={antiair:'Anti-air weapons'}
// What a bonus can change: its own number, and the words for it.
export const stats={
 cost:['cost','cheaper','more expensive'],health:['hp','more health','less health'],damage:['damage','more damage','less damage'],
 speed:['speed','faster','slower'],range:['range','more range','less range'],sight:['vision','more sight','less sight'],
 blast:['splash','wider blast','narrower blast'],capacity:['capacity','more room','less room'],
 buildTime:['time','quicker to make','slower to make'],reload:['delay','quicker to reload','slower to reload'],
}
const lower=new Set(['cost','buildTime','reload'])
// Nation-wide perks: how the number becomes the trait the engine reads, and its text.
export const perks={
 income:[n=>['income',1+n/100],n=>`Building tax and enabled civic commissions earn ${n}% more Money`],
 trade:[n=>['trade',1+n/100],n=>`Trade and market sales pay ${n}% more`],
 oil:[n=>['oil',1+n/100],n=>`Oil pumps deliver ${n}% more`],
 oilLasts:[n=>['drain',1/(1+n/100)],n=>`Oil wells last ${n}% longer`],
 factorySpeed:[n=>['factory',1+n/100],n=>`Factories, airfields, helipads and naval yards produce ${n}% faster`],
 moneyPerBuilding:[n=>['building',n],n=>`Each completed building (except fields and building pieces) earns ${n} Money per minute`],
 peoplePerBuilding:[n=>['crowd',n],n=>`Completed buildings without housing (except fields and building pieces) add ${n} population`],
 copiedResearch:[n=>['copies',1-n/100],n=>`Non-era research another country already has costs ${n}% less`],
 sharedSight:[()=>['net',true],()=>'Units share what they see and converge on an enemy that a nearby unit is fighting'],
}
// Units that belong to single nations. A civ can be given them, but not new ones.
export const specials=['superTank','superArty','heavyBomber','shahed','kamikaze','seaMine','gurkha','sas','legion','shield','samurai','exo','warDog','tyulpan','walker','char2c','hind','dongfeng','lancer','brute','krampus']
// Those made for the civs in civs/: no built-in nation has them.
export const madeFor=['lancer','brute','krampus']
const spaced=k=>k.replace(/[A-Z]/g,c=>' '+c.toLowerCase())
const capital=s=>s[0].toUpperCase()+s.slice(1)
const listed=v=>Array.isArray(v)?v:[v]

// The entry engine/doctrine.mjs keeps for a nation, from the description in civ.mjs.
export function rules(civ,types){
 const label=k=>groups[k]?groupNames[k]||capital(k):civ.names?.[k]||types[k]?.name||k
 const text=[],bonuses=(civ.bonuses||[]).map(({who,...by})=>{
  const names=listed(who),tests=names.map(k=>groups[k]||ids(k))
  const words=Object.entries(by).map(([k,n])=>`${Math.abs(n)}% ${stats[k]?.[(n>0)===!lower.has(k)?1:2]}`)
  text.push(names.map((k,i)=>i?label(k)[0].toLowerCase()+label(k).slice(1):label(k)).join(', ')+': '+words.join(', '))
  return [d=>tests.some(t=>t(d)),Object.entries(by)]
 })
 const traits={}
 for(const [k,n] of Object.entries(civ.perks||{})){
  if(!perks[k])continue
  const [trait,value]=perks[k][0](n)
  traits[trait]=value;text.push(perks[k][1](n))
 }
 const units=listed(civ.specialUnits||[]).filter(k=>specials.includes(k)),banned=listed(civ.without||[])
 if(units.length)text.push('Special: '+units.map(label).join(', '))
 if(banned.length)text.push('Cannot build: '+banned.map(label).join(', '))
 return {title:civ.title||'Custom civilization',text:text.length?text:['No bonuses yet'],units,banned,names:civ.names||{},...traits,
  change:d=>{
   const out={}
   for(const [fits,by] of bonuses)if(fits(d))for(const [k,n] of by)if(stats[k])out[stats[k][0]]=(out[stats[k][0]]??1)*(1+n/100)
   return out
  }}
}
// Every PC in an online match plays out the same orders, so all of them need the
// same civs. Four letters in the room's title keep different sets apart.
const print=JSON.stringify(civs.map(({name,bonuses,perks,specialUnits,without,names})=>[name,bonuses,perks,specialUnits,without,names]))
export const mark=civs.length?createHash('sha256').update(print).digest('hex').slice(0,4):''
