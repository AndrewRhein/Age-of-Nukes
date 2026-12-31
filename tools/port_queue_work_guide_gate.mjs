// Actual paid civilian port orders: no combat units, no rule changes.
// Installed custom data comes from verified launcher pack JSON.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync,existsSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {World,useSize,types,nations,price,builtIn} from '../engine/sim.mjs'
import {spec,factoryRate} from '../engine/doctrine.mjs'
import {finances} from '../engine/rules.mjs'
import {encode,decode} from '../engine/save.mjs'
import {civs,mark} from '../engine/civs.mjs'
import {civList} from '../engine/civ_list.mjs'
const custom=civList(),preferred=['North Pole','Cordero Cartel','Indonesia']
const names=preferred.filter(name=>custom.some(c=>c.name===name))
if(process.env.AON_GUIDE_INSTALLED_SUBSET==='1')assert.equal(names.length,preferred.length,'Verified launcher subset incomplete')
const ids=[3,2,8,...names.map(name=>nations.findIndex(n=>n[0]===name))]
const result=[]
const row=(w,u)=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=w.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
for(const civ of ids){
 const observations=[]
 let snapshot
 for(const k of ['fishing','cargo']){
  let w=new World({players:[{civ,bot:false},{civ:3,bot:false}],map:0,size:0,seed:194,resources:1,era:0,pop:200},true)
  for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(10000)}
  w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[]
  w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
  for(let y=85;y<116;y++)for(let x=132;x<164;x++){let id=x+y*w.n;w.land[id]=0;w.terrain[id]=-6}
  const port=w.add(0,'port',130,100),portId=port.id
  w.layoutChanged();w.recount()
  let p=w.players[0],site=port
  assert(w.orders(site).includes(k))
  const quote=price(p,k),own=spec(p,k),before=p.stock.slice(),pending=p.pending,rate=factoryRate(p,'port')
  w.command(0,{ids:[site.id],kind:'train',what:k,x:0,y:0,target:0})
  assert.equal(site.q.length,1)
  assert.deepEqual(site.q[0].paid,quote)
  assert.deepEqual(p.stock,before.map((v,i)=>v-(quote[i]||0)),'Actual paid civilian queue receipt')
  assert.equal(p.pending,pending+(types[k].pop||1))
  const nominal=site.q[0].left,serial=site.q[0].serial
  assert(Math.abs(nominal-own.time*10)<1e-8)
  let ticks=0,resumed=false,work=nominal
  while(site.q.length&&ticks<500){
   w.step();ticks++;work-=rate
   if(site.q.length)assert(Math.abs(site.q[0].left-work)<1e-7,'Actual work rate differs from national port factor')
   if(!resumed&&ticks===Math.floor(nominal/3)){
    w=decode(encode(w));useSize(w.n);p=w.players[0];site=w.ids[portId];resumed=true
    assert.deepEqual(site.q[0].paid,quote);assert.equal(site.q[0].serial,serial)
   }
  }
  assert.equal(site.q.length,0,'Actual civilian vessel not deployed')
  assert(w.owned.some(u=>u.i===0&&u.k===k&&u.hp>0),'Actual completed civilian vessel absent')
  assert(ticks===Math.ceil(nominal/rate)||ticks===Math.ceil(nominal/rate)+1,'Completion tick unexpected')
  assert(resumed)
  observations.push({k,quote,nominal,nominalTime:own.time,ticks,elapsed:ticks/10,rate,pop:types[k].pop||1})
  snapshot={state:{stock:p.stock,used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:w.win,dead:p.dead,tick:w.tick,flow:0,breaks:[],finances:finances(p),pause:true,speed:1},rows:w.owned.filter(u=>u.i===0).map(u=>row(w,u)),hq:p.hq.id}
 }
 result.push({civ,name:nations[civ][0],observations,...snapshot})
 console.log('Actual paid civilian port production',nations[civ][0],observations)
}
assert(result.find(r=>r.name==='United Kingdom').observations.every(o=>o.elapsed===o.nominalTime))
for(const name of ['Germany','Japan',...names.filter(n=>n!=='Indonesia')])assert(result.find(r=>r.name===name).observations.every(o=>o.elapsed<o.nominalTime),'Expected throughput advantage')
console.log('Pass: actual paid civilian port queue time, price, population, deployment and mid-work save continuation, national and custom throughput')
const temp=mkdtempSync(join(tmpdir(),'aon-port-guide-')),out=join(temp,'rows.json'),catalog='data/civs.json'
const hadCatalog=existsSync(catalog),original=hadCatalog&&custom.length?readFileSync(catalog):null
try{
 writeFileSync(out,JSON.stringify({builtIn,customCount:custom.length,installedSubsetMark:mark,result}))
 if(custom.length)writeFileSync(catalog,JSON.stringify(custom))
 for(const name of ['data','config','cache'])mkdirSync(join(temp,name))
 const env={...process.env,AON_PORT_TIME_FIXTURE:out,XDG_DATA_HOME:join(temp,'data'),XDG_CONFIG_HOME:join(temp,'config'),XDG_CACHE_HOME:join(temp,'cache')}
 const run=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/port_queue_work_guide_native_test.gd'],{env,stdio:'inherit',timeout:120000})
 assert.equal(run.error,undefined);assert.equal(run.status,0,'Native port queue work guide regression')
}finally{
 if(custom.length){if(hadCatalog)writeFileSync(catalog,original);else rmSync(catalog,{force:true})}
 rmSync(temp,{recursive:true,force:true})
}
