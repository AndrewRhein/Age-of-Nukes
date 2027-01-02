// Optional local gathering pace through real worker cycles and desktop bridge.
import assert from 'node:assert/strict'
import {World,types,cell} from '../engine/sim.mjs'
import {workTicks,farmWorkTicks,gatheringPace,capacity,oilRate} from '../engine/gathering.mjs'
import {report as prosperityReport} from '../engine/prosperity.mjs'
import {reserve,supplyBase} from '../engine/oil.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const players=Array.from({length:12},(_,i)=>({name:'P'+i,civ:i%4,color:i,bot:false,team:0}))
const base={players,map:11,size:1,seed:19,resources:2,peace:true}
const rates=[50,100,150,200]
const ticks=(pace,normal=480)=>Math.ceil(normal*100/pace)
const opening=w=>({terrain:w.terrain,stock:w.players.map(p=>p.stock),random:w.random.state,units:w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y]),records:w.players.map(p=>p.record)})
const original=new World(base)
for(const rate of rates){
 const w=new World({...base,gatherPace:rate,handicaps:[100,100],aiTargets:[0,0]})
 assert.deepEqual(opening(w),opening(original))
 for(const p of w.players){
  assert.equal(p.gatherPace,rate===100?undefined:rate)
  assert.deepEqual([0,1,2].map(r=>workTicks(p,r)),Array(3).fill(ticks(rate)))
  assert.equal(capacity(p),17.5);assert.equal(oilRate(p),4)
 }
 const researched={tech:{agricultureIII:true,forestryII:true,miningIII:true,tools:true,extractionIII:true},gatherPace:rate}
 assert.deepEqual([0,1,2].map(r=>workTicks(researched,r)),[ticks(rate,308),ticks(rate,384),ticks(rate,308)])
 assert.equal(capacity(researched),25);assert.equal(oilRate(researched),6)
 assert.equal(workTicks(researched,3),308)
}
for(const value of [undefined,null,0,49,51,149,201,150.5,'200',true,{},Infinity,NaN]){
 assert.equal(gatheringPace(value),100)
 assert.deepEqual(opening(new World({...base,gatherPace:value})),opening(original))
}
const two={...base,map:0,size:0,players:players.slice(0,2)}
for(const flags of [{code:'online',seats:two.players},{city:true},{front:true},{stress:true},{deathMatch:true},{mode:6}]){
 const w=new World({...two,...flags,gatherPace:200})
 assert.deepEqual(opening(w),opening(new World({...two,...flags})))
 assert(w.players.every(p=>!Object.hasOwn(p,'gatherPace')))
}
const forged=new World({...two,players:two.players.map(p=>({...p,gatherPace:200}))})
assert(forged.players.every(p=>!Object.hasOwn(p,'gatherPace')))
const localMix=new World({...base,gatherPace:150,handicaps:[25,400],aiTargets:[0,100],victory:'prosperity',minutes:90})
assert.deepEqual(localMix.players[0].stock,original.players[0].stock.map(v=>Math.round(v*.25)))
assert.deepEqual(prosperityReport(localMix).earned,Array(12).fill(0))

