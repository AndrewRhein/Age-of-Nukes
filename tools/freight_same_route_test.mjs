// Paid civilian freight same assignment is idempotent, not cancellation.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World,N,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {plate,paved,linked,freightReport,sameTradeAssignment} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const order=(w,a,kind,what='',target=null,extra={})=>w.command(a.i,{kind,what,ids:[a.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false,...extra})
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=6500)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'Timeout '+w.tick)}
const empty={truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0}
const metric=w=>w.results.rows[0].freightDelivered
const receipt=(k,load)=>({...empty,...(k==='trade'?{truckTrips:1,truckSteel:load}:{shipTrips:1,shipSteel:load})})
const graph=w=>deserialize(encode(w))
function fixture(k,seats=2,phase='back',opt=false,Engine=World,Recorder=Results,Price=price){
 const land=k==='trade',w=new Engine({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,mode:0,peace:true,era:2,reveal:2,victory:'conquest',...(opt?{localPlaytestRulesVersion:1,civilianPlanner:1}:{})},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(land?1:0);w.terrain.fill(land?1:-9);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const site=land?'market':'port',a=w.add(0,site,78,87),b=w.add(0,site,114,87),c=w.add(0,site,98,126)
 if(land){for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87);for(let y=89;y<=123;y+=2)w.add(0,'road',97,y)}
 const worker=land?w.add(0,'worker',93.5,91.5):null
 w.recount();w.results=new Recorder(w)
 const p=w.players[0],stock0=p.stock.slice(),cost=Price(p,k)
 order(w,a,'go','',b);order(w,a,'train',k)
 assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,stock0.map((n,i)=>n-(cost[i]||0)))
 run(w,()=>w.owned.some(o=>o.k===k&&o.i===0))
 const u=w.owned.find(o=>o.k===k&&o.i===0),stock=p.stock[2]
 if(phase==='home'&&u.trade?.phase!=='home'){
  order(w,u,'stop');order(w,u,'go','',{x:86.5,y:land?94.5:96.5});run(w,()=>Math.hypot(u.x-86.5,u.y-(land?94.5:96.5))<1)
  order(w,u,'go','',b)
 }
 run(w,()=>u.trade?.phase===phase&&(phase!=='back'||u.trade.load>0))
 assert.equal(p.stock[2],stock);assert.deepEqual(metric(w),empty)
 return {w,p,a,b,c,u,worker,stock,load:u.trade.load,value:u.trade.value}
}
function noOp(w,u,b){
 assert(sameTradeAssignment(w,u,b))
 const state=graph(w),info=freightReport(u,u.i),phase=u.trade.phase,load=u.trade.load
 for(let i=0;i<3;i++)order(w,u,'go','line',b)
 assert.deepEqual(graph(w),state,'Same plain route repeat must preserve entire authoritative game graph')
 assert.deepEqual(freightReport(u,u.i),info);assert.equal(u.trade.phase,phase);assert.equal(u.trade.load,load)
}
function deliver(w,u,stock,value,k){
 run(w,()=>w.players[0].stock[2]>stock)
 assert.equal(w.players[0].stock[2],stock+value);assert.deepEqual(metric(w),receipt(k,value))
 order(w,u,'stop');for(let i=0;i<5;i++)step(w)
 assert.equal(w.players[0].stock[2],stock+value);assert.deepEqual(metric(w),receipt(k,value));assert.equal(u.trade,null)
}
for(const k of ['trade','cargo'])for(const seats of [2,4,12])for(const phase of ['home','out','back']){
 const {w,u,b,stock,value}=fixture(k,seats,phase),copy=clone(w),saved=decode(encode(w))
 noOp(w,u,b);noOp(saved,saved.ids[u.id],saved.ids[b.id])
 assert.deepEqual(graph(w),graph(copy));assert.deepEqual(graph(w),graph(saved))
 for(const q of [w,copy,saved])deliver(q,q.ids[u.id],stock,value,k)
 assert.deepEqual(graph(w),graph(copy));assert.deepEqual(graph(w),graph(saved))
 console.log('Pass: '+seats+' seats '+k+' '+phase+' exact same-partner repeat keeps full graph/load/path and one actual receipt; clone/save/control equal')
}
{
 const {w,p,a,b,u,worker,stock,load}=fixture('trade')
 run(w,()=>u.x>=94&&u.x<98&&paved(w,cell(u.x,u.y)))
 const j=plate(cell(u.x,u.y)),section=w.ids[w.fields[j]]
 order(w,section,'delete');for(let i=0;i<100;i++)step(w)
 assert(!linked(w,a,b)&&u.retryAt>w.tick&&u.trade.load===load&&u.trade.phase==='back')
 noOp(w,u,b);for(let i=0;i<100;i++)step(w)
 assert(p.stock[2]===stock&&u.trade.load===load&&u.retryAt>w.tick&&!u.trade.join)
 const cost=price(p,'road'),before=p.stock.slice(),x=j%N,y=j/N|0
 w.command(0,{kind:'build',what:'road',ids:[worker.id],target:cell(x,y),x:(x+.5)*100,y:(y+.5)*100,queue:false})
 assert.deepEqual(p.stock,before.map((n,i)=>n-(cost[i]||0)))
 deliver(w,u,stock-cost[2],load,'trade')
 assert(linked(w,a,b))
 console.log('Pass: blocked loaded truck same partner preserves existing retry/load/phase, actual paid occupied-road repair exactly one return')
}
{
 const {w,p,a,b,u,stock,load}=fixture('cargo')
 for(let y=0;y<N;y++){const j=94+y*N;w.land[j]=1;w.terrain[j]=1}
 w.layoutChanged();for(let i=0;i<500;i++)step(w)
 assert(u.trade.phase==='back'&&u.trade.load===load&&u.retryAt>w.tick&&p.stock[2]===stock)
 noOp(w,u,b);for(let i=0;i<100;i++)step(w);assert(u.trade.load===load&&p.stock[2]===stock)
 for(let y=0;y<N;y++){const j=94+y*N;w.land[j]=0;w.terrain[j]=-9}
 w.layoutChanged();deliver(w,u,stock,load,'cargo')
 console.log('Pass: actual blocked vessel in controlled water geometry retains loaded return on same partner, clearing obstruction delivers exactly once')
}
{
 const {w,p,u,b,stock}=fixture('trade')
 order(w,u,'stop');order(w,u,'go','',{x:86.5,y:94.5});run(w,()=>Math.hypot(u.x-86.5,u.y-94.5)<1)
 order(w,u,'go','',b);run(w,()=>u.trade?.phase==='home'&&u.trade.join&&!paved(w,cell(u.x,u.y)))
 noOp(w,u,b);run(w,()=>u.trade?.load>0);deliver(w,u,stock,u.trade.value,'trade')
 console.log('Pass: explicit manual homeward offroad join keeps exact join/path on repeated same assignment')
}
for(const k of ['trade','cargo']){
 for(const type of ['different','stop','move','queue','attack','follow','partner-transfer','partner-incomplete','home-invalid','recall']){
  const {w,p,a,b,c,u,stock,load}=fixture(k,2,'back',type==='recall')
  let target=b,extra={},kind='go',what='line'
  switch(type){
   case 'different':target=c;break
   case 'stop':kind='stop';target=null;break
   case 'move':target={x:90,y:94};break
   case 'queue':extra.queue=true;break
   case 'attack':extra.attack=true;break
   case 'follow':what='line follow';break
   case 'partner-transfer':b.i=1;w.recount();w.layoutChanged();break
   case 'partner-incomplete':b.build=100;w.recount();w.layoutChanged();break
   case 'home-invalid':a.hp=0;break
   case 'recall':order(w,a,'delete');step(w);assert.equal(u.trade?.phase,'recall');assert.equal(u.trade.load,load);break
  }
  const before=graph(w)
  order(w,u,kind,what,target,extra)
  assert.notDeepEqual(graph(w),before,'Intentional '+type+' must not be suppressed')
  if(type==='different'){assert.equal(u.trade.partner.id,c.id);assert.equal(u.trade.load,0)}
  else if(type==='partner-transfer'){assert.equal(u.trade.partner.i,1);assert.equal(u.trade.load,0)}
  else assert(!u.trade||u.trade.load===0,type+' old explicit cancellation behavior')
  assert.equal(p.stock[2],stock);assert.deepEqual(metric(w),empty)
 }
 console.log('Pass: '+k+' distinct target, explicit Move/Stop, Shift, Attack, Follow, changed owner/incomplete/missing home and real recall unchanged')
}
if(process.env.AON_FREIGHT_BASELINE){
 const url=pathToFileURL(resolve(process.env.AON_FREIGHT_BASELINE)+'/').href
 const old={...(await import(url+'sim.mjs')),...(await import(url+'results.mjs')),...(await import(url+'roster.mjs')),...(await import(url+'save.mjs'))}
 for(const k of ['trade','cargo']){
  const {w,u,b,stock,value}=fixture(k,2,'back',false,old.World,old.Results,old.price)
  const a=decode(old.encode(w)),control=decode(old.encode(w))
  noOp(a,a.ids[u.id],a.ids[b.id]);assert.deepEqual(graph(a),graph(control))
  deliver(a,a.ids[u.id],stock,value,k);deliver(control,control.ids[u.id],stock,value,k);assert.deepEqual(graph(a),graph(control))
  console.log('Pass: exact prior saved loaded '+k+' repeated same route preserves old record and one receipt')
 }
}
