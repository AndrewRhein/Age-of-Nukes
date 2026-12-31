// Genuine fictional civilian road/sea freight pickups and return receipts.
import assert from 'node:assert/strict'
import {World,types,cell,nations} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {trait} from '../engine/doctrine.mjs'
import {FREIGHT_STUDIES,freightBonus,freightResearchRoom} from '../engine/freight_research.mjs'
import {startTrade,tradeStep,paved,freightReport} from '../engine/trade.mjs'
import {Results} from '../engine/results.mjs'
import {civilianResearchGoal,CIVILIAN_STUDIES} from '../engine/civilian_research.mjs'
import {measure} from './civilian_research_benchmark.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const options={players:[{civ:1,bot:false},{civ:3,bot:false}],seed:301,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:2,victory:'prosperity'}
function arena(extra={}){const w=new World({...options,...extra},true);w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();for(const p of w.players)p.stock.fill(5000);w.recount();w.results=new Results(w);return w}
const order=(w,u,kind,what='',o={})=>w.command(u.i,{kind,what,ids:[u.id],x:100*(o.x||0),y:100*(o.y||0),target:o.id||0,queue:false})
const minus=(stock,cost)=>stock.map((v,r)=>v-cost[r])
const run=(w,n,done)=>{for(let i=0;i<n;i++){w.step();if(done())return true}return false}
const study=(w,a,k)=>{order(w,a,'train',k);assert.equal(a.q[0].k,k);for(let i=0;i<types[k].time*10;i++)w.stepUnit(a);assert(w.players[a.i].tech[k]&&!a.q.length)}
const baseFor=(kind,d)=>Math.max(1,Math.round(d*(.56+d/105)*(kind==='cargo'?1.4:.35)))
const road=(w,x,y)=>w.add(0,'road',x+1,y+1)
function terminals(w,kind){const land=kind==='trade',k=land?'market':'port';if(!land){w.land.fill(0);w.terrain.fill(-9);w.layoutChanged()};const a=w.add(0,k,60,100),b=w.add(1,k,140,100);if(land)for(let x=62;x<=136;x+=2)road(w,x,100);w.recount();return [a,b]}
for(const kind of ['trade','cargo']){
 const w=arena(),p=w.players[0],[a,b]=terminals(w,kind),k=kind==='trade'?'roadFreight':'oceanManifests',other=kind==='trade'?'oceanManifests':'roadFreight'
 assert.equal(trait(p,'trade'),1.2);const base=baseFor(kind,80),old=Math.round(base*1.2),expected=Math.round(base*1.35);assert.notEqual(expected,Math.round(base*1.2*1.15))
 assert(w.orders(a).includes(k)&&!w.orders(a).includes(other));p.era=types[k].age-1;order(w,a,'train',k);assert(!a.q.length);p.era=2
 // Legal paid queue and refund within the genuine Prosperity race.
 const stock=p.stock.slice(),cost=price(p,k),spent=p.record.spent;order(w,a,'train',k);assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,minus(stock,cost));order(w,a,'cancel','',{id:a.q[0].serial});assert.equal(p.record.spent,spent);assert.deepEqual(p.stock,stock)
 // Actual complete route and genuine first pickup with the pre-study amount.
 order(w,a,'go','',b);const vessel=w.spawn(a,kind);assert(vessel?.trade);w.recount();assert.equal(vessel.trade.value,old)
 assert(run(w,4500,()=>vessel.trade.load>0),'Original freight never reached live partner');assert.equal(vessel.trade.load,old);assert.equal(p.stock[2],stock[2]);assert.equal(w.results.rows[0].income[2],0)
 study(w,a,k);assert(p.tech[k]);assert.equal(vessel.trade.load,old);assert.equal(vessel.trade.value,old);assert.equal(freightBonus(w,p,kind),.15);assert.equal(freightBonus(w,p,kind==='trade'?'cargo':'trade'),0)
 const afterPaid=p.stock[2],prior=w.results.rows[0].income[2];for(const c of [clone(w),decode(encode(w))]){assert(c.players[0].tech[k]);assert.deepEqual(freightReport(c.ids[vessel.id],0),freightReport(vessel,0))}
 assert(run(w,4500,()=>p.stock[2]>afterPaid),'Original loaded freight never returned');assert.equal(p.stock[2],afterPaid+old);assert.equal(w.results.rows[0].income[2],prior+old);assert.equal(vessel.trade.load,0)
 // The next genuine partner pickup alone sees the research and additive
 // national value. No credit at pickup and no extra on a second home tick.
 assert(run(w,4500,()=>vessel.trade.load>0),'New freight never arrived');assert.equal(vessel.trade.load,expected);assert.equal(vessel.trade.value,expected);assert.equal(p.stock[2],afterPaid+old);assert.equal(w.results.rows[0].income[2],prior+old)
 const pre=w.prosperity.earned[0],income=w.results.rows[0].income.slice();assert(run(w,4500,()=>p.stock[2]>afterPaid+old),'Researched freight never returned');assert.equal(p.stock[2],afterPaid+old+expected);assert.equal(w.results.rows[0].income[2],prior+old+expected)
 const totals=w.results.rows[0].freightDelivered
 assert.deepEqual(totals,kind==='trade'?{truckTrips:2,truckSteel:old+expected,shipTrips:0,shipSteel:0}:{truckTrips:0,truckSteel:0,shipTrips:2,shipSteel:old+expected})
 const allGross=w.results.rows[0].income.reduce((n,v,r)=>n+v-income[r],0);assert.equal(w.prosperity.earned[0]-pre,Math.round(allGross*1000));assert.equal(vessel.trade.load,0);const done=p.stock[2];tradeStep(w,vessel);assert.equal(p.stock[2],done)
 // Reassign a fresh route to the same genuine terminal; no cargo is issued
 // by the order and no old report fields or route constraints change.
 const u=w.add(0,kind,65,101.5);u.home=a.id;assert(startTrade(w,u,b));assert.equal(u.trade.value,expected);assert.equal(u.trade.load,0);assert.equal(p.stock[2],done);if(kind==='trade')assert(paved(w,cell(u.x,u.y)))
}
// A half-Steel additive US boundary (base 10 -> 13.5) rounds once to 14,
// never down to 13 due to binary addition error, and not from prior cargo.
{
 const w=arena(),p=w.players[0],a=w.add(0,'market',60,100),b=w.add(1,'market',93,100),u=w.add(0,'trade',65,100);w.recount();assert.equal(baseFor('trade',33),10);study(w,a,'roadFreight');u.home=a.id;assert(startTrade(w,u,b));assert.equal(u.trade.value,14)
}
// Ordinary local sandbox God receipt transitions are separate from the
// Prosperity race, which deliberately disables God mode.
{
 const w=arena({victory:'conquest'}),p=w.players[0],a=w.add(0,'market',60,100),b=w.add(0,'port',70,100);w.recount();const stock=p.stock.slice(),spent=p.record.spent,god=()=>w.command(0,{kind:'chat',what:'/god',ids:[],x:0,y:0})
 for(const [site,k] of [[a,'roadFreight'],[b,'oceanManifests']]){order(w,site,'train',k);god();assert(p.god);order(w,site,'cancel','',{id:site.q[0].serial});assert.deepEqual(p.savedStock,stock);god();assert.deepEqual(p.stock,stock);god();order(w,site,'train',k);assert(site.q[0].paid.every(v=>v===0));god();order(w,site,'cancel','',{id:site.q[0].serial});assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent)}
}
// Fixed/online rooms retain their exact prior route pricing even if a stale
// tech flag exists. All-tech starts never grant these optional local studies.
for(const flags of [{code:'online'},{city:true},{front:true},{stress:true},{mode:1,conquest:true},{mode:6,deathMatch:true},{mode:5,regicide:true},{victory:'hill'},{victory:'wonder'},{authored:true}]){
 const w=arena({...flags,era:3}),p=w.players[0],a=w.add(0,'market',60,100),b=w.add(1,'market',140,100),s=w.add(0,'port',70,120);w.recount();assert(!freightResearchRoom(w.room));assert(!FREIGHT_STUDIES.some(k=>p.tech[k]));const stock=p.stock.slice();order(w,a,'train','roadFreight');order(w,s,'train','oceanManifests');assert(!a.q.length&&!s.q.length);assert.deepEqual(p.stock,stock);assert(!w.orders(a).includes('roadFreight')&&!w.orders(s).includes('oceanManifests'))
 p.tech.roadFreight=true;p.tech.oceanManifests=true;const u=w.add(0,'trade',65,100);u.home=a.id;assert(startTrade(w,u,b));assert.equal(u.trade.value,Math.round(baseFor('trade',80)*1.2));assert.equal(freightBonus(w,p,'cargo'),0)
}
// Neutral France and the UK's new commerce bonus both remain eligible for
// optional freight studies after a local all-standard-tech start. The study
// adds to, rather than compounds, the independent national multiplier.
for(const [name,national] of [['France',1],['United Kingdom',1.1]]){
 const civ=nations.findIndex(n=>n[0]===name);assert(civ>=0,name)
 const w=arena({players:[{civ},{civ}],era:3}),p=w.players[0],[a,b]=terminals(w,'trade')
 assert.equal(trait(p,'trade')||1,national)
 assert(!FREIGHT_STUDIES.some(k=>p.tech[k]))
 const base=baseFor('trade',80),original=Math.round(base*national),expected=Math.round(base*(national+.15))
 if(name==='United Kingdom')assert.notEqual(expected,Math.round(base*national*1.15))
 const route=()=>{const u=w.add(0,'trade',65,100);u.home=a.id;assert(startTrade(w,u,b));assert.equal(u.trade.load,0);return u}
 const prior=route();assert.equal(prior.trade.value,original)
 study(w,a,'roadFreight');assert.equal(prior.trade.value,original)
 assert.equal(freightBonus(w,p,'trade'),.15)
 const studied=route();assert.equal(studied.trade.value,expected)
}
// Mature actual AI budgets only for a useful working civilian fleet, never
// enough from mere parked or stalled vehicles or with essentials unfunded.
{
 const w=arena({players:[{civ:3,bot:true},{civ:3,bot:true}],watch:true}),p=w.players[0],[a,b]=terminals(w,'trade');for(let j=0;j<6;j++)w.add(0,'flats',60+j*4,70)
 const crew=Array.from({length:30},(_,i)=>w.add(0,'worker',90+i%6,85+Math.floor(i/6))),trucks=Array.from({length:3},(_,i)=>w.add(0,'trade',65+i*2,101.5));for(const u of trucks){u.home=a.id;startTrade(w,u,b)}w.recount()
 const s={own:w.owned.filter(o=>o.i===0),sites:w.owned.filter(o=>o.i===0&&o.b),workers:crew,done:{market:1},count:{}};const m={threats:[]},stock=p.stock.slice();assert.deepEqual(civilianResearchGoal(w,p,m,s),price(p,'roadFreight'));assert.equal(m.studyGoal,'roadFreight');assert.deepEqual(p.stock,stock)
 for(const u of trucks)u.retryAt=w.tick+40;m.studyGoal=null;assert.equal(civilianResearchGoal(w,p,m,s),null);for(const u of trucks)u.retryAt=0;p.stock[2]=price(p,'roadFreight')[2];assert.equal(civilianResearchGoal(w,p,m,s),null);p.stock=stock;assert.deepEqual(civilianResearchGoal(w,p,m,s),price(p,'roadFreight'))
 // Actual peaceful AI pulse with other civilian progression already known.
 for(const k of CIVILIAN_STUDIES)if(!FREIGHT_STUDIES.includes(k))p.tech[k]=true
 const observed=measure(w,100);assert(observed.orders.some(([,seat,key])=>seat===0&&key==='roadFreight'),JSON.stringify(observed));assert.equal(observed.reserve.repeatPurchases,0);assert(a.q.some(q=>q.k==='roadFreight')||p.tech.roadFreight)
}
// Actual late Timeline correction cancels a genuine research queue rather
// than leaving a paid ghost bonus in a reconstructed local world.
{
 const w=arena(),a=w.add(0,'market',75,75),p=w.players[0];w.recount();const start=clone(w),tl=new Timeline(0,100),prior=p.record.spent
 const add=(seq,stamp,c)=>tl.add({seat:0,seq,stamp,nonce:'freight-'+seq},c),play=(g,n)=>{while(g.tick<n){for(const o of tl.due(g.tick))g.command(o.seat,o.c);g.step()}}
 assert.equal(add(1,0,{kind:'train',what:'roadFreight',ids:[a.id],x:0,y:0}),3);play(w,3);const checkpoint=clone(w);play(w,10);assert(a.q.length&&p.record.spent>prior)
 assert.equal(add(2,100,{kind:'cancel',what:'',ids:[a.id],target:0,x:0,y:0}),4);tl.rewind(3);play(checkpoint,10);tl.rewind();play(start,10);assert(!checkpoint.ids[a.id].q.length&&!start.ids[a.id].q.length);assert.equal(checkpoint.players[0].record.spent,prior);assert.deepEqual(checkpoint.players[0].stock,start.players[0].stock);assert(!checkpoint.players[0].tech.roadFreight)
}
console.log('Pass: genuine road/sea old and researched pickups/returns, independent additive national rate, exact cargo and race/result credit, ordinary receipts, AI discretion, excluded/legacy, save/clone/Timeline')
// Real local desktop TCP, legal Market/Naval Yard placement, paid research
// and completion. Actual World route coverage above handles round trips.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'}),[socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()});const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+35000;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out in local freight research bridge');await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
const command=(kind,what,ids,x=0,y=0,target=0)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false}})
async function open(extra={}){send({op:'solo',name:'Freight research',civ:3,count:2,map:0,size:0,seed:198,resources:2,era:2,level:0,reveal:2,god:true,...extra});send({op:'speed',speed:1,pause:true});return {init:await next(p=>p.init),state:await next(p=>p.stock&&p.pause)}}
try{await next(p=>p.token==='token');const {init,state}=await open();assert(init.freightResearch);const home=state.units.find(u=>u[1]==='home'&&u[2]===0);let built=state
 for(const [facility,k] of [['market','roadFreight'],['port','oceanManifests']]){
  let quote;const points=[];if(facility==='market'){for(let r=8;r<=16;r++)for(let j=0;j<12;j++)points.push([Math.round(home[3]+Math.cos(j*Math.PI/6)*r),Math.round(home[4]+Math.sin(j*Math.PI/6)*r)])}else points.push([22,50],[22,51],[23,45],[29,37],[25,41],[22,49],[22,52],[30,36])
  for(const [x,y] of points){send({op:'check',k:facility,x,y,request:1});const q=await next(p=>p.check===facility);if(q.valid){quote=q;break}}assert(quote,facility)
  const crew=built.units.filter(u=>u[1]==='worker'&&u[2]===0).sort((a,b)=>Math.hypot(a[3]-quote.x,a[4]-quote.y)-Math.hypot(b[3]-quote.x,b[4]-quote.y));assert(crew.length)
  command('build',facility,crew.slice(0,3).map(u=>u[0]),quote.x,quote.y);send({op:'speed',speed:2,pause:false});built=await next(p=>p.units?.some(u=>u[1]===facility&&u[2]===0&&!u[9]));const a=built.units.find(u=>u[1]===facility&&u[2]===0&&!u[9]);assert(a[17].includes(k))
  send({op:'speed',speed:1,pause:true});await next(p=>p.pause);command('chat','/god',[]);const paused=await next(p=>p.pause&&!p.god&&p.stock),stock=paused.stock.slice();command('train',k,[a[0]]);const queued=await next(p=>p.units?.some(u=>u[0]===a[0]&&u[18].some(q=>q[0]===k)));assert.deepEqual(queued.stock,minus(stock,types[k].cost));const serial=queued.units.find(u=>u[0]===a[0])[18].find(q=>q[0]===k)[2];command('cancel','',[a[0]],0,0,serial);const refund=await next(p=>p.units?.some(u=>u[0]===a[0]&&!u[18].length));assert.deepEqual(refund.stock,stock)
  command('chat','/god',[]);await next(p=>p.god);command('train',k,[a[0]]);send({op:'speed',speed:2,pause:false});built=await next(p=>p.tech?.[k]);assert(!built.units.find(u=>u[0]===a[0])[17].includes(k))
 }
 const watch=await open({watch:true,count:12});assert(watch.init.freightResearch&&watch.init.watch&&watch.init.players.length===12);send({op:'speed',speed:8,pause:false});await next(p=>p.tick>=20&&p.board?.length===12)
 for(const extra of [{mode:1,conquest:true},{mode:6},{city:true}]){const other=await open(extra);assert(!other.init.freightResearch&&!FREIGHT_STUDIES.some(k=>other.state.tech?.[k]||other.state.locks?.[k]))}
 console.log('Pass: actual generated-map Market and Naval Yard paid queue/refund, genuine research completion, live 12-seat Watch and fixed-mode exclusion')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
