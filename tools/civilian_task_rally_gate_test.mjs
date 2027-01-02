import assert from 'node:assert/strict'
import {World,N,cell,types,useSize} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {lineQuote} from '../engine/barriers.mjs'
import {encode,decode} from '../engine/save.mjs'
function arena(){
 const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:301,map:0,peace:true,era:1},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const p of w.players){p.hq.x=20+100*p.id;p.hq.y=20;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock.fill(50000)}
 w.layoutChanged();w.recount();return w
}
const cmd=(w,units,kind,what,x,y,target=0,queue=false)=>w.command(0,{ids:units.map(u=>u.id),kind,what,x:x*100,y:y*100,target,queue})
const run=(w,n)=>{while(n--)w.step()}
{
 let w=arena(),u=w.add(0,'worker',50.5,50.5);w.recount()
 for(let i=0;i<36;i++)cmd(w,[u],'go','line',55.5+i%3,55.5+(i%2),0,i>0)
 assert.equal(u.route.length,35,'ordinary queued moves are not capped at twenty')
 const p=w.players[0],stock=p.stock.slice(),spent=p.record.spent,cost=price(p,'home')
 for(let i=0;i<24;i++)cmd(w,[u],'build','home',75+i%8*3,60+Math.floor(i/8)*3,0,true)
 assert.equal(u.route.length,59,'ordinary paid projects queue past old limit')
 assert.deepEqual(p.stock,stock.map((v,r)=>v-(cost[r]||0)*24));assert.equal(p.record.spent,spent+cost.reduce((a,b)=>a+b,0)*24)
 const fresh=decode(encode(w));assert.deepEqual(fresh.ids[u.id].route,u.route)
 for(let i=0;i<500;i++)cmd(w,[u],'go','line',65+i%3,65+i%2,0,true)
 assert.equal(u.route.length,559)
 const marker=w.markers(0,{ids:[u.id],kind:'go',what:'line',x:7100,y:7100,target:0,queue:true},true,true)
 assert.equal(marker.entities[0].token,u.id);assert.equal(marker.slots.length,1)
 const long=decode(encode(w));assert.deepEqual(long.ids[u.id].route,u.route)
 cmd(w,[u],'stop','',u.x,u.y);assert.equal(u.route.length,0)
}
{
 const w=arena(),p=w.players[0],h=w.add(0,'townCenter',55.5,55.5),f0=w.add(0,'field',64,55),f1=w.add(0,'field',69,55),f2=w.add(0,'field',74,55),farmer=w.add(0,'worker',64,55)
 w.recount();w.order(farmer,f0.x,f0.y,f0)
 cmd(w,[h],'go','line',f0.x,f0.y,f0.id)
 assert.equal(h.rally.patch.field,f0.id,'producer-only rally retains field anchor')
 const stock=p.stock[0],cost=price(p,'worker')[0]
 for(let i=0;i<2;i++)cmd(w,[h],'train','worker',0,0)
 assert.equal(p.stock[0],stock-2*cost);run(w,150)
 const recruits=w.owned.filter(u=>u.k==='worker'&&u!==farmer)
 assert.equal(recruits.length,2);assert.deepEqual(new Set(recruits.map(u=>u.task?.field)),new Set([f1.id,f2.id]))
 assert(recruits.every(u=>['gather','return'].includes(u.job)))
}
for(const r of [0,1,2]){
 const w=arena(),p=w.players[0],h=w.add(0,'townCenter',55.5,55.5),source=w.node(65,55,r)
 w.recount();cmd(w,[h],'go','line',source.x,source.y,source.id)
 assert.equal(h.rally.patch.r,r)
 cmd(w,[h],'train','worker',0,0);run(w,800)
 const u=w.owned.find(o=>o.k==='worker')
 assert(u&&u.task?.r===r&&p.delivered[r]>0,'actual resource rally delivers '+r)
}
for(const vertical of [false,true]){
 const w=arena(),p=w.players[0],u=w.add(0,'worker',96.5,96.5),x=100.5,y=100.5,j=cell(x,y),step=vertical?N:1
 w.recount();cmd(w,[u],'build','reinforced',x+(vertical?0:7),y+(vertical?7:0),j)
 const walls=w.owned.filter(o=>o.k==='reinforced');assert.equal(walls.length,8);assert(walls.every(o=>o.plan&&o.build))
 const q=lineQuote(w,0,'gate',0,j+step*3,N);assert(q.valid&&q.route.length===6)
 const stock=p.stock.slice();cmd(w,[u],'build','gate',x+(vertical?0:3),y+(vertical?3:0));const gate=w.owned.at(-1)
 assert.equal(gate.k,'gate');assert.deepEqual(p.stock,stock.map((v,r)=>v-(types.gate.cost[r]||0)))
 const old=decode(encode(w));useSize(old.n);assert.equal(old.ids[gate.id].plan,true)
 const oldStock=old.players[0].stock.slice();cmd(old,[old.ids[gate.id]],'delete','',0,0);run(old,1)
 assert.deepEqual(old.players[0].stock,oldStock.map((v,r)=>v+(types.gate.cost[r]||0)))
 assert(q.route.every(t=>old.ids[old.block[t]]?.k==='reinforced'))
 useSize(w.n);run(w,3400);assert(!gate.build,'gate placed on unfinished wall completes');assert(q.route.every(t=>w.block[t]===gate.id))
}
console.log('Pass: uncapped ordinary Worker tasks and paid construction beyond 20, save/Stop, actual paid farm rally recruits spread, and horizontal/vertical gates on unbuilt walls')
