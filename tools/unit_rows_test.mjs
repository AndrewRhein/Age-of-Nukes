import assert from 'node:assert/strict'
import {packUnits} from '../engine/unit_rows.mjs'
// Ordinary desktop snapshot rows plus an own unfinished civilian plan's
// optional priority boolean. Build independent arrays to catch aliasing.
const row=(id,k='worker',seat=0,priority=undefined)=>{
 const r=Array(37).fill(0);r[0]=id;r[1]=k;r[2]=seat;r[3]=id;r[17]=[];r[18]=[];r[30]=[]
 if(priority!==undefined)r.push(priority)
 return r
}
const full=[row(1),row(2),row(3,'home',0,false),row(4,'home',0,true),row(5,'worker',1),row(6,'worker',1),row(7,'home',1)]
for(const mixed of [full,[full[2],full[0],full[3],full[1],...full.slice(4)],full.filter(r=>r.length===37)]){
 const original=structuredClone(mixed),packet={units:structuredClone(mixed)}
 packUnits(packet)
 assert.equal(packet.unitWidth,37)
 let compact=0
 for(const [i,r] of packet.units.entries()){
  if(original[i].length>37){assert.deepEqual(r,original[i]);continue}
  if(r.length===37)continue
  const index=r.pop();assert(Number.isInteger(index)&&index>=0&&index<i)
  const source=packet.units[index]
  assert.equal(source.length,37);assert.equal(source[1],r[1]);assert.equal(source[2],r[2])
  r.push(...structuredClone(source.slice(r.length)));compact++
 }
 assert(compact>=2,'Normal rows must still compress even with longer private full rows')
 assert.deepEqual(packet.units,original)
 packet.units.find(r=>r[0]===2)[17].push('own-only')
 assert.equal(packet.units.find(r=>r[0]===1)[17].length,0)
}
const onlyExtended={units:[row(1,'home',0,true),row(2,'home',0,true)]}
packUnits(onlyExtended);assert.equal(onlyExtended.unitWidth,38)
assert.equal(onlyExtended.units[0].at(-1),true)
let empty={units:[]};packUnits(empty);assert.deepEqual(empty,{units:[]})
console.log('Pass: mixed width order, unchanged private extension, exact independent reconstructed normal rows, still compressed, uniform and empty packets')
