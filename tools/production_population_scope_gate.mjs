// Actual paid civilian queue receipts for the native UI test; no bridge
// protocol changes and no noncivilian commands. Existing sites in the
// controlled town are ordinary completed objects; Market is paid/built.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {World,useSize} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price,types} from '../engine/roster.mjs'
import {view as marketView} from '../engine/market.mjs'
const [phase,providedDir]=process.argv.slice(2),dir=providedDir||mkdtempSync(join(tmpdir(),'aon-pop-scope-')),file=k=>join(dir,k),write=(k,v)=>writeFileSync(file(k),JSON.stringify(v)),read=k=>JSON.parse(readFileSync(file(k),'utf8'))
import {spawnSync} from 'node:child_process'
if(!phase){
 try{
  for(const step of ['prepare','native','verify']){
   const run=step==='native'?spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/production_population_scope_native_test.gd'],{env:{...process.env,AON_POP_SCOPE_FIXTURE:dir},stdio:'inherit',timeout:60000}):spawnSync(process.execPath,['tools/production_population_scope_gate.mjs',step,dir],{stdio:'inherit',timeout:60000})
   assert.equal(run.error,undefined);assert.equal(run.status,0,step)
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
}else if(phase==='prepare'){
 const run=spawnSync(process.execPath,['tools/civilian_production_world_fixture.mjs','prepare',dir],{stdio:'inherit'})
 assert.equal(run.status,0)
 const base=read('rows.json').base
 const w=decode(readFileSync(file('base.bin')));useSize(w.n)
 const p=w.players[0],hq=w.ids[base.hq[0]],town=w.ids[base.town[0]],market=w.ids[base.market[0]],port=w.ids[base.port[0]]
 const cost=price(p,'worker'),before=p.stock.slice()
 const order=u=>w.command(0,{ids:[u.id],kind:'train',what:'worker',target:0,x:0,y:0})
 order(hq);order(town);order(town)
 assert.deepEqual(p.stock,before.map((v,i)=>v-3*(cost[i]||0)))
 assert.equal(hq.q.length,1);assert.equal(town.q.length,2);assert.equal(p.pending,3)
 for(const u of [hq,town])for(const q of u.q)assert.deepEqual(q.paid,cost)
 // Controlled affordability fixture only: actual pre-existing purchases
 // are retained, then available stock is staged for exactly three more.
 p.stock=p.stock.map((v,i)=>(cost[i]||0)*3+(i===0?1:0))
 assert(p.cap-p.used-p.pending>=3)
 const row=u=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=w.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
 const state=()=>({stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:w.win,dead:p.dead,tick:w.tick,market:marketView(w.market,p),researchPrices:{},finances:{gain:{}}})
 write('partial.json',{hq:row(hq),town:row(town),market:row(market),port:row(port),state:state(),popLimit:w.pop,cost})
 writeFileSync(file('partial.bin'),encode(w))
 console.log('Pass: actual paid Worker queue distribution HQ 1, Town 2, total reserved',p.pending,'; staged next stock',p.stock,'resource quote',cost)
}else{
 const f=read('partial.json'),cases=read('partial_packets.json')
 assert.equal(cases.length,12)
 for(const c of cases){
  const w=decode(readFileSync(file('partial.bin')));useSize(w.n)
  const p=w.players[0],hq=w.ids[f.hq[0]],town=w.ids[f.town[0]],market=w.ids[f.market[0]],port=w.ids[f.port[0]],stock=p.stock.slice(),spent=p.record.spent,pending=p.pending,cost=price(p,'worker')
  if(c.mode==='cancel'){
   assert.equal(c.packets.length,1)
   const data=c.packets[0].data,receipt=town.q.find(q=>q.serial===data.target)
   assert.equal(data.kind,'cancel');assert.deepEqual(data.ids,[town.id]);assert(receipt)
   w.command(0,data)
   assert.equal(hq.q.length,1);assert.equal(town.q.length,1)
   assert.deepEqual(p.stock,stock.map((v,i)=>v+(receipt.paid[i]||0)))
   assert.equal(p.record.spent,spent-cost.reduce((a,b)=>a+b,0));assert.equal(p.pending,pending-1)
  }else{
   const count=c.mode==='plain'?1:3
   assert.equal(c.packets.length,count)
   const expected=count===1?[hq.id]:[hq.id,hq.id,town.id]
   assert.deepEqual(c.packets.map(v=>v.data.ids[0]),expected)
   for(const packet of c.packets){
    const data=packet.data,u=w.ids[data.ids[0]],old=u.q.length
    assert.equal(data.kind,'train');assert.equal(data.what,'worker');assert(w.orders(u).includes('worker'))
    w.command(0,data)
    assert.equal(u.q.length,old+1);assert.deepEqual(u.q.at(-1).paid,cost)
   }
   assert.deepEqual(p.stock,stock.map((v,i)=>v-count*(cost[i]||0)))
   assert.equal(p.record.spent,spent+count*cost.reduce((a,b)=>a+b,0));assert.equal(p.pending,pending+count)
   assert.equal(hq.q.length,count===1?2:3);assert.equal(town.q.length,count===1?2:3)
  }
  assert.equal(market.q.length,0);assert.equal(port.q.length,0)
 }
 console.log('Pass: 12 real native plain/Shift/CtrlShift/cancel packet paths, three viewport widths, exact partial affordability distribution, paid resources/population, unrelated market/port unchanged, serial refund')
}
