// What makes each nation play differently. The roster in roster.mjs is shared;
// spec(player, kind) answers with that nation's own numbers for a unit or a
// building. Everything here is keyed by the nation's name, so the order of the
// list in roster.mjs can change. A nation without an entry has no bonuses.
import {nations,types} from './roster.mjs'
import {civs,rules} from './civs.mjs'

// Everything that builds machines. Barracks and headquarters train people.
export const factories=new Set(['mill','works','garage','airport','heliport','port','shipyard'])
// Cheap or walkable pieces are not "buildings" for the per-building bonuses.
const pieces=new Set(['wall','reinforced','gate','pipe','road','bridge','field','runway'])
const guns=new Set(['arty','mlrs','superArty'])
const tanks=new Set(['lightTank','tank','heavyTank','superTank','flameTank'])
const sams=new Set(['sam','samSite'])
const drones=new Set(['drone','strikeDrone','shahed','operator'])
const bombers=new Set(['bomber','heavyBomber'])
// French vehicles on wheels, from the Griffon to the CAESAR gun.
const wheels=new Set(['humvee','lav','apc','lightTank','destroyer','arty','radar','truck','trade'])
const plane=d=>d.air&&d.facility==='airport'
const foot=d=>d.category==='Infantry'
const britishServices=new Set(['farm','lumber','mine','university'])

const DOCTRINES={
 'United States':{
  title:'Air power and industry',
  text:['Each completed building (except fields and building pieces) earns 5 Money per minute','Trade and market sales pay 20% more','Planes fly 10% faster','Bombers: +10% damage and blast','Heavy bomber: one concentrated run, two runs per sortie','Submarines: +15% range, nuclear powered, never have to surface','Exo trooper: powered armor infantry'],
  units:['heavyBomber','exo'],building:5,trade:1.2,nuclear:true,
  change:d=>({speed:plane(d)?1.1:1,damage:bombers.has(d.k)?1.1:1,splash:bombers.has(d.k)?1.1:1,range:d.sub?1.15:1})
 },
 'Russia':{
  title:'Guns and armor',
  text:['Artillery: +15% range and +10% blast','Tanks: +15% health','Oil pumps deliver 10% more','Refineries cost 30% less','Tyulpan siege mortar and Hind gunship'],
  units:['tyulpan','hind'],oil:1.1,
  change:d=>({range:guns.has(d.k)?1.15:1,splash:guns.has(d.k)?1.1:1,hp:tanks.has(d.k)?1.15:1,cost:d.k==='refinery'?.7:1})
 },
 'China':{
  title:'Numbers',
  text:['Infantry costs 20% less and trains 25% faster','Homes hold 25% more people; completed buildings without housing (except fields and building pieces) add 2 population','Non-era research another country already has costs 30% less','Shield trooper and Dongfeng launcher'],
  units:['shield','dongfeng'],crowd:2,copies:.7,
  change:d=>({cost:foot(d)?.8:1,time:foot(d)?.8:1,capacity:1.25})
 },
 'Japan':{
  title:'High efficiency',
  text:['Factories, airfields, helipads and naval yards produce 25% faster','Those production sites cost 10% less to build','Samurai guard and combat walker'],
  units:['samurai','walker'],factory:1.25,change:d=>({cost:factories.has(d.k)?.9:1})
 },
 'United Kingdom':{
  title:'Commercial networks',
  text:['Trade and market sales pay 10% more','Barns, lumberyards, mining camps and universities cost 10% less','Gurkha and SAS trooper'],
  units:['gurkha','sas'],trade:1.1,change:d=>({cost:britishServices.has(d.k)?.9:1})
 },
 'Germany':{
  title:'Blitzkrieg',
  text:['Factories, airfields, helipads and naval yards produce 20% faster','Infantry moves 10% faster, tanks 15% faster','Artillery: fires 30% sooner, +10% range, costs 15% more','Anti-aircraft guns: +25% damage, +10% range','Super heavy tank and super heavy artillery','No light tank, light armored vehicle, mortar or silo','Weak air force: planes 15% weaker, no modern bomber'],
  units:['superTank','superArty'],banned:['lightTank','lav','mortar'],
  factory:1.2,caps:{bomber:1},
  change:d=>({speed:foot(d)?1.1:tanks.has(d.k)?1.15:1,cost:guns.has(d.k)?1.15:1,delay:guns.has(d.k)?.7:1,
   range:guns.has(d.k)||d.k==='aa'||d.k==='flak'?1.1:1,
   damage:d.k==='aa'||d.k==='flak'?1.25:plane(d)?.85:1,hp:plane(d)?.85:1})
 },
 'France':{
  title:'Scorpion program',
  // No automatic dodging: units hold their course under fire.
  text:['Units share what they see and converge on an enemy that a nearby unit is fighting','Recon vehicles, light armored vehicles, APCs, light tanks, tank destroyers, self-propelled artillery, mobile radar and trade trucks move 20% faster','Infantry: +10% health, attack, movement, reach and sight','Foreign Legion pioneer and Char 2C landship'],
  units:['legion','char2c'],net:true,
  change:d=>foot(d)?{hp:1.1,damage:1.1,speed:1.1,range:1.1,vision:1.1}:{speed:wheels.has(d.k)?1.2:1}
 },
 'Israel':{
  title:'Iron Dome',
  text:['Foreign aid: building tax and enabled civic commissions earn 20% more Money','SAM launchers and batteries: 20% cheaper, +20% range, missile speed and damage','Can buy the American heavy bomber at a high price','Attack dog: runs down infantry'],
  units:['heavyBomber','warDog'],income:1.2,
  change:d=>({cost:sams.has(d.k)?.8:1,range:sams.has(d.k)?1.2:1,damage:sams.has(d.k)?1.2:1,rush:sams.has(d.k)?1.2:1,
   ...d.k==='heavyBomber'?{extra:[0,0,0,0,3500]}:{}})
 },
 'Iran':{
  title:'Drones and mines',
  text:['Heavy one-way drone and one-way attack plane','All drones cost 30% less','Vehicles are 20% weaker','Oil wells run dry 20% slower','No submarines. Patrol boats, corvettes, frigates and repair ships lay sea mines','Nuclear missiles cost twice as much and take three times as long, but launching one first carries no penalty'],
  units:['shahed','kamikaze','seaMine'],banned:['sub','missileSub'],
  drain:.8,defiant:true,warhead:{cost:2,time:3},
  change:d=>({cost:drones.has(d.k)?.7:d.k==='silo'?2:1,time:d.k==='silo'?3:1,...d.category==='Vehicles'?{hp:.8,damage:.8}:{}})
 }
}
const none={text:[]}
const builtIn=Object.values(DOCTRINES),custom=new Map(civs.map(c=>[c.name,c]))
export const doctrine=civ=>{
 const name=nations[civ]?.[0]
 if(custom.has(name))return DOCTRINES[name]??=rules(custom.get(name),types)
 return DOCTRINES[name]||none
}
// What a nation calls a unit or building.
export const label=(civ,k)=>doctrine(civ).names?.[k]||types[k].name
export const trait=(p,k)=>doctrine(p?.civ)[k]
// Kinds that belong to one doctrine or another. Everyone else never sees them.
const owners=()=>exclusive.size?exclusive:builtIn.reduce((s,d)=>{for(const k of d.units||[])s.add(k);return s},exclusive)
const exclusive=new Set()
export const offered=(civ,k)=>!owners().has(k)||!!doctrine(civ).units?.includes(k)
export const banned=(civ,k)=>{
 const d=types[k],line=d?.line||k
 return !offered(civ,line)||!!doctrine(civ).banned?.includes(line)
}

