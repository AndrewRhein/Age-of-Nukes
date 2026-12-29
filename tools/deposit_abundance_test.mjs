// Standard-only natural deposit capacity through actual generated maps,
// extraction, save/clone/replay and real desktop TCP bridge inspections.
import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {maps} from '../engine/roster.mjs'
import {capacity,workTicks,nodeStage,oilRate} from '../engine/gathering.mjs'
import {depositAbundance,depositPercent} from '../engine/handicaps.mjs'
import {supplyBase} from '../engine/oil.mjs'
import {report as prosperityReport} from '../engine/prosperity.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const players=Array.from({length:12},(_,i)=>({name:'P'+i,civ:i%4,color:i,bot:false,team:0}))
const rates=[50,100,150,200]
const opening={players,map:12,size:1,seed:151,resources:2,peace:true}
const stock=w=>w.players.map(p=>p.stock)
const deposits=w=>({nodes:w.objs.filter(o=>o.k==='supply').map(o=>[o.id,o.r,o.stock,o.initialStock]),oil:[...w.reserves.values()].map(p=>[p.x,p.y,p.stock,p.initialStock])})
const placement=w=>({
 terrain:w.terrain,land:w.land,block:w.block,fields:w.fields,oilLand:w.oilLand,bases:w.bases,random:w.random.state,stock:stock(w),records:w.players.map(p=>p.record),
 objs:w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.sprite,o.scale,o.k==='supply'?null:o.stock]),
 oil:[...w.reserves].map(([j,p])=>[j,p.x,p.y,p.size]),wild:w.wild,cliffs:w.cliffs
})
const scaled=(rows,rate)=>rows.map(row=>[row[0],row[1],Math.round(row[2]*rate/100),Math.round(row[3]*rate/100)])
function verify(a,b,rate){
 assert.deepEqual(placement(b),placement(a),'capacity changed normal map generation or opening')
 assert.deepEqual(deposits(b).nodes,scaled(deposits(a).nodes,rate))
 assert.deepEqual(deposits(b).oil,scaled(deposits(a).oil,rate))
 for(const p of b.players){
  assert.equal(b.reserves.get(cell(p.pad.x,p.pad.y)),p.pad,'starting oil pad alias changed')
  assert.equal(p.pad.stock,Math.round(a.players[p.id].pad.stock*rate/100),'starting oil deposit scaled more than once')
  assert.equal(capacity(p),capacity(a.players[p.id]))
  assert.equal(workTicks(p,0),workTicks(a.players[p.id],0))
  assert.equal(oilRate(p),oilRate(a.players[p.id]))
 }
 for(const o of b.objs.filter(o=>o.k==='field'))assert.equal(o.stock,Infinity)
}
// Every map, both ordinary 2-seat and 12-seat layouts; unchanged topology,
// placement, natural artwork, starting resources and random state.
for(let map=0;map<maps.length;map++){
 const room={...opening,map,players:map%2===0?players:players.slice(0,2),size:map%2===0?1:0,seed:151+map}
 const defaultWorld=new World(room)
 assert(defaultWorld.objs.some(o=>o.k==='supply'&&o.r===0))
 assert(defaultWorld.objs.some(o=>o.k==='supply'&&o.r===1))
 assert(defaultWorld.objs.some(o=>o.k==='supply'&&o.r===2))
 assert(defaultWorld.reserves.size>=room.players.length)
 for(const rate of rates)verify(defaultWorld,new World({...room,depositAbundance:rate}),rate)
}
const base=new World(opening)
for(const invalid of [undefined,null,0,49,75,149,201,150.5,'200',true,{},Infinity,NaN]){
 assert.equal(depositPercent(invalid),100)
 verify(base,new World({...opening,depositAbundance:invalid}),100)
}
assert.notDeepEqual(deposits(new World({...opening,seed:152})).nodes,deposits(base).nodes)
const two={...opening,map:0,size:0,players:players.slice(0,2)}
for(const flags of [{code:'online',seats:two.players},{city:true},{front:true},{stress:true},{conquest:true},{mode:1},{deathMatch:true},{mode:6},{regicide:true},{victory:'regicide'},{victory:'hill'},{victory:'wonder'},{victory:'defend'},{mode:5},{mode:7},{mode:8},{mode:9}]){
 assert.equal(depositAbundance({...flags,depositAbundance:200}),100)
 verify(new World({...two,...flags}),new World({...two,...flags,depositAbundance:200}),100)
}
const custom={...opening,depositAbundance:150,gatherPace:200,handicaps:[25,400],aiTargets:[0,100],seatWorkers:[3,12],victory:'prosperity',secondaryDeadline:30,minutes:90}
const mix=new World(custom),mixDefault=new World({...custom,depositAbundance:100})
verify(mixDefault,mix,150)
assert.deepEqual(prosperityReport(mix).earned,Array(12).fill(0))
console.log('Pass: all '+maps.length+' generated maps, 2/12 seats, every capacity and default/invalid, same placement/seed/stock/art, independent local options, unchanged fixed/special/online')

