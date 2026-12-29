import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {depotDemand} from '../engine/civilian_depots.mjs'
import {access} from '../engine/economy.mjs'
import {lot,raise} from '../engine/city.mjs'
import {capacity,workTicks} from '../engine/gathering.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const room={players:[{civ:0,bot:true,name:'Civilian bot'},{civ:2,bot:false,name:'Other'}],map:0,size:0,seed:194,mode:0,era:1,resources:2,peace:true,victory:'conquest'}
function arena(){
 const w=new World(room,true),p=w.players[0],h=p.hq
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players){q.stock.fill(5000);w.footprint(q.hq,j=>w.block[j]=q.hq.id)}
 const a=w.node(Math.floor(h.x+16),Math.floor(h.y+3),2)
 const other=w.node(Math.floor(h.x+21),Math.floor(h.y+19),2)
 const crew=Array.from({length:3},(_,i)=>w.add(0,'worker',a.x-1.5,a.y+i*.6))
 const builder=w.add(0,'worker',a.x+5,a.y+5)
 w.layoutChanged();w.recount()
 for(const u of crew){w.order(u,a.x,a.y,a);assert.equal(u.source,a.id)}
 const s={sites:[h],workers:[...crew,builder],hands:[builder],hired:new Set(),count:{},city:1}
 const m={sources:[[],[],[]],guns:[],wellLot:null}
 return {w,p,h,a,other,crew,builder,s,m}
}
const stepTo=(w,test,max=1000)=>{let n=0;while(!test()&&n++<max)w.step();assert(test(),'Condition did not occur within '+max+' ticks')}
{
 const {w,p,h,a,other,crew,builder,s,m}=arena()
 const demand=depotDemand(w,p,s,2,()=>true)
 assert.deepEqual(demand.anchors.map(v=>v.a.id),[a.id],'Dense unassigned patch cannot beat actual crew')
 assert.equal(demand.benefit(w.snap('mine',other.x+3,other.y)),0)
 const spot=lot(w,p,m,s,'mine',a,1.5,6,{ok:v=>demand.benefit(v)>=9,rank:v=>-demand.benefit(v)})
 assert(spot&&w.site('mine',spot,p.id)&&crew.every(u=>access(w,u,spot)))
 const balance=p.stock.slice()
 assert(raise(w,p,m,s,'mine',spot))
 const depot=w.owned.at(-1)
 assert.equal(depot.k,'mine');assert.deepEqual(depot.planPaid,price(p,'mine'))
 assert.deepEqual(p.stock,balance.map((v,i)=>v-(depot.planPaid[i]||0)))
 // Leave the already ordered noncheating civilian jobs alone during
 // this controlled test. Real construction, extraction, travel and
 // cargo credit proceed through the ordinary simulation methods.
 p.bot=false
 stepTo(w,()=>!depot.build,500)
 for(const u of crew)u.busy=workTicks(p,2)-10
 const initial=p.delivered?.[2]||0,stock=a.stock
 stepTo(w,()=>crew.some(u=>u.job==='return'&&u.target===depot.id),150)
 assert(a.stock<stock,'No actual raw extraction')
 stepTo(w,()=>(p.delivered?.[2]||0)>initial,300)
 assert(p.delivered[2]-initial>=capacity(p))
 assert(!builder.cargo)
}
{
 const {w,p,a,crew,s}=arena()
 a.stock=capacity(p)/4
 assert.equal(depotDemand(w,p,s,2,()=>true).anchors.length,0,'Depleted patch must not attract expansion')
 a.stock=500
 assert.equal(depotDemand(w,p,s,2,()=>false).anchors.length,0,'Excluded ground must not attract expansion')
 crew[0].route.push({x:1,y:1});crew[1].defending=true
 assert(depotDemand(w,p,s,2,()=>true).benefit({x:a.x+3,y:a.y,size:2})===0,'One eligible worker cannot justify elective depot')
}
// Actual ordinary Watch world, including active city planning, preserves
// a common save/clone timeline. No new persisted state is introduced.
const digest=w=>({tick:w.tick,p:w.players.map(p=>[p.stock,p.delivered,p.used,p.cap]),u:w.owned.filter(u=>u.k==='worker'||['mine','lumber'].includes(u.k)).map(u=>[u.id,u.i,u.k,u.x,u.y,u.job,u.source,u.cargo,u.busy,u.target,u.build,u.plan])})
{
 const w=new World({...room,watch:true,players:room.players.map(p=>({...p,bot:true}))})
 for(let t=0;t<1200;t++)w.step()
 const saved=decode(encode(w)),copied=clone(w),history=new Timeline(1,100)
 assert.deepEqual(digest(w),digest(saved));assert.deepEqual(digest(w),digest(copied))
 const command={kind:'train',what:'worker',ids:[w.players[1].hq.id],x:0,y:0,target:0}
 history.add({seat:1,seq:1,stamp:1+w.tick*100,nonce:'normal-paid-worker'},command)
 const until=w.tick+50
 const play=game=>{while(game.tick<until){for(const o of history.due(game.tick))game.command(o.seat,o.c);game.step()}}
 for(const game of [w,saved,copied]){history.rewind(1200);play(game)}
 assert.deepEqual(digest(w),digest(saved));assert.deepEqual(digest(w),digest(copied))
}
console.log('Pass: civilian paid depot serves actual reachable live crew, no speculative/depleted/queued/defending demand, genuine unload, deterministic World save/clone/Timeline replay')