// Empty the opening except HQs and the first hero, then use real positions,
// orders, harvesting, returning cargo and tax/race hooks. No fake work call.
function arena(rate){
 const w=new World({players:[{civ:0},{civ:2}],seed:301,map:0,peace:true,victory:'prosperity',minutes:90,gatherPace:rate})
 const h=w.players[0].hq,hero=w.owned.find(u=>u.i===0&&u.k==='president')
 w.objs=[...w.players.map(p=>p.hq),hero];w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const p of w.players)w.footprint(p.hq,j=>w.block[j]=p.hq.id)
 hero.x=h.x+3.5;hero.y=h.y-2.5
 w.layoutChanged();w.recount()
 return w
}
function runUntil(w,yes,limit=3000){
 const start=w.tick
 while(!yes()&&w.tick-start<limit)w.step()
 assert(yes(),'condition not reached by '+limit+' ticks')
 return w.tick-start
}
function setupWorker(rate,r,isField=false,remaining=null,tools=false){
 const w=arena(rate),p=w.players[0],h=p.hq
 if(tools)p.tech.tools=true
 const o=isField?w.add(0,'field',h.x+6,h.y):w.node(Math.floor(h.x+5),Math.floor(h.y),r)
 if(remaining!==null)o.stock=remaining
 const u=w.add(0,'worker',o.x-1,isField?o.y-1:o.y)
 w.recount();w.order(u,o.x,o.y,o)
 return {w,p,o,u}
}
function harvest({w,p,o,u},r,expected){
 const previous=p.stock[r],raw=o.stock,earned=prosperityReport(w).earned[0],xp=p.heroXp||0,record=p.record.income
 let lastBusy
 const elapsed=runUntil(w,()=>{if(u.cargo>0)return true;lastBusy=u.busy;return false},4000)
 assert.equal(u.cargo,expected);assert.equal(u.carry,r)
 assert.equal(o.stock,raw===Infinity?Infinity:raw-expected)
 assert.equal(p.stock[r],previous,'stock credited before real return')
 assert.equal(p.heroXp||0,xp,'XP advanced before delivery')
 assert.equal(prosperityReport(w).earned[0],earned,'race advanced before real delivery')
 if(o.k!=='field')assert.equal(lastBusy,workTicks(p,r)-1,'ordinary extraction changed integer labor threshold')
 runUntil(w,()=>!u.cargo,150)
 assert.equal(p.stock[r],previous+expected)
 assert.equal(p.heroXp,xp+expected,'actual worker delivery XP not true cargo amount')
 assert.equal(prosperityReport(w).earned[0],earned+expected)
 assert.equal(p.record.income,record+expected)
 return elapsed
}
for(const rate of rates){
 for(const r of [0,1,2]){
  const f=setupWorker(rate,r)
  const elapsed=harvest(f,r,17.5)
  assert(elapsed>=ticks(rate)&&elapsed<=ticks(rate)+12,'ordinary worker travel changed beyond fixture approach')
 }
 const field=setupWorker(rate,0,true)
 assert.equal(harvest(field,0,17.5),2*farmWorkTicks(field.p),'first field crop labor did not scale')
 assert.equal(field.o.crop,100)
 harvest(field,0,17.5);assert.equal(field.o.crop,125)
 harvest(field,0,17.5);assert.equal(field.o.crop,0)
 assert.equal(field.p.heroXp,52.5)
 assert.equal(prosperityReport(field.w).earned[0],52.5)
}
const partial=setupWorker(200,2,false,7.25)
harvest(partial,2,7.25);assert.equal(partial.o.stock,0);assert.equal(partial.o.hp,0)
const upgraded=setupWorker(150,1,false,40,true)
upgraded.p.tech.forestryIII=true
assert.equal(workTicks(upgraded.p,1),206)
harvest(upgraded,1,25);assert.equal(upgraded.o.stock,15)
console.log('Pass: actual Food/Timber/Steel extraction and three-load field cycle, integer labor, cargo/depletion, delivery-only XP and exact Prosperity credit')

// Actual other economic paths must remain identical across rates, including
// normal tax carry, fishing orders, trade deliveries and connected oil pumps.
function nonworkerIncome(rate){
 const w=arena(rate),p=w.players[0]
 w.add(0,'home',87,80)
 assert(reserve(w,80,80));p.pad=w.reserves.get(cell(80,80));supplyBase(w,p)
 const a=w.add(0,'market',90,100),b=w.add(0,'market',116,100)
 for(let x=92;x<114;x+=2)w.add(0,'road',x+1,101)
 const truck=w.add(0,'trade',94.5,100.5);truck.home=a.id
 for(let x=87;x<103;x++)for(let y=122;y<138;y++){w.land[cell(x,y)]=0;w.terrain[cell(x,y)]=-2}
 w.layoutChanged()
 const fish=w.add(0,'fishing',95,128)
 w.recount()
 w.order(truck,b.x,b.y,b)
 w.command(0,{kind:'up',what:'fish',ids:[fish.id],x:0,y:0,target:0})
 const stock=p.stock.slice(),oil=p.pad.stock
 for(let i=0;i<900;i++)w.step()
 assert(p.stock[0]>stock[0]&&p.stock[2]>stock[2]&&p.stock[3]>stock[3]&&p.stock[4]>stock[4],'actual fishing/trade/oil/tax fixture did not earn all resources')
 return {stock:p.stock,oil:p.pad.stock,wear:oil-p.pad.stock,record:p.record,race:prosperityReport(w).earned,trade:truck.trade,fish:fish.busy,taxCarry:p.taxCarry}
}
const normalIncome=nonworkerIncome(100)
for(const rate of [50,150,200])assert.deepEqual(nonworkerIncome(rate),normalIncome)
function buildingTraining(rate){
 const w=arena(rate),p=w.players[0],h=p.hq
 const b=w.add(0,'home',h.x+7.5,h.y,true),u=w.add(0,'worker',b.x-2,b.y)
 w.recount();w.order(u,b.x,b.y,b)
 w.command(0,{kind:'train',what:'worker',ids:[h.id],x:0,y:0,target:0})
 for(let i=0;i<120;i++)w.step()
 return {build:b.build,hp:b.hp,q:h.q,stock:p.stock,workers:w.owned.filter(o=>o.i===0&&o.k==='worker').length}
}
const normalBuild=buildingTraining(100)
for(const rate of [50,150,200])assert.deepEqual(buildingTraining(rate),normalBuild)
const mid=setupWorker(150,2)
runUntil(mid.w,()=>mid.u.busy>80)
const worlds=[mid.w,decode(encode(mid.w)),clone(mid.w)]
assert(worlds.every(w=>w.players[0].gatherPace===150&&w.room.gatherPace===150))
for(let i=0;i<650;i++)for(const w of worlds)w.step()
const digest=w=>({tick:w.tick,random:w.random.state,stock:w.players[0].stock,xp:w.players[0].heroXp,race:prosperityReport(w).earned,worker:[w.ids[mid.u.id].job,w.ids[mid.u.id].busy,w.ids[mid.u.id].cargo],remaining:w.ids[mid.o.id].stock})
for(const w of worlds.slice(1))assert.deepEqual(digest(w),digest(mid.w))
console.log('Pass: unchanged actual fishing/road trade/oil/tax and construction/training, fair all-seat pace, default/fixed/online, save and clone determinism')

