// Opt-in local Standard Solo. Actual civilian mixed road/bridge transaction,
// old command compatibility, deterministic typed quote, bank construction,
// completed freight connectivity and save/clone receipt preservation.
import assert from 'node:assert/strict'
import {World,cell,T} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {unifiedRoads,infrastructureQuote} from '../engine/infrastructure.mjs'
import {lineQuote,bridgeAxis} from '../engine/barriers.mjs'
import {PlacementView} from '../engine/placement.mjs'
import {linked,paved} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const seats=(n,civ=0)=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:(i+civ)%9,color:i,team:0,bot:false}))
const room=(n,size,seed,civ=0)=>({players:seats(n,civ),map:12,size,seed,peace:true,resources:3,handicaps:Array(n).fill(400),mode:0,localPlaytestRulesVersion:1,unifiedRoads:true})
const stock=p=>p.stock.slice(),delta=(before,after)=>before.map((v,r)=>v-after[r])
const command=(w,p,workers,from,to,queue=false)=>w.command(p.id,{kind:'buildInfrastructure',what:'road',ids:workers.map(u=>u.id),target:cell(from.x,from.y),x:to.x*100,y:to.y*100,queue})
const sectionPrice=(p,k)=>k==='road'?types.road.cost:price(p,'bridge')
const sum=(p,segments)=>segments.reduce((out,[,k])=>{sectionPrice(p,k).forEach((v,r)=>out[r]+=v);return out},[0,0,0,0,0])
const quad=(w,x,y)=>[cell(x-.5,y-.5),cell(x+.5,y-.5),cell(x-.5,y+.5),cell(x+.5,y+.5)]
function observed(w,vis=new Uint8Array(w.n*w.n).fill(255),filter=()=>true){
 const resources=w.objs.filter(o=>o.i<0).map(o=>({id:o.id,tile:cell(o.x,o.y),stage:o.hp>0?0:-1}))
 const view=new PlacementView(w,0,resources),units=w.owned.filter(o=>o.i>=0&&o.hp>0&&filter(o)).map(o=>[o.id,o.k,o.i])
 view.update(w,units,vis,[...w.reserves.values()].map(a=>[a.x,a.y,a.stock]));return view
}
function crossing(w){
 const n=w.n,mid=n/2,wet=(x,y)=>quad(w,x,y).some(j=>!w.land[j])
 // Search actual inland river banks, away from coast and middle ford.
 for(let y=9;y<n-9;y+=2){
  if(y<n*.22||y>n*.78||Math.abs(y-mid)<n*.065)continue
  let first=null
  for(let x=9;x<n-9;x+=2){
   if(wet(x,y)){first??=x;continue}
   if(first===null)continue
   const l=first,r=x-2;first=null
   if(r-l<2||l<25||r>n-25)continue
   const from={x:l-4,y},to={x:r+4,y},q=infrastructureQuote(w,0,cell(from.x,from.y),cell(to.x,to.y),n)
   if(q.valid&&q.roadCount>=2&&q.bridgeCount>=2)return {from,to,q}
  }
 }
 throw Error('No actual inland clear crossing on '+n+' seed '+w.room.seed)
}
function fingerprint(w,ids){return {stock:w.players[0].stock,room:w.room.unifiedRoads,sites:ids.map(id=>{const o=w.ids[id];return [id,o.k,o.x,o.y,o.build,o.plan,o.planPaid,o.roadCorridor]}),workers:w.owned.filter(o=>o.k==='worker'&&o.i===0).map(o=>[o.id,o.job,o.target,o.follow,o.route])}}
assert(!unifiedRoads({})&&!unifiedRoads({unifiedRoads:'true'})&&!unifiedRoads({unifiedRoads:true})&&!unifiedRoads({mode:0,unifiedRoads:true}))
assert(!unifiedRoads({mode:0,unifiedRoads:true,localPlaytestRulesVersion:'1'})&&!unifiedRoads({mode:0,unifiedRoads:true,localPlaytestRulesVersion:2}))
assert(unifiedRoads({mode:0,localPlaytestRulesVersion:1,unifiedRoads:true}))
for(const flags of [{code:'old'},{watch:true},{scenario:{version:5}},{authored:true},{city:true},{front:true},{stress:true},{conquest:true},{regicide:true},{deathMatch:true},{mode:1},{mode:4},{mode:'0'}]){
 assert(!unifiedRoads({mode:0,localPlaytestRulesVersion:1,unifiedRoads:true,...flags}), 'Excluded local infrastructure scope: '+JSON.stringify(flags))
}
let openings=0,roads=0,bridges=0,largest=0
for(const seed of [194,731])for(const size of [0,2,5])for(const count of [2,4,12]){
 const w=new World(room(count,size,seed+count,(size+count)%9)),p=w.players[0],n=w.n
 const {from,to,q}=crossing(w),view=observed(w)
 const preview=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:193})
 assert(preview.infrastructure&&preview.valid&&!preview.uncertain,'fully seen actual bridge quote')
 for(const key of ['route','segments','path','roadCount','bridgeCount','cost','valid'])assert.deepEqual(preview[key],q[key],key+' detached quote mismatch')
 assert.deepEqual(q.cost,sum(p,q.segments));assert.equal(q.roadCount+q.bridgeCount,q.segments.length)
 const seen=new Set()
 for(const [j,k] of q.segments){assert(!seen.has(j));seen.add(j);const x=j%n,y=j/n|0;assert.equal(k,quad(w,x,y).every(t=>w.land[t])?'road':'bridge')}
 for(let j=1;j<q.path.length;j++)assert.equal(Math.abs(q.path[j]%n-q.path[j-1]%n)+Math.abs((q.path[j]/n|0)-(q.path[j-1]/n|0)),2,'connected two-tile route')
 const old=stock(p),before=w.owned.length,workers=w.owned.filter(o=>o.i===0&&o.k==='worker').slice(0,2)
 command(w,p,workers,from,to,true)
 const sites=w.owned.slice(before);assert.equal(sites.length,q.segments.length);assert.deepEqual(delta(old,p.stock),q.cost)
 for(let j=0;j<sites.length;j++){
  const o=sites[j],expected=q.segments[j];assert.equal(cell(o.x,o.y),expected[0]);assert.equal(o.k,expected[1]);assert.equal(o.build,spec(p,o.k).time*T);assert(o.plan&&o.roadCorridor);assert.deepEqual(o.planPaid,sectionPrice(p,o.k));if(o.k==='bridge')for(const id of quad(w,o.x,o.y))if(!w.land[id])assert(!w.walkable(workers[0],id),'Unfinished bridge walkable')
 }
 const ids=sites.map(o=>o.id)
 if(size===0||count===12)for(const copy of [clone(w),decode(encode(w))])assert.deepEqual(fingerprint(copy,ids),fingerprint(w,ids),'Save/clone mixed queued sites and receipts unchanged')
 const bridge=sites.find(o=>o.k==='bridge'),paid=bridge.planPaid.slice(),beforeRefund=stock(p)
 w.command(0,{kind:'delete',what:'',ids:[bridge.id],x:0,y:0,target:0})
 assert.deepEqual(delta(p.stock,beforeRefund),beforeRefund.map((_,r)=>paid[r]??0),'Exact bridge-only plan refund')
 openings++;roads+=q.roadCount;bridges+=q.bridgeCount;largest=Math.max(largest,q.segments.length)
}
console.log('Pass:',openings,'actual natural inland crossings across 2/4/12 and Small/Large/Colossal, exact observed/actual typed quote and paid per-plate receipt,',roads,'roads',bridges,'bridges, largest',largest,'sections; save/clone and bridge-only refund')
// Controlled water stripe on an actual World; ordinary construction and
// trade logic remain unchanged. No other unit occupies the corridor.
function arena(flag=true){
 const w=new World({players:seats(2),map:11,size:0,seed:45,peace:true,resources:3,...flag?{mode:0,localPlaytestRulesVersion:1,unifiedRoads:true}:{}})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(4);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 for(let y=0;y<w.n;y++)for(let x=84;x<88;x++){const j=x+y*w.n;w.land[j]=0;w.terrain[j]=-4}
 w.layoutChanged();w.recount();return w
}
const world=arena(),p=world.players[0],n=world.n
const left=world.add(0,'market',80,90),right=world.add(0,'market',92,90)
const worker=world.add(0,'worker',81.5,87.5);world.recount()
// Far-bank drag; reachable bank must build first, never unfinished water.
const from={x:92,y:90},to={x:80,y:90},q=infrastructureQuote(world,0,cell(from.x,from.y),cell(to.x,to.y),n)
assert(q.valid&&q.roadCount===2&&q.bridgeCount===2,'mixed route trims both market endpoints');assert(!linked(world,left,right))
const before=stock(p);command(world,p,[worker],from,to,true)
const path=q.segments.map(([j])=>world.ids[world.fields[j]])
assert.deepEqual(delta(before,p.stock),q.cost);assert(world.ids[worker.target].x<84,'builder began on inaccessible far bank');assert(!linked(world,left,right),'Reserved infrastructure connected freight')
const startTicks=new Map(),endTicks=new Map(),bridgeSites=path.filter(o=>o.k==='bridge')
let saved=null,mirror=null
const status=w=>({stock:w.players[0].stock,sites:path.map(o=>[w.ids[o.id]?.k,w.ids[o.id]?.build,w.ids[o.id]?.plan,w.ids[o.id]?.hp,w.ids[o.id]?.planPaid]),worker:[w.ids[worker.id].x,w.ids[worker.id].y,w.ids[worker.id].job,w.ids[worker.id].target,w.ids[worker.id].follow]})
for(let i=0;i<3600&&path.some(o=>o.build);i++){
 world.step();if(mirror)mirror.step()
 for(const o of bridgeSites){if(!o.plan&&!startTicks.has(o.id))startTicks.set(o.id,world.tick);if(!o.build&&!endTicks.has(o.id))endTicks.set(o.id,world.tick)}
 const cell_=cell(worker.x,worker.y);if(!world.land[cell_])assert(paved(world,cell_),'Worker crossed unfinished water')
 if(bridgeSites.some(o=>o.build))assert(!linked(world,left,right),'Incomplete deck connected freight')
 if(!mirror&&bridgeSites.some(o=>o.build<spec(p,'bridge').time*T&&o.build>0)){saved=decode(encode(world));mirror=clone(saved);assert.deepEqual(status(saved),status(world))}
}
assert(path.every(o=>!o.build),`ordinary reachable-bank construction never completed: ${JSON.stringify(path.map(o=>[o.k,o.x,o.build]))}`)
for(const o of bridgeSites){assert(endTicks.get(o.id)-startTicks.get(o.id)>=spec(p,'bridge').time*T-1,'Existing bridge construction duration shortened');assert.equal(bridgeAxis(world,o,cell(o.x,o.y),n),1,'Existing bridge frame not aligned along crossing')}
assert(linked(world,left,right),'Completed continuous mixed pavement did not connect markets');assert.deepEqual(status(mirror),status(world),'Mid-bridge saved/cloned construction drifted')
// Move the finished builder onto a normal dry shoulder before dispatching
// a truck; civilian congestion must not be mistaken for disconnected route.
const shoulder={x:worker.x,y:worker.y+(worker.y<91?-4:4)}
world.command(0,{kind:'go',what:'line',ids:[worker.id],target:0,x:Math.round(shoulder.x*100),y:Math.round(shoulder.y*100)})
for(let i=0;i<160&&worker.job!=='idle';i++)world.step()
world.command(0,{kind:'go',what:'line',ids:[left.id],target:right.id,x:right.x*100,y:right.y*100})
const truck=world.spawn(left,'trade');assert(truck,'Completed crossing must release actual rallied market truck');world.recount()
const steel=p.stock[2];for(let i=0;i<1400&&p.stock[2]===steel;i++)world.step()
assert(p.stock[2]>steel,'Actual freight never paid over completed bridge crossing: '+JSON.stringify({worker:[worker.x,worker.y,worker.job],truck:[truck.x,truck.y,truck.job,truck.trade]}))
console.log('Pass: far-bank drag starts on reachable near bank, 2 roads+2 bridges actual build ticks',bridgeSites.map(o=>endTicks.get(o.id)-startTicks.get(o.id)).join('/'),', impassable until complete, correct existing frame, market connectivity and actual truck delivery, mid-bridge saved clone exact')
// Invalid/unsupported placements; no accidental seed geometry in these.
const test=arena(),t=test.players[0],u=test.add(0,'worker',81.5,87.5);test.recount()
const F={x:81,y:91},Z={x:91,y:91},start=cell(F.x,F.y),end=cell(Z.x,Z.y)
const valid=infrastructureQuote(test,0,start,end,test.n);assert(valid.valid)
const savedStock=stock(t);t.stock[1]=1
const poor=infrastructureQuote(test,0,start,end,test.n);assert.equal(poor.reason,'supplies');assert(!poor.valid);assert.deepEqual(poor.segments,valid.segments)
const objects=test.owned.length;command(test,t,[u],F,Z);assert.equal(test.owned.length,objects);assert.equal(t.stock[1],1);t.stock=savedStock
const wet=infrastructureQuote(test,0,cell(85,91),cell(87,91),test.n);assert.equal(wet.reason,'bank');assert(!wet.valid)
const turn=arena(),size=turn.n;turn.land.fill(0);turn.block.fill(-1)
for(const [x,y,land] of [[81,91,true],[83,91,false],[85,91,false],[85,93,false],[85,95,true]])for(const j of quad(turn,x,y)){turn.block[j]=0;turn.land[j]=+land}
const unsupported=infrastructureQuote(turn,0,cell(81,91),cell(85,95),size);assert(!unsupported.valid);assert.equal(unsupported.reason,'straight_bridge')
const existing=test.add(0,'road',81,91,true);assert(existing.plan)
const reuse=infrastructureQuote(test,0,start,end,test.n);assert(reuse.valid&&!reuse.route.includes(cell(81,91)));assert.equal(reuse.roadCount,valid.roadCount-1)
const oilCell=cell(85,91);test.oilLand[oilCell]=99
const oil=infrastructureQuote(test,0,start,end,test.n);assert(!oil.route.includes(oilCell),'Oil reservation overwritten');test.oilLand[oilCell]=0
const supply=test.node(83,90,1);const resource=infrastructureQuote(test,0,start,end,test.n)
assert(!resource.segments.some(([j])=>quad(test,j%test.n,j/test.n|0).includes(cell(supply.x,supply.y))),'Actual neutral timber footprint overwritten')
const adversary=test.add(1,'bridge',85,91);test.recount()
const foreign=infrastructureQuote(test,0,start,end,test.n);assert(!foreign.path.includes(cell(adversary.x,adversary.y)),'Foreign bridge treated as own reusable pavement')
// Reuse a straight established crossing rather than reserve parallel
// decks with no currently supported art. Dry road route still matches the
// existing road quote, including an obstacle detour.
const parallel=arena();parallel.add(0,'bridge',85,91);parallel.add(0,'bridge',87,91);parallel.recount()
const parallelQuote=infrastructureQuote(parallel,0,cell(81,93),cell(91,93),parallel.n)
assert(!parallelQuote.segments.some(([j,k])=>k==='bridge'&&Math.abs((j/parallel.n|0)-91)===2),'Unsupported parallel new deck reserved')
const dry=arena();dry.node(75,81,1)
for(const [a,b] of [[cell(69,81),cell(81,81)],[cell(71,75),cell(79,85)],[cell(73,101),cell(81,101)]]){
 const old=lineQuote(dry,0,'road',a,b,dry.n),trial=infrastructureQuote(dry,0,a,b,dry.n)
 assert.equal(trial.valid,old.valid);assert.deepEqual(trial.route,old.route,'Dry road-only path changed');assert.deepEqual(trial.cost.slice(0,old.cost.length),old.cost)
}
// A Shift reservation does not interrupt an actual ordinary move, and
// queue full and God-mode receipts cannot mint resources.
const queued=arena(),qp=queued.players[0],qu=queued.add(0,'worker',81.5,87.5);queued.recount()
const move=(x,y,queue)=>queued.command(0,{kind:'go',what:'line',ids:[qu.id],target:0,x:Math.round(x*100),y:Math.round(y*100),queue})
move(77.5,95.5,false);assert.equal(qu.job,'move');const queuedBefore=stock(qp),queuedCount=queued.owned.length
const mixed=infrastructureQuote(queued,0,start,end,queued.n);assert(mixed.valid);command(queued,qp,[qu],F,Z,true)
assert.equal(qu.job,'move');assert.equal(qu.route.length,1);assert.deepEqual(delta(queuedBefore,qp.stock),mixed.cost)
const queuedSites=queued.owned.slice(queuedCount);assert.deepEqual(qu.route.at(-1).sites,queuedSites.map(o=>o.id))
for(let i=1;i<20;i++)move(70.5+i%8,96.5+i%3,true)
assert.equal(qu.route.length,20);const fullStock=stock(qp),fullCount=queued.owned.length
command(queued,qp,[qu],{x:81,y:101},{x:91,y:101},true);assert.deepEqual(qp.stock,fullStock);assert.equal(queued.owned.length,fullCount,'Full queue bought new corridor')
const god=arena(),gp=god.players[0],gu=god.add(0,'worker',81.5,87.5);god.recount();god.godMode(gp,true)
const godStock=stock(gp),godCount=god.owned.length,realBefore=gp.savedStock.slice();command(god,gp,[gu],F,Z)
const gift=god.owned.slice(godCount);assert(gift.length>0&&gift.every(o=>o.planPaid.every(v=>v===0)));assert.deepEqual(gp.stock,godStock)
god.command(0,{kind:'delete',what:'',ids:[gift.find(o=>o.k==='bridge').id],target:0,x:0,y:0});assert.deepEqual(gp.savedStock,realBefore,'God-mode bridge refund minted resources')
const hidden=arena(),seen=new Uint8Array(hidden.n*hidden.n).fill(255)
for(let y=88;y<=94;y++)for(let x=82;x<=89;x++)seen[cell(x,y)]=0
const visible=observed(hidden,seen,o=>o.i===0||seen[cell(o.x,o.y)]===255)
const predicted=visible.check({k:'road',x:Z.x,y:Z.y,start:cell(F.x,F.y),request:77});assert(predicted.uncertain,'Mixed fog quote not marked uncertain')
hidden.add(1,'home',85,91);hidden.recount()
const fog=observed(hidden,seen,o=>o.i===0||seen[cell(o.x,o.y)]===255).check({k:'road',x:Z.x,y:Z.y,start:cell(F.x,F.y),request:78})
for(const key of ['route','segments','cost','valid','uncertain'])assert.deepEqual(fog[key],predicted[key],'Hidden obstacle leaked '+key)
const legacy=arena(false),lp=legacy.players[0],lu=legacy.add(0,'worker',81.5,87.5);legacy.recount()
const legacyBefore=stock(lp),legacyCount=legacy.owned.length;command(legacy,lp,[lu],F,Z);assert.deepEqual(lp.stock,legacyBefore);assert.equal(legacy.owned.length,legacyCount)
// Even a retired raw prototype room flag cannot authorize the new command.
legacy.room.unifiedRoads=true;legacy.room.mode=0
assert(!unifiedRoads(legacy.room));command(legacy,lp,[lu],F,Z);assert.deepEqual(lp.stock,legacyBefore);assert.equal(legacy.owned.length,legacyCount)
delete legacy.room.unifiedRoads;delete legacy.room.mode;const old=decode(encode(legacy));assert(!unifiedRoads(old.room));assert(!Object.hasOwn(old.room,'unifiedRoads')&&!Object.hasOwn(old.room,'localPlaytestRulesVersion'))
assert(!lineQuote(legacy,0,'road',cell(F.x,F.y),cell(Z.x,Z.y),legacy.n).valid,'Legacy road suddenly crossed full-width water')
legacy.command(0,{kind:'build',what:'bridge',ids:[lu.id],target:0,x:8500,y:9100,queue:false})
const oldBridge=legacy.owned.at(-1);assert.equal(oldBridge.k,'bridge');assert.deepEqual(oldBridge.planPaid,price(lp,'bridge'));assert.equal(oldBridge.roadCorridor,undefined)
console.log('Pass: insufficient supplies/full queue atomic, Shift preserves move, God receipts/refunds zero, disconnected/curved/parallel water constraints, dry-road parity, own roads reused, foreign/oil/resource validation, fog isolation, unchanged legacy default/saved commands')
