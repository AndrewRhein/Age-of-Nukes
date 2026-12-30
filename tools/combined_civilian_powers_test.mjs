// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
// Cross-feature regression for the independently merged civilian systems.
// Only abstract game resource delivery, civilian construction/HP and magic.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {CHOICES,report as districtReport} from '../engine/districts.mjs'
import {COST as annexCost,report as annexReport} from '../engine/depot_annex.mjs'
import {CHARTER_COST,charterReport,report as invokerReport,CHANNEL} from '../engine/invocation.mjs'
import {report as bookReport} from '../engine/powerbook.mjs'
import {standing,scale} from '../engine/investment.mjs'
import {assignment} from '../engine/economy.mjs'
import {packUnits} from '../engine/unit_rows.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const w=new World({players:[{civ:3,bot:false},{civ:3,bot:false}],seed:301,map:0,size:0,mode:0,peace:true,era:1},true),p=w.players[0],hq=p.hq,hero=w.owned.find(u=>u.i===0&&u.k==='president')
w.objs=[...w.players.map(q=>q.hq),hero];w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[];for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id);w.layoutChanged()
p.stock.fill(5000);hero.x=90;hero.y=90;hero.job='idle';hero.hit=-100
const tc=w.add(0,'townCenter',75,75),barn=w.add(0,'farm',83,75),library=w.add(0,'university',86,85),otherLibrary=w.add(0,'university',107,100),u=w.add(0,'worker',94.5,100.5),rival=w.add(1,'worker',97.5,100.5);w.recount()
const up=(a,what,x=0,y=0)=>w.command(0,{kind:'up',what,ids:[a.id],x:x*100,y:y*100,target:0})
const book=what=>w.command(0,{kind:'powerbook',what,ids:[],x:0,y:0,target:0})
const costs=[CHOICES.districtHousing.cost,annexCost,CHARTER_COST,CHARTER_COST],total=costs.reduce((a,c)=>a.map((v,r)=>v+c[r]),[0,0,0,0,0]),before=p.stock.slice(),initial=standing(w,0)
up(tc,'districtHousing');up(barn,'annexTimber');up(library,'sanctuaryCharter');up(otherLibrary,'sanctuaryCharter')
assert.deepEqual(p.stock,before.map((v,r)=>v-total[r]));assert.deepEqual(standing(w,0),initial)
for(let i=0;i<300;i++)for(const a of [tc,barn,library,otherLibrary])w.stepUnit(a)
assert.deepEqual(standing(w,0),[initial[0]+total.reduce((a,b)=>a+b,0)*scale,initial[1]])
assert(districtReport(p,tc).capacity&&annexReport(p,barn).kind==='annexTimber'&&charterReport(p,library).active)
// Actual ordinary paid Municipal research, before later magic effects. The
// permanent +30% baseline must not multiply the two +50% temporary powers.
p.era=2
for(const k of ['sitePlanning','prefabrication']){w.command(0,{kind:'train',what:k,ids:[library.id],x:0,y:0});assert.equal(library.q[0].k,k);const left=library.q[0].left;for(let i=0;i<left;i++)w.stepUnit(library);assert(p.tech[k]&&!library.q.length)}
// Actual raw worker deliveries (with ordinary mentor accounting) earn just
// enough Influence for the existing two economy powers. Charter/annex do not
// provide Influence or Faith or a second payment.
assert.equal(bookReport(w,p).raw,0)
for(let i=0;i<26;i++){
 w.idle(u);u.x=hq.x+hq.size/2+.25;u.y=hq.y;u.job='return';u.target=hq.id;u.cargo=17.5;u.carry=i%3;u.path=null;w.work(u);assert.equal(u.cargo,0)
}
assert.equal(bookReport(w,p).raw,455);assert.equal(bookReport(w,p).points,3)
assert(book('unlock:harvest'));assert(book('unlock:mason'));assert(book('cast:harvest'));assert(book('cast:mason'));assert.equal(bookReport(w,p).points,0)
// Actual game-time concentration on a civilian area away from both charter
// centers; the optional Powerbook remains independently active.
const inv=w.add(0,'invoker',94,100);inv.invocation.faith=1000;u.x=98.5;u.y=100.5;w.idle(u);w.recount()
up(inv,'invokerHush',98,100);assert(inv.invocation.cast);for(let j=0;j<CHANNEL;j++)w.step()
assert.equal(inv.invocation.faith,550);assert.equal(w.invocationEvents[0].kind,'invokerHush');assert(u.invocationHushUntil>w.tick&&rival.invocationHushUntil>w.tick);assert(bookReport(w,p).powers.harvest.active>0)
// Actual worker labor, not a rate formula: boosted eligible labor ticks remain
// +25%, while Hush removes half of them. No second cargo/deposit/influence.
const node=w.node(98,101,1);u.x=98.5;u.y=102.25;u.job='gather';u.resource=1;u.target=node.id;u.source=node.id;u.task=assignment(node);u.busy=0;u.path=null;w.recount()
for(let j=0;j<10&&u.busy===0;j++){w.tick++;w.work(u)}assert(u.busy>0)
const base=clone(w);delete base.ids[u.id].invocationHushUntil;const beforeLabor=u.busy,stock=node.stock
for(let j=0;j<8;j++){w.tick++;base.tick++;w.work(u);base.work(base.ids[u.id])}
assert.equal(u.busy-beforeLabor,5);assert.equal(base.ids[u.id].busy-beforeLabor,10);assert.equal(node.stock,stock);assert.equal(bookReport(w,p).raw,455)
// Actual started construction combines Workday, Mason and Municipal at max 1.5 (not
// product), then the Hush skips half of labor ticks. Normal repair/cost stays.
const home=w.add(0,'home',96,98,true);u.x=96;u.y=99.5;w.order(u,home.x,home.y,home);hero.x=93;hero.y=98;hero.job='idle';hero.hit=-100;p.heroXp=75;up(hero,'communityWorkday');assert(p.workday)
const initialBuild=home.build;for(let j=0;j<20&&home.build===initialBuild;j++){w.tick++;w.work(u)}assert(home.build<initialBuild&&!home.plan)
const beforeBuild=home.build,regular=clone(w);delete regular.ids[u.id].invocationHushUntil
for(let j=0;j<4;j++){w.tick++;regular.tick++;w.work(u);regular.work(regular.ids[u.id])}
assert.equal(beforeBuild-home.build,3);assert.equal(beforeBuild-regular.ids[home.id].build,6)
// New private row34 dictionaries remain distinct, and optional slot37 is
// not inferred from a neighboring compressed row after packet decoding.
const row=(id,k,extra,priority=undefined)=>{const r=Array(37).fill(0);r[0]=id;r[1]=k;r[2]=0;r[3]=id;r[17]=[];r[18]=[];r[30]=[];r[34]=extra;if(priority!==undefined)r.push(priority);return r}
const rows=[row(1,'home',null,true),row(2,'worker',null),row(3,'worker',null),row(4,'farm',{annex:annexReport(p,barn)}),row(5,'university',{sanctuary:charterReport(p,library)}),row(6,'invoker',{invocation:invokerReport(w,p,inv)}),row(7,'townCenter',{district:districtReport(p,tc)})],original=structuredClone(rows),packet={units:rows}
packUnits(packet);assert.equal(packet.unitWidth,37)
for(const r of packet.units){if(r.length>=37)continue;const index=r.pop();r.push(...structuredClone(packet.units[index].slice(r.length)))}assert.deepEqual(packet.units,original)
for(const saved of [clone(w),decode(encode(w))]){assert.deepEqual(bookReport(saved,saved.players[0]),bookReport(w,p));assert.deepEqual(saved.ids[inv.id].invocation,inv.invocation);assert.deepEqual(standing(saved,0),standing(w,0));assert.deepEqual(saved.ids[u.id].invocationHushUntil,u.invocationHushUntil)}
console.log('Pass: combined paid district/annex/charter standing, independent raw Influence/Faith, actual Hush + Harvest and max Mason/Workday labor, private mixed row34/37, save and clone')
