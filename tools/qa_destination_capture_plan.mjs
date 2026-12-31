// QA-only actual game World formation-plan fixture for native UI capture.
// No new art, no gameplay changes, no external peers.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:517,map:0,era:2},true)
w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.layoutChanged()
const squad=w.newSquad()
for(let i=0;i<15;i++)Object.assign(w.add(0,'rifle',89+i%5*.65,89+Math.floor(i/5)*.65),{sq:squad,squadCapacity:15})
const single=['worker','trade','lightTank','recovery'].map((k,i)=>w.add(0,k,94+i*2,95))
w.recount()
const point=[104,104],c={kind:'go',what:'unit@90',ids:[-squad,...single.map(u=>u.id)],x:point[0]*100,y:point[1]*100,queue:false,target:0}
const group=w.selection(0,c).filter(u=>!u.b)
const plan=w.positions(group,c,point[0],point[1])
const marker=w.markers(0,c,true),entities=[],blocks=new Map()
let n=0
for(const {unit:u} of plan){
 if(!u.sq)entities.push({token:u.id,kind:u.k,point:marker.slots[n++],count:1})
 else if(!blocks.has(u.sq))blocks.set(u.sq,u.k)
}
assert.equal(n,marker.slots.length);assert.equal(blocks.size,marker.squads.length)
let j=0
for(const [sq,kind] of blocks){
 const points=marker.squads[j++],centroid=points.reduce((a,p)=>[a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0])
 entities.push({token:-sq,kind,point:centroid,count:points.length})
}
assert.equal(entities.length,5)
writeFileSync(process.argv[2],JSON.stringify({source:'Actual World positions/markers on exact renderer base; native UI fixture not live match input',point,slots:marker.slots,squads:marker.squads,entities},null,2))
console.log('Actual local game plan for rendered UI fixture: '+entities.map(e=>e.kind+':'+e.count).join(', '))