// A second training site for existing ground units. Germany and custom
// packs retain the exclusive Fortress products in the shared roster.
const fortress=new Map([
 // The landship is built nowhere else, so this list must keep it.
 ['France',['char2c','mg','lav']],
 ['United States',['tank','special']],
 ['United Kingdom',['sniper','destroyer']],
 ['Russia',['arty','heavyTank']],
 ['Israel',['rocket','sam']],
 ['Iran',['mortar','operator']],
 ['China',['rifle','rocket']],
 ['Japan',['aa','tank']]
])

const cache=new Map()
const tidy=x=>Math.round(x*1000)/1000
// The shared entry itself when nothing differs, so comparisons stay cheap.
export function spec(p,k){
 const d=types[k],civ=p?.civ
 if(!d||d.tech)return d
 const rules=doctrine(civ)
 const train=k==='fort'&&fortress.get(nations[civ]?.[0])
 if(!rules.change&&!train)return d
 let own=cache.get(civ)
 if(!own)cache.set(civ,own=new Map())
 let v=own.get(k)
 if(v)return v
 v=d
 const by=Object.entries(rules.change?.(d)??{}).filter(([,f])=>f!==1&&f!==undefined)
 const limit=rules.limits?.[k]
 if(by.length||limit||train){
  v={...d}
  if(train)v.train=train
  if(limit)v.limit=limit
  for(const [stat,f] of by){
   if(stat==='extra'){v.cost=f.map((n,r)=>n+(v.cost[r]||0));continue}
   if(stat==='rush'){v.rush=f;continue}
   if(d[stat]===undefined)continue
   if(stat==='cost'){
    if(d.specialistSquad){
     // The full order may now have its own member-equivalent price.
     // Round each current order share before multiplying, exactly as before;
     // singleCost remains the separate historic one-person queue quote.
     v.singleCost=d.singleCost.map(n=>Math.round(n*f))
     v.cost=d.cost.map(n=>Math.round(n/d.squad*f)*d.squad)
    }else v.cost=v.cost.map(n=>Math.round(n*f))
   }
   else if(stat==='hp'||stat==='delay'||stat==='capacity')v[stat]=Math.round(d[stat]*f)
   else{
    v[stat]=tidy(d[stat]*f)
    if(stat==='time'&&d.specialistSquad)v.singleTime=tidy(d.singleTime*f)
   }
   if(d.tiers&&(stat==='hp'||stat==='damage'))v.tiers=v.tiers.map(t=>({...t,[stat]:stat==='damage'?Math.round(t[stat]*f*10)/10:Math.round(t[stat]*f)}))
  }
 }
 own.set(k,v)
 return v
}
// Tests that change the shared roster call this afterwards.
export const forget=()=>cache.clear()

// Money and population from finished buildings beyond the shared rules.
export const structures=sites=>{
 let n=0
 for(const k in sites)if(!pieces.has(k))n+=sites[k]
 return n
}
export const isPiece=k=>pieces.has(k)
// How much faster this building turns out units.
export const factoryRate=(p,k)=>factories.has(k)?trait(p,'factory')||1:1
// Upgrades someone else already owns. `known` is kept by the simulation.
export const techPrice=(p,k)=>{
 const f=trait(p,'copies')
 return f&&types[k].facility&&k!=='ind'&&k!=='avi'&&p.known?.has(k)?f:1
}
export const minelayers=new Set(['boat','corvette','frigate','tender'])