// Actual local desktop bridge (no relay). Verify the same seed, roster and
// stock, and actual reported labor/cargo/oil on Solo and followed Watch seats.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const opts={op:'solo',map:11,size:1,count:12,civ:0,name:'Labor pace',seed:19,resources:2,level:1,era:0,seats:players}
async function open(extras){
 socket.write(JSON.stringify({...opts,...extras})+'\n'+JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
 const init=await until(p=>p.init)
 const state=await until(p=>p.stock&&p.pause)
 assert.equal(state.tick,0)
 return {init,state}
}
try{
 await until(p=>p.token==='token')
 const legacy=await open({})
 assert.equal(legacy.init.seed,19)
 assert(!Object.hasOwn(legacy.init,'gatherPace')&&!Object.hasOwn(legacy.state.gathering,'pace'))
 assert.deepEqual(legacy.state.gathering.ticks,[480,480,480])
 for(const rate of [50,150,200]){
  const solo=await open({gatherPace:rate})
  assert.equal(solo.init.seed,19);assert.equal(solo.init.gatherPace,rate)
  assert.equal(solo.state.gathering.pace,rate)
  assert.deepEqual(solo.state.gathering.ticks,Array(3).fill(ticks(rate)))
  assert.equal(solo.state.gathering.load,legacy.state.gathering.load)
  assert.equal(solo.state.gathering.oil,legacy.state.gathering.oil)
  assert.deepEqual(solo.state.stock,legacy.state.stock)
 }
 const watch=await open({watch:true,gatherPace:150,handicaps:[25,400],aiTargets:[100,50],victory:'prosperity',minutes:90})
 assert(watch.init.watch);assert.equal(watch.init.gatherPace,150);assert.equal(watch.init.seed,19)
 assert.equal(watch.state.prosperity.leaderPercent,0)
 for(const seat of [11,5,0]){
  send({op:'follow',seat})
  const p=await until(p=>p.stock&&p.pause)
  assert.equal(p.gathering.pace,150);assert.deepEqual(p.gathering.ticks,[320,320,320])
  assert.equal(p.gathering.load,17.5)
 }
 const modern=await open({era:3,gatherPace:150})
 assert.deepEqual(modern.state.gathering.ticks,[206,206,206])
 assert.equal(modern.state.gathering.load,25)
 for(const value of [100,'200',201,150.5]){
  const bad=await open({gatherPace:value})
  assert(!Object.hasOwn(bad.init,'gatherPace'));assert.deepEqual(bad.state.gathering,legacy.state.gathering)
 }
 const death=await open({mode:6,gatherPace:200})
 const normalDeath=await open({mode:6})
 assert(!Object.hasOwn(death.init,'gatherPace'));assert.deepEqual(death.state.gathering,normalDeath.state.gathering)
 console.log('Pass: real local Solo/Watch TCP bridge, all seats, exact seed/preset stock, upgraded labor, unchanged cargo/oil, normal and fixed-mode isolation')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
