import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {decode,encode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const room={mode:0,watch:true,players:[{name:'Seat 0',bot:true,civ:0,color:0},{name:'Seat 1',bot:true,civ:1,color:1}],map:0,size:0,seed:41,peace:true,era:1,resources:2,pop:200,victory:'conquest',aiTargets:[100,100]}
const housing=o=>['home','flats'].includes(o.k)
const stepTo=(w,test,max=500)=>{let n=0;while(!test()&&n++<max)w.step();assert(test(),'No expected ordinary housing event in '+max+' ticks')}
const pending=(w,p)=>w.owned.filter(o=>o.i===p.id&&o.hp>0&&o.build&&housing(o))
function captureHousing(w,fn,onReceipt=()=>{}){
 const command=w.command,receipts=[]
 w.command=function(i,c){
  const p=this.players[i],before=this.owned.length,stock=p.stock.slice(),cap=p.cap,live=p.cap-p.used-p.pending,otherPaid=pending(this,p).length
  const result=command.call(this,i,c)
  if(c.kind==='build'&&housing({k:c.what}))for(const o of this.owned.slice(before))if(o.i===i&&o.plan&&o.build&&housing(o)){
   assert.deepEqual(o.planPaid,price(p,o.k))
   assert.deepEqual(p.stock,stock.map((v,r)=>v-(o.planPaid[r]||0)))
   assert.equal(p.cap,cap,'Uncompleted foundation granted live capacity')
   receipts.push(o);onReceipt(o,{live,otherPaid,cap})
  }
  return result
 }
 try{fn()}finally{delete w.command}
 return receipts
}
// Actual ordinary local opening: 7 spare places, rich enough for either
// housing type. Prefer one lower-price fast house rather than a long
// apartment, and use real normal construction to gain its capacity.
{
 const w=new World(room),p=w.players[0]
 assert.equal(p.cap-p.used-p.pending,7)
 const baseCap=p.cap
 let plan
 const receipts=captureHousing(w,()=>stepTo(w,()=>Boolean(plan=pending(w,p)[0]),60))
 assert(plan&&plan.k==='home');assert.equal(receipts.filter(o=>o.i===0).length,1)
 assert.equal(plan.build,types.home.time*10)
 assert.deepEqual(plan.planPaid,price(p,'home'))
 assert.equal(p.cap,baseCap)
 stepTo(w,()=>!plan.build,300)
 assert(p.cap>=baseCap+types.home.capacity,'Capacity did not arrive through normal completion')
 // A later actual apartment is still legal when live headroom or
 // already-paid capacity makes waiting reasonable.
 let observedApartment=false
 captureHousing(w,()=>stepTo(w,()=>observedApartment,800),(o,info)=>{
  if(o.i===p.id&&o.k==='flats'){
   assert(info.live>8||info.otherPaid>0||info.cap>=p.mind.limit)
   observedApartment=true
  }
 })
}
// Urgent recovery in a prepared ordinary city with just one live slot:
 // the normal paid House is allowed before a second speculative small
 // home, even while its capacity is not yet available.
{
 const w=new World(room),p=w.players[0],h=p.hq
 while(p.cap-p.used-p.pending>1){
  w.add(p.id,'worker',h.x+4+(p.used%2),h.y+5+(p.used%3));w.recount()
 }
 assert.equal(p.cap-p.used-p.pending,1)
 let home
 captureHousing(w,()=>stepTo(w,()=>Boolean(home=pending(w,p).find(o=>o.k==='home')),100))
 assert(home&&home.planPaid)
 const id=home.id
 assert.equal(pending(w,p).filter(o=>o.k==='home').length,1)
 for(let t=0;t<40;t++)w.step()
 assert(w.ids[id]?.hp>0)
 if(w.ids[id].build)assert.equal(pending(w,p).filter(o=>o.k==='home').length,1)
}
// Near the artificial setup target, a small top-up is enough even with
// comfortable live room and funds for an ordinary apartment.
{
 const w=new World({...room,aiTargets:[50,100]}),p=w.players[0],h=p.hq
 let n=0
 for(let dx=7;dx<24&&n<3;dx+=3)for(let dy=7;dy<24&&n<3;dy+=3){
  const spot=w.snap('home',h.x+dx,h.y+dy)
  if(!w.site('home',spot,p.id))continue
  w.add(p.id,'home',spot.x,spot.y);n++
 }
 assert.equal(n,3);w.recount();assert.equal(p.cap,46)
 let plan
 captureHousing(w,()=>stepTo(w,()=>Boolean(plan=pending(w,p)[0]),800),(o,info)=>{
  if(o.i===p.id)assert.equal(info.cap,46)
 })
 assert.equal(plan.k,'home','Do not overbuy 24 capacity for a four-place top-up')
}
// Chosen housing and existing future paid worker orders are deterministic
// through actual World save, clone and replay.
{
 const w=new World(room),p=w.players[0]
 stepTo(w,()=>pending(w,p).some(o=>o.k==='home'),60)
 const a=clone(w),b=decode(encode(w)),timeline=new Timeline(1,100)
 const cmd={kind:'train',what:'worker',ids:[w.players[1].hq.id],x:0,y:0,target:0}
 timeline.add({seat:1,seq:1,stamp:1+w.tick*100,nonce:'ordinary-worker'},cmd)
 const begin=w.tick,until=begin+250
 for(const game of [w,a,b]){
  timeline.rewind(begin)
  while(game.tick<until){for(const o of timeline.due(game.tick))game.command(o.seat,o.c);game.step()}
 }
 const digest=q=>({tick:q.tick,p:q.players.map(v=>[v.stock,v.cap,v.used,v.pending]),sites:q.owned.filter(o=>o.k==='worker'||housing(o)).map(o=>[o.id,o.i,o.k,o.x,o.y,o.job,o.target,o.hp,o.build,o.plan,o.planPaid])})
 assert.deepEqual(digest(w),digest(a));assert.deepEqual(digest(w),digest(b))
}
console.log('Pass: actual paid small house at low live headroom, capacity only after normal completion, urgent no duplicate House, small growth-limit top-up, eventual apartment, comfortable headroom, save/clone/Timeline replay')
