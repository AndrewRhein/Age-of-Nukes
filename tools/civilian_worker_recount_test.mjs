// Compare the optimized ordinary live worker row with the pre-existing
// generic recount path, including exact array order and complete state.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
class GenericWorld extends World{}
for(const [seats,n] of [[4,200],[4,2000],[12,6000]]){
 const w=new World({players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%4,bot:false,team:i%2+1})),size:5,map:0,seed:301,peace:true,pop:10000})
 const crew=[]
 for(let i=0;i<n;i++){
  const seat=i%seats,x=16+(seat%3)*140+(Math.floor(i/seats)%20)*2,y=16+Math.floor(seat/3)*100+Math.floor(i/seats/20)%30*2
  const u=w.add(seat,'worker',x,y)
  if(i%151===0)u.hp=0
  if(i%157===0)u.support=true
  if(i%163===0)u.inside=w.players[seat].hq.id
  crew.push(u)
 }
 const compare=label=>{
  w.recount();const fast=Buffer.from(encode(w))
  Object.setPrototypeOf(w,GenericWorld.prototype)
  try{w.recount()}finally{Object.setPrototypeOf(w,World.prototype)}
  assert(Buffer.from(encode(w)).equals(fast),label+' exact complete saved state and ordered arrays')
 }
 compare('ordinary')
 for(let i=0;i<crew.length;i+=31){const u=crew[i];u.hp=u.max;u.support=!u.support;u.inside=0}
 for(let i=0;i<seats;i++){const p=w.players[i];p.stock.fill(50000);w.add(i,'home',p.hq.x+8,p.hq.y+6)}
 compare('live mutation and new homes')
 w.owned=w.owned.filter(u=>u.hp>0);compare('replacement')
 console.log('Pass: actual '+seats+' seats '+n+' civilian rows, exact ordered recount and complete save state against generic path')
}
