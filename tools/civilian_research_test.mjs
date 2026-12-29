import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {CIVILIAN_STUDIES,localCivilianResearch,civilianResearchGoal,STALL_TICKS,MAX_HOLD_TICKS,BACKOFF_TICKS,BUDGET_BREAK_TICKS} from '../engine/civilian_research.mjs'
import {mature,measure,techs} from './civilian_research_benchmark.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const sites=(w,p)=>w.owned.filter(u=>u.i===p.id&&u.b&&u.hp>0)
const state=(w,p)=>{
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),done:{},count:{}}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}return s
}
function plan(w,p,m){m.studyGoal=null;return civilianResearchGoal(w,p,m,state(w,p))}
const techSet=new Set(CIVILIAN_STUDIES)
const paidStock=(p,c)=>p.stock.map((v,r)=>v-c[r])
// Actual legal research sites/price, deterministic preference using a
// real seeded mature crew with more timber/steel workers than food.
{
 const w=mature(2,151),p=w.players[0],m={threats:[]}
 const before=p.stock.slice(),s=state(w,p)
 const reserve=plan(w,p,m),key=m.studyGoal
 assert(techSet.has(key));assert(['forestryII','miningII'].includes(key));assert.equal(m.studyPlan.key,key)
 assert.deepEqual(reserve,price(p,key));assert.deepEqual(p.stock,before,'Budget selection issued free resources')
 assert.equal(m.studyPlan.started,w.tick)
 const site=s.sites.find(a=>a.k===types[key].facility)
 assert(w.orders(site).includes(key)&&!site.q.length)
 // A better alternative becoming affordable doesn't churn a valid goal.
 p.stock.fill(1000);w.tick+=20;assert.deepEqual(plan(w,p,m),price(p,key));assert.equal(m.studyGoal,key)
 // Ordinary purchase consumes actual receipt and queues precisely once.
 const paid=paidStock(p,price(p,key));w.command(p.id,{kind:'train',what:key,ids:[site.id],x:0,y:0});assert.equal(site.q.length,1);assert.deepEqual(p.stock,paid)
 w.command(p.id,{kind:'train',what:key,ids:[site.id],x:0,y:0});assert.equal(site.q.length,1);assert.deepEqual(p.stock,paid)
 m.studyAt=w.tick+90;assert.equal(plan(w,p,m),null);assert(!m.studyPlan)
 w.tick+=90;const next=plan(w,p,m);assert(m.studyGoal!==key);if(next)assert.deepEqual(next,price(p,m.studyGoal))
 // A destroyed/unfinished/occupied facility and a known/queued tech are
 // never eligible. No action if every real civilian site is busy/absent.
 for(const a of state(w,p).sites.filter(a=>['farm','lumber','mine','university'].includes(a.k)))a.build=100
 assert.equal(plan(w,p,m),null);assert(!m.studyPlan)
}
// Actual plan remains stable across a modest workforce shift and releases
// on stalled or impossible savings, including a budget-free break. It can
// choose another legal goal later without repeatedly reserving a dead end.
{
 const w=mature(2,198),p=w.players[0],m={threats:[]};p.stock.fill(0)
 const reserve=plan(w,p,m);assert(reserve);const key=m.studyGoal
 // 30+ workers but the working distribution can briefly change.
 const group=state(w,p).workers.filter(u=>u.resource===types[key].resource)
 for(const u of group.slice(0,2))u.job='idle'
 w.tick+=20;assert(plan(w,p,m));assert.equal(m.studyGoal,key)
 while(w.tick<STALL_TICKS){w.tick+=20;const r=plan(w,p,m);if(w.tick<STALL_TICKS){assert(r);assert.equal(m.studyGoal,key)}}
 assert.equal(m.studyGoal,null);assert(!m.studyPlan);assert.equal(m.studyBackoff[key],w.tick+BACKOFF_TICKS);assert.equal(m.studyBudgetAt,w.tick+BUDGET_BREAK_TICKS)
 const until=m.studyBudgetAt;while(w.tick<until-20){w.tick+=20;assert.equal(plan(w,p,m),null)}
 w.tick=until;const other=plan(w,p,m);if(other)assert.notEqual(m.studyGoal,key)
 // A tiny improvement every pulse cannot hold the reserve forever.
 const x=mature(2,81),q=x.players[0],mind={threats:[]};q.stock.fill(0);assert(plan(x,q,mind));const original=mind.studyGoal
 for(let t=20;t<=MAX_HOLD_TICKS;t+=20){x.tick=t;q.stock[0]+=.6;plan(x,q,mind);if(t<MAX_HOLD_TICKS)assert.equal(mind.studyGoal,original)}
 assert(!mind.studyPlan);assert.equal(mind.studyBackoff[original],MAX_HOLD_TICKS+BACKOFF_TICKS)
}
// Mode and human isolation; legal prerequisites and local scope explicit.
{
 for(const flags of [{code:'online'},{city:true},{front:true},{stress:true},{deathMatch:true},{mode:1,conquest:true},{mode:5,regicide:true},{victory:'hill'},{victory:'wonder'},{victory:'defend'}]){
  assert(!localCivilianResearch({room:flags},{bot:true}))
 }
 assert(localCivilianResearch({room:{watch:true,mode:0,victory:'prosperity'}},{bot:true}))
 assert(!localCivilianResearch({room:{}},{bot:false}))
 const w=mature(2,151,false,false),human=w.players[0],bot=w.players[1]
 assert(!localCivilianResearch(w,human)&&localCivilianResearch(w,bot))
 assert.equal(plan(w,human,{threats:[]}),null)
 bot.era=0;assert.equal(plan(w,bot,{threats:[]}),null);bot.era=2
 const m={threats:[1,2,3]};assert.equal(plan(w,bot,m),null);m.threats=[]
 const result=plan(w,bot,m);assert(result);assert(!m.studyGoal.endsWith('III')||bot.tech[types[m.studyGoal].study])
}
// Small actual seeded peaceful AI decisions for 2/4/12 seats, normal/hard.
// Check no invalid/duplicate reservation; long paired benchmarking is a
// separate reproducible optional CLI so the package gate stays bounded.
for(const [count,seed,hard] of [[2,151,false],[4,81,true],[12,198,false]]){
 const w=mature(count,seed,hard),result=measure(w,100)
 assert.equal(result.reserve.invalidDecisions,0);assert.equal(result.reserve.repeatPurchases,0)
 assert(result.reserve.activeDecisions>0,'No actual AI research reservation observed')
 assert(result.botRows.every(p=>p.stock.every(v=>v>=0)))
 assert(w.players.every(p=>!p.mind?.studyPlan||techSet.has(p.mind.studyPlan.key)))
}
// Save, clone and actual late Timeline replay from a local peaceful state.
// Record only civilian research/stock/queue/worker state and RNG.
const digest=w=>({tick:w.tick,random:w.random.state,p:w.players.map(p=>({stock:p.stock,tech:CIVILIAN_STUDIES.filter(k=>p.tech[k]),plan:p.mind?.studyPlan,backoff:p.mind?.studyBackoff,budgetAt:p.mind?.studyBudgetAt,goal:p.mind?.studyGoal,hold:p.mind?.hold})),workers:w.owned.filter(u=>u.k==='worker').map(u=>[u.id,u.i,u.x,u.y,u.job,u.resource,u.cargo]),civQueues:w.owned.filter(u=>['farm','lumber','mine','university','hq','townCenter'].includes(u.k)).map(u=>[u.id,u.q.filter(q=>q.k==='worker'||techSet.has(q.k))])})
{
 const w=mature(2,198,false,false);for(let t=0;t<40;t++)w.step()
 assert(w.players[1].mind.studyPlan)
 const saved=decode(encode(w)),copied=clone(w);assert.deepEqual(digest(saved),digest(w));assert.deepEqual(digest(copied),digest(w))
 for(let t=0;t<60;t++)for(const g of [w,saved,copied])g.step()
 assert.deepEqual(digest(saved),digest(w));assert.deepEqual(digest(copied),digest(w))
 const game=mature(2,151,false,false),start=clone(game),tl=new Timeline(0,100),hq=game.players[0].hq
 const add=(seq,stamp,c)=>tl.add({seat:0,seq,stamp,nonce:'research-'+seq},c)
 const play=(g,end)=>{while(g.tick<end){for(const o of tl.due(g.tick))g.command(o.seat,o.c);g.step()}}
 const c={kind:'train',what:'worker',ids:[hq.id],x:0,y:0}
 assert.equal(add(1,0,c),3);play(game,3);const checkpoint=clone(game);play(game,40)
 assert.equal(add(2,100,c),4);tl.rewind(3);play(checkpoint,40);tl.rewind();play(start,40)
 assert.deepEqual(digest(checkpoint),digest(start));assert(checkpoint.players[1].mind.studyPlan)
}
console.log('Pass: legal civilian research selection, actual paid queue and cooldown, no churn, stall/maximum hold and unreserved break, mode/human and prerequisite guards, seeded 2/4/12 peaceful AI pulses, save/clone/late replay')
// Actual desktop Watch launch and normal playback, no new multiplayer room
// protocol or private AI plan exposed to spectators.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'}),[socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+15000;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out');await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
try{
 await next(p=>p.token==='token');send({op:'solo',name:'Civilian research',civ:0,count:12,map:0,size:0,seed:198,resources:2,era:1,level:0,reveal:2,watch:true});send({op:'speed',speed:1,pause:true})
 const init=await next(p=>p.init),state=await next(p=>p.pause&&p.board);assert(init.watch&&!init.online&&init.players.length===12);assert(state.board.length===12)
 send({op:'speed',speed:8,pause:false});const running=await next(p=>p.tick>=20&&p.board);assert(running.board.length===12&&!Object.hasOwn(running,'studyPlan'))
 console.log('Pass: actual 12-seat Standard Watch desktop TCP start and playback, no private research plan in snapshot')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