// Keep an actual generated node, but isolate the worker/route from unrelated
// opening units. This tests normal harvesting and delivery of the scaled
// deposit, rather than creating a new synthetic resource after generation.
function harvester(rate,r){
 const w=new World({...two,depositAbundance:rate,victory:'prosperity',minutes:90}),p=w.players[0],h=p.hq
 const node=w.objs.filter(o=>o.k==='supply'&&o.r===r).sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))[0]
 const hero=w.owned.find(o=>o.i===0&&o.k==='president')
 w.objs=[...w.players.map(p=>p.hq),hero,node];w.owned=w.objs.filter(o=>o.i>=0);w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const o of [...w.players.map(p=>p.hq),node])w.footprint(o,j=>w.block[j]=o.id)
 const dx=node.x-h.x,dy=node.y-h.y
 if(Math.abs(dx)>Math.abs(dy)){hero.x=h.x+Math.sign(dx)*3.5;hero.y=h.y+1.5}
 else{hero.x=h.x+1.5;hero.y=h.y+Math.sign(dy)*3.5}
 const place=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[node.x+dx,node.y+dy]).find(([x,y])=>w.free(Math.floor(x),Math.floor(y)))
 assert(place,'fixture needs a normal working cell')
 const u=w.add(0,'worker',...place)
 w.layoutChanged();w.recount();w.order(u,node.x,node.y,node)
 return {w,p,node,u}
}
function until(w,condition,max=1400){
 const start=w.tick
 while(!condition()&&w.tick-start<max)w.step()
 assert(condition(),'condition not reached')
 return w.tick-start
}
function harvest({w,p,node,u},r,amount){
 const raw=node.stock,rawStock=p.stock[r],xp=p.heroXp||0,earned=prosperityReport(w).earned[0]
 const elapsed=until(w,()=>u.cargo>0)
 assert.equal(u.cargo,amount)
 assert.equal(node.stock,raw-amount);assert.equal(p.stock[r],rawStock)
 assert.equal(p.heroXp||0,xp);assert.equal(prosperityReport(w).earned[0],earned)
 until(w,()=>!u.cargo)
 assert.equal(p.stock[r],rawStock+amount);assert.equal(p.heroXp,xp+amount)
 assert.equal(prosperityReport(w).earned[0],earned+amount)
 return elapsed
}
const baselines=[240,150,4400]
for(const r of [0,1,2]){
 let normalElapsed
 for(const rate of [100,50,150,200]){
  const fixture=harvester(rate,r)
  assert.equal(fixture.node.initialStock,Math.round(baselines[r]*rate/100))
  const elapsed=harvest(fixture,r,17.5)
  if(rate===100)normalElapsed=elapsed
  else assert.equal(elapsed,normalElapsed,'capacity altered actual worker timing')
  assert.equal(nodeStage(fixture.node),r===1?1:0)
 }
}
const dwindling=harvester(50,0)
dwindling.node.stock=7.25
harvest(dwindling,0,7.25)
assert.equal(dwindling.node.stock,0);assert.equal(dwindling.node.hp,0);assert.equal(dwindling.node.initialStock,120)
// The real oil supply drains the same amount in a fixed interval; richer
// reserves last longer, not extract faster. Starting pad alias is exact.
for(const rate of rates){
 const w=new World({...two,depositAbundance:rate}),p=w.players[0],pad=p.pad
 assert.equal(pad.stock,Math.round(7200*rate/100))
 supplyBase(w,p);w.recount()
 const before=pad.stock,oil=p.stock[3]
 for(let i=0;i<100;i++)w.step()
 assert.equal(before-pad.stock,40);assert.equal(p.stock[3]-oil,40)
 assert.equal(pad.initialStock,Math.round(7200*rate/100))
}
const fixture=harvester(150,2)
until(fixture.w,()=>fixture.u.busy>80)
const worlds=[fixture.w,decode(encode(fixture.w)),clone(fixture.w)]
const repeat=harvester(150,2)
until(repeat.w,()=>repeat.u.busy>80)
worlds.push(repeat.w)
for(const w of worlds){
 assert.equal(w.room.depositAbundance,150)
 assert.equal(w.ids[fixture.node.id].initialStock,6600)
}
for(let i=0;i<800;i++)for(const w of worlds)w.step()
const digest=w=>({tick:w.tick,random:w.random.state,stock:stock(w),resource:deposits(w),xp:w.players[0].heroXp,race:prosperityReport(w).earned,worker:[w.ids[fixture.u.id].job,w.ids[fixture.u.id].busy,w.ids[fixture.u.id].cargo]})
for(const w of worlds.slice(1))assert.deepEqual(digest(w),digest(fixture.w))
console.log('Pass: actual generated Food/Timber/Steel worker extraction, partial depletion, raw cargo/XP/race, unchanged oil extraction rate, save/clone and seeded replay')

