// Equal-cost fights for the hand-to-hand troops and national specialties,
// on open ground with the real engine. Margins are wide on purpose.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {World,types} from '../engine/sim.mjs'
import {worth} from '../engine/counters.mjs'
const arena=()=>{
 const w=new World({players:[{civ:1,bot:false},{civ:1,bot:false}],seed:3,map:0},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.recount()
 return w
}
const group=(w,i,k,n,x,dir)=>{
 const d=types[k],gap=d.category==='Infantry'?.65:1.6,wide=Math.max(4,Math.ceil(Math.sqrt(n*2)))
 let sq=0
 return Array.from({length:n},(_,j)=>{
  if(d.squad>1&&j%d.squad===0)sq=w.newSquad()
  const u=w.add(i,k,x+dir*Math.floor(j/wide)*gap,100+(j%wide-(Math.min(n,wide)-1)/2)*gap)
  return sq?Object.assign(u,{sq,squadCapacity:d.squad}):u
 })
}
const go=(w,men,x,target=0)=>w.command(men[0].i,{kind:'go',what:'unit',ids:[...new Set(men.map(u=>u.sq?-u.sq:u.id))],x:Math.round(x*100),y:10000,target,attack:!target,queue:false})
const left=u=>u.reduce((n,o)=>n+Math.max(0,o.hp)/types[o.k].hp,0)/u.length
// Above 0 the first side wins: the share of it still standing.
const fight=(a,b,gap=10)=>{
 const w=arena(),na=Math.max(1,Math.round(1400/worth(a))),nb=Math.max(1,Math.round(na*worth(a)/worth(b)))
 const A=group(w,0,a,na,100-gap/2,-1),B=group(w,1,b,nb,100+gap/2,1)
 w.recount();go(w,A,100+gap/2);go(w,B,100-gap/2)
 for(let t=0;t<400&&left(A)&&left(B);t++)w.step()
 const r=left(A)-left(B);console.log(a+' x'+na+' vs '+b+' x'+nb+' from '+gap+': '+r.toFixed(2));return r
}
const siege=k=>{
 const w=arena(),h=w.add(1,'home',100,100);h.build=0
 const A=group(w,0,k,Math.max(1,Math.round(1400/worth(k))),99-Math.max(2,types[k].range-1),-1)
 w.recount();go(w,A,100,h.id);let t=0;while(t<900&&h.hp>0){w.step();t++}
 console.log(k+' x'+A.length+' brings down a house in '+t);return t
}
const wins=(a,b,g)=>assert(fight(a,b,g)>0,a+' should beat '+b),loses=(a,b,g)=>assert(fight(a,b,g)<0,a+' should lose to '+b)
// Contact fights need the hand-to-hand targeting rules.
if(existsSync(new URL('../engine/melee.mjs',import.meta.url))){
 loses('raider','mg');wins('raider','rifle',1.4);wins('samurai','raider');wins('gurkha','raider');wins('warDog','sniper')
 loses('raider','tank',3)
 assert(siege('breacher')<siege('rifle')*.7)
}
wins('sas','special');loses('exo','tank');wins('exo','rifle');loses('exo','sniper')
wins('walker','tank');loses('walker','rocket');loses('hind','apache');loses('char2c','superTank')
assert(siege('dongfeng')<600)
console.log('Pass: national specialties and hand-to-hand troops trade as intended')
