// How computer players use the units of their own nation that the general army
// planner cannot judge by damage alone: jammers, laser batteries, command posts,
// flying hospitals, ballistic missiles. Fighting units go through the shared
// ratings in counters.mjs like everything else.
import {types} from './roster.mjs'
import {offered} from './doctrine.mjs'
import {foes,armed,gap} from './intel.mjs'
import {AIR_DEFENSE} from './specialties.mjs'

const enemyGuns=m=>foes(m,e=>!e.b&&(types[e.k].indirect||['arty','mlrs','superArty','mortar'].includes(e.k))).length
const enemyDrones=m=>foes(m,e=>['drone','strikeDrone','shahed','harop','operator','swarmTruck','awacs','radar','lab'].includes(e.k)).length
const enemyShips=m=>foes(m,e=>types[e.k].sea&&armed(e)).length
// A few of a specialist gun once the army is large enough to screen it.
const once=(size,n)=>(m,s)=>s.army.length>=size?n:0
// How many of each a commander wants, given what its scouts have seen.
const WANT={
 himars:once(16,2),tyulpan:once(20,2),swarmTruck:once(14,3),fiberMissile:once(12,4),gunship:once(24,2),
 rpgBike:once(5,5),jackal:once(6,4),skyranger:(m,s)=>enemyDrones(m)||enemyGuns(m)?3:s.army.length>20?1:0,
 commandPost:(m,s)=>Math.min(2,Math.floor(s.army.length/14)),
 krasukha:(m,s)=>enemyDrones(m)>1?1+Number(m.keen):s.army.length>40?1:0,
 ironBeam:(m,s)=>Math.min(3,Math.ceil(enemyGuns(m)/2)||Number(s.army.length>45)),
 growler:m=>foes(m,e=>AIR_DEFENSE.has(e.k)).length>2?2:0,
 seaplane:(m,s)=>s.army.length>30?1:0,
 iskander:(m,s)=>s.army.length>20?m.keen?2:1:0,
 harop:m=>foes(m,e=>AIR_DEFENSE.has(e.k)).length>1?3:0,
 bulldozer:(m,s)=>s.army.length>24?Math.min(3,Math.floor(s.army.length/24)):0,
 carrierKiller:m=>enemyShips(m)>1?2:0,
 shoreMissile:m=>Math.min(4,enemyShips(m)),
 etendard:m=>Math.min(4,enemyShips(m))
}
// Units planned here. The shared planner leaves them alone.
export const planned=k=>k in WANT
export function trainSpecialists(w,p,m,s,ready,train,n){
 if(w.room.peace)return
 for(const k of Object.keys(WANT))if(offered(p.civ,k)&&n(k)<WANT[k](m,s))
  train(ready.find(a=>a.k===types[k].facility&&!a.q.length),k)
}
const ESCORTS=['commandPost','krasukha','ironBeam','seaplane']
export function leadSpecialists(w,p,m,s){
 // Ballistic missiles go for the most valuable building in reach.
 for(const u of s.own)if(u.k==='iskander'&&!u.cd&&u.job==='idle'){
  const site=foes(m,e=>e.b&&w.ids[e.id]&&!types[e.k].surface&&gap(e,u)<types.iskander.range&&w.tick-e.t<600)
   .sort((a,b)=>worthOf(b)-worthOf(a)||a.id-b.id)[0]
  if(site)w.command(p.id,{kind:'go',ids:[u.id],what:'line',x:site.x*100,y:site.y*100,attack:true,target:site.id})
 }
 const helpers=s.own.filter(u=>ESCORTS.includes(u.k)&&u.job==='idle'&&!u.inside)
 if(!helpers.length)return
 const front=m.op?.ids?.map(id=>w.ids[id]).filter(u=>u&&u.hp>0&&!types[u.k].air)||[]
 const list=(front.length>3?front:s.army.filter(u=>!types[u.k].air)).slice().sort((a,b)=>a.x-b.x||a.id-b.id)
 if(!list.length)return
 const xs=list[list.length>>1].x,ys=list.map(u=>u.y).sort((a,b)=>a-b)[list.length>>1]
 // A few tiles behind the middle, on the side of home.
 const home=p.origin,d=Math.hypot(home.x-xs,home.y-ys)||1,at={x:xs+(home.x-xs)/d*3,y:ys+(home.y-ys)/d*3}
 const late=helpers.filter(u=>gap(u,at)>6)
 if(late.length)w.command(p.id,{kind:'go',ids:late.map(u=>u.id),what:'line',x:at.x*100,y:at.y*100})
}
const VALUE={silo:20,refinery:9,airport:9,samSite:8,power:6,mill:6,works:6,fort:5,hq:5,guard:3,office:3,flats:3}
const worthOf=e=>VALUE[e.k]||1
