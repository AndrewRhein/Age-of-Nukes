import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price,types} from '../engine/roster.mjs'
import {civilianCargoPlanner} from '../engine/civilian_cargo_pair.mjs'
import {fixture,snapshot,decision,vessels,queues,paidCargo,components,graph,wait} from './civilian_cargo_pair_fixture.mjs'
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a),graph(b)),why)
const shared=(a,b)=>[...a].filter(v=>b.has(v))
function quote(w,fn){
 const x=snapshot(w),before=graph(w),had=Object.hasOwn(x.p,'bot'),old=x.p.bot
 x.p.bot=true
 let result
 try{const planner=civilianCargoPlanner(w,x.p,x.ends,x.dock,x.other);assert(planner);result=fn(planner,x)}
 finally{if(had)x.p.bot=old;else delete x.p.bot}
 assert(isDeepStrictEqual(graph(w),before),'pure route choice must not mutate actual world, RNG or derived region graph')
 return result
}
for(const n of [2,4,12]){
 const f=fixture(n),{w,p,ports}=f,[a,b,c]=ports,old=snapshot(w),cost=price(p,'cargo')
 assert.equal(shared(components(w,a),components(w,b)).length,1)
 assert.equal(shared(components(w,c),components(w,a)).length,0)
 assert.equal(shared(components(w,old.dock),components(w,old.other)).length,0,'old geometric pair is genuinely disconnected')
 const chosen=quote(w,planner=>planner.productionChoice()?.port||null)
 assert(chosen===a||chosen===b,'choose actual existing connected producer')
 const stock=p.stock.slice(),spent=p.record.spent,pending=p.pending
 const chosenDecision=decision(w)
 assert.equal(chosenDecision.s.count.fishing,8);assert.equal(chosenDecision.s.count.cargo,1)
 const queued=queues(w);assert.equal(queued.length,1);assert.equal(queued[0].port,chosen);assert.deepEqual(queued[0].q.paid,cost)
 assert.deepEqual(p.stock,stock.map((v,r)=>v-(cost[r]||0)));assert.equal(p.record.spent-spent,cost.reduce((x,y)=>x+y,0))
 assert.equal(p.pending,pending+(types.cargo.pop||1));assert(!vessels(w).length,'real paid normal production, not instant')
 for(let t=0;t<20;t++)w.step()
 assert(!vessels(w).length&&queues(w).length===1,'ordinary receipt still pending at next planner pulse')
 const waiting=graph(w),again=decision(w)
 assert.equal(again.s.count.fishing,8);assert.equal(again.s.count.cargo,1)
 assert.equal(queues(w).length,1);assert.equal(queues(w)[0].q.serial,queued[0].q.serial)
 assert(isDeepStrictEqual(graph(w),waiting),'pending real cargo is not duplicated through another alternative')
 const restored=decode(encode(w)),copied=clone(w),games=[w,restored,copied]
 same(w,restored,'paid queue save');same(w,copied,'paid queue clone')
 for(let t=0;t<1000&&!vessels(w).length;t++)for(const game of games)game.step()
 const u=vessels(w)[0];assert(u&&u.home===chosen.id&&u.job==='idle')
 same(w,restored,'ordinary production exact replay');same(w,copied,'ordinary production clone')
 const peer=quote(w,planner=>planner.destination(u))
 assert(peer&&peer!==c)
 for(const game of games)decision(game,true)
 assert.equal(u.job,'trade');assert.equal(u.trade.partner.id,peer.id);assert.equal(u.trade.load,0)
 // Ordinary startTrade may select another legal home when the target
 // equals the physical spawn port. Preserve that exact lawful route.
 const home=w.ids[u.trade.home]
 assert((home===a||home===b)&&home!==peer&&shared(components(w,home),components(w,peer)).length===1)
 assert.equal(queues(w).length,0,'real held budget protects further purchase')
 const before=p.stock[2]
 let ticks=0
 for(;ticks<2200&&!u.trade.load;ticks++)for(const game of games)game.step()
 assert(u.trade.load>0);assert.equal(p.stock[2],before,'no Steel until real return')
 const load=u.trade.load,receipt=u.trade
 for(const game of games){const state=graph(game);decision(game,true);assert(isDeepStrictEqual(graph(game),state),'active loaded route must stay untouched')}
 assert.equal(u.trade,receipt)
 for(;ticks<2200&&p.stock[2]===before;ticks++)for(const game of games)game.step()
 assert.equal(p.stock[2]-before,load);assert.equal(load,62)
 same(w,restored,'actual full civilian cargo delivery saved replay');same(w,copied,'actual full civilian cargo delivery cloned replay')
 // Explicit Stop is ordinary and cannot be overridden by this optimizer.
 w.command(0,{kind:'stop',ids:[u.id]});assert.equal(u.job,'idle');assert(u.braced)
 const halted=graph(w);decision(w,true);assert(isDeepStrictEqual(graph(w),halted))
 // Genuine queued movement in navigable water is also untouched.
 const target={x:u.x,y:u.y+3}
 w.command(0,{kind:'go',what:'line',ids:[u.id],x:target.x*100,y:target.y*100})
 w.command(0,{kind:'go',what:'line',ids:[u.id],x:u.x*100,y:u.y*100,queue:true})
 assert.equal(u.job,'move');assert(u.route.length)
 const moved=graph(w);decision(w,true);assert(isDeepStrictEqual(graph(w),moved))
 console.log('Pass:',n,'seats, disconnected old pair, one real paid connected civilian cargo, normal delivery',load,'Steel in',ticks,'ticks, loaded/Stop/queue and save/clone')
 // A previously paid vessel stuck alone on another shore is not
 // instructed to use an impossible pair and is not teleported/refunded.
 const isolated=fixture(n),v=paidCargo(isolated,2),g=isolated.w
 const idle=graph(g);assert.equal(quote(g,planner=>planner.destination(v)),null)
 decision(g,true);assert(isDeepStrictEqual(graph(g),idle));assert.equal(v.job,'idle')
 // Even a previously issued impossible active empty route is untouched.
 const oldPair=snapshot(g)
 g.command(0,{kind:'go',what:'line',ids:[v.id],target:oldPair.other.id,x:oldPair.other.x*100,y:oldPair.other.y*100})
 assert.equal(v.job,'trade');const active=graph(g);decision(g,true);assert(isDeepStrictEqual(graph(g),active))
}
// Full scheduled city AI, not only the exported ordinary freight
// decision: paid producer and next actual civilian order on all sizes.
for(const n of [2,4,12]){
 const {w,p,ports}=fixture(n),[a,b,c]=ports
 const pulse=()=>{p.bot=true;do{w.step()}while((w.tick+19*7)%20!==0);p.bot=false}
 pulse()
 const first=w.tick,queued=queues(w)
 assert.equal(queued.length,1);assert(queued[0].port===a||queued[0].port===b)
 assert.deepEqual(queued[0].q.paid,price(p,'cargo'))
 for(let j=0;j<3;j++){
  pulse();const pending=queues(w)
  assert.equal(pending.length,1);assert.equal(pending[0].port,queued[0].port);assert.equal(pending[0].q.serial,queued[0].q.serial)
  assert.deepEqual(pending[0].q.paid,queued[0].q.paid)
 }
 wait(w,()=>vessels(w).length===1)
 pulse()
 const u=vessels(w)[0],home=w.ids[u.trade.home],peer=w.ids[u.trade.partner.id]
 assert.equal(u.job,'trade');assert((home===a||home===b)&&(peer===a||peer===b)&&home!==peer&&peer!==c)
 assert.equal(shared(components(w,home),components(w,peer)).length,1)
 console.log('Pass:',n,'seats, actual scheduled city pulse',first,'paid reachable container, next ordinary connected route at',w.tick)
}
// Multi-component producer ambiguity is deliberately not guessed.
{
 const {w,ports,p}=fixture(2,{multiple:true}),[a,b,c]=ports
 assert.equal(components(w,b).size,2,'actual legal port touches two separated water regions')
 assert.equal(shared(components(w,a),components(w,b)).length,1)
 assert.equal(shared(components(w,a),components(w,c)).length,0)
 const before=graph(w)
 assert.equal(quote(w,planner=>planner.productionChoice()?.port||null),null,'no pair of unambiguous existing producer/partner')
 decision(w);assert.equal(queues(w).length,0);assert(isDeepStrictEqual(graph(w),before))
 console.log('Pass: ambiguous real multi-component terminal never creates speculative paid cargo')
}
// A blocked/insufficient legal alternate does not authorize an extra
// purchase or replace an existing producer rally/queue.
for(const mode of ['reserve','held','cap','busy','rally','god']){
 const {w,p,ports}=fixture(),prior=snapshot(w)
 if(mode==='reserve')p.stock[1]=price(p,'cargo')[1]-1
 if(mode==='cap'){while(p.used+p.pending<p.cap){assert(w.spawn(p.hq,'worker'));w.recount()}assert.equal(p.used+p.pending,p.cap)}
 if(mode==='busy')for(const a of ports.filter(a=>a!==ports[2])){
  w.command(0,{kind:'train',what:'fishing',ids:[a.id]});assert(a.q.length)
 }
 if(mode==='rally')for(const a of ports.filter(a=>a!==ports[2])){w.command(0,{kind:'go',what:'line',ids:[a.id],x:(a.x+2)*100,y:(a.y+4)*100});assert(a.rally)}
 if(mode==='god')p.god=true
 const before=p.stock.slice(),spent=p.record.spent
 decision(w,mode==='held')
 if(mode==='god'){
  assert.equal(queues(w).length,1,'unchanged original mature God path')
  assert.deepEqual(queues(w)[0].q.paid,price(p,'cargo').map(()=>0))
 }else{assert.equal(queues(w).length,0,mode);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent)}
}
console.log('Pass: actual funds/cap, existing busy/rallied producers and unchanged mature God path')

for(const seats of [2,4,12])for(const mask of currentSharedMasks){
 const {w,p,ports}=fixture(seats);markShared(w.room,mask,true);const old=snapshot(w),before=p.stock.slice(),cost=price(p,'cargo')
 assert.equal(shared(components(w,old.dock),components(w,old.other)).length,0)
 p.bot=true;assert.equal(civilianCargoPlanner(w,p,old.ends,old.dock,old.other),null);p.bot=false
 decision(w);const q=queues(w);assert.equal(q.length,1);assert.equal(q[0].port,old.dock);assert.deepEqual(q[0].q.paid,cost);assert.deepEqual(p.stock,before.map((v,r)=>v-(cost[r]||0)))
 console.log('Shared legacy paid disconnected cargo producer',seats,mask,q[0].port.id,q[0].q.paid)
}
