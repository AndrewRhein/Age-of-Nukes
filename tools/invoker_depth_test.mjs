// Original fantasy civilian economy mechanics; no weapon or physical model.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {ARCHIVE,ARCHIVE_COST,ARCHIVE_TIME,CHARTER,CHARTER_TIME,CHANNEL,SPELLS,archived,protectionRadius,protectedAt,faithRate,report} from '../engine/invocation.mjs'
import {standing,scale} from '../engine/investment.mjs'
import {tradeStep,startTrade} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const setup={players:[{civ:3,bot:false},{civ:3,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1}
function arena(extra={}){const w=new World({...setup,...extra},true);w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000);w.recount();return w}
const up=(w,u,what,x=0,y=0,i=0)=>w.command(i,{kind:'up',what,ids:[u.id],x:x*100,y:y*100,target:0})
const steps=(w,n)=>{while(n--)w.step()}
const paid=(p,c)=>p.stock.map((v,r)=>v-c[r])
const open=(w,a)=>{up(w,a,CHARTER);for(let j=0;j<CHARTER_TIME;j++)w.stepUnit(a)}
const archive=(w,a)=>{up(w,a,ARCHIVE);for(let j=0;j<ARCHIVE_TIME;j++)w.stepUnit(a)}
{
 const w=arena(),p=w.players[0],a=w.add(0,'university',80,80),b=w.add(0,'university',87,80),inv=w.add(0,'invoker',87,81)
 w.recount();const original=p.stock.slice();up(w,a,ARCHIVE);assert(!a.sanctuaryArchive);assert.deepEqual(p.stock,original);open(w,a);open(w,b)
 const stock=p.stock.slice(),base=standing(w,0),spent=p.record.spent,expected=paid(p,ARCHIVE_COST);up(w,a,ARCHIVE);assert.deepEqual(p.stock,expected);assert.equal(a.sanctuaryArchive.left,ARCHIVE_TIME);assert.deepEqual(standing(w,0),base);assert.equal(protectionRadius(a),6);assert(!archived(a));assert.equal(faithRate(w,inv),1)
 up(w,a,ARCHIVE);assert.deepEqual(p.stock,expected);up(w,a,'sanctuaryArchiveCancel');assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent)
 const god=()=>w.command(0,{kind:'chat',what:'/god',ids:[],x:0,y:0});up(w,a,ARCHIVE);god();up(w,a,'sanctuaryArchiveCancel');assert.deepEqual(p.savedStock,stock);god();assert.deepEqual(p.stock,stock)
 up(w,a,ARCHIVE);for(let j=0;j<ARCHIVE_TIME-1;j++)w.stepUnit(a);assert(!archived(a));w.stepUnit(a);assert(archived(a));assert.equal(protectionRadius(a),8);assert.equal(faithRate(w,inv),2);assert.deepEqual(standing(w,0),[base[0]+ARCHIVE_COST.reduce((x,y)=>x+y)*scale,base[1]])
 const before=p.stock.slice();up(w,a,'sanctuaryArchiveCancel');assert.deepEqual(p.stock,before);archive(w,b);assert.equal(faithRate(w,inv),2);assert(protectedAt(w,{x:80,y:88}));assert(!protectedAt(w,{x:80,y:88.01}));inv.invocation.faith=990;w.stepUnit(inv);assert.equal(inv.invocation.faith,992);assert.equal(report(w,p,inv).recharge,2)
 const copies=[clone(w),decode(encode(w))];for(const c of copies){assert(archived(c.ids[a.id]));assert.equal(faithRate(c,c.ids[inv.id]),2);assert.deepEqual(standing(c,0),standing(w,0))}
 a.hp=0;b.hp=0;assert.equal(faithRate(w,inv),1);assert(!protectedAt(w,{x:80,y:88}));assert.deepEqual(p.stock,before.map((v,r)=>v-ARCHIVE_COST[r]))
}
{
 const w=arena(),p=w.players[0],inv=w.add(0,'invoker',95,100),own=w.add(0,'home',100,100),enemy=w.add(1,'home',102,100),full=w.add(0,'home',100,102),plan=w.add(0,'home',99,98,true),safe=w.add(0,'home',102,98),a=w.add(0,'university',108,98)
 open(w,a);own.hp-=own.max*.25;enemy.hp-=enemy.max*.3;safe.hp-=safe.max*.3;const hp=own.hp,foreign=enemy.hp,protectedHP=safe.hp,unfinished=plan.hp,stock=p.stock.slice(),spent=p.record.spent;inv.invocation.faith=1000;w.recount()
 up(w,inv,'invokerMend',100,100);assert(inv.invocation.cast);steps(w,CHANNEL);assert.equal(inv.invocation.faith,500);assert.equal(own.hp,hp+own.max*.10);assert.equal(enemy.hp,foreign);assert.equal(safe.hp,protectedHP);assert.equal(full.hp,full.max);assert.equal(plan.hp,unfinished);assert.equal(w.invocationEvents[0].kind,'invokerMend');assert.deepEqual(p.stock.slice(0,4),stock.slice(0,4));assert.equal(p.record.spent,spent)
 // Cancel and an empty/full area are free, including replay of cancellation.
 inv.invocation.faith=1000;own.hp=own.max;up(w,inv,'invokerMend',100,100);steps(w,CHANNEL);assert.equal(inv.invocation.faith,1000);up(w,inv,'invokerMend',100,100);up(w,inv,'invokerCancel');assert(!inv.invocation.cast&&inv.invocation.faith===1000)
}
{
 const w=arena(),p=w.players[0],inv=w.add(0,'invoker',94,100);for(let y=94;y<=106;y++)for(let x=96;x<=125;x++)w.land[cell(x,y)]=0
 const boat=w.add(0,'fishing',99,99),rival=w.add(1,'fishing',101,102),a=w.add(0,'port',100,104),b=w.add(1,'port',120,104),cargo=w.add(0,'cargo',100,100.5),safe=w.add(1,'fishing',104,100),san=w.add(0,'university',108,94);open(w,san);archive(w,san)
 const worker=w.add(0,'worker',95,100);boat.job='fish';rival.job='fish';cargo.home=a.id;w.recount();assert(startTrade(w,cargo,b));cargo.trade.phase='back';cargo.target=a.id;cargo.trade.load=71;inv.invocation.faith=1000
 assert(protectedAt(w,safe));up(w,inv,'invokerTide',95,100);assert(!inv.invocation.cast);up(w,inv,'invokerHush',100,100);assert(!inv.invocation.cast);up(w,inv,'invokerTide',100,100);assert(inv.invocation.cast);steps(w,CHANNEL);assert.equal(inv.invocation.faith,450);assert.equal(w.invocationEvents[0].kind,'invokerTide');assert(boat.invocationTideUntil>w.tick&&rival.invocationTideUntil>w.tick&&cargo.invocationTideUntil>w.tick);assert(!safe.invocationTideUntil&&!worker.invocationTideUntil)
 const saved=decode(encode(w)),copied=clone(w);for(const c of [saved,copied])assert.equal(c.ids[cargo.id].invocationTideUntil,cargo.invocationTideUntil)
 // Compare actual fishing receipts and real cargo delivery at the port.
 boat.busy=0;const control=clone(w);delete control.ids[boat.id].invocationTideUntil;const food=p.stock[0],food2=control.players[0].stock[0];for(let j=1;j<=20;j++){w.tick++;control.tick++;w.stepOrders(boat,p,{});control.stepOrders(control.ids[boat.id],control.players[0],{})}assert.equal(p.stock[0]-food,2);assert.equal(control.players[0].stock[0]-food2,4)
 cargo.x=a.x;cargo.y=a.y-3;cargo.trade.phase='back';cargo.target=a.id;cargo.trade.load=71;const steel=p.stock[2];tradeStep(w,cargo);assert.equal(cargo.trade.load,71);assert.equal(p.stock[2],steel);w.tick=cargo.invocationTideUntil;tradeStep(w,cargo);assert.equal(cargo.trade.load,0);assert.equal(p.stock[2],steel+71);tradeStep(w,cargo);assert.equal(p.stock[2],steel+71)
 // Revalidate water and sanctuary; no charge on a late terrain/protection change.
 inv.invocation.faith=1000;up(w,inv,'invokerTide',100,100);w.land[cell(100,100)]=1;steps(w,CHANNEL);assert.equal(inv.invocation.faith,1000)
}
// Real Timeline late cancellation reconstructs the exact local area event,
// Archive/faith state and boat status without a paid ghost cast.
{
 const w=arena(),inv=w.add(0,'invoker',94,100),boat=w.add(0,'fishing',100,100);w.land[cell(100,100)]=0;inv.invocation.faith=1000;w.recount();const start=clone(w),tl=new Timeline(0,100)
 const order=(seq,stamp,what)=>tl.add({seat:0,seq,stamp,nonce:'depth-'+seq},{kind:'up',what,ids:[inv.id],x:10000,y:10000})
 const play=(g,end)=>{while(g.tick<end){for(const o of tl.due(g.tick))g.command(o.seat,o.c);g.step()}}
 assert.equal(order(1,0,'invokerTide'),3);play(w,3);const checkpoint=clone(w);play(w,36);assert(w.invocationEvents&&boat.invocationTideUntil>w.tick)
 assert.equal(order(2,100,'invokerCancel'),4);tl.rewind(3);play(checkpoint,36);tl.rewind();play(start,36)
 assert(!checkpoint.invocationEvents&&!start.invocationEvents);assert(!checkpoint.ids[boat.id].invocationTideUntil&&!start.ids[boat.id].invocationTideUntil);assert.deepEqual(checkpoint.ids[inv.id].invocation,start.ids[inv.id].invocation);assert.equal(start.ids[inv.id].invocation.faith,1000)
}
for(const room of [{watch:true},{mode:1,conquest:true},{code:'online'},{city:true}]){const w=arena(room),s=w.add(0,'university',80,80),inv=w.add(0,'invoker',90,90);s.sanctuaryCharter={left:0,paid:[0,0,0,0,0]};inv.invocation.faith=1000;up(w,s,ARCHIVE);up(w,inv,'invokerMend',91,91);assert(!s.sanctuaryArchive&&!inv.invocation.cast)}
console.log('Pass: actual paid Archive, no stacking, radius/recharge and save/clone; distinct Mending/Tidemirror and terrain/protection, exact fishing and dock credit, cancellation and unsupported modes')
