// Abstract fictional area magic only: ordinary RTS civilian HP/labor,
// individual Faith, local eligibility, confirmed events and exact receipts.
import assert from 'node:assert/strict'
import {World,types,N,cell} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {CHARTER,CHARTER_COST,CHARTER_TIME,FAITH_START,FAITH_CAP,CHANNEL,EVENT_TIME,SPELLS,localInvoker,sanctuary,protectedAt,charterValue,report,charterReport,hushLabor} from '../engine/invocation.mjs'
import {standing,scale} from '../engine/investment.mjs'
import {workTicks,capacity} from '../engine/gathering.mjs'
import {assignment} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const setup={players:[{civ:3,bot:false},{civ:3,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1}
function arena(extra={}){
 const w=new World({...setup,...extra},true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();p.stock.fill(5000);w.recount()
 return {w,p}
}
const plus=(s,c,m=1)=>s.map((v,r)=>v+(c[r]||0)*m)
const up=(w,u,k,x=0,y=0,i=0,ids=[u.id])=>w.command(i,{kind:'up',what:k,ids,x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false})
const action=(w,u,kind,what='',x=0,y=0)=>w.command(u.i,{kind,what,ids:[u.id],x:x*100,y:y*100,target:0,queue:false,attack:false})
const run=(w,n)=>{while(n--)w.step()}
const until=(w,ok,limit=1200)=>{for(let i=0;i<limit&&!ok();i++)w.step();assert(ok(),'Timed out waiting for actual game state')}
const charter=(w,s)=>{up(w,s,CHARTER);assert(s.sanctuaryCharter);for(let j=0;j<CHARTER_TIME;j++)w.stepUnit(s);assert(sanctuary(s))}
const amount=CHARTER_COST.reduce((a,b)=>a+b,0)
// Actual paid installation + normal queue, independent national research,
// site completion, exact refund, optional one rare unit including queue.
{
 const {w,p}=arena(),a=w.add(0,'university',75,75),b=w.add(0,'university',83,75),enemy=w.add(1,'university',90,75),plan=w.add(0,'university',100,75,true)
 w.recount();const before=p.stock.slice(),base=standing(w,0),spent=p.record.spent
 assert(!w.orders(a).includes('invoker'));assert(!types.university.train.includes('invoker'))
 up(w,enemy,CHARTER);up(w,enemy,CHARTER,0,0,1);up(w,plan,CHARTER);up(w,a,CHARTER,0,0,0,[a.id,b.id]);action(w,a,'train','invoker')
 assert(!a.sanctuaryCharter&&!enemy.sanctuaryCharter&&!plan.sanctuaryCharter&&!a.q.length);assert.deepEqual(p.stock,before)
 p.stock[1]=119;up(w,a,CHARTER);assert(!a.sanctuaryCharter);p.stock=before.slice()
 up(w,a,CHARTER);assert.deepEqual(a.sanctuaryCharter.paid,CHARTER_COST);assert.deepEqual(p.stock,plus(before,CHARTER_COST,-1));assert.equal(p.record.spent,spent+amount)
 assert(!sanctuary(a)&&!protectedAt(w,a)&&!w.orders(a).includes('invoker'));assert.deepEqual(standing(w,0),base)
 up(w,a,CHARTER);assert.deepEqual(p.stock,plus(before,CHARTER_COST,-1))
 up(w,a,'sanctuaryCancel');assert(!a.sanctuaryCharter);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent)
 up(w,a,CHARTER);for(let j=0;j<CHARTER_TIME-1;j++)w.stepUnit(a);assert.equal(a.sanctuaryCharter.left,1);assert(!protectedAt(w,a));w.stepUnit(a)
 assert(protectedAt(w,a)&&protectedAt(w,{x:a.x+6,y:a.y})&&!protectedAt(w,{x:a.x+6.01,y:a.y}));assert.equal(charterValue(a),amount)
 assert.deepEqual(standing(w,0),[base[0]+amount*scale,base[1]]);assert(w.orders(a).includes('invoker')&&w.orders(a).includes('tools'));assert(!w.orders(b).includes('invoker'))
 const paid=p.stock.slice();up(w,a,'sanctuaryCancel');assert.deepEqual(p.stock,paid);assert(sanctuary(a))
 charter(w,b);const cost=price(p,'invoker'),stock=p.stock.slice();action(w,a,'train','invoker');assert.equal(a.q.length,1);assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,plus(stock,cost,-1));w.recount()
 assert.equal(p.pending,types.invoker.pop);action(w,b,'train','invoker');assert.equal(b.q.length,0);assert.deepEqual(p.stock,plus(stock,cost,-1))
 until(w,()=>w.owned.some(u=>u.k==='invoker'&&u.i===0),300)
 const inv=w.owned.find(u=>u.k==='invoker'&&u.i===0);assert(inv.invocation.faith>=FAITH_START&&inv.invocation.faith<=FAITH_START+1);assert.equal(types.invoker.damage,0);assert.equal(inv.invocation.cast,null)
 action(w,b,'train','invoker');assert.equal(b.q.length,0);assert(!w.owned.some(u=>u.i===1&&u.k==='invoker'))
 const initialFaith=inv.invocation.faith;run(w,10);assert.equal(inv.invocation.faith,initialFaith+10);run(w,FAITH_CAP);assert.equal(inv.invocation.faith,FAITH_CAP)
 // Permanent site loss removes protection and training; no refund after loss.
 const real=p.stock.slice();a.hp=0;w.recount();assert(!protectedAt(w,a));assert(!sanctuary(a));up(w,a,'sanctuaryCancel');assert.deepEqual(p.stock,real)
}
// Exact paid/free receipts even when God status changes during install.
{
 const {w,p}=arena(),a=w.add(0,'university',75,75),stock=p.stock.slice(),god=()=>w.command(0,{kind:'chat',what:'/god',ids:[],x:0,y:0})
 up(w,a,CHARTER);god();assert(p.god);up(w,a,'sanctuaryCancel');assert.deepEqual(p.savedStock,stock);assert.equal(p.record.spent,0)
 up(w,a,CHARTER);assert(a.sanctuaryCharter.paid.every(v=>v===0));god();up(w,a,'sanctuaryCancel');assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,0)
 god();up(w,a,CHARTER);w.stepUnit(a);assert(sanctuary(a)&&!charterValue(a));god();assert.deepEqual(p.stock,stock)
}
function spellArena(){
 const {w,p}=arena(),a=w.add(0,'university',107,100);charter(w,a)
 const inv=w.add(0,'invoker',94,100),own=w.add(0,'worker',98.5,100.5),rival=w.add(1,'worker',100.5,101.5),safe=w.add(1,'worker',102.5,100.5)
 const house=w.add(0,'home',98,98),mine=w.add(1,'mine',100,103),safeHouse=w.add(1,'home',103,100),unfinished=w.add(1,'home',101,98,true)
 inv.invocation.faith=FAITH_CAP;w.recount();return {w,p,a,inv,own,rival,safe,house,mine,safeHouse,unfinished}
}
{
 const {w,p,inv,own,rival,safe,house,mine,safeHouse,unfinished}=spellArena(),initial=inv.invocation.faith,point={x:100,y:100}
 assert(protectedAt(w,safe)&&protectedAt(w,safeHouse)&&!protectedAt(w,point))
 up(w,inv,'invokerHush',120,100);assert(inv.abilityOrder&&!inv.invocation.cast&&inv.invocation.faith===initial);action(w,inv,'stop');assert(!inv.abilityOrder)
 w.land[cell(99,100)]=0;up(w,inv,'invokerHush',99,100);assert(!inv.invocation.cast);w.land[cell(99,100)]=1
 up(w,inv,'invokerHush',103,100);assert(!inv.invocation.cast,'Protected center cast accepted')
 up(w,inv,'invokerHush',100,100,1);up(w,inv,'invokerHush',100,100,0,[inv.id,own.id]);assert(!inv.invocation.cast)
 inv.invocation.faith=449;up(w,inv,'invokerHush',100,100);assert(!inv.invocation.cast&&inv.invocation.faith===449);inv.invocation.faith=initial
 up(w,inv,'invokerHush',100,100);assert.equal(inv.invocation.cast.end,w.tick+CHANNEL);assert.equal(inv.invocation.faith,initial);assert(!own.invocationHushUntil&&!w.invocationEvents)
 up(w,inv,'invokerStone',100,100);assert.equal(inv.invocation.cast.kind,'invokerHush')
 run(w,CHANNEL-1);assert.equal(inv.invocation.faith,initial);assert(!own.invocationHushUntil)
 run(w,1);assert.equal(inv.invocation.faith,initial-SPELLS.invokerHush.cost);assert(!inv.invocation.cast)
 assert.equal(own.invocationHushUntil,w.tick+SPELLS.invokerHush.duration);assert.equal(rival.invocationHushUntil,own.invocationHushUntil);assert(!safe.invocationHushUntil)
 assert.equal(w.invocationEvents.length,1);assert.equal(w.invocationEvents[0].kind,'invokerHush');assert.equal(w.invocationEvents[0].t,w.tick)
 const before=inv.invocation.faith;run(w,EVENT_TIME);assert(!w.invocationEvents);assert.equal(inv.invocation.faith,before+EVENT_TIME)
 own.x=105;own.y=100;assert(!hushLabor(w,own));assert(!own.invocationHushUntil)
 run(w,SPELLS.invokerHush.duration);assert(!rival.invocationHushUntil,'Expired status not discarded')
 // A second explicit cast targets ordinary civilian game durability only.
 inv.invocation.faith=FAITH_CAP;house.hp=5;const mineHP=mine.hp,protectedHP=safeHouse.hp,unfinishedHP=unfinished.hp,hq=p.hq.hp
 up(w,inv,'invokerStone',100,100);run(w,CHANNEL)
 assert.equal(inv.invocation.faith,FAITH_CAP-SPELLS.invokerStone.cost);assert.equal(house.hp,1);assert.equal(mine.hp,mineHP-mine.max*SPELLS.invokerStone.fraction)
 assert.equal(safeHouse.hp,protectedHP);assert.equal(unfinished.hp,unfinishedHP);assert.equal(p.hq.hp,hq);assert.equal(w.invocationEvents[0].kind,'invokerStone')
}
// Real cancellation/interrupt/no-target and no spend on revalidation. No
// unsupported cast command may modify state, or affect a protected area.
{
 const {w,inv,own,rival}=spellArena();const start=inv.invocation.faith
 up(w,inv,'invokerHush',100,100);up(w,inv,'invokerCancel');assert(!inv.invocation.cast&&inv.invocation.faith===start)
 up(w,inv,'invokerHush',100,100);action(w,inv,'go','line',95,100);assert(!inv.invocation.cast&&inv.invocation.faith===start);action(w,inv,'stop')
 up(w,inv,'invokerHush',100,100);inv.hp-=1;run(w,1);assert(!inv.invocation.cast&&inv.invocation.faith===start)
 up(w,inv,'invokerHush',100,100);own.x=75;rival.x=75;run(w,CHANNEL);assert(!inv.invocation.cast&&inv.invocation.faith===start&&!w.invocationEvents)
 // A target may become protected during concentration; revalidate at end.
 own.x=98;up(w,inv,'invokerHush',100,100);const a=w.add(0,'university',102,100);charter(w,a);run(w,CHANNEL);assert(!inv.invocation.cast&&inv.invocation.faith===start&&!own.invocationHushUntil)
}
// Actual worker labor ticks: half work while hushed, no cargo, raw resource
// depletion or delivered stock change. Ordinary loaded return unaffected.
{
 const {w,p}=arena(),camp=w.add(0,'lumber',97,101),node=w.node(95,100,1),u=w.add(0,'worker',95.5,101.25)
 u.resource=1;u.task=assignment(node);u.job='gather';u.target=node.id;u.source=node.id;u.busy=workTicks(p,1)-2;u.invocationHushUntil=w.tick+120;w.recount()
 const base=clone(w);delete base.ids[u.id].invocationHushUntil;const old=node.stock,load=capacity(p)
 for(let t=1;t<=2;t++){w.tick=t;base.tick=t;w.work(u);base.work(base.ids[u.id])}
 assert.equal(base.ids[u.id].cargo,load);assert.equal(u.cargo||0,0);assert.equal(node.stock,old)
 for(let t=3;t<=4;t++){w.tick=t;w.work(u)}
 assert.equal(u.cargo,load);assert.equal(node.stock,old-load);assert.equal(base.ids[node.id].stock,node.stock)
 const stock=p.stock[1];u.x=camp.x+camp.size/2+.25;u.y=camp.y;u.job='return';u.target=camp.id;u.path=null;w.tick=5;w.work(u)
 assert.equal(u.cargo,0);assert.equal(p.stock[1],stock+load);assert.equal(node.stock,old-load)
 // Actual ordinary paid plan starts and advances at half labor; no new
 // purchase or additional cost when the status expires.
 const worker=w.add(0,'worker',110,109.5),s=w.add(0,'home',110,108,true);w.recount();w.order(worker,s.x,s.y,s)
 const first=s.build;for(let t=6;t<20&&s.build===first;t++){w.tick=t;w.work(worker)}assert(!s.plan&&s.build<first)
 worker.invocationHushUntil=120;const normal=clone(w);delete normal.ids[worker.id].invocationHushUntil
 const before=s.build;for(let t=20;t<24;t++){w.tick=t;normal.tick=t;w.work(worker);normal.work(normal.ids[worker.id])}
 assert(s.build<before);assert.equal(before-s.build,2);assert.equal(before-normal.ids[s.id].build,4)
}
// Excluded modes, other players and legacy state stay unchanged.
for(const flags of [{code:'online'},{watch:true},{city:true},{front:true},{stress:true},{mode:1,conquest:true},{mode:6,deathMatch:true},{mode:5,regicide:true},{victory:'hill'},{victory:'wonder'},{victory:'defend'}]){
 const {w,p}=arena(flags),a=w.add(0,'university',75,75),stock=p.stock.slice()
 assert(!localInvoker(w,p));assert(!w.owned.some(u=>u.k==='invoker'));assert(!w.orders(a).includes('invoker'));up(w,a,CHARTER);action(w,a,'train','invoker');assert(!a.sanctuaryCharter&&!a.q.length);assert.deepEqual(p.stock,stock)
 // A stale/foreign saved Sanctuary marker must not make a local-only
 // recruit appear in an excluded room, even with a completed charter.
 a.sanctuaryCharter={left:0,paid:CHARTER_COST.slice()};assert(sanctuary(a));assert(!w.orders(a).includes('invoker'));action(w,a,'train','invoker');assert(!a.q.length);assert.deepEqual(p.stock,stock)
}
// Save/clone active concentration, actual effect and late Timeline cancel.
{
 const {w,inv,own}=spellArena();up(w,inv,'invokerHush',100,100);run(w,10)
 const saved=decode(encode(w)),copied=clone(w)
 for(const g of [w,saved,copied])run(g,CHANNEL-10)
 for(const g of [saved,copied]){assert.deepEqual(g.ids[inv.id].invocation,inv.invocation);assert.equal(g.ids[own.id].invocationHushUntil,own.invocationHushUntil);assert.deepEqual(g.invocationEvents,w.invocationEvents)}
 const fx=spellArena(),start=clone(fx.w),tl=new Timeline(0,100)
 const add=(seq,stamp,what)=>tl.add({seat:0,seq,stamp,nonce:'invoke-'+seq},{kind:'up',what,ids:[fx.inv.id],x:10000,y:10000})
 const play=(g,end)=>{while(g.tick<end){for(const o of tl.due(g.tick))g.command(o.seat,o.c);g.step()}}
 assert.equal(add(1,0,'invokerHush'),3);play(fx.w,3);const checkpoint=clone(fx.w);play(fx.w,36);assert(fx.w.invocationEvents)
 assert.equal(add(2,100,'invokerCancel'),4);assert.equal(add(2,100,'invokerCancel'),-1);tl.rewind(3);play(checkpoint,36);tl.rewind();play(start,36)
 assert(!checkpoint.invocationEvents&&!start.invocationEvents);assert.deepEqual(checkpoint.ids[fx.inv.id].invocation,start.ids[fx.inv.id].invocation);assert.equal(checkpoint.ids[fx.inv.id].invocation.faith,FAITH_CAP)
}
console.log('Pass: actual paid Sanctuary, ordinary rare Invoker training/cap, personal Faith, valid/cancel/interrupt/revalidate and confirmed event, allied/rival civilian effects and universal protection, exact raw labor/cargo/build, local guards, save/clone/late replay')
// Actual local desktop TCP: build a real University on generated ground,
// paid charter install/cancel receipt, God sandbox completion, ordinary
// Invoker queue, then a real Faith cast confirmed in the visible snapshot.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'}),[socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+30000;let last;for(;;){while(inbox.length){const p=inbox.shift();if(p.units)last=p;if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out in actual Invoker bridge: '+JSON.stringify({note:last?.note,units:last?.units?.filter(u=>u[2]===0&&['worker','port','university','invoker','fishing'].includes(u[1])).map(u=>[...u.slice(0,17),u[34]?.invocation])}));await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
const order=(kind,what,ids,x=0,y=0,target=0)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false,attack:false}})
async function open(extra={}){send({op:'solo',name:'Invoker',civ:3,count:2,map:0,size:0,seed:198,resources:2,era:1,level:0,reveal:2,god:true,...extra});send({op:'speed',speed:1,pause:true});const init=await next(p=>p.init),state=await next(p=>p.stock&&p.pause);return {init,state}}
try{
 await next(p=>p.token==='token');let {init,state}=await open();assert(init.invoker&&!init.online&&!init.watch&&state.god)
 const worker=state.units.find(u=>u[1]==='worker'&&u[2]===0),home=state.units.find(u=>u[1]==='home'&&u[2]===0)
 assert(worker&&home);let quote
 for(let radius=8;radius<=16&&!quote;radius++)for(let j=0;j<12&&!quote;j++){
  const x=Math.round(home[3]+Math.cos(j*Math.PI/6)*radius),y=Math.round(home[4]+Math.sin(j*Math.PI/6)*radius)
  send({op:'check',k:'university',x,y,request:1});const q=await next(p=>p.check==='university');if(q.valid&&Math.hypot(q.x-home[3],q.y-home[4])>6.5)quote=q
 }
 assert(quote,'No legal University on real map')
 order('build','university',[worker[0]],quote.x,quote.y)
 const placed=await next(p=>p.units?.some(u=>u[1]==='university'&&u[2]===0&&u[9]>0)),id=placed.units.find(u=>u[1]==='university'&&u[2]===0)[0]
 send({op:'speed',speed:2,pause:false});await next(p=>p.units?.some(u=>u[0]===id&&!u[9]&&u[34]?.sanctuary))
 send({op:'speed',speed:1,pause:true});await next(p=>p.pause);order('chat','/god',[]);state=await next(p=>p.stock&&!p.god&&p.pause)
 const stock=state.stock.slice();order('up',CHARTER,[id]);const paid=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.sanctuary?.left===CHARTER_TIME));assert.deepEqual(paid.stock,plus(stock,CHARTER_COST,-1))
 order('up','sanctuaryCancel',[id]);const refunded=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.sanctuary?.installed===false));assert.deepEqual(refunded.stock,stock)
 order('chat','/god',[]);await next(p=>p.god);order('up',CHARTER,[id]);send({op:'speed',speed:2,pause:false});await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.sanctuary?.active&&u[17].includes('invoker')))
 order('train','invoker',[id]);const trained=await next(p=>p.units?.some(u=>u[1]==='invoker'&&u[2]===0&&u[34]?.invocation));const inv=trained.units.find(u=>u[1]==='invoker'&&u[2]===0);assert(inv[34].invocation.unlimited&&inv[34].invocation.faith===100&&inv[34].invocation.cap===100);assert(trained.invocationMarkers.includes(inv[0])&&trained.invocationMarkers.includes(id))
 order('chat','/god',[]);await next(p=>!p.god&&p.stock);order('go','line',[inv[0]],home[3],home[4]);await next(p=>p.units?.some(u=>u[0]===inv[0]&&Math.hypot(u[3]-home[3],u[4]-home[4])<7.5&&u[34]?.invocation?.faith>=65))
 order('up','invokerStone',[inv[0]],home[3],home[4]);await next(p=>p.units?.some(u=>u[0]===inv[0]&&u[34]?.invocation?.cast?.kind==='invokerStone'))
 const effect=await next(p=>p.invocationEvents?.some(e=>e.kind==='invokerStone'));assert(effect.units.find(u=>u[0]===home[0])[7]<home[7]);assert(effect.invocationEvents.some(e=>e.x===home[3]&&e.y===home[4]))
 // Friendly restoration is another real confirmed, separate cast. No fake
 // HP from an optimistic command, no repair order or extra resource charge.
 const damaged=effect.units.find(u=>u[0]===home[0])[7];await next(p=>p.units?.some(u=>u[0]===inv[0]&&u[34]?.invocation?.faith>=50))
 order('up','invokerMend',[inv[0]],home[3],home[4]);await next(p=>p.units?.some(u=>u[0]===inv[0]&&u[34]?.invocation?.cast?.kind==='invokerMend'))
 const mended=await next(p=>p.invocationEvents?.some(e=>e.kind==='invokerMend'));assert(mended.units.find(u=>u[0]===home[0])[7]>damaged);assert(mended.units.find(u=>u[0]===home[0])[7]<=home[7])
 // Actual TCP local roster confirms the new options and research receipts.
 send({op:'speed',speed:1,pause:true});const paused=await next(p=>p.stock&&p.pause),prior=paused.stock.slice(),f=paused.units.find(u=>u[0]===inv[0])[34].invocation;assert(f.options.invokerTide.water&&f.options.invokerMend&&!f.options.invokerMend.water)
 order('up','sanctuaryArchive',[id]);const archivePaid=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.sanctuary?.archive?.left===250));assert.deepEqual(archivePaid.stock,plus(prior,[0,90,60,0,180],-1))
 order('up','sanctuaryArchiveCancel',[id]);const archiveRefund=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.sanctuary?.archive?.installed===false));assert.deepEqual(archiveRefund.stock,prior)
 order('chat','/god',[]);await next(p=>p.god);order('up','sanctuaryArchive',[id]);send({op:'speed',speed:2,pause:false});const upgraded=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.sanctuary?.archive?.active));assert.equal(upgraded.units.find(u=>u[0]===id)[34].sanctuary.radius,8)
 order('chat','/god',[]);await next(p=>!p.god&&p.stock);order('go','line',[inv[0]],quote.x,quote.y);const nearArchive=await next(p=>p.units?.some(u=>u[0]===inv[0]&&u[34]?.invocation?.recharge===2&&u[34].invocation.faith>=55));order('chat','/god',[]);await next(p=>p.god)
 // Tidemirror through actual generated coast and fishing order. Check legal
 // sites via the same bridge quote used by the game, not fixture injection.
 let portQuote
 for(const [x,y] of [[22,50],[22,51],[23,45],[29,37],[25,41],[22,49],[22,52],[30,36]]){
  send({op:'check',k:'port',x,y,request:2});const q=await next(p=>p.check==='port');if(q.valid&&Math.hypot(q.x-quote.x,q.y-quote.y)>12){portQuote=q;break}
 }
 assert(portQuote,'No valid coastal civilian fishing port')
 const crew=nearArchive.units.filter(u=>u[1]==='worker'&&u[2]===0).sort((a,b)=>Math.hypot(a[3]-portQuote.x,a[4]-portQuote.y)-Math.hypot(b[3]-portQuote.x,b[4]-portQuote.y));assert(crew.length);order('build','port',crew.slice(0,3).map(u=>u[0]),portQuote.x,portQuote.y);await next(p=>p.units?.some(u=>u[1]==='port'&&u[2]===0));const dock=await next(p=>p.units?.some(u=>u[1]==='port'&&u[2]===0&&!u[9]));const port=dock.units.find(u=>u[1]==='port'&&u[2]===0&&!u[9]);order('train','fishing',[port[0]])
 const fishState=await next(p=>p.units?.some(u=>u[1]==='fishing'&&u[2]===0)),fish=fishState.units.find(u=>u[1]==='fishing'&&u[2]===0);order('up','fish',[fish[0]]);await next(p=>p.units?.some(u=>u[0]===fish[0]&&u[15]==='fish'))
 order('chat','/god',[]);await next(p=>!p.god&&p.stock)
 const land=Buffer.from(init.terrain,'base64'),n=init.n,ground=(x,y)=>land[Math.floor(x)+Math.floor(y)*n]>=128,spots=[]
 assert(!ground(fish[3],fish[4]));for(let y=Math.floor(fish[4])-7;y<=fish[4]+7;y++)for(let x=Math.floor(fish[3])-7;x<=fish[3]+7;x++){
  const px=x+.5,py=y+.5,d=Math.hypot(px-fish[3],py-fish[4]);if(d<3||d>7||!ground(px,py)||Math.hypot(px-port[3],py-port[4])<3)continue;spots.push({x:px,y:py,d:Math.hypot(px-home[3],py-home[4])})
 }
 spots.sort((a,b)=>a.d-b.d);assert(spots.length);order('go','line',[inv[0]],spots[0].x,spots[0].y);await next(p=>p.units?.some(u=>u[0]===inv[0]&&Math.hypot(u[3]-fish[3],u[4]-fish[4])<7.6&&u[34]?.invocation?.faith>=55))
 order('up','invokerTide',[inv[0]],fish[3],fish[4]);await next(p=>p.units?.some(u=>u[0]===inv[0]&&u[34]?.invocation?.cast?.kind==='invokerTide'))
 const tidal=await next(p=>p.invocationEvents?.some(e=>e.kind==='invokerTide')&&p.units?.some(u=>u[0]===fish[0]&&u[34]?.tide>0));assert(tidal.units.find(u=>u[0]===fish[0])[15]==='fish');console.log('Pass: actual TCP Archive/refund, Mending Light restoration and distinct water Tidemirror cast on generated-map fishing boat')
 for(const extra of [{watch:true},{mode:1,conquest:true},{mode:6},{mode:5},{city:true}]){const other=await open(extra);assert(!other.init.invoker&&!other.state.invocationEvents)}
 console.log('Pass: actual generated-map University placement, paid charter/refund, open Sanctuary Invoker training, personal Faith/confirmed visible Stonewake event, fixed and Watch exclusions')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
