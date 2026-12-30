// Actual peaceful paid civilian queue receipts for the native Market UI.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {World,useSize} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price,types} from '../engine/roster.mjs'
import {view as marketView} from '../engine/market.mjs'
const [phase,dir]=process.argv.slice(2),file=k=>join(dir,k),write=(k,v)=>writeFileSync(file(k),JSON.stringify(v)),read=k=>JSON.parse(readFileSync(file(k),'utf8'))
const command=(w,u,kind,what='',target=0)=>w.command(0,{ids:[u.id],kind,what,target,x:0,y:0})
function refund(w,site,serial){const p=w.players[0],q=site.q.find(v=>v.serial===serial),stock=p.stock.slice(),spent=p.record.spent,pending=p.pending,others=site.q.filter(v=>v!==q).map(v=>v.serial);assert(q);command(w,site,'cancel','',serial);assert.deepEqual(site.q.map(v=>v.serial),others);assert.deepEqual(p.stock,stock.map((v,i)=>v+(q.paid[i]||0)));assert.equal(p.record.spent,spent-q.paid.reduce((a,b)=>a+b,0));assert.equal(p.pending,pending-(types[q.k].pop||1));return q.paid}
if(phase==='prepare'){
 const w=new World({players:[{civ:3},{civ:3}],map:0,size:0,seed:194,resources:1},true)
 for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(10000)}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();for(let j=0;j<5;j++)w.add(0,'home',60+5*j,150)
 const worker=w.add(0,'worker',96.5,100.5);w.recount();const p=w.players[0],stock=p.stock.slice(),cost=price(p,'market')
 w.command(0,{ids:[worker.id],kind:'build',what:'market',x:10000,y:10000});const market=w.ids[w.last]
 assert(market.k==='market'&&market.plan);assert.deepEqual(p.stock,stock.map((v,i)=>v-(cost[i]||0)))
 while(market.build)w.step();assert.equal(market.hp,market.max)
 for(let i=0;i<2;i++)command(w,p.hq,'train','worker');assert.equal(p.hq.q.length,2)
 const row=(world,u)=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=world.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[26]=-1;a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
 const fixture=world=>{const p=world.players[0];return {market:row(world,world.ids[market.id]),hq:row(world,p.hq),state:{stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:world.win,dead:p.dead,tick:world.tick,market:marketView(world.market,p),researchPrices:{},finances:{gain:{}}},popLimit:world.pop}}
 const rows={}
 for(const [name,target] of [['two',2],['full',25]]){
  while(market.q.length<target){const before=p.stock.slice(),n=market.q.length;command(w,market,'train','trade');assert.equal(market.q.length,n+1);assert.deepEqual(market.q.at(-1).paid,price(p,'trade'));assert.deepEqual(p.stock,before.map((v,i)=>v-(price(p,'trade')[i]||0)))}
  const bytes=encode(w);writeFileSync(file(name+'.bin'),bytes);rows[name]=fixture(w)
  const copy=decode(bytes);useSize(copy.n);const m=copy.ids[market.id],serials=m.q.map(q=>q.serial),hq=copy.players[0].hq.q.map(q=>q.serial)
  refund(copy,m,serials[1]);rows[name+'_second']=fixture(copy);refund(copy,m,serials[0]);rows[name+'_both']=fixture(copy)
  assert.deepEqual(copy.players[0].hq.q.map(q=>q.serial),hq)
 }
 write('rows.json',rows)
 console.log('Pass: actual paid Market and two/25 real Trade Truck queue receipts, ordinary paid HQ queue and exact second/first refund snapshots')
}else{
 assert.equal(phase,'verify');const cases=read('packets.json');assert(cases.length>0)
 for(const c of cases){const w=decode(readFileSync(file(c.snapshot+'.bin')));useSize(w.n);const p=w.players[0],site=w.ids[c.id],other=w.owned.filter(o=>o.b&&o!==site).map(o=>[o.id,o.q?.map(q=>q.serial)||[]]);assert(site.i===p.id&&!site.build&&site.hp>0);assert.equal(c.packets.length,c.serials.length)
  for(const [j,packet] of c.packets.entries()){const serial=c.serials[j],q=site.q.find(v=>v.serial===serial),stock=p.stock.slice(),spent=p.record.spent,pending=p.pending,remaining=site.q.filter(v=>v!==q).map(v=>v.serial);assert(q);assert.equal(packet.op,'command');assert.equal(packet.data.kind,'cancel');assert.deepEqual(packet.data.ids,[c.id]);assert.equal(packet.data.target,serial);w.command(0,packet.data);assert.deepEqual(site.q.map(v=>v.serial),remaining);assert.deepEqual(p.stock,stock.map((v,i)=>v+(q.paid[i]||0)));assert.equal(p.record.spent,spent-q.paid.reduce((a,b)=>a+b,0));assert.equal(p.pending,pending-(types[q.k].pop||1));const after=p.stock.slice();w.command(0,packet.data);assert.deepEqual(p.stock,after);assert.deepEqual(site.q.map(v=>v.serial),remaining)}
  for(const [id,q] of other)assert.deepEqual(w.ids[id].q?.map(v=>v.serial)||[],q,'unrelated producer queue changed')
 }
 console.log(`Pass: ${cases.length} actual native cancellation sequences applied to exact paid World; only named receipts refund once, other paid queues unchanged`)
}
