import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price} from '../engine/roster.mjs'
import {arena,paidPort,decision,boats,graph,wait} from './civilian_early_fishing_fixture.mjs'

function same(a,b,why){assert(isDeepStrictEqual(graph(a),graph(b)),why)}
function probe(w,port,expected){
 const before=graph(w),stock=w.players[0].stock.slice(),state=w.random.state,ids=Object.keys(w.ids),owned=w.owned.length
 const pop=[w.players[0].used,w.players[0].pending,w.players[0].cap]
 assert.equal(w.spawn(port,'fishing',true),expected)
 assert.equal(w.spawn(port,'fishing',true,true),null,'opening remains worker-only')
 assert.equal(w.spawn(port,'cargo',true),null,'other civilian non-worker probe unchanged')
 assert(isDeepStrictEqual(graph(w),before),'probe cannot mutate full graph')
 assert.deepEqual(w.players[0].stock,stock);assert.equal(w.random.state,state);assert.deepEqual(Object.keys(w.ids),ids);assert.equal(w.owned.length,owned)
 assert.deepEqual([w.players[0].used,w.players[0].pending,w.players[0].cap],pop)
}
for(const n of [2,4,12]){
 const w=arena(n),port=paidPort(w),p=w.players[0],cost=price(p,'fishing'),spent=p.record.spent
 assert(w.islands&&w.owned.filter(a=>a.i===0&&a.k==='worker').length===8&&p.stock[0]===0)
 assert.equal(w.owned.filter(a=>a.i===0&&a.k==='port').length,1)
 probe(w,port,true)
 const starting=p.stock.slice(),pending=p.pending
 decision(w)
 assert.equal(port.q.length,1);assert.equal(port.q[0].k,'fishing');assert.deepEqual(port.q[0].paid,cost)
 assert.equal(p.pending,pending+1);assert.deepEqual(p.stock,starting.map((v,r)=>v-(cost[r]||0)))
 assert.equal(p.record.spent-spent,cost.reduce((a,b)=>a+b,0));assert(!boats(w).length,'not a free instant boat')
 decision(w);assert.equal(port.q.length,1,'already paid ordinary pending boat is not duplicated')
 const saved=decode(encode(w)),copied=clone(w)
 same(w,saved,'paid receipt save');same(w,copied,'paid receipt clone')
 const games=[w,saved,copied]
 for(let i=0;i<1000&&!boats(w).length;i++)for(const g of games)g.step()
 assert.equal(boats(w).length,1);assert.equal(boats(w)[0].job,'idle');assert(!port.q.length)
 assert.equal(p.stock[0],0,'idle newly launched boat has earned nothing')
 same(w,saved,'ordinary paid production save replay');same(w,copied,'ordinary paid production clone replay')
 for(const g of games)decision(g)
 assert.equal(boats(w)[0].job,'fish');assert.equal(port.q.length,1);assert.deepEqual(port.q[0].paid,cost)
 assert.equal(p.record.spent-spent,2*cost.reduce((a,b)=>a+b,0))
 for(let i=0;i<1000&&boats(w).length<2;i++)for(const g of games)g.step()
 assert.equal(boats(w).length,2);assert.equal(boats(w)[1].job,'idle')
 for(const g of games)decision(g)
 assert(boats(w).every(v=>v.job==='fish'));assert.equal(port.q.length,0,'live plus pending cap two')
 const food=p.stock[0],wood=p.stock[1]
 for(let i=0;i<100;i++)for(const g of games)g.step()
 assert.equal(p.stock[0]-food,40,'two ordinary fishing boats earn real Food')
 assert.equal(wood,starting[1]-2*cost[1]);assert.equal(p.stock[1],wood)
 same(w,saved,'actual fishing income save replay');same(w,copied,'actual fishing income clone replay')
 // Explicit Stop on existing boat must not simply be overruled on the
 // early fallback; a real movement and queued continuation are protected.
 const [a,b]=boats(w);w.command(0,{kind:'stop',ids:[a.id]})
 assert(a.job==='idle'&&a.braced)
 const spot={x:b.x,y:b.y}
 for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  const x=b.x+dx,y=b.y+dy,j=Math.floor(x)+Math.floor(y)*w.n
  if(!w.land[j]&&Math.hypot(dx,dy)>=2){spot.x=x;spot.y=y}
 }
 w.command(0,{kind:'go',what:'line',ids:[b.id],x:spot.x*100,y:spot.y*100})
 w.command(0,{kind:'go',what:'line',ids:[b.id],x:b.x*100,y:b.y*100,queue:true})
 assert(b.job==='move'&&b.route.length)
 p.stock[0]=0
 const queue=b.route.slice()
 decision(w)
 assert(a.job==='idle'&&a.braced);assert.equal(b.job,'move');assert.deepEqual(b.route,queue);assert(!port.q.length)
 console.log('Pass:',n,'generated island seats, actual legal paid port, pure fishing probe, two real paid boats and 40 Food/100 ticks, exact reserve/pop/Stop/queue/save/clone')
}
// Actual scheduled World AI pulse on the same generated islands. This
// runs the full city decision (not a supplied freight/worker snapshot).
for(const n of [2,4,12]){
 const w=arena(n),port=paidPort(w),p=w.players[0],start=w.tick
 const pulse=()=>{p.bot=true;do{w.step()}while((w.tick+19*7)%20!==0);p.bot=false}
 pulse()
 const first=w.tick
 assert(first-start<=20);assert.equal(port.q.length,1);assert.equal(port.q[0].k,'fishing')
 assert.deepEqual(port.q[0].paid,price(p,'fishing'))
 wait(w,()=>boats(w).length===1)
 assert.equal(boats(w)[0].job,'idle')
 pulse()
 assert.equal(boats(w)[0].job,'fish');assert.equal(port.q[0].k,'fishing')
 const food=p.stock[0]
 for(let i=0;i<100;i++)w.step()
 assert(p.stock[0]-food>=20,'real scheduled boat earns ordinary Food')
 console.log('Pass:',n,'generated island seats, actual scheduled city AI pulse',first,'paid fishing boat and next ordinary Fish order')
}
// Use one genuine constructed port as the starting fixture for protected
// scopes. Each clone has its own arrays and live ordinary producer.
{
 const original=arena(),originalPort=paidPort(original)
 for(const mode of ['human','god','raw','off','watch','remote','scenario','fixed','victory','land','ample','reserve','elective-reserve','cap','limit','dead-port','unfinished','rally','obstructed']){
  const w=clone(original),port=w.ids[originalPort.id],p=w.players[0]
  if(mode==='god')p.god=true
  if(mode==='raw')delete w.room.localPlaytestRulesVersion
  if(mode==='off')delete w.room.civilianPlanner
  if(mode==='watch')w.room.watch=true
  if(mode==='remote')w.room.code='LEGACY'
  if(mode==='scenario')w.room.scenario={version:1}
  if(mode==='fixed')w.room.mode=1
  if(mode==='victory')w.room.victory='hill'
  if(mode==='land')w.islands=false
  if(mode==='ample')p.stock[0]=500
  if(mode==='reserve')p.stock[1]=price(p,'fishing')[1]+99
  if(mode==='elective-reserve')p.stock[1]=price(p,'fishing')[1]+79
  if(mode==='cap'){
   while(p.used+p.pending<p.cap){assert(w.spawn(p.hq,'worker'));w.recount()}
   assert.equal(p.used+p.pending,p.cap)
  }
  if(mode==='limit'){
   // Actual fifty-seat bot limit with spare legal housing capacity;
   // staged completed homes and ordinary generated exits are recounted.
   let homes=0
   for(let r=9;r<28&&homes<5;r++)for(let i=0;i<20&&homes<5;i++){
    const a=w.snap('home',p.hq.x+Math.cos(i*Math.PI/10)*r,p.hq.y+Math.sin(i*Math.PI/10)*r)
    if(w.site('home',a,p.id)){w.add(p.id,'home',a.x,a.y);homes++}
   }
   w.recount();assert(homes===5&&p.cap>50)
   while(p.used+p.pending<50){assert(w.spawn(p.hq,'worker'));w.recount()}
   assert.equal(p.used+p.pending,50)
  }
  if(mode==='dead-port')port.hp=0
  if(mode==='unfinished')port.build=40
  if(mode==='rally')port.rally={x:port.x+2,y:port.y+2}
  if(mode==='obstructed'){
   // Prepared obstruction of all launch cells around the actually built
   // port. The ordinary spawn path checks depth and water clearance.
   const cx=Math.floor(port.x),cy=Math.floor(port.y)
   for(let y=cy-22;y<=cy+22;y++)for(let x=cx-22;x<=cx+22;x++)if(x>=0&&y>=0&&x<w.n&&y<w.n){w.land[x+y*w.n]=1;w.terrain[x+y*w.n]=1}
   w.layoutChanged();probe(w,port,null)
  }
  const before=graph(w),stock=p.stock.slice(),spent=p.record.spent,pending=p.pending
  decision(w,x=>{if(mode==='elective-reserve')x.m.hold=null},mode!=='human')
  assert(!port.q.length,mode);assert.deepEqual(p.stock,stock,mode);assert.equal(p.record.spent,spent,mode);assert.equal(p.pending,pending,mode)
  assert(isDeepStrictEqual(graph(w),before),mode+' full graph')
 }
}
console.log('Pass: no human/raw/default/Watch/online/authored/fixed/mainland behavior, ample food, real reserve/cap/limit, dead/unfinished/rallied or obstructed producer; legal and blocked pure probe graphs')
