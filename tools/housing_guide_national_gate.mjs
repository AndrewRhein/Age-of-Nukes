// Actual civilian paid construction and timed income; installed packs are
// the verified plain launcher JSON files, not replacement civ definitions.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync,existsSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {World,useSize,types,nations,price,builtIn} from '../engine/sim.mjs'
import {spec} from '../engine/doctrine.mjs'
import {income,finances} from '../engine/rules.mjs'
import {encode,decode} from '../engine/save.mjs'
import {civs,mark} from '../engine/civs.mjs'
import {civList} from '../engine/civ_list.mjs'
const custom=civList(),preferred=['Romans','Italy','Mexico','Spain','Sweden','Poland']
const names=preferred.filter(name=>custom.some(c=>c.name===name))
if(process.env.AON_GUIDE_INSTALLED_SUBSET==='1')assert.equal(names.length,preferred.length,'Verified launcher subset incomplete')
const ids=[1,3,5,7,...names.map(name=>nations.findIndex(n=>n[0]===name))]
const result=[]
const row=(w,u)=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=w.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
for(const civ of ids){
 let w=new World({players:[{civ,bot:false},{civ:3,bot:false}],map:0,size:0,seed:194,resources:1,era:1,pop:200},true)
 for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(10000)}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 let p=w.players[0];p.era=1
 let worker=w.add(0,'worker',94.5,100.5),workerId=worker.id
 w.recount()
 const observations=[]
 for(const [k,x] of [['home',100],['flats',108]]){
  const quote=price(p,k),own=spec(p,k),before=p.stock.slice(),capBefore=p.cap,rateBefore=income(p),baseBefore=finances(p).housing
  w.command(0,{ids:[worker.id],kind:'build',what:k,x:x*100,y:10000,target:0})
  let site=w.ids[w.last],siteId=site.id
  assert.equal(site.k,k);assert(site.plan)
  assert.deepEqual(p.stock,before.map((v,i)=>v-(quote[i]||0)),'Actual paid housing debit')
  const nominal=site.build
  assert(Math.abs(nominal-own.time*10)<1e-8,'Actual site work differs from nation quote')
  let step=0
  while(site.build&&step++<2000)w.step()
  assert.equal(site.build,0);assert.equal(site.hp,site.max)
  assert.equal(p.cap-capBefore,own.capacity,'Actual national housing capacity')
  w.command(0,{kind:'stop',what:'',ids:[worker.id],x:0,y:0,target:0})
  const rate=income(p),base=finances(p).housing
  assert.equal(base-baseBefore,k==='home'?30:90,'Base housing contribution')
  // Reset fractional carry only to prove a full minute's actual receipt.
  p.taxCarry=0
  const money=p.stock[4]
  for(let i=0;i<600;i++)w.step()
  assert.equal(p.stock[4]-money,rate,'Actual timed total Money receipt')
  observations.push({k,quote,capacity:own.capacity,time:own.time,nominal,capBefore,capAfter:p.cap,rateBefore,rateAfter:rate,baseDelta:base-baseBefore,moneyReceipt:p.stock[4]-money,site:row(w,site),description:types[k].desc})
  // Preserve actual completed state across a normal saved World boundary.
  w=decode(encode(w));useSize(w.n);p=w.players[0];worker=w.ids[workerId];site=w.ids[siteId]
  assert.equal(p.cap,observations.at(-1).capAfter);assert.equal(income(p),rate);assert(site.hp===site.max&&!site.build)
 }
 const state={stock:p.stock,used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:w.win,dead:p.dead,tick:w.tick,flow:0,breaks:[],finances:finances(p),pause:true,speed:1}
 result.push({civ,name:nations[civ][0],observations,state,rows:w.owned.filter(u=>u.i===0).map(u=>row(w,u)),hq:p.hq.id})
 console.log('Actual paid economy',nations[civ][0],observations.map(o=>({kind:o.k,quote:o.quote,time:o.time,capacity:o.capacity,capacityDelta:o.capAfter-o.capBefore,baseMoney:o.baseDelta,effectiveMoneyDelta:o.rateAfter-o.rateBefore,timedTotalMoney:o.moneyReceipt})))
}
assert(result.some(r=>r.name==='China'&&r.observations[0].capacity===10&&r.observations[1].capacity===30))
if(names.includes('Romans'))assert(result.some(r=>r.name==='Romans'&&r.observations[0].rateAfter-r.observations[0].rateBefore!==30))
console.log('Pass: actual paid civilian home/apartment capacity, base and effective income, one-minute receipts, national price and work time, saved continuation; installed pack subset',custom.map(c=>c.name))
const temp=mkdtempSync(join(tmpdir(),'aon-housing-guide-')),out=join(temp,'rows.json'),catalog='data/civs.json'
const hadCatalog=existsSync(catalog),original=hadCatalog&&custom.length?readFileSync(catalog):null
try{
 writeFileSync(out,JSON.stringify({builtIn,customCount:custom.length,installedSubsetMark:mark,result}))
 // Only the explicit installed-pack run uses the real engine-produced
 // temporary baked client list; restore any existing source data exactly.
 if(custom.length)writeFileSync(catalog,JSON.stringify(custom))
 for(const name of ['data','config','cache'])mkdirSync(join(temp,name))
 const env={...process.env,AON_CIV_HOUSING_FIXTURE:out,XDG_DATA_HOME:join(temp,'data'),XDG_CONFIG_HOME:join(temp,'config'),XDG_CACHE_HOME:join(temp,'cache')}
 const run=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/housing_guide_national_native_test.gd'],{env,stdio:'inherit',timeout:120000})
 assert.equal(run.error,undefined);assert.equal(run.status,0,'Native national housing guide regression')
}finally{
 if(custom.length){if(hadCatalog)writeFileSync(catalog,original);else rmSync(catalog,{force:true})}
 rmSync(temp,{recursive:true,force:true})
}
