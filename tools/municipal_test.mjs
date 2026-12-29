// Actual local civilian studies, ordinary payments, game labor and save/replay.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {FREIGHT_STUDIES} from '../engine/freight_research.mjs'
import {MUNICIPAL,municipalRoom,municipalLabor,municipalRepair} from '../engine/municipal.mjs'
import {civilianResearchGoal,CIVILIAN_STUDIES} from '../engine/civilian_research.mjs'
import {mature,measure} from './civilian_research_benchmark.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {Results} from '../engine/results.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const setup={players:[{civ:3,bot:false},{civ:3,bot:false}],seed:301,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:2}
function arena(extra={}){const w=new World({...setup,...extra},true);w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();for(const p of w.players)p.stock.fill(5000);w.recount();return w}
const order=(w,u,kind,what='',target=0)=>w.command(u.i,{kind,what,ids:[u.id],x:0,y:0,target,queue:false})
const stockMinus=(stock,cost)=>stock.map((v,r)=>v-cost[r])
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`)
const study=(w,a,k)=>{order(w,a,'train',k);assert.equal(a.q[0].k,k);for(let t=0;t<types[k].time*10;t++)w.stepUnit(a);assert(w.players[a.i].tech[k]);assert(!a.q.length)}
function construction(w,worker,site){w.order(worker,site.x,site.y,site);const old=site.build;for(let j=0;j<30&&site.build===old;j++){w.tick++;w.work(worker)}assert(!site.plan&&site.build<old);return old-site.build}
{
 const w=arena({era:0}),p=w.players[0],a=w.add(0,'university',75,75),b=w.add(0,'university',83,75),u=w.add(0,'worker',100,101.5),home=w.add(0,'home',100,100,true);w.recount();const stock=p.stock.slice()
 assert(!MUNICIPAL.some(k=>p.tech[k]));assert(MUNICIPAL.every(k=>w.orders(a).includes(k)));order(w,a,'train','sitePlanning');assert(!a.q.length);assert.deepEqual(p.stock,stock)
 p.era=2;order(w,a,'train','prefabrication');order(w,a,'train','buildingCare');assert(!a.q.length)
 // Queue and cancellation from normal paid receipt, including God switch.
 const paid=price(p,'sitePlanning'),spent=p.record.spent;order(w,a,'train','sitePlanning');assert.deepEqual(a.q[0].paid,paid);assert.deepEqual(p.stock,stockMinus(stock,paid));order(w,b,'train','sitePlanning');assert(!b.q.length)
 const god=()=>w.command(0,{kind:'chat',what:'/god',ids:[],x:0,y:0});god();order(w,a,'cancel','',a.q[0].serial);assert.deepEqual(p.savedStock,stock);assert.equal(p.record.spent,spent);god();assert.deepEqual(p.stock,stock)
 god();order(w,a,'train','sitePlanning');assert(a.q[0].paid.every(v=>!v));god();order(w,a,'cancel','',a.q[0].serial);assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent)
 // No bonus until actual study completion; one controlled normal build.
 order(w,a,'train','sitePlanning');for(let j=0;j<types.sitePlanning.time*10-1;j++)w.stepUnit(a);assert(!p.tech.sitePlanning);close(construction(w,u,home),1);w.stepUnit(a);assert(p.tech.sitePlanning&&!a.q.length)
 let before=home.build;for(let j=0;j<20;j++){w.tick++;w.work(u)}close(before-home.build,23)
 study(w,b,'prefabrication');before=home.build;for(let j=0;j<20;j++){w.tick++;w.work(u)}close(before-home.build,26)
 // New tech is an alternative baseline. Existing Hush still skips half
 // ticks, and real Workday is the max of the two instead of multiplying.
 const hero=w.add(0,'president',96,100);p.heroXp=75;hero.hit=-100;w.recount();order(w,hero,'up','communityWorkday');assert(p.workday)
 before=home.build;u.invocationHushUntil=w.tick+120;for(let j=0;j<4;j++){w.tick++;w.work(u)}close(before-home.build,3)
 delete u.invocationHushUntil;delete p.workday;study(w,a,'buildingCare');assert.equal(municipalRepair(w,p,u,home),4)
 // Repair a completed, damaged site. No free plan progress or foreign repair.
 home.build=0;home.hp=home.max-60;u.job='build';u.target=home.id;before=home.hp;for(let j=0;j<4;j++){w.tick++;w.work(u)}close(home.hp-before,20)
 assert.equal(municipalLabor(w,p,u,{k:'road'}),1);assert.equal(municipalRepair(w,p,u,{k:'road'}),4);assert.equal(municipalLabor(w,p,{k:'engineer'},{k:'home'}),1)
 assert.equal(p.record.spent,spent+MUNICIPAL.reduce((n,k)=>n+price(p,k).reduce((a,b)=>a+b,0),0))
 for(const saved of [clone(w),decode(encode(w))]){assert.deepEqual(saved.players[0].tech,p.tech);assert.deepEqual(saved.players[0].stock,p.stock);assert.equal(municipalRepair(saved,saved.players[0],saved.ids[u.id],saved.ids[home.id]),5)}
}
// Fixed/online and even all-standard-tech starts do not automatically grant
// the new optional studies or count unavailable choices in the results.
for(const flags of [{code:'online'},{city:true},{front:true},{stress:true},{mode:1,conquest:true},{mode:6,deathMatch:true},{mode:5,regicide:true},{victory:'hill'},{victory:'wonder'},{authored:true}]){
 const w=arena({...flags,era:3}),p=w.players[0],a=w.add(0,'university',75,75);w.recount();assert(!municipalRoom(w.room));assert(!MUNICIPAL.some(k=>p.tech[k]));const stock=p.stock.slice();for(const k of MUNICIPAL){assert(!w.orders(a).includes(k));order(w,a,'train',k)}assert(!a.q.length);assert.deepEqual(p.stock,stock)
 p.tech.prefabrication=true;p.tech.buildingCare=true;assert.equal(municipalLabor(w,p,{k:'worker'},{k:'home'}),1);assert.equal(municipalRepair(w,p,{k:'worker'},{k:'home'}),4)
 const result=new Results(w);result.close(w,p);assert(!result.rows[0].researched)
}
{
 const w=arena({era:3}),p=w.players[0];assert(municipalRoom(w.room));assert(!MUNICIPAL.some(k=>p.tech[k]));const result=new Results(w);result.close(w,p);assert.equal(result.rows[0].possible-result.rows[0].known,MUNICIPAL.length+FREIGHT_STUDIES.length)
 const watch=arena({watch:true});assert(municipalRoom(watch.room));assert(MUNICIPAL.every(k=>watch.orders(watch.add(0,'university',75,75)).includes(k)))
}
// Mature AI uses only affordable surplus and actual eligible builders; a
// housing shortage or missing working project cannot reserve these studies.
{
 const w=arena({players:[{civ:3,bot:true},{civ:3,bot:true}],watch:true}),p=w.players[0],a=w.add(0,'university',75,75),home=w.add(0,'home',100,100,true)
 const crew=Array.from({length:30},(_,i)=>w.add(0,'worker',90+i%6,85+Math.floor(i/6)));for(const u of crew.slice(0,5)){u.job='build';u.target=home.id}
 for(let j=0;j<6;j++)w.add(0,'flats',60+j*4,70);w.recount();const s={sites:w.owned.filter(o=>o.i===0&&o.b),workers:crew,done:{university:1},count:{},hired:new Set()};const m={threats:[]},stock=p.stock.slice();assert.deepEqual(civilianResearchGoal(w,p,m,s),price(p,'sitePlanning'));assert.equal(m.studyGoal,'sitePlanning');assert.deepEqual(p.stock,stock)
 p.stock[0]=price(p,'sitePlanning')[0];m.studyGoal=null;assert.equal(civilianResearchGoal(w,p,m,s),null);assert(!m.studyPlan);p.stock=stock.slice();p.cap=p.used+2;assert.equal(civilianResearchGoal(w,p,m,s),null);w.recount();assert.deepEqual(civilianResearchGoal(w,p,m,s),price(p,'sitePlanning'));study(w,a,'sitePlanning');assert(p.tech.sitePlanning)
}
// Actual peaceful seeded AI pulse (not direct forced order): a mature town
// with all other civilian research known, several ordinary civilian projects
// and discretionary surplus must select and pay Site Planning itself.
{
 const w=mature(2,151),p=w.players[0];p.era=2;p.stock.fill(3000);for(const k of CIVILIAN_STUDIES)if(!MUNICIPAL.includes(k))p.tech[k]=true
 const place=(k,unfinished=false)=>{const h=p.hq;for(let r=6;r<26;r++)for(let y=-r;y<=r;y++)for(const x of [-r,r]){const s=w.snap(k,h.x+x,h.y+y);if(w.site(k,s,p.id))return w.add(p.id,k,s.x,s.y,unfinished)}throw Error('No ordinary municipal test site')}
 const a=place('university'),site=place('home',true);const crew=w.owned.filter(u=>u.i===0&&u.k==='worker').slice(0,6);for(const u of crew)w.order(u,site.x,site.y,site);w.recount()
 const observed=measure(w,100);assert(observed.orders.some(([,seat,key])=>seat===0&&key==='sitePlanning'),JSON.stringify(observed));assert(observed.reserve.repeatPurchases===0);assert(a.q.some(q=>q.k==='sitePlanning')||p.tech.sitePlanning)
}
// Late Timeline cancellation of an ordinary paid local research order.
{
 const w=arena(),a=w.add(0,'university',75,75),p=w.players[0];w.recount();const start=clone(w),tl=new Timeline(0,100),prior=p.record.spent
 const add=(seq,stamp,c)=>tl.add({seat:0,seq,stamp,nonce:'municipal-'+seq},c),play=(g,n)=>{while(g.tick<n){for(const o of tl.due(g.tick))g.command(o.seat,o.c);g.step()}}
 assert.equal(add(1,0,{kind:'train',what:'sitePlanning',ids:[a.id],x:0,y:0}),3);play(w,3);const checkpoint=clone(w);play(w,10);assert(a.q.length&&p.record.spent>prior)
 assert.equal(add(2,100,{kind:'cancel',what:'',ids:[a.id],target:0,x:0,y:0}),4);tl.rewind(3);play(checkpoint,10);tl.rewind();play(start,10)
 assert(!checkpoint.ids[a.id].q.length&&!start.ids[a.id].q.length);assert.equal(checkpoint.players[0].record.spent,prior);assert.deepEqual(checkpoint.players[0].stock,start.players[0].stock)
}
console.log('Pass: actual municipal paid studies, epoch/requirements/receipts, worker build +15/30% and Workday/Hush max, repair +25%, AI surplus, excluded/all-tech and save/clone/replay')
// Real local desktop bridge: create a University on generated legal ground;
// paid ordinary queue / cancellation, God sandbox completion, actual Watch
// scope and unavailable fixed mode. Node engine remains authoritative.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'}),[socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()});const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+30000;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out in local Municipal bridge');await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
const command=(kind,what,ids,x=0,y=0,target=0)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false}})
async function open(extra={}){send({op:'solo',name:'Municipal',civ:3,count:2,map:0,size:0,seed:198,resources:2,era:2,level:0,reveal:2,god:true,...extra});send({op:'speed',speed:1,pause:true});return {init:await next(p=>p.init),state:await next(p=>p.stock&&p.pause)}}
try{await next(p=>p.token==='token');const {init,state}=await open();assert(init.municipalWorks);const worker=state.units.find(u=>u[1]==='worker'&&u[2]===0),home=state.units.find(u=>u[1]==='home'&&u[2]===0);let quote
 for(let r=8;r<=16&&!quote;r++)for(let j=0;j<12&&!quote;j++){send({op:'check',k:'university',x:Math.round(home[3]+Math.cos(j*Math.PI/6)*r),y:Math.round(home[4]+Math.sin(j*Math.PI/6)*r),request:1});const q=await next(p=>p.check==='university');if(q.valid)quote=q}
 assert(quote);command('build','university',[worker[0]],quote.x,quote.y);send({op:'speed',speed:2,pause:false});const built=await next(p=>p.units?.some(u=>u[1]==='university'&&u[2]===0&&!u[9]));const a=built.units.find(u=>u[1]==='university'&&u[2]===0);assert(MUNICIPAL.every(k=>a[17].includes(k)));assert(built.locks.prefabrication&&built.locks.buildingCare)
 send({op:'speed',speed:1,pause:true});await next(p=>p.pause);command('chat','/god',[]);const paused=await next(p=>p.pause&&!p.god&&p.stock);const stock=paused.stock.slice();command('train','sitePlanning',[a[0]]);const queued=await next(p=>p.units?.some(u=>u[0]===a[0]&&u[18].some(q=>q[0]==='sitePlanning')));assert.deepEqual(queued.stock,stockMinus(stock,types.sitePlanning.cost));const serial=queued.units.find(u=>u[0]===a[0])[18].find(q=>q[0]==='sitePlanning')[2];command('cancel','',[a[0]],0,0,serial);const refunded=await next(p=>p.units?.some(u=>u[0]===a[0]&&!u[18].length));assert.deepEqual(refunded.stock,stock)
 command('chat','/god',[]);await next(p=>p.god);command('train','sitePlanning',[a[0]]);send({op:'speed',speed:2,pause:false});const completed=await next(p=>p.tech?.sitePlanning);assert(!completed.locks.prefabrication&&!completed.locks.buildingCare);command('train','prefabrication',[a[0]]);await next(p=>p.tech?.prefabrication);command('train','buildingCare',[a[0]]);await next(p=>p.tech?.buildingCare)
 const watch=await open({watch:true,count:12});assert(watch.init.municipalWorks&&watch.init.watch&&watch.init.players.length===12);send({op:'speed',speed:8,pause:false});await next(p=>p.tick>=20&&p.board?.length===12)
 for(const extra of [{mode:1,conquest:true},{mode:6},{city:true}]){const other=await open(extra);assert(!other.init.municipalWorks&&!MUNICIPAL.some(k=>other.state.tech?.[k]||other.state.locks?.[k]))}
 console.log('Pass: actual generated-map University queue, paid receipt/refund, progression prerequisites, completed three studies, live twelve-seat Watch and fixed-mode exclusion')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
