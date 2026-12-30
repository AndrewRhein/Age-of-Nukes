// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World,cell,N,types} from '../engine/sim.mjs'
import {CHOICES,COST,DURATION,report,depotAnnex,accepts,value} from '../engine/depot_annex.mjs'
import {dropFor,deliver,nearestDrop,access} from '../engine/economy.mjs'
import {standing,scale} from '../engine/investment.mjs'
import {report as prosperity} from '../engine/prosperity.mjs'
import {workTicks,capacity} from '../engine/gathering.mjs'
import {Results} from '../engine/results.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const setup={players:[{civ:3,bot:false},{civ:3,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,resources:2,era:1}
function arena(extra={}){
 const w=new World({...setup,...extra}),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();p.stock.fill(2000);w.results=new Results(w)
 // Own HQ is far away from the actual camp/worker route. Other starting
 // harvesters and hero cannot introduce extra income in this fixture.
 p.hq.x=40;p.hq.y=40;w.footprint(p.hq,j=>w.block[j]=p.hq.id)
 const u=w.add(0,'worker',92.5,90.5);w.recount();return {w,p,u}
}
const command=(w,site,key,seat=0,ids=[site.id])=>w.command(seat,{kind:'up',what:key,ids,x:0,y:0,target:0})
const add=(a,b,m=1)=>a.map((v,i)=>v+(b[i]||0)*m)
const amount=COST.reduce((a,b)=>a+b,0)
const run=(w,n)=>{while(n--)w.step()}
const until=(w,check,max=500)=>{for(let i=0;i<max&&!check();i++)w.step();assert(check(),'Timed out waiting for ordinary worker delivery')}
const install=(w,camp,key)=>{command(w,camp,key);for(let i=0;i<DURATION;i++)w.stepUnit(camp);assert.equal(camp.depotAnnex.left,0)}
const state=(w,p)=>({stock:p.stock.slice(),income:p.record.income,spent:p.record.spent,score:standing(w,p.id),race:prosperity(w)?.earned?.[p.id]??0,tech:{...p.tech},ticks:[0,1,2].map(r=>workTicks(p,r)),load:capacity(p)})
// All six possible specializations use the original/extra resource only.
// Test actual access, explicit right-click, ordinary route, physical cargo,
// raw stock and Prosperity accounting (no synthetic income).
for(const [base,k] of ['farm','lumber','mine'].entries())for(const [key,r] of Object.entries(CHOICES)){
 if(r===base)continue
 const {w,p,u}=arena({victory:'prosperity',minutes:90}),camp=w.add(0,k,92,92),rival=w.add(1,k,103,103)
 w.recount();const before=state(w,p)
 assert(dropFor(u,camp,base));assert.equal(dropFor(u,camp,r),false);assert(!dropFor(u,rival,base))
 assert.equal(report(p,camp).base,base);assert(!Object.hasOwn(report(p,camp).options,Object.keys(CHOICES)[base]))
 command(w,camp,Object.keys(CHOICES)[base]);assert(!camp.depotAnnex)
 command(w,camp,key);assert.equal(camp.depotAnnex.left,DURATION);assert.deepEqual(camp.depotAnnex.paid,COST)
 assert.deepEqual(p.stock,add(before.stock,COST,-1));assert.equal(p.record.spent,before.spent+amount)
 assert.equal(value(camp),0);assert.deepEqual(standing(w,p.id),before.score)
 assert(!accepts(camp,r)&&!dropFor(u,camp,r));assert.equal(p.record.income,before.income)
 command(w,camp,key);command(w,camp,Object.keys(CHOICES).find(k=>CHOICES[k]!==base&&CHOICES[k]!==r));assert.deepEqual(p.stock,add(before.stock,COST,-1))
 for(let i=0;i<DURATION-1;i++)w.stepUnit(camp)
 assert.equal(camp.depotAnnex.left,1);assert(!dropFor(u,camp,r))
 w.stepUnit(camp);assert.equal(camp.depotAnnex.left,0);assert(accepts(camp,r)&&dropFor(u,camp,r));assert(dropFor(u,camp,base))
 const other=[0,1,2].find(v=>v!==base&&v!==r);assert(!dropFor(u,camp,other));assert(!dropFor(u,camp,3))
 assert.deepEqual(standing(w,p.id),[before.score[0]+amount*scale,before.score[1]])
 assert.equal(p.record.income,before.income);assert.equal(prosperity(w).earned[p.id],before.race);assert.deepEqual(p.tech,before.tech)
 assert.deepEqual([0,1,2].map(r=>workTicks(p,r)),before.ticks);assert.equal(capacity(p),before.load)
 command(w,camp,'annexCancel');command(w,camp,key);assert.deepEqual(p.stock,add(before.stock,COST,-1))
 for(const resource of [base,r]){
  u.x=88.5;u.y=92.5;u.cargo=17.5;u.carry=resource;u.resource=resource;u.task=null;u.path=null
  assert(access(w,u,camp));assert.equal(nearestDrop(w,u),camp)
  const stock=p.stock[resource],income=w.results.rows[0].income[resource],race=prosperity(w).earned[p.id]
  if(resource===base)assert(deliver(w,u))
  else w.command(0,{kind:'go',what:'line',ids:[u.id],x:camp.x*100,y:camp.y*100,target:camp.id,queue:false,attack:false})
  assert.equal(u.job,'return');assert.equal(u.target,camp.id)
  until(w,()=>!u.cargo)
  assert.equal(p.stock[resource],stock+17.5);assert.equal(w.results.rows[0].income[resource],income+17.5)
  assert.equal(prosperity(w).earned[p.id],race+17.5)
  run(w,4);assert.equal(p.stock[resource],stock+17.5,'Repeated deposit')
 }
 camp.hp=0;w.recount();assert(!dropFor(u,camp,r));assert.equal(value(camp),0);assert.equal(standing(w,p.id)[0],before.score[0]-types[k].cost.reduce((a,b)=>a+b,0)*scale)
}
// An unreachable camp remains inaccessible even when its new resource is
// accepted. A worker reroutes through ordinary reachability, no teleport.
{
 const {w,p,u}=arena(),camp=w.add(0,'lumber',92,92);install(w,camp,'annexSteel')
 for(let y=0;y<N;y++)w.land[cell(90,y)]=0
 w.layoutChanged();u.x=88.5;u.y=92.5;u.cargo=7.25;u.carry=2;u.task=null
 assert(dropFor(u,camp)&&!access(w,u,camp));assert.notEqual(nearestDrop(w,u),camp)
 const stock=p.stock[2];assert(deliver(w,u));assert.equal(u.target,p.hq.id);assert.equal(u.cargo,7.25);assert.equal(p.stock[2],stock)
}
// A second camp and multi-selection cannot steal, pre-open or duplicate an
// annex. No bot, foreign, incomplete, dead, unsupported mode or wrong kind.
{
 const {w,p,u}=arena(),a=w.add(0,'farm',92,92),b=w.add(0,'mine',100,100),enemy=w.add(1,'farm',98,98),plan=w.add(0,'lumber',106,106,true)
 const stock=p.stock.slice(),spent=p.record.spent
 command(w,a,'annexTimber',0,[a.id,b.id]);command(w,enemy,'annexTimber');command(w,enemy,'annexTimber',1);command(w,plan,'annexFood');command(w,p.hq,'annexSteel');command(w,u,'annexSteel')
 assert(!a.depotAnnex&&!enemy.depotAnnex&&!plan.depotAnnex&&!p.hq.depotAnnex&&!u.depotAnnex)
 assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent)
 p.stock[1]=34;command(w,a,'annexTimber');assert(!a.depotAnnex);p.stock=stock.slice()
 command(w,a,'annexTimber');a.hp=0;const paid=p.stock.slice();command(w,a,'annexCancel');assert.deepEqual(p.stock,paid)
}
for(const flags of [{code:'online'},{watch:true},{city:true},{front:true},{stress:true},{mode:1,conquest:true},{mode:6,deathMatch:true},{mode:5,regicide:true},{victory:'wonder'},{victory:'hill'},{victory:'defend'}]){
 assert(!depotAnnex(flags));const {w,p}=arena(flags),a=w.add(0,'farm',92,92),before=p.stock.slice();command(w,a,'annexSteel');assert(!a.depotAnnex);assert.deepEqual(p.stock,before)
}
// Paid/canceled and free/canceled God transitions; only a paid, finished
// annex counts in asset score; normal research remains independently usable.
{
 const {w,p}=arena(),a=w.add(0,'lumber',92,92),before=p.stock.slice();w.allowGod=true
 const god=()=>w.command(0,{kind:'chat',what:'/god',ids:[],x:0,y:0})
 command(w,a,'annexFood');god();assert(p.god);command(w,a,'annexCancel');assert.deepEqual(p.savedStock,before);assert.equal(p.record.spent,0)
 command(w,a,'annexSteel');assert(a.depotAnnex.paid.every(v=>v===0));god();assert(!p.god);command(w,a,'annexCancel');assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
 god();command(w,a,'annexSteel');w.stepUnit(a);assert.equal(a.depotAnnex.left,0);assert.equal(value(a),0);god();command(w,a,'annexCancel');assert.deepEqual(p.stock,before)
 const b=w.add(0,'farm',105,105),money=p.stock[4]
 command(w,b,'annexTimber');w.command(0,{kind:'train',what:'agricultureII',ids:[b.id],x:0,y:0,target:0});assert.equal(b.q.length,1)
 for(let j=0;j<DURATION;j++)w.stepUnit(b)
 assert(p.tech.agricultureII&&b.depotAnnex.left===0);assert.equal(value(b),amount);assert(p.stock[4]<money)
}
// Checkpoint, save, clone and deterministic timeline late cancellation.
{
 const {w,p}=arena(),a=w.add(0,'farm',92,92);command(w,a,'annexSteel');run(w,50)
 const saved=decode(encode(w)),cloned=clone(w);assert.deepEqual(saved.ids[a.id].depotAnnex,a.depotAnnex)
 for(const g of [w,saved,cloned])run(g,DURATION)
 for(const g of [saved,cloned]){assert.deepEqual(g.ids[a.id].depotAnnex,a.depotAnnex);assert.deepEqual(g.players[0].stock,p.stock);assert.deepEqual(standing(g,0),standing(w,0))}
 const old=clone(w);delete old.ids[a.id].depotAnnex;assert(!dropFor({i:0,carry:2},old.ids[a.id]));assert.equal(value(old.ids[a.id]),0)
 const fixture=arena(),b=fixture.w.add(0,'mine',92,92),initial=fixture.p.stock.slice(),start=clone(fixture.w),tl=new Timeline(0,100)
 const stamp=(seq,t,key)=>tl.add({seat:0,seq,stamp:t,nonce:'annex-'+seq},{kind:'up',what:key,ids:[b.id],x:0,y:0,target:0})
 const play=(g,end)=>{while(g.tick<end){for(const o of tl.due(g.tick))g.command(o.seat,o.c);g.step()}}
 assert.equal(stamp(1,0,'annexFood'),3);play(fixture.w,3);const checkpoint=clone(fixture.w);play(fixture.w,10);assert(fixture.w.ids[b.id].depotAnnex)
 assert.equal(stamp(2,100,'annexCancel'),4);assert.equal(stamp(2,100,'annexCancel'),-1)
 tl.rewind(3);play(checkpoint,10);tl.rewind();play(start,10);assert(!checkpoint.ids[b.id].depotAnnex&&!start.ids[b.id].depotAnnex)
 assert.deepEqual(checkpoint.players[0].stock,initial);assert.deepEqual(checkpoint.players[0].stock,start.players[0].stock);assert.equal(checkpoint.players[0].record.spent,0)
}
console.log('Pass: six actual depot annex choices, paid/free/blocked/refund, original and new reachable worker unload, raw stock/results/Prosperity, real unreachable fallback, completed paid standing credit, research, save/clone/late replay, fixed/online/Watch/legacy')
// Actual TCP bridge: real generated map, normal camp planning/completion,
// owner-only report, paid order and cancellation. All other modes lack offer.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'}),[socket]=await once(server,'connection'),inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function next(test){const end=Date.now()+20000;for(;;){while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}if(Date.now()>end)throw Error('Timed out');await new Promise(ok=>{wake=ok;setTimeout(ok,50)})}}
async function open(extra={}){send({op:'solo',name:'Annex',civ:3,count:2,map:0,size:0,seed:198,resources:2,era:1,level:0,reveal:2,...extra});send({op:'speed',speed:1,pause:true});const init=await next(p=>p.init),state=await next(p=>p.stock&&p.pause);return {init,state}}
try{
 await next(p=>p.token==='token');let {init,state}=await open();assert(init.depotAnnex&&init.housingPlanner)
 const worker=state.units.find(o=>o[1]==='worker'&&o[2]===0);assert(worker)
 let quote
 for(let dx=-5;dx<=5&&!quote;dx++)for(let dy=-5;dy<=5&&!quote;dy++){
  const x=worker[3]+dx,y=worker[4]+dy;if(Math.hypot(dx,dy)>5||Math.hypot(dx,dy)<2)continue
  send({op:'check',k:'lumber',x,y,request:1});const q=await next(p=>p.check==='lumber');if(q.valid)quote=q
 }
 assert(quote);send({op:'command',data:{kind:'build',what:'lumber',ids:[worker[0]],x:quote.x*100,y:quote.y*100,target:0,queue:false}})
 const placed=await next(p=>p.units?.some(u=>u[1]==='lumber'&&u[2]===0&&u[9]>0))
 const id=placed.units.find(u=>u[1]==='lumber'&&u[2]===0&&u[9]>0)[0]
 send({op:'speed',speed:2,pause:false});await next(p=>p.units?.some(u=>u[0]===id&&!u[9]&&u[34]?.annex))
 send({op:'speed',speed:1,pause:true});state=await next(p=>p.pause&&p.units?.some(u=>u[0]===id&&u[34]?.annex))
 const stock=state.stock.slice(),offer=state.units.find(u=>u[0]===id)[34].annex
 assert.equal(offer.base,1);assert(offer.options.annexFood&&!offer.options.annexTimber&&offer.options.annexSteel);assert.deepEqual(offer.options.annexFood.cost,COST)
 send({op:'command',data:{kind:'up',what:'annexFood',ids:[id],x:0,y:0,target:0,queue:false}})
 const paid=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.annex?.kind==='annexFood'))
 assert.deepEqual(paid.stock,add(stock,COST,-1));assert.equal(paid.units.find(u=>u[0]===id)[34].annex.left,DURATION)
 send({op:'command',data:{kind:'up',what:'annexCancel',ids:[id],x:0,y:0,target:0,queue:false}})
 const refunded=await next(p=>p.units?.some(u=>u[0]===id&&u[34]?.annex?.kind===''));assert.deepEqual(refunded.stock,stock)
 for(const extra of [{watch:true},{city:true},{conquest:true,mode:1},{mode:6},{mode:5}]){
  const other=await open(extra);assert(!Object.hasOwn(other.init,'depotAnnex'));assert(!other.state.units.some(u=>u[34]?.annex))
 }
 console.log('Pass: actual generated map TCP camp planning and completion, paid private annex offer/install/cancel, fixed and Watch init/row exclusion')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
