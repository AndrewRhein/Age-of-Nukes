// Independent game-world replay and actual on-disk save codec for carrier queue receipts.
import assert from 'node:assert/strict'
import {World,useSize} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {available,report,recall} from '../engine/airfields.mjs'
const make=()=>{
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:19,conquest:true})
 const p=w.players[0],u=w.add(0,'carrier',81.5,88.5)
 p.era=2;p.stock.fill(9000);w.recount();p.cap=200
 return {w,id:u.id}
}
const a=make(),b=make();assert.equal(a.id,b.id)
const turn=(w,id,kind,what='',target=0)=>w.command(0,{kind,ids:[id],what,target,x:0,y:0})
const snapshot=(w,id)=>({stock:w.players[0].stock,pending:w.players[0].pending,q:w.ids[id].q,air:report(w,w.ids[id]),free:available(w.ids[id])})
for(const {w,id} of [a,b]){turn(w,id,'train','fighter');turn(w,id,'train','fighter')}
assert.deepEqual(snapshot(a.w,a.id),snapshot(b.w,b.id))
const c=decode(encode(a.w));useSize(c.n)
assert.deepEqual(snapshot(c,a.id),snapshot(a.w,a.id))
const serial=a.w.ids[a.id].q[1].serial
for(const w of [a.w,b.w,c]){
 const id=a.id,u=w.ids[id]
 turn(w,id,'cancel','',serial)
 assert.equal(u.q.length,1)
 u.q[0].left=0;w.stepUnit(u);w.recount()
 assert.equal(report(w,u).planes[0][0],'fighter')
 const bomber=w.add(0,'bomber',u.x,u.y)
 w.recount();recall(w,bomber)
 assert.equal(bomber.home,id);assert(u.berths.has(bomber.id))
}
assert.deepEqual(snapshot(a.w,a.id),snapshot(b.w,b.id))
assert.deepEqual(snapshot(a.w,a.id),snapshot(c,a.id))
const d=decode(encode(c));useSize(d.n)
assert.deepEqual(snapshot(d,a.id),snapshot(c,a.id))
console.log('Pass: independent deterministic game peers, actual disk save round trip, paid carrier receipt cancellation, ready fighter and preserved bomber berth')
