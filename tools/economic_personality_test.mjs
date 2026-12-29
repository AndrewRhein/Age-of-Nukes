import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {CIVILIAN_STUDIES,civilianResearchGoal} from '../engine/civilian_research.mjs'
import {AUTO,BUILDER,SCHOLAR,MERCHANT,normalizedEconomies,economyFor,localEconomicProfile,SCHOLAR_FOOD,scholarCrew} from '../engine/economic_personality.mjs'
import {mature} from './civilian_research_benchmark.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const profiles=[AUTO,BUILDER,SCHOLAR,MERCHANT]
const players=Array.from({length:4},(_,i)=>({name:'Seat '+i,civ:i,bot:i>0,color:i}))
const room={map:0,size:0,seed:41,peace:true,mode:0,era:1,resources:2,pop:100,players,victory:'conquest'}
assert.deepEqual(normalizedEconomies([3,1,'2',99],players),[0,1,0,0])
assert.deepEqual(normalizedEconomies([1,0,0,0],players),[])
assert.equal(scholarCrew({limit:50}),18)
assert.equal(scholarCrew({limit:150}),24)
for(const flags of [{code:'room'},{city:true},{front:true},{stress:true},{deathMatch:true},{conquest:true},{regicide:true},{mode:6},{victory:'hill'},{scenario:{}}]){
 const r={...room,...flags,aiEconomy:[3,2,1,3]};assert(!localEconomicProfile(r));assert.equal(economyFor(r,{id:1,bot:true}),AUTO)
}
assert.equal(economyFor({...room,aiEconomy:[1,2,3,0]}, {id:0,bot:false}),AUTO)
const state=(w,p)=>{
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),done:{},count:{}}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}
 return s
}
// Focused mature 18-worker fixture: retain equal real task assignments to
// all three raw goods. No claim these prepared cities are natural openings.
const w=mature(2,151)
for(const p of w.players){
 const s=state(w,p),retain=new Set([0,1,2].flatMap(r=>s.workers.filter(u=>u.resource===r).slice(0,6)).map(u=>u.id))
 const removed=new Set(s.workers.filter(u=>!retain.has(u.id)).map(u=>u.id))
 w.owned=w.owned.filter(u=>!removed.has(u.id));w.objs=w.objs.filter(u=>!removed.has(u.id))
 for(const id of removed)delete w.ids[id]
 p.stock=[190,240,200,100,240]
}
w.room.aiEconomy=[SCHOLAR,SCHOLAR];w.room.aiTargets=[50,50];w.recount()
const p=w.players[0],s=state(w,p),m={threats:[],economy:SCHOLAR,limit:50},before=p.stock.slice()
assert.equal(s.workers.length,18)
assert.equal(civilianResearchGoal(w,p,{threats:[],limit:50},s),null)
const budget=civilianResearchGoal(w,p,m,s)
assert(budget&&CIVILIAN_STUDIES.includes(m.studyGoal))
const actual=price(p,m.studyGoal);assert.equal(budget[0],actual[0]+SCHOLAR_FOOD)
assert.deepEqual(budget.slice(1),actual.slice(1));assert.deepEqual(p.stock,before)
const purchases=[],command=w.command
w.command=function(i,c){
 const p=this.players[i],reserved=p.mind?.studyGoal===c.what&&p.mind?.economy===SCHOLAR
 const a=c.kind==='train'&&reserved?this.ids[c.ids[0]]:null,n=a?.q.length||0
 const result=command.call(this,i,c)
 if(a?.q.length>n){purchases.push(c.what);assert(p.stock[0]>=SCHOLAR_FOOD,'Scholar consumed protected food')}
 return result
}
try{for(let i=0;i<120;i++)w.step()}finally{delete w.command}
assert(purchases.length>0,'Actual paid Scholar reserve never executed in mature prepared fixture')
assert(w.players.every(p=>p.mind?.economy===SCHOLAR))
console.log('Pass: actual 18-worker legal Scholar goal and protected Food, real accepted research orders',purchases)
// Prepared mature civilian city probes use genuine ordinary paid orders on
// the same seeded map. These establish preference in the relevant budget
// state, not artificial claims of earlier natural-game completions.
function civicPulse(style,seed=151,{market=false,housingNeed=false}={}){
 const game=mature(2,seed),p=game.players[0]
 game.room.aiEconomy=[style,0];game.tick=housingNeed?1200:1500
 if(housingNeed){game.owned.find(u=>u.i===0&&u.k==="home").hp=0;game.recount()}
 p.stock=market?[60,0,0,100,1000]:[1500,1600,1200,1000,1800]
 if(market){
  let found=null
  for(let r=6;r<25&&!found;r++)for(let x=-r;x<=r&&!found;x++)for(const y of [-r,r]){
   const spot=game.snap('market',p.hq.x+x,p.hq.y+y)
   if(game.site('market',spot,p.id)){found=game.add(0,'market',spot.x,spot.y);break}
  }
  assert(found);game.recount()
 }
 const orders=[],command=game.command
 game.command=function(i,c){
  const p=this.players[i],stock=p.stock.slice(),n=this.owned.length,result=command.call(this,i,c)
  if(i===0&&((c.kind==='build'&&this.owned.length>n)||(c.kind==='up'&&/^(buy|sell)[0-3]$/.test(c.what)&&p.stock.some((v,r)=>v!==stock[r]))))orders.push([c.kind,c.what,stock,p.stock.slice()])
  return result
 }
 try{game.ai(p)}finally{delete game.command}
 return {game,p,orders}
}
const a=civicPulse(AUTO,151,{housingNeed:true}),b=civicPulse(BUILDER,151,{housingNeed:true}),housing=k=>['home','flats'].includes(k)
const ia=a.orders.findIndex(o=>o[0]==='build'&&housing(o[1])),ib=b.orders.findIndex(o=>o[0]==='build'&&housing(o[1]))
assert(ib>=0&&(ia<0||ib<ia),'Builder did not lead with actual elective housing: '+JSON.stringify([a.orders,b.orders]))
const normalMarket=civicPulse(AUTO,151,{market:true}),merchantMarket=civicPulse(MERCHANT,151,{market:true})
const firstBuy=q=>q.orders.find(o=>o[0]==='up'&&o[1].startsWith('buy'))
const buy=firstBuy(merchantMarket);assert(buy?.[1]==='buy0'&&buy[3][0]-buy[2][0]===100&&buy[3][4]<buy[2][4])
assert(firstBuy(normalMarket)?.[1]!=='buy0','Prepared normal market did not distinguish preference')
let earlyTrade=false
for(const seed of [151,41,198]){
 const old=civicPulse(AUTO,seed),merchant=civicPulse(MERCHANT,seed),id=merchant.p.mind.trade?.b
 assert(!old.p.mind.trade?.b,'Ordinary freight began before its existing age gate')
 if(id&&merchant.game.ids[id]?.k==='market'&&merchant.game.ids[id].i===0){earlyTrade=true;break}
}
assert(earlyTrade,'No actual early paid Merchant partner market in prepared legal cities')
console.log('Pass: actual Builder paid housing priority, Merchant paid Food shortage priority and early affordable freight partner in prepared cities')
const digest=w=>({tick:w.tick,random:w.random.state,p:w.players.map(p=>({style:p.mind?.economy??AUTO,stock:p.stock,tech:CIVILIAN_STUDIES.filter(k=>p.tech[k]),goal:p.mind?.studyGoal,hold:p.mind?.hold,want:p.mind?.want,plan:p.mind?.studyPlan})),owned:w.owned.filter(u=>u.i>=0&&['worker','hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','trade','cargo'].includes(u.k)).map(u=>[u.id,u.i,u.k,u.x,u.y,u.job,u.resource,u.cargo,u.build,u.q]),market:w.market})
const watch=new World({...room,watch:true,players:players.map(p=>({...p,bot:true})),aiEconomy:profiles})
const auto=new World({...room,watch:true,players:players.map(p=>({...p,bot:true}))})
assert.deepEqual(watch.players.map(p=>p.stock),auto.players.map(p=>p.stock),'Styles altered initial stocks')
for(let i=0;i<300;i++){watch.step();auto.step()}
assert.deepEqual(watch.players.map(p=>p.mind.economy??AUTO),profiles)
assert(auto.players.every(p=>!Object.hasOwn(p.mind,'economy')))
const saved=decode(encode(watch)),copied=clone(watch)
for(let i=0;i<200;i++)for(const game of [watch,saved,copied])game.step()
assert.deepEqual(digest(saved),digest(watch));assert.deepEqual(digest(copied),digest(watch))
const start=new World({...room,aiEconomy:[3,2,1,3]}),first=clone(start),late=clone(start),timeline=new Timeline(0,100)
const action={kind:'train',what:'worker',ids:[start.players[0].hq.id],x:0,y:0,target:0}
timeline.add({seat:0,seq:1,stamp:0,nonce:'worker'},action)
function play(game,end){while(game.tick<end){for(const o of timeline.due(game.tick))game.command(o.seat,o.c);game.step()}}
play(first,100);timeline.rewind(start.tick);play(late,100)
assert.deepEqual(digest(first),digest(late));assert.equal(first.players[0].mind,undefined);assert.equal(first.players[1].mind.economy,SCHOLAR)
console.log('Pass: exact style assignment, identical opening stocks, no default extra state, real save/clone and Timeline replay')
// Actual local TCP setup normalization and mode boundaries.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'}),[socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+15000;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out');await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
async function open(extra={}){send({op:'solo',name:'Local AI economy',civ:0,count:4,map:0,size:0,seed:41,resources:2,era:1,level:0,reveal:2,aiEconomy:[1,2,3,99],...extra});send({op:'speed',speed:1,pause:true});const init=await next(p=>p.init);await next(p=>p.pause&&p.stock);return init}
try{
 await next(p=>p.token==='token')
 assert.deepEqual((await open()).aiEconomy,[0,2,3,0])
 const spectator=await open({watch:true});assert.deepEqual(spectator.aiEconomy,[1,2,3,0]);assert(spectator.watch)
 send({op:'follow',seat:1});send({op:'speed',speed:8,pause:false})
 const packet=await next(p=>p.tick>=20&&p.board);assert(!Object.hasOwn(packet,'studyPlan')&&!Object.hasOwn(packet,'mind'))
 assert(!Object.hasOwn(await open({aiEconomy:['1',false,7,0]}),'aiEconomy'))
 for(const flags of [{mode:1,conquest:true},{mode:6},{city:true}])assert(!Object.hasOwn(await open(flags),'aiEconomy'))
 console.log('Pass: genuine desktop Solo/Watch local TCP setup, strict invalid values and fixed-mode omission; no private planner packet')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
