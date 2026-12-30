import assert from 'node:assert/strict'
import {World,nations,rng} from '../engine/sim.mjs'
import {dealHeroes,heroModels} from '../engine/heroes.mjs'
import {encode,decode} from '../engine/save.mjs'
// Opening and identity only: never step the combat simulation or issue orders.
const deck=new Set(heroModels)
assert.deepEqual([...deck].sort((a,b)=>a-b),Array.from({length:37},(_,i)=>189+i))
for(let start=0;start<nations.length;start+=12){
 const seats=Array.from({length:Math.min(12,nations.length-start)},(_,i)=>({name:'Nation '+(start+i),civ:start+i,bot:i>0}))
 const options={players:seats,map:0,size:4,seed:194}
 const opening=new World(options)
 const ids=opening.players.map(p=>p.heroModel)
 assert.equal(new Set(ids).size,seats.length)
 assert(ids.every(id=>deck.has(id)))
 assert.deepEqual(ids,new World(options).players.map(p=>p.heroModel))
 if(seats.length>1)assert.notDeepEqual(ids,new World({...options,seed:195}).players.map(p=>p.heroModel))
 const saved=decode(encode(opening))
 for(const m of [opening,saved]){
  for(const p of m.players){
   const heroes=m.owned.filter(u=>u.i===p.id&&u.k==='president')
   assert.equal(heroes.length,1,nations[p.civ][0])
   assert.equal(heroes[0].home,p.hq.id,nations[p.civ][0])
   const range=Math.hypot(heroes[0].x-p.hq.x,heroes[0].y-p.hq.y)
   assert(range>0&&range<12,nations[p.civ][0]+' '+range)
  }
  assert.deepEqual(m.players.map(p=>p.heroModel),ids)
 }
}
const sampled=new Set()
for(let seed=0;seed<100;seed++){
 const p=Array.from({length:12},()=>({}))
 dealHeroes(p,seed,rng)
 assert.equal(new Set(p.map(s=>s.heroModel)).size,12)
 for(const seat of p)sampled.add(seat.heroModel)
}
assert.deepEqual([...sampled].sort((a,b)=>a-b),[...deck].sort((a,b)=>a-b))
console.log('Pass: actual opening and saved random hero identities in '+nations.length+' capital nations; all 37 IDs reachable and no duplicates in a 12-seat draw')
