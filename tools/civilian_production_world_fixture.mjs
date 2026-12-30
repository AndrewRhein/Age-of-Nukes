// Actual paid civilian queue receipts for the native UI test; no bridge
// protocol changes and no noncivilian commands. Existing sites in the
// controlled town are ordinary completed objects; Market is paid/built.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {World,useSize} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price,types} from '../engine/roster.mjs'
import {view as marketView} from '../engine/market.mjs'
const [phase,dir]=process.argv.slice(2),file=k=>join(dir,k),write=(k,v)=>writeFileSync(file(k),JSON.stringify(v)),read=k=>JSON.parse(readFileSync(file(k),'utf8'))
if(phase==='prepare'){
 const w=new World({players:[{civ:3},{civ:3}],map:0,size:0,seed:194,resources:1},true)
 for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(10000)}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(let j=0;j<5;j++)w.add(0,'home',60+5*j,150)
 const town=w.add(0,'townCenter',90,150),port=w.add(0,'port',130,100)
 for(let y=94;y<108;y++)for(let x=132;x<148;x++)w.land[x+y*w.n]=0
 w.layoutChanged()
 const worker=w.add(0,'worker',96.5,100.5);w.recount();let p=w.players[0]
 const before=p.stock.slice(),cost=price(p,'market')
 w.command(0,{ids:[worker.id],kind:'build',what:'market',x:10000,y:10000})
 const market=w.ids[w.last];assert(market.k==='market'&&market.plan);assert.deepEqual(p.stock,before.map((v,i)=>v-(cost[i]||0)))
 while(market.build)w.step();assert.equal(market.hp,market.max)
 for(const [o,k] of [[p.hq,'worker'],[town,'worker'],[market,'trade'],[port,'cargo'],[port,'fishing']])assert(w.orders(o).includes(k))
 assert(!w.orders(market).includes('worker'))
 const row=u=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=w.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
 const state=()=>({stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:w.win,dead:p.dead,tick:w.tick,market:marketView(w.market,p),researchPrices:{},finances:{gain:{}}})
 const fixture=()=>({hq:row(p.hq),town:row(town),market:row(market),port:row(port),state:state(),popLimit:w.pop})
 const base=fixture();writeFileSync(file('base.bin'),encode(w))
 for(let j=0;j<25;j++)w.command(0,{ids:[p.hq.id],kind:'train',what:'worker',target:0,x:0,y:0})
 assert.equal(p.hq.q.length,25);const full=fixture();writeFileSync(file('full.bin'),encode(w))
 const refund=p.hq.q.at(-1).paid[0],funds=p.stock[0];w.command(0,{ids:[p.hq.id],kind:'cancel',what:'',target:p.hq.q.at(-1).serial,x:0,y:0})
 assert.equal(p.hq.q.length,24);assert.equal(p.stock[0],funds+refund)
 const canceled=fixture();writeFileSync(file('canceled.bin'),encode(w));write('rows.json',{base,full,canceled})
 console.log('Pass: real paid Market, actual offers, 25 paid Worker queue and one exact paid cancellation receipt')
}else{
 assert.equal(phase,'verify');const fixtures=read('rows.json'),cases=read('packets.json');assert(cases.length>0)
 for(const c of cases){const w=decode(readFileSync(file(c.snapshot+'.bin')));useSize(w.n);const p=w.players[0],stock=p.stock.slice(),spent=p.record.spent,pending=p.pending
  const expected=fixtures[c.snapshot],ids=c.ids.map(Number),prior=new Map(w.owned.map(o=>[o.id,o.q?.length||0])),cost=price(p,c.k),n=c.packets.length
  assert.equal(n,c.count);assert(n>0);assert(['worker','trade','cargo','fishing'].includes(c.k))
  for(const [j,packet] of c.packets.entries()){assert.equal(packet.op,'command');assert.equal(packet.data.kind,'train');assert.equal(packet.data.what,c.k);assert.deepEqual(packet.data.ids,[ids[j]]);const site=w.ids[ids[j]];assert(site.hp>0&&!site.build&&site.i===p.id&&w.orders(site).includes(c.k));const old=site.q.length;w.command(0,packet.data);assert.equal(site.q.length,old+1);assert.equal(site.q.at(-1).k,c.k);assert.deepEqual(site.q.at(-1).paid,cost)}
  assert.deepEqual(p.stock,stock.map((v,i)=>v-(cost[i]||0)*n));assert.equal(p.record.spent,spent+cost.reduce((v,x)=>v+x,0)*n);assert.equal(p.pending,pending+(types[c.k].pop||1)*n)
  for(const o of w.owned)assert.equal(o.q?.length||0,prior.get(o.id)+ids.filter(id=>id===o.id).length,'unexpected other producer was charged')
 }
 console.log(`Pass: ${cases.length} real native civilian packet batches accepted at exactly current eligible producer IDs with exact paid receipts, population and unchanged unrelated queues`)
}
