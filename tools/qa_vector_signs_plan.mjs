// QA-only: exact current integrated local World markers identity, no
// synthetic slot coordinates and no gameplay changes.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:517,map:0,era:2},true)
w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.layoutChanged()
const ids=[]
for(const [k,count,x,y] of [['rifle',15,87,89],['mg',6,92,91],['mortar',2,96,91]]){
 const sq=w.newSquad()
 for(let i=0;i<count;i++)Object.assign(w.add(0,k,x+i%5*.65,y+Math.floor(i/5)*.65),{sq,squadCapacity:count})
 ids.push(-sq)
}
for(const [i,k] of ['tank','arty','worker'].entries())ids.push(w.add(0,k,92+i*2,96).id)
w.recount()
const point=[104,104],c={kind:'go',what:'unit@90',ids,x:10400,y:10400,queue:false,target:0}
const m=w.markers(0,c,true,true)
assert.equal(m.entities.length,6)
assert.deepEqual(m.entities.map(e=>e.kind).sort(),['arty','mg','mortar','rifle','tank','worker'])
writeFileSync(process.argv[2],JSON.stringify({source:'Actual integrated World markers(...,true,true) reply; native UI fixture not live match',point,...m},null,2))
console.log('Actual local game plan for vector role fixture: '+m.entities.map(e=>e.kind+':'+e.count).join(', '))