// Actual local bridge: inspect real neutral deposits through the normal
// visibility-filtered inspection route. Init artwork and map are identical.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const options={op:'solo',map:12,size:1,count:12,civ:0,name:'Abundance',seed:151,resources:2,level:1,era:0,seats:players}
async function open(extras){
 socket.write(JSON.stringify({...options,...extras})+'\n'+JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
 const init=await next(p=>p.init)
 const state=await next(p=>p.stock&&p.pause)
 assert.equal(state.tick,0)
 return {init,state}
}
try{
 await next(p=>p.token==='token')
 const legacy=await open({watch:true})
 assert(!Object.hasOwn(legacy.init,'depositAbundance'))
 for(const rate of rates){
  const match=await open({watch:true,depositAbundance:rate})
  assert.equal(match.init.depositAbundance,rate===100?undefined:rate)
  assert.equal(match.init.seed,151)
  assert.deepEqual(match.init.nodes,legacy.init.nodes)
  assert.deepEqual(match.init.oilFields,legacy.init.oilFields)
  assert.equal(match.init.terrain,legacy.init.terrain)
  assert.deepEqual(match.state.stock,legacy.state.stock)
  assert.deepEqual(match.state.gathering,legacy.state.gathering)
  assert.deepEqual(match.state.deposits,scaled(legacy.state.deposits,rate))
  for(const r of [0,1,2]){
   const node=match.init.nodes.find(o=>o[5]===r)
   send({op:'inspect',id:node[0]})
   const p=await next(p=>p.inspection?.[0]===node[0])
   assert.deepEqual(p.inspection.slice(1,4),[r,Math.round(baselines[r]*rate/100),Math.round(baselines[r]*rate/100)])
  }
 }
 const solo=await open({reveal:2,depositAbundance:200,gatherPace:150,handicaps:[25,400],seatWorkers:[3,12],secondaryDeadline:30})
 assert.equal(solo.init.depositAbundance,200);assert.equal(solo.init.gatherPace,150);assert(solo.init.secondaryLimit>0)
 assert.deepEqual(solo.state.gathering.ticks,[320,320,320])
 assert.deepEqual(solo.state.stock,legacy.state.stock.map(v=>Math.round(v*.25)))
 const node=solo.init.nodes.find(o=>o[5]===2)
 send({op:'inspect',id:node[0]})
 const inspected=await next(p=>p.inspection?.[0]===node[0])
 assert.equal(inspected.inspection[2],8800)
 for(const invalid of [100,75,150.5,'200',null]){
  const match=await open({watch:true,depositAbundance:invalid})
  assert(!Object.hasOwn(match.init,'depositAbundance'));assert.deepEqual(match.state.deposits,legacy.state.deposits)
 }
 for(const extras of [{mode:1,conquest:true},{mode:6},{mode:5}]){
  const match=await open({watch:true,...extras,depositAbundance:200})
  const reference=await open({watch:true,...extras})
  assert(!Object.hasOwn(match.init,'depositAbundance'))
  assert.deepEqual(match.init.nodes,reference.init.nodes)
  assert.deepEqual(match.state.deposits,reference.state.deposits)
 }
 console.log('Pass: actual local Solo/Watch TCP bridge inspections, all capacities, unchanged map/stock and other options, Standard-only/default isolation')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
