import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Ordinary local opt-in civilian freight only. The actual bot freight pulse
// must use the existing infrastructure command/receipts and wait for real
// completed road/bridge connectivity. No military or offensive orders.
import assert from 'node:assert/strict'
import {World,cell,T} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {freight,freightRoadway,roadway,mixedFreightAllowed} from '../engine/city.mjs'
import {unifiedRoads,infrastructureQuote} from '../engine/infrastructure.mjs'
import {linked,paved} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const positions={2:[[182,124],[240,124]],4:[[182,118],[240,118]],12:[[168,164],[230,168]]}
const seats=n=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:3,color:i,team:0,bot:i===0}))
const room=(n,size=5,map=12,seed=246)=>({players:seats(n),map,size,seed,peace:true,resources:3,mode:0,era:2,pop:2000,localPlaytestRulesVersion:1,unifiedRoads:true,civilianPlanner:1})
const countSites=w=>w.owned.filter(o=>o.i===0&&o.roadCorridor&&o.hp>0).length
const stock=p=>p.stock.slice(),delta=(a,b)=>a.map((v,r)=>v-b[r])
function market(w,x,y){const s=w.snap('market',x,y);assert(w.site('market',s,0),'Actual legal market lot '+x+','+y);return w.add(0,'market',s.x,s.y)}
function addCrew(w,at,count){
 const crew=[],seen=new Set()
 for(let dy=-10;dy<=10&&crew.length<count;dy++)for(let dx=-10;dx<=10&&crew.length<count;dx++){
  const x=Math.floor(at.x)+dx+.5,y=Math.floor(at.y)+dy+.5,j=cell(x,y)
  if(x<2||y<2||x>w.n-2||y>w.n-2||seen.has(j)||w.block[j]||!w.land[j]||!w.walkable({k:'worker',i:0},j))continue
  seen.add(j);crew.push(w.add(0,'worker',x,y))
 }
 assert.equal(crew.length,count,'Actual legal civilian crew placement');return crew
}
function state(w,crew){const own=w.owned.filter(o=>o.i===0&&o.hp>0),workers=own.filter(o=>o.k==='worker');return {own,workers,sites:own.filter(o=>o.b),hands:crew,hired:new Set(),age:6,count:{trade:own.filter(o=>o.k==='trade').length}}}
function mind(w,a,b,discover=false){const m={towns:[{x:a.x,y:a.y}],threats:[],hold:[150,100,100,0,100],trade:{...discover?{}:{a:a.id},b:b.id},keen:false};w.players[0].mind=m;return m}
function pulse(w,m,s){
 const orders=[],original=w.command
 w.command=function(i,c){orders.push({i,c:structuredClone(c)});return original.call(this,i,c)}
 try{freight(w,w.players[0],m,s)}finally{delete w.command}
 return orders
}
function natural(count){
 const w=new World(room(count),true),p=w.players[0];p.stock.fill(50000)
 const [A,B]=positions[count],a=market(w,...A),b=market(w,...B),crew=addCrew(w,a,28)
 w.recount();assert(w.n===448&&unifiedRoads(w.room)&&mixedFreightAllowed(w,p));assert(!roadway(w,p,a,b)&&!linked(w,a,b),'Natural actual river has no dry connection')
 const q=infrastructureQuote(w,0,cell(a.x,a.y),cell(b.x,b.y),w.n);assert(q.valid&&q.bridgeCount&&q.roadCount)
 return {w,p,a,b,crew,q}
}
for(const count of [2,4,12]){
 const {w,p,a,b,crew,q}=natural(count),m=mind(w,a,b,true),s=state(w,crew),before=stock(p),spent=p.record.spent
 assert.deepEqual(freightRoadway(w,p,a,b).quote,q)
 const orders=pulse(w,m,s);assert.equal(m.trade.a,a.id,'Actual bot rediscovered its existing opposite-bank market')
 assert.equal(orders.length,1,JSON.stringify(orders));assert.equal(orders[0].c.kind,'buildInfrastructure');assert.equal(orders[0].c.what,'road');assert.equal(orders[0].c.queue,false)
 assert.deepEqual(delta(before,p.stock),q.cost);assert.equal(p.record.spent-spent,q.cost.reduce((a,b)=>a+b,0));assert.equal(s.hired.size,orders[0].c.ids.length)
 const sites=w.owned.filter(o=>o.i===0&&o.roadCorridor);assert.equal(sites.length,q.segments.length);assert.equal(sites.filter(o=>o.k==='bridge').length,q.bridgeCount)
 for(const [j,k] of q.segments){const o=w.ids[w.fields[j]];assert.equal(o.k,k);assert.equal(o.build,spec(p,k).time*T);assert.deepEqual(o.planPaid,k==='road'?types.road.cost:price(p,k))}
 assert(!linked(w,a,b),'Reserved corridor cannot carry freight')
 const fingerprint=x=>({room:x.room.localPlaytestRulesVersion,trade:x.players[0].mind.trade,stock:x.players[0].stock,sites:sites.map(o=>{const t=x.ids[o.id];return [t.id,t.k,t.build,t.plan,t.planPaid,t.roadCorridor]}),crew:orders[0].c.ids.map(id=>{const u=x.ids[id];return [u.job,u.target,u.follow,u.route]})})
 for(const copy of [clone(w),decode(encode(w))])assert.deepEqual(fingerprint(copy),fingerprint(w),'Exact current paid plans and bot trade state survive save/clone')
 w.tick=m.trade.wait;const noMore=pulse(w,m,state(w,crew));assert.deepEqual(noMore,[]);assert.equal(countSites(w),sites.length);assert(!linked(w,a,b));assert(!a.q.length,'No truck production on incomplete corridor')
 const refund=sites.find(o=>o.k==='bridge'&&o.plan);assert(refund,'Unstarted bridge receipt');const paid=refund.planPaid.slice(),prior=stock(p)
 w.command(0,{kind:'delete',what:'',ids:[refund.id],x:0,y:0,target:0});assert.deepEqual(delta(p.stock,prior),paid);assert.equal(countSites(w),sites.length-1)
 console.log(`Natural ${count} seats: actual bot discovered and paid ${q.roadCount} roads + ${q.bridgeCount} bridges, one corridor command, exact receipt/clone/refund`)
}
// Each single option, old raw flag, human, and Watch remain unchanged.
{
 const {w,p,a,b,crew}=natural(2),original={...w.room};const originalBot=p.bot
 for(const flags of [{civilianPlanner:0},{unifiedRoads:false},{localPlaytestRulesVersion:undefined},{watch:true}]){
  w.room={...original,...flags};assert(!mixedFreightAllowed(w,p));assert.equal(freightRoadway(w,p,a,b),null);const m=mind(w,a,b),before=stock(p);assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert.equal(countSites(w),0)
 }
 // Shared roads authorize ordinary human-paid corridors, not this local-only
 // bot freight fallback. Raw local flags must not broaden that scope.
 for(const [version,raw] of [[2,{}],[2,{civilianPlanner:1}],[2,{localPlaytestRulesVersion:1,unifiedRoads:true,civilianPlanner:1}],[1,{civilianPlanner:1}]]){
  w.room={...original,code:'shared-freight-guard',sharedRulesVersion:version,sharedRules:6,localPlaytestRulesVersion:undefined,unifiedRoads:false,civilianPlanner:undefined,...raw}
  assert(unifiedRoads(w.room),'Canonical shared roads are enabled');assert(!mixedFreightAllowed(w,p),'Shared or raw local flags cannot activate local-only AI fallback')
  assert.equal(freightRoadway(w,p,a,b),null);const m=mind(w,a,b),before=stock(p);assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert.equal(countSites(w),0)
 }
 console.log('Pass: canonical shared v1/v2 roads remain enabled; raw local flags cannot activate local-only bot mixed freight or debit stock')
 w.room=original;p.bot=false;assert(!mixedFreightAllowed(w,p));assert.equal(freightRoadway(w,p,a,b),null);p.bot=originalBot
 p.god=true;assert(!mixedFreightAllowed(w,p));assert.equal(freightRoadway(w,p,a,b),null);p.god=false
}
// If another existing dry partner can be reached, keep the exact old
// trade partner preference rather than buying bridges to a nearer market.
{
 const {w,p,a,b}=natural(2)
 let far=null
 for(const dx of [62,70,78,86])for(const dy of [0,8,-8,16,-16,24,-24]){
  const c=w.snap('market',b.x+dx,b.y+dy)
  if(!far&&Math.hypot(c.x-b.x,c.y-b.y)>Math.hypot(a.x-b.x,a.y-b.y)&&w.site('market',c,0)&&roadway(w,p,c,b))far=c
 }
 assert(far,'Actual farther legal dry market alternative')
 const c=market(w,far.x,far.y),crew=addCrew(w,c,6);w.recount();assert(roadway(w,p,c,b)&&!roadway(w,p,a,b))
 const m=mind(w,a,b,true),orders=pulse(w,m,state(w,crew));assert.equal(m.trade.a,c.id,'An existing dry market must win even when farther than a mixed alternative')
 assert(orders.length&&orders.every(o=>o.c.kind==='build'&&o.c.what==='road'),'Actual existing dry bot command preserved');assert.equal(countSites(w),0)
 console.log('Actual farther dry market preferred over nearer expensive mixed bridge route; unchanged legacy dry commands')
}
// A real local town opposite a completed market can choose a payable new
// market lot after the original dry lot search fails. Roads must wait for
// the ordinary market construction; the planner never creates a free lot.
{
 const w=new World(room(2),true),p=w.players[0];p.stock.fill(50000)
 const b=market(w,240,124);let home=null
 for(const dx of [-12,-18,-24,-8,0])for(const dy of [0,6,-6,12,-12]){const s=w.snap('townCenter',182+dx,124+dy);if(!home&&w.site('townCenter',s,0))home=w.add(0,'townCenter',s.x,s.y)}
 assert(home,'Actual lawful own town');const crew=addCrew(w,home,28);w.recount()
 const m={towns:[{x:home.x,y:home.y}],threats:[],hold:[150,100,100,0,100],trade:{b:b.id},keen:false,sources:[0,1,2].map(r=>w.objs.filter(a=>a.i<0&&a.r===r&&a.hp>0&&Math.hypot(a.x-home.x,a.y-home.y)<70).map(a=>({a}))),guns:[]}
 p.mind=m;const before=stock(p),orders=pulse(w,m,state(w,crew)),a=w.ids[m.trade.a]
 assert(a?.k==='market'&&a.i===0&&a.plan&&a.build>0,'Actual mixed prospective fallback paid a lawful market foundation')
 assert(orders.length===1&&orders[0].c.kind==='build'&&orders[0].c.what==='market');const cost=price(p,'market');assert.deepEqual(delta(before,p.stock),before.map((_,r)=>cost[r]||0));assert.deepEqual(a.planPaid,cost);assert.equal(countSites(w),0)
 w.tick=m.trade.wait;const paid=stock(p);assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,paid);assert.equal(countSites(w),0)
 console.log('Actual prospective mixed-bank lot: legal paid market chosen, no road charge or construction until the market completes')
}
// True quote plus original reserve, and genuinely idle workers only. A
// rejected/deferred attempt must not consume or mutate worker queues.
{
 const {w,p,a,b,crew,q}=natural(2),m=mind(w,a,b),full=stock(p),beforeSites=countSites(w)
 for(const timber of [q.cost[1]-1,q.cost[1]+m.hold[1]-1]){
  p.stock=full.slice();p.stock[1]=timber;w.tick=m.trade.wait||0;const before=stock(p);assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert.equal(countSites(w),beforeSites);assert.equal(m.trade.a,a.id);assert.equal(m.trade.b,b.id)
 }
 p.stock=full.slice();w.tick=m.trade.wait;for(const u of crew)u.route=Array.from({length:20},()=>({x:u.x,y:u.y}));const before=stock(p);const pending=crew.map(u=>structuredClone(u.route));assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert.equal(countSites(w),beforeSites);assert.deepEqual(crew.map(u=>u.route),pending)
 for(const u of crew){u.route=[];u.fieldReplantWait={field:0};}w.tick=m.trade.wait;assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert.equal(countSites(w),beforeSites)
}
// Short controlled river stripe in a real World for completed worker labor
// and actual bot-rallied truck delivery. The natural-map tests above cover
// lawful placement/economics for 2/4/12 seats; no synthetic completion here.
{
 const w=new World(room(2,0,11,45),true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(4);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const player of w.players)w.footprint(player.hq,j=>w.block[j]=player.hq.id)
 for(let y=0;y<w.n;y++)for(let x=84;x<88;x++){const j=x+y*w.n;w.land[j]=0;w.terrain[j]=-4}
 w.layoutChanged();p.stock.fill(50000)
 const a=market(w,80,90),b=market(w,92,90),crew=[w.add(0,'worker',81.5,87.5),w.add(0,'worker',80.5,87.5)]
 // Other genuinely idle workers and housing are away from the actual road.
 addCrew(w,p.hq,26)
 let homes=0;for(let y=Math.floor(p.hq.y)-18;y<p.hq.y+18&&homes<6;y+=4)for(let x=Math.floor(p.hq.x)-18;x<p.hq.x+18&&homes<6;x+=4){const s=w.snap('home',x,y);if(w.site('home',s,0)){w.add(0,'home',s.x,s.y);homes++}}
 assert.equal(homes,6);w.layoutChanged();w.recount();const m=mind(w,a,b),s=state(w,crew),q=infrastructureQuote(w,0,cell(a.x,a.y),cell(b.x,b.y),w.n)
 assert(!roadway(w,p,a,b)&&q.valid&&q.roadCount===2&&q.bridgeCount===2)
 const orders=pulse(w,m,s);assert.equal(orders[0]?.c.kind,'buildInfrastructure');const sites=w.owned.filter(o=>o.i===0&&o.roadCorridor)
 // Isolate ordinary civilian labor between explicit actual bot freight pulses.
 p.bot=false;let checked=false
 for(let i=0;i<5000&&sites.some(o=>o.build);i++){
  w.step();if(sites.some(o=>o.k==='bridge'&&o.build))assert(!linked(w,a,b))
  if(!checked&&sites.some(o=>o.k==='bridge'&&o.build)&&w.tick>=m.trade.wait){
   p.bot=true;const before=stock(p);assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert(!a.q.length);assert.equal(countSites(w),4);p.bot=false;checked=true
  }
 }
 assert(sites.every(o=>!o.build),'Actual paid bridge labor never finished: '+JSON.stringify(sites.map(o=>[o.k,o.build])));assert(checked,'Observe actual unfinished mixed corridor wait');assert(linked(w,a,b))
 for(const u of crew)w.command(0,{kind:'go',what:'line',ids:[u.id],target:0,x:Math.round(u.x*100),y:Math.round((u.y+(u.y<91?-4:4))*100)})
 for(let i=0;i<160&&crew.some(u=>u.job!=='idle');i++)w.step()
 p.bot=true;const dispatch=pulse(w,m,state(w,crew));p.bot=false
 assert(dispatch.some(x=>x.c.kind==='go'&&x.c.ids[0]===a.id&&x.c.target===b.id));assert(dispatch.some(x=>x.c.kind==='train'&&x.c.what==='trade'),'Actual bot only trains truck once linked')
 for(let i=0;i<800&&!w.owned.some(u=>u.i===0&&u.k==='trade');i++)w.step()
 const truck=w.owned.find(u=>u.i===0&&u.k==='trade');assert(truck,'Actual paid truck failed to complete')
 const steel=p.stock[2];for(let i=0;i<2000&&p.stock[2]===steel;i++)w.step()
 assert(p.stock[2]>steel,'Actual truck did not deliver Steel over the completed bot-built mixed corridor')
 console.log('Actual bot-paid 2 roads+2 bridges: existing worker labor completed; unfinished mixed route waited; actual bot rallied/trained truck delivered Steel')
}
// Distinct bridge-only wait case: the map already has its completed dry
// approaches. The actual bot pays for the remaining bridge plates, and the
// existing incomplete-bridge guard must defer without a pending road.
{
 const w=new World(room(2,0,11,45),true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(4);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const player of w.players)w.footprint(player.hq,j=>w.block[j]=player.hq.id)
 for(let y=0;y<w.n;y++)for(let x=84;x<88;x++){const j=x+y*w.n;w.land[j]=0;w.terrain[j]=-4}
 w.layoutChanged();p.stock.fill(50000)
 const a=market(w,80,90),b=market(w,92,90),crew=[w.add(0,'worker',81.5,87.5)];addCrew(w,p.hq,26)
 w.recount();const initial=infrastructureQuote(w,0,cell(a.x,a.y),cell(b.x,b.y),w.n);assert(initial.valid&&initial.roadCount===2&&initial.bridgeCount===2)
 for(const [j,k] of initial.segments)if(k==='road')w.add(0,'road',j%w.n,Math.floor(j/w.n))
 w.layoutChanged();w.recount();const q=infrastructureQuote(w,0,cell(a.x,a.y),cell(b.x,b.y),w.n);assert(q.valid&&q.roadCount===0&&q.bridgeCount===2&&!roadway(w,p,a,b))
 const m=mind(w,a,b),before=stock(p);const orders=pulse(w,m,state(w,crew));assert.equal(orders[0]?.c.kind,'buildInfrastructure');assert.deepEqual(delta(before,p.stock),q.cost)
 assert(w.owned.filter(o=>o.i===0&&o.roadCorridor).every(o=>o.k==='bridge'&&o.build));assert(!w.owned.some(o=>o.i===0&&o.k==='road'&&o.build))
 w.tick=m.trade.wait;const paid=stock(p);assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,paid);assert(!a.q.length&&!linked(w,a,b));assert.equal(countSites(w),2)
 console.log('Actual bridge-only remainder: paid two bridge sections, existing completed road approaches unchanged, pending bridges defer freight without any pending road')
}
// The dry-only helper still returns the exact existing dry plan first in a
// genuine standard world; even both opt-in switches don't alter its path.
{
 const w=new World(room(2,0,0,301),true),p=w.players[0];p.stock.fill(50000)
 let pair=null
 for(let y=20;y<150&&!pair;y+=8)for(let x=20;x<130&&!pair;x+=8){const a=w.snap('market',x,y),b=w.snap('market',x+24,y);if(!w.site('market',a,0)||!w.site('market',b,0))continue;const dry=roadway(w,p,a,b);if(dry){pair=[a,b,dry]}}
 assert(pair,'Actual dry map route fixture');assert.deepEqual(freightRoadway(w,p,pair[0],pair[1]),pair[2]);assert(!freightRoadway(w,p,pair[0],pair[1]).mixed)
}
console.log('Pass: opt-in bot-only paid mixed freight fallback, actual 2/4/12 natural crossings and completed civilian delivery, dry/default/human policy parity, stock/reserve/idle queue/finite-farm safeguards, actual save/clone/refund')

for(const seats of [2,4,12])for(const mask of [6,22,38,63]){
 const {w,p,a,b,crew}=natural(seats);markShared(w.room,mask,true)
 assert(unifiedRoads(w.room));assert(!mixedFreightAllowed(w,p));assert.equal(freightRoadway(w,p,a,b),null)
 const m=mind(w,a,b),before=stock(p),routes=crew.map(u=>structuredClone(u.route));assert.deepEqual(pulse(w,m,state(w,crew)),[]);assert.deepEqual(p.stock,before);assert.equal(countSites(w),0);assert.deepEqual(crew.map(u=>u.route),routes)
 console.log('Shared negative mixed route',seats,mask)
}
