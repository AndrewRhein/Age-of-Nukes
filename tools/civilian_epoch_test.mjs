import assert from 'node:assert/strict'
import {World,T} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {advancementCrew} from '../engine/city.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const room={mode:0,watch:true,players:[{name:'Low-growth AI',bot:true,civ:0,color:0},{name:'Other',bot:false,civ:1,color:1}],map:0,size:0,seed:41,peace:true,resources:2,pop:200,victory:'conquest',aiTargets:[50,100]}
function setup(era,count,withMill=true,extra={}){
 const w=new World({...room,era,...extra},true),p=w.players[0],h=p.hq
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players){q.stock=[2000,2000,2000,2000,2000];w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 const sign=h.x>w.n/2?-1:1,sy=h.y>w.n/2?-1:1
 for(let i=0;i<3;i++){const spot=w.snap('home',h.x+sign*(6+i*4),h.y+sy*7);assert(w.site('home',spot,p.id));w.add(p.id,'home',spot.x,spot.y)}
 if(era===1&&withMill){const spot=w.snap('mill',h.x-sign*8,h.y+sy*6);assert(w.site('mill',spot,p.id));w.add(p.id,'mill',spot.x,spot.y)}
 for(let i=0;i<count;i++)w.add(p.id,'worker',h.x+sign*(4+i%4*.8),h.y-sy*(5+Math.floor(i/4)*.8))
 for(let r=0;r<3;r++)for(let i=0;i<8;i++)w.node(Math.floor(h.x+sign*(8+i%4*3)),Math.floor(h.y-sy*(9+r*8+Math.floor(i/4)*3)),r)
 w.layoutChanged();w.recount()
 return {w,p}
}
const stepTo=(w,test,max=1200)=>{let n=0;while(!test()&&n++<max)w.step();assert(test(),'No expected ordinary advancement event within '+max+' ticks')}
function paidEpoch(w,p,key,run){
 const command=w.command
 let receipt=null
 w.command=function(i,c){
  const q=this.players[i],before=c.kind==='train'&&c.what===key?this.ids[c.ids[0]]?.q.length:0,stock=q.stock.slice(),era=q.era
  const result=command.call(this,i,c)
  if(i===p.id&&c.kind==='train'&&c.what===key&&this.ids[c.ids[0]].q.length>before){
   const item=this.ids[c.ids[0]].q.at(-1)
   assert(!receipt,'A duplicate epoch purchase was accepted')
   assert.equal(item.k,key);assert.deepEqual(item.paid,price(q,key))
   assert.equal(item.left,spec(q,key).time*T)
   assert.deepEqual(q.stock,stock.map((v,r)=>v-(item.paid[r]||0)))
   assert.equal(q.era,era,'Paid queue must not grant the epoch immediately')
   const workers=this.owned.filter(o=>o.i===i&&o.k==='worker'&&o.hp>0).length
   assert(workers>=advancementCrew(w,q,q.mind,era),'Paid advancement before the attainable mature worker target')
   receipt={tick:this.tick,era,left:item.left,workers}
  }
  return result
 }
 try{run(()=>receipt)}finally{delete w.command}
 return receipt
}
// The old fixed thresholds remain exactly when attainable. Authored
// context is explicitly excluded by local scope even in this earlier
// development tree without the later scenario-editor integration.
{
 const {w,p}=setup(0,18)
 for(const [keen,limit,first,second] of [[false,50,18,18],[true,50,17,20],[false,100,20,34],[true,100,17,30],[false,200,20,34]]){
  const m={keen,limit};assert.equal(advancementCrew(w,p,m,0),first);assert.equal(advancementCrew(w,p,m,1),second)
 }
 for(const flags of [{code:'ABCD'},{scenario:{name:'Authored'}},{city:true},{conquest:true},{regicide:true},{mode:1},{victory:'hill'}]){
  const fixed={...w,room:{...w.room,...flags}}
  assert.equal(advancementCrew(fixed,p,{keen:false,limit:50},0),20)
  assert.equal(advancementCrew(fixed,p,{keen:false,limit:50},1),34)
 }
 assert.equal(advancementCrew(w,{...p,bot:false},{keen:false,limit:50},0),20)
}
// Ordinary target 50: at 17 actual workers the original paid threshold
// has not been met. Let actual paid training provide the eighteenth,
// then an ordinary paid epoch queue and completion must happen.
{
 const {w,p}=setup(0,17)
 w.ai(p)
 assert(!p.hq.q.some(q=>q.k==='ind'),'Advancement before mature target')
 const receipt=paidEpoch(w,p,'ind',test=>stepTo(w,()=>test(),800))
 assert.equal(receipt.workers,18);assert.equal(p.era,0)
 stepTo(w,()=>p.era===1,400)
 assert(w.tick-receipt.tick>=receipt.left-1,'Epoch completed before normal paid queue time')
}
// Modern progression keeps the existing completed production-site
// condition; a prepared town without it cannot queue before it exists.
{
 const {w,p}=setup(1,18,false)
 w.ai(p)
 assert(!p.sites.mill&&!(p.sites.camp>1))
 assert(!p.hq.q.some(q=>q.k==='avi'))
 const {w:ready,p:owner}=setup(1,18,true)
 const receipt=paidEpoch(ready,owner,'avi',test=>stepTo(ready,()=>test(),300))
 assert.equal(receipt.workers,18);assert.equal(owner.era,1)
 // Snapshot the ordinary paid advancement queue, then replay normal
 // worker recruitment on the other seat; no grant or new state required.
 const copied=clone(ready),saved=decode(encode(ready)),at=ready.tick,end=at+300,tl=new Timeline(1,100)
 const cmd={kind:'train',what:'worker',ids:[ready.players[1].hq.id],x:0,y:0,target:0}
 tl.add({seat:1,seq:1,stamp:1+at*100,nonce:'ordinary-worker'},cmd)
 const digest=game=>({tick:game.tick,p:game.players.map(q=>[q.era,q.stock,q.used,q.pending,q.tech.ind,q.tech.avi,q.hq.q]),workers:game.owned.filter(o=>o.k==='worker').map(o=>[o.id,o.i,o.x,o.y,o.job,o.source,o.target,o.busy,o.cargo])})
 assert.deepEqual(digest(ready),digest(copied));assert.deepEqual(digest(ready),digest(saved))
 for(const game of [ready,copied,saved]){
  tl.rewind(at);while(game.tick<end){for(const q of tl.due(game.tick))game.command(q.seat,q.c);game.step()}
  assert.equal(game.players[0].era,2)
 }
 assert.deepEqual(digest(ready),digest(copied));assert.deepEqual(digest(ready),digest(saved))
}
console.log('Pass: actual 17→18 ordinary paid recruitment then paid era progression, exact original receipt/time, completed prerequisite, 50/100+ and authored/legacy gates, save/clone/Timeline replay')
