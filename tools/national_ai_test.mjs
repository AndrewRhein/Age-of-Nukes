// Every computer nation trains its own specialties and a few hand-to-hand
// troops once it has the buildings, and never an army of nothing else.
import assert from 'node:assert/strict'
import {World,types,nations} from '../engine/sim.mjs'
import {trait} from '../engine/doctrine.mjs'
import {rating} from '../engine/counters.mjs'
const fresh=['gurkha','sas','legion','char2c','tyulpan','hind','shield','dongfeng','samurai','walker','exo','warDog']
const builtIn=nations.slice(0,9).map(n=>n[0]),owns=civ=>(trait({civ},'units')||[]).filter(k=>fresh.includes(k))
assert.deepEqual(builtIn.flatMap((_,civ)=>owns(civ)).sort(),fresh.slice().sort(),'every special has an owner')
const mix=new Map([['rifle',12],['mg',4],['tank',5],['guard',1]])
for(const k of [...fresh,'raider','breacher']){const v=rating(k,mix);assert(v>.1&&v<1.5,k+' rating '+v)}
const made=new Map()
// Four towns to a flat world: no workers and no map to simulate, only choices.
for(let from=0;from<9;from+=3){
 const list=[0,1,2].map(i=>from+i),w=new World({players:list.map(civ=>({name:nations[civ][0],civ,bot:true})),map:0,seed:11,era:2})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.block.fill(0);w.land.fill(1);w.fields.fill(0);w.terrain?.fill(0)
 for(const p of w.players){
  p.era=2;p.fresh=true;p.tech.sensors=true
  const {x,y}=p.hq,s=x<100?1:-1,t=y<100?1:-1
  ;['camp','academy','mill','works','heliport','fort'].forEach((k,i)=>w.add(p.id,k,x+s*(14+i%3*12),y+t*(4+Math.floor(i/3)*14)))
  for(let i=0;i<9;i++)w.add(p.id,'flats',x+s*(6+i*5),y-t*6)
 }
 w.recount()
 const count=list.map(()=>({})),seen=new Set()
 const ready=()=>w.players.every(p=>[...owns(p.civ),'raider','breacher'].every(k=>count[p.id][k]||k==='raider'&&owns(p.civ).some(o=>types[o].melee&&count[p.id][o])))
 while(w.tick<1600&&!(w.tick>600&&ready())){
  for(const p of w.players){p.stock.fill(6000);p.hq.hp=p.hq.max}
  w.step()
  if(w.tick%5===0)for(const u of w.active)if(!u.b&&types[u.k].damage&&u.k!=='worker'&&!seen.has(u.id)){seen.add(u.id);count[u.i][u.k]=(count[u.i][u.k]||0)+1}
 }
 for(const p of w.players){
  const n=count[p.id],name=nations[p.civ][0],total=Object.values(n).reduce((a,b)=>a+b,0),hand=Object.entries(n).reduce((t,[k,v])=>t+(types[k].melee?v:0),0)
  console.log(name,w.tick,JSON.stringify(n))
  made.set(name,n)
  for(const k of owns(p.civ))assert(n[k],name+' never trained '+k)
  assert(hand,name+' never trained a melee unit')
  assert(hand<total*.5,name+' trained too many melee units: '+hand+' of '+total)
 }
}
console.log('Pass: computer nations train all 12 specialties, with melee troops as a small part of the army')
