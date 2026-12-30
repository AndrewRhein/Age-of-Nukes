// Actual civilian paid production and player-issued routes; no combat or
// newly awarded cargo. A lost home may only recall a genuine held load.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World,useSize} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {linked,tradeStep} from '../engine/trade.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const current={World,useSize,Results,price,linked,tradeStep,encode,decode,clone}
const path=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const load=name=>import(new URL(name+'.mjs',path))
const prior=path?Object.assign({},...await Promise.all(['sim','results','roster','trade','save','clone'].map(load))):null
const order=(w,a,kind,what='',target=null,queue=false)=>w.command(a.i,{kind,what,ids:[a.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue})
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=4500)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'ordinary fixture timed out '+w.tick)}
const restore=(bytes,api=current)=>{const w=api.decode(Buffer.from(bytes));api.useSize(w.n);return w}
const graph=(w,api=current)=>deserialize(api.encode(w))
const empty=()=>({truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0})
const receipt=(k,amount)=>({...empty(),...(k==='trade'?{truckTrips:1,truckSteel:amount}:{shipTrips:1,shipSteel:amount})})
function fixture(seats,k,far=true,opt=true){
 const room={players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,mode:0,peace:true,era:2,reveal:2,victory:'conquest',...(opt?{localPlaytestRulesVersion:1,civilianPlanner:1}:{})}
 const w=new World(room,true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(k==='trade'?1:0);w.terrain.fill(k==='trade'?1:-9);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const p=w.players[0];for(const q of w.players)q.stock.fill(5000)
 const site=k==='trade'?'market':'port',a=w.add(0,site,78,87),b=w.add(0,site,114,87),c=w.add(0,site,98,far?126:k==='trade'?94:111)
 if(k==='trade'){
  for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87)
  for(let y=89;y<=(far?123:91);y+=2)w.add(0,'road',97,y)
  assert(linked(w,a,c)&&linked(w,b,c),'alternate actual finished road network')
 }
 w.recount();w.results=new Results(w)
 const stock=p.stock.slice(),spent=p.record.spent;order(w,a,'train',k)
 assert.deepEqual(a.q[0].paid,price(p,k));assert.deepEqual(p.stock,stock.map((v,i)=>v-(price(p,k)[i]||0)));assert.equal(p.record.spent,spent+price(p,k).reduce((n,v)=>n+v,0))
 run(w,()=>w.owned.some(a=>a.k===k&&a.i===0));const u=w.owned.find(a=>a.k===k&&a.i===0)
 // Explicit ordinary unit right-click, not the adaptive AI selecting a route.
 order(w,u,'go','line',b);assert(u.trade?.home===a.id&&u.trade.partner.id===b.id)
 const steel=p.stock[2];run(w,()=>u.trade.load>0)
 assert.equal(p.stock[2],steel);assert.deepEqual(w.results.rows[0].freightDelivered,empty())
 return {snapshot:encode(w),a:a.id,b:b.id,c:c.id,u:u.id,steel,value:u.trade.load,tick:w.tick,k}
}
const removeHome=(w,f,action='delete')=>{
 if(action==='delete')order(w,w.ids[f.a],'delete')
 else{w.ids[f.a].i=1;w.recount();w.layoutChanged()} // ownership state only, no combat
}
function paidRecall(w,f,stock){
 const u=w.ids[f.u],p=w.players[0],spent=p.record.spent
 assert.equal(u.trade?.phase,'recall');assert.equal(u.trade.home,f.c);assert.equal(u.trade.partner.id,f.b)
 assert.equal(u.trade.load,f.value);assert.equal(u.trade.value,f.value)
 assert.deepEqual(w.results.rows[0].freightDelivered,empty());assert.equal(p.stock[2],stock)
 run(w,()=>p.stock[2]>stock)
 assert.equal(u.job,'idle');assert.equal(u.trade,null);assert.equal(p.stock[2],stock+f.value);assert.equal(p.record.spent,spent)
 assert.deepEqual(w.results.rows[0].freightDelivered,receipt(f.k,f.value));assert.equal(w.results.rows[0].income[2],f.value)
 for(let j=0;j<20;j++)step(w)
 assert.equal(p.stock[2],stock+f.value);assert.deepEqual(w.results.rows[0].freightDelivered,receipt(f.k,f.value))
}
function baseline(bytes){
 const w=restore(bytes,prior||current)
 const marker=[w.room.localPlaytestRulesVersion,w.room.civilianPlanner]
 if(!prior){delete w.room.localPlaytestRulesVersion;delete w.room.civilianPlanner}
 return {w,reenable:()=>{if(!prior){if(marker[0]!==undefined)w.room.localPlaytestRulesVersion=marker[0];if(marker[1]!==undefined)w.room.civilianPlanner=marker[1]}}}
}
function parity(f,change,label,direct=false){
 const a=restore(f.snapshot);change(a,f);const snap=encode(a),b=baseline(snap)
 if(direct){current.tradeStep(a,a.ids[f.u]);(prior||current).tradeStep(b.w,b.w.ids[f.u])}
 else{step(a);step(b.w)}
 b.reenable()
 assert(isDeepStrictEqual(graph(a),graph(b.w,prior||current)),label+' complete exact prior graph')
 if(!a.players[0].god)assert.equal(a.players[0].stock[2],f.steel,label+' no free credit')
 assert.deepEqual(a.results.rows[0].freightDelivered,empty(),label+' no new freight receipt')
}
let first={}
for(const seats of [2,4,12])for(const k of ['trade','cargo']){
 const f=fixture(seats,k);if(seats===2)first[k]=f
 for(const action of ['delete','transfer']){
  const w=restore(f.snapshot);removeHome(w,f,action);step(w)
  const after=encode(w),stock=w.players[0].stock[2],start=w.tick
  const save=restore(after),copy=clone(restore(after))
  for(const g of [w,save,copy])paidRecall(g,f,stock)
  assert(isDeepStrictEqual(graph(w),graph(save))&&isDeepStrictEqual(graph(w),graph(copy)),'same-build actual saved/clone receipt')
  console.log(seats,k,action,'original held',f.value,'ordinary alternate recall and one receipt after',w.tick-start-20,'ticks')
 }
 // Default/unversioned loaded loss unchanged; valid original home unchanged.
 parity(f,(w,f)=>{delete w.room.localPlaytestRulesVersion;delete w.room.civilianPlanner;removeHome(w,f)},seats+' '+k+' default')
 const normal=restore(f.snapshot),old=baseline(f.snapshot)
 run(normal,()=>normal.players[0].stock[2]>f.steel);run(old.w,()=>old.w.players[0].stock[2]>f.steel);old.reenable()
 assert.equal(normal.players[0].stock[2],f.steel+f.value)
 assert(isDeepStrictEqual(graph(normal),graph(old.w,prior||current)),'valid original route exact prior graph')
}
// An older saved in-flight record can refer to an already removed home.
// Stage that exact held record while the ordinary deletion fully settles,
// then exercise the real return. No load is invented or revalued.
function absentHome(w,f){
 const u=w.ids[f.u],t=structuredClone(u.trade),target=u.target
 u.job='idle';removeHome(w,f);step(w);assert(!w.ids[f.a])
 u.job='trade';u.trade=t;u.target=target
}
for(const k of ['trade','cargo']){
 const f=first[k],w=restore(f.snapshot)
 absentHome(w,f);step(w);paidRecall(w,f,f.steel)
 const shorter=fixture(2,k,false)
 parity(shorter,(w,f)=>absentHome(w,f),k+' missing home and shorter ordinary quote')
}
// No legal alternative or conflicting explicit instruction: exact old loss
// and no fabricated credit, including failed projected connectivity probes.
for(const k of ['trade','cargo']){
 const f=first[k]
 for(const [label,change] of [
  ['raw marker',w=>delete w.room.localPlaytestRulesVersion],['wrong version',w=>w.room.localPlaytestRulesVersion=2],
  ['wrong marker',w=>w.room.civilianPlanner=true],['Watch',w=>w.room.watch=true],['online',w=>w.room.code='old'],
  ['authored',w=>w.room.authored=true],['scenario',w=>w.room.scenario=true],['shared',w=>{w.room.sharedRulesVersion=2;w.room.sharedRules=4}],
  ['alternate mode',w=>w.room.mode=1],['missing mode',w=>delete w.room.mode],['God',w=>w.players[0].god=true],
  ['unowned alternate',(w,f)=>w.ids[f.c].i=1],['unfinished alternate',(w,f)=>w.ids[f.c].build=10],
  ['removed alternate',(w,f)=>order(w,w.ids[f.c],'delete')],['empty load',(w,f)=>w.ids[f.u].trade.load=0],
  ['invalid held value',(w,f)=>w.ids[f.u].trade.load++],['explicit Stop',(w,f)=>order(w,w.ids[f.u],'stop')],
  ['explicit new order',(w,f)=>order(w,w.ids[f.u],'go','line',w.ids[f.c])],
  // Explicit retained saved queue, never silently replace this order.
  ['existing queue',(w,f)=>w.ids[f.u].route.push({x:104,y:100})],
  ['conflicting target',(w,f)=>w.ids[f.u].target=f.b]
 ])parity(f,(w,f)=>{change(w,f);removeHome(w,f)},k+' '+label)
 parity(f,(w,f)=>{removeHome(w,f);if(k==='trade'){
  const road=w.owned.find(a=>a.k==='road'&&a.x===97&&a.y===103);assert(road);order(w,road,'delete')
 }else{for(let x=0;x<w.n;x++){const j=x+105*w.n;w.land[j]=1;w.terrain[j]=1}w.layoutChanged()}},k+' disconnected')
 // Existing ability flag can only arise in a malformed/older carrier save;
 // test ordinary tradeStep directly so no unrelated ability is dispatched.
 parity(f,(w,f)=>{w.ids[f.u].abilityOrder={};removeHome(w,f)},k+' ability guard',true)
 const shorter=fixture(2,k,false)
 parity(shorter,(w,f)=>removeHome(w,f),k+' shorter alternate')
}
parity(first.cargo,(w,f)=>{
 // One port touching two separate water components is ambiguous.
 const y=w.ids[f.c].y
 for(let x=0;x<w.n;x++){w.land[x+y*w.n]=1;w.terrain[x+y*w.n]=1}
 w.layoutChanged();removeHome(w,f)
},'ambiguous alternate water')
console.log('Pass: actual paid and explicitly assigned civilian truck/container 2/4/12 home-delete/ownership-state recall, exact original load and one receipt, strict prior/default and conflicting/disconnected/ambiguous/shorter guards, exact save/clone')
