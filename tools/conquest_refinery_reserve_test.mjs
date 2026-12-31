// Controlled ordinary fictional game recovery: the existing owned civilian
// refinery is lost, no resources or workers added, normal AI pays to rebuild.
import assert from 'node:assert/strict'
import {World,nations,price} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const civ=name=>nations.findIndex(n=>n[0]===name)
const names=['Russia','France']
const room={mode:1,conquest:true,watch:true,hard:true,peace:false,players:names.map((name,i)=>({name,civ:civ(name),bot:true,team:0,color:i})),map:0,size:0,seed:41,pop:500,resources:1,era:0,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
const w=new World(room)
while(w.tick<1800)w.step()
for(const p of w.players){
 const old=w.owned.find(o=>o.i===p.id&&o.k==='refinery'&&o.hp>0)
 assert(old);old.hp=0
}
const p=w.players[0],quote=price(p,'refinery'),generic=price(w.players[1],'refinery')
assert.deepEqual(quote,[0,105,105,0,3500]);assert.deepEqual(generic,[0,150,150,0,5000])
const paid=[],command=w.command
w.command=function(i,c){
 if(c.kind!=='build'||c.what!=='refinery')return command.call(this,i,c)
 const q=price(this.players[i],'refinery'),stock=this.players[i].stock.slice(),before=this.owned.length
 const result=command.call(this,i,c)
 for(const o of this.owned.slice(before))if(o.i===i&&o.k==='refinery'&&o.plan){
  assert.deepEqual(o.planPaid,q)
  assert.deepEqual(this.players[i].stock,stock.map((v,r)=>v-(q[r]||0)))
  paid.push({seat:i,tick:this.tick,id:o.id})
 }
 return result
}
let observed=0
while(w.tick<1900){
 w.step()
 if(w.tick>=1807&&w.tick<1847){
  assert.deepEqual(p.mind.hold,quote,'actual national recovery reserve must equal ordinary paid quote')
  observed++
 }
}
assert(observed>0)
assert.equal(paid.filter(x=>x.seat===0).length,1)
assert.equal(paid.find(x=>x.seat===0).tick,1847)
delete w.command
const a=clone(w),b=decode(encode(w))
const state=g=>[g.tick,g.random.state,g.players.map(p=>[p.stock,p.cap,p.used,p.pending,p.tech,p.mind?.hold,p.record]),g.owned.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.job,o.build,o.q,o.planPaid])]
for(const g of [w,a,b])for(let t=0;t<100;t++)g.step()
assert.deepEqual(state(w),state(a));assert.deepEqual(state(w),state(b))
console.log('Pass: actual Hard Conquest national civilian refinery reserve, ordinary paid recovery, no duplicate payment and exact save/clone')
