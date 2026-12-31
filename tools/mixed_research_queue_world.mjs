import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {World,useSize} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price,types} from '../engine/roster.mjs'
import {view as marketView} from '../engine/market.mjs'
import {freightResearchRoom} from '../engine/freight_research.mjs'
const [phase,dir]=process.argv.slice(2),file=k=>join(dir,k),write=(k,v)=>writeFileSync(file(k),JSON.stringify(v)),read=k=>JSON.parse(readFileSync(file(k),'utf8'))
const command=(w,u,kind,what='',target=0)=>w.command(0,{ids:[u.id],kind,what,target,x:0,y:0})
if(phase==='prepare'){
 const w=new World({players:[{civ:3},{civ:3}],map:0,size:0,seed:194,resources:1,era:2,peace:true,victory:'conquest'},true)
 for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(15000)}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]));w.wild=[];w.carcasses=[]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(let j=0;j<8;j++)w.add(0,'home',60+5*j,150)
 const worker=w.add(0,'worker',96.5,100.5);w.recount();const p=w.players[0],stock=p.stock.slice(),cost=price(p,'market')
 w.command(0,{ids:[worker.id],kind:'build',what:'market',x:10000,y:10000});const market=w.ids[w.last]
 assert(market.k==='market'&&market.plan);assert.deepEqual(p.stock,stock.map((v,i)=>v-(cost[i]||0)))
 while(market.build)w.step();assert.equal(market.hp,market.max)
 const beforeOther=p.stock.slice();w.command(0,{ids:[worker.id],kind:'build',what:'market',x:11200,y:10000});const other=w.ids[w.last]
 assert(other.k==='market'&&other.plan&&other.id!==market.id);assert.deepEqual(p.stock,beforeOther.map((v,i)=>v-(cost[i]||0)));while(other.build)w.step();assert.equal(other.hp,other.max)
 assert(freightResearchRoom(w.room));assert(w.orders(market).includes('roadFreight')&&w.orders(other).includes('roadFreight'));assert(!w.orders(p.hq).includes('roadFreight'));assert.equal(p.era,2)
 while(market.q.length<25){const prior=p.stock.slice(),n=market.q.length;command(w,market,'train','trade');assert.equal(market.q.length,n+1);assert.deepEqual(market.q.at(-1).paid,price(p,'trade'));assert.deepEqual(p.stock,prior.map((v,i)=>v-(price(p,'trade')[i]||0)))}
 assert.equal(p.hq.q.length,0)
 const row=(world,u)=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=world.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[26]=-1;a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
 const fixture=world=>{const p=world.players[0];return {market:row(world,world.ids[market.id]),other:row(world,world.ids[other.id]),hq:row(world,p.hq),state:{stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:world.win,dead:p.dead,tick:world.tick,market:marketView(world.market,p),researchPrices:{},finances:{gain:{}}},popLimit:world.pop}}
 const full=fixture(w);const paid=price(p,'roadFreight');assert(paid.every((v,i)=>v<=p.stock[i]))
 const before=p.stock.slice(),serials=market.q.map(q=>q.serial)
 command(w,market,'train','roadFreight');assert.deepEqual(p.stock,before);assert.deepEqual(market.q.map(q=>q.serial),serials);assert(!p.tech.roadFreight)
 writeFileSync(file('full.bin'),encode(w))
 const last=market.q.at(-1),refund=last.paid.slice();command(w,market,'cancel','',last.serial)
 assert.equal(market.q.length,24);assert.deepEqual(p.stock,before.map((v,i)=>v+(refund[i]||0)))
 writeFileSync(file('canceled.bin'),encode(w));write('rows.json',{full,canceled:fixture(w),paid})
 console.log('Pass: actual paid Market25 trucks, unrelated HQ empty, valid eligible freight research, actual authority rejects full with zero debit; canceled paid truck opens one slot',refund)
}else{
 assert.equal(phase,'verify');const cases=read('packets.json');assert.equal(cases.length,6)
 for(const c of cases){
  const w=decode(readFileSync(file(c.snapshot+'.bin')));useSize(w.n);const p=w.players[0],market=w.ids[c.id],before=p.stock.slice(),others=w.owned.filter(u=>u.b&&u!==market).map(u=>[u.id,u.q?.map(q=>q.serial)||[]]);const initial=c.snapshot==='full'?0:24;assert(market.q.length===initial&&c.packets.length===1)
  const packet=c.packets[0];assert.equal(packet.data.kind,'train');assert.equal(packet.data.what,'roadFreight');assert.deepEqual(packet.data.ids,[market.id])
  const quote=price(p,'roadFreight');w.command(0,packet.data);assert.equal(market.q.length,initial+1);const q=market.q.at(-1);assert.equal(q.k,'roadFreight');assert.deepEqual(q.paid,quote);assert.deepEqual(p.stock,before.map((v,i)=>v-(quote[i]||0)))
  command(w,market,'cancel','',q.serial);assert.equal(market.q.length,initial);assert.deepEqual(p.stock,before);for(const [id,serials] of others)assert.deepEqual(w.ids[id].q?.map(q=>q.serial)||[],serials)
  console.log('Pass: actual native mixed-selection research paid',quote,'only eligible Market and exact cancellation refund; other queues unchanged')
 }
}
