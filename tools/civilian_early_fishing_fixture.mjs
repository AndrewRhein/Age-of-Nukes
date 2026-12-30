// Generated-map, ordinary paid construction fixtures shared by the
// civilian fishing and exact prior-engine tests. No fabricated boat data.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {access} from '../engine/economy.mjs'
import {buildDistance} from '../engine/construction.mjs'
import {price} from '../engine/roster.mjs'
import {freight} from '../engine/city.mjs'
import {encode} from '../engine/save.mjs'
export const current={World,access,buildDistance,price,freight,encode}
export const graph=(w,e=current)=>deserialize(e.encode(w))
export function wait(w,done,max=1600){
 for(let i=0;i<=max;i++){if(done())return i;w.step()}
 assert.fail('Civilian port/boat did not complete through normal game steps')
}
export function arena(n=2,flags={},e=current){
 return new e.World({players:Array.from({length:n},(_,i)=>({civ:i%9})),seed:41,map:6,size:n===12?5:n===4?2:0,mode:0,peace:true,era:0,localPlaytestRulesVersion:1,civilianPlanner:1,...flags},true)
}
export function paidPort(w,e=current){
 const p=w.players[0],h=p.hq,workers=w.owned.filter(o=>o.i===0&&o.k==='worker'),u=workers[0]
 const spots=[]
 for(let dy=-32;dy<=32;dy++)for(let dx=-32;dx<=32;dx++){
  const a=w.snap('port',h.x+dx,h.y+dy)
  if(w.site('port',a,0)&&e.access(w,u,a,e.buildDistance))spots.push(a)
 }
 spots.sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))
 assert(spots.length,'generated island has a real accessible shoreline')
 const a=spots[0],old=new Set(w.owned.map(o=>o.id)),cost=e.price(p,'port')
 p.stock=[1000,2000,1000,0,0];const initial=p.stock.slice(),spent=p.record.spent
 w.command(p.id,{kind:'build',what:'port',ids:workers.slice(0,3).map(u=>u.id),x:a.x*100,y:a.y*100})
 const port=w.owned.find(o=>o.i===0&&o.k==='port'&&!old.has(o.id))
 assert(port&&port.build&&port.plan)
 // The ordinary harbor foundation predates civilian-only plan receipts;
 // prove its exact real payment by stock and record, not a fabricated receipt.
 assert.deepEqual(p.stock,initial.map((v,r)=>v-(cost[r]||0)))
 assert.equal(p.record.spent-spent,cost.reduce((a,b)=>a+b,0))
 wait(w,()=>!port.build)
 assert(!port.plan&&port.hp>0)
 p.stock=[0,1000,1000,0,0];w.recount()
 return port
}
export function snapshot(w){
 const p=w.players[0],own=w.owned.filter(a=>a.i===p.id&&a.hp>0),count={}
 for(const a of own){
  count[a.k]=(count[a.k]||0)+1
  for(const q of a.q)count[q.k]=(count[q.k]||0)+1
 }
 const s={own,sites:own.filter(a=>a.b),workers:own.filter(a=>a.k==='worker'),count,age:w.tick/600,hired:new Set()}
 const m={hold:[0,100,0,0,0],keen:false,limit:50,want:[380,330,220]}
 return {p,m,s}
}
export function decision(w,edit=()=>{},bot=true,e=current){
 const x=snapshot(w),had=Object.hasOwn(x.p,'bot'),old=x.p.bot
 x.p.bot=bot
 try{edit(x);e.freight(w,x.p,x.m,x.s)}finally{if(had)x.p.bot=old;else delete x.p.bot}
 return x
}
export const boats=w=>w.owned.filter(a=>a.i===0&&a.hp>0&&a.k==='fishing')
