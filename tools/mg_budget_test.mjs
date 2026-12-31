// Abstract fictional order affordability. No combat parameters are changed.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {World,types,price,builtIn,nations,queuePrice,queueMembers,queueDuration,useSize,T} from '../engine/sim.mjs'
import {spec} from '../engine/doctrine.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const [phase,folder]=process.argv.slice(2)
const atlas=JSON.parse(readFileSync(new URL('../data/atlas.json',import.meta.url)))
const stock=[1000,1000,1000,1000,1000]
const zero=[0,0,0,0,0]
const plain=v=>JSON.parse(JSON.stringify(v))
const allQuotes=()=>Array.from({length:builtIn},(_,civ)=>Object.fromEntries(Object.keys(types).map(k=>[k,price({civ},k)])))
const allMgSpecs=()=>Array.from({length:builtIn},(_,civ)=>plain(spec({civ},'mg')))
const nationCost=(civ,order=false)=>{
 const discount=nations[civ][0]==='China'?.8:1
 const member=order?[36,0,0,0,3]:[53,0,0,0,4]
 return member.map(v=>Math.round(v*discount))
}
const newPrice=civ=>nationCost(civ,true).map(v=>v*6)
const oldPrice=civ=>nationCost(civ).map(v=>v*6)
function arena(civ){
 const w=new World({players:[{civ,bot:false},{civ:0,bot:false}],seed:601,map:0},true),p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 for(const p of w.players){p.hq.x=20+p.id*140;p.hq.y=20}
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(let i=0;i<4;i++)w.add(0,'home',65+i*3,65)
 const camp=w.add(0,'camp',90,90);w.recount();p.stock=stock.slice()
 return {w,p,camp}
}
const train=(w,camp)=>w.command(0,{kind:'train',ids:[camp.id],what:'mg'})
const cancel=(w,camp,serial)=>w.command(0,{kind:'cancel',ids:[camp.id],target:serial})
const run=(w,n)=>{useSize(w.n);while(n--)w.step()}
const compare=(a,b)=>assert.deepEqual(deserialize(encode(a)),deserialize(encode(b)))
if(phase==='prepare-old'){
 mkdirSync(folder,{recursive:true})
 assert.deepEqual(types.mg.cost,[318,0,0,0,24])
 for(let civ=0;civ<builtIn;civ++){
  const {w,p,camp}=arena(civ),old=price(p,'mg'),single=spec(p,'mg').singleCost
  assert.deepEqual(old,oldPrice(civ));assert.deepEqual(single,nationCost(civ))
  for(let i=0;i<3;i++)train(w,camp)
  assert.equal(camp.q.length,3);assert(camp.q.every(q=>JSON.stringify(q.paid)===JSON.stringify(old)&&q.members===6))
  const [paid,bare,legacy]=camp.q;delete bare.paid
  // Model the exact pre-squad memberless save shape separately; the first
  // two items came from actual old-engine player orders at the old price.
  delete legacy.paid;delete legacy.members;legacy.left=spec(p,'mg').singleTime*T
  p.stock=p.stock.map((v,i)=>v+old[i]-single[i]);w.recount()
  assert.deepEqual(p.stock,stock.map((v,i)=>v-2*old[i]-single[i]))
  assert.equal(p.pending,13)
  writeFileSync(join(folder,civ+'.bin'),encode(w))
 }
 writeFileSync(join(folder,'reference.json'),JSON.stringify({quotes:allQuotes(),specs:allMgSpecs(),types:plain(types),atlas}))
 console.log('Pass: independent original engine authored nine national old paid/full receipt-less and historical memberless queue save fixtures')
}else if(phase==='verify-old'){
 const reference=JSON.parse(readFileSync(join(folder,'reference.json'),'utf8'))
 const originalTypes=reference.types,currentTypes=plain(types)
 for(const obj of [originalTypes,currentTypes])delete obj.mg.cost
 assert.deepEqual(currentTypes,originalTypes,'no game statistics or other roster data changed')
 const actual=allQuotes()
 for(let civ=0;civ<builtIn;civ++){
  assert.deepEqual(actual[civ].mg,newPrice(civ))
  delete actual[civ].mg;delete reference.quotes[civ].mg
  assert.deepEqual(actual[civ],reference.quotes[civ],'all other national order prices unchanged')
  const current=allMgSpecs()[civ],old=reference.specs[civ]
  delete current.cost;delete old.cost
  assert.deepEqual(current,old,'nation-specific member, population, work and all other stats unchanged')
  const w=decode(readFileSync(join(folder,civ+'.bin'))),p=w.players[0],camp=w.owned.find(o=>o.k==='camp'&&o.i===0)
  assert.equal(camp.q.length,3);const [paid,bare,legacy]=camp.q
  assert.deepEqual(queuePrice(p,paid),oldPrice(civ));assert.deepEqual(queuePrice(p,bare),oldPrice(civ))
  assert.deepEqual(queuePrice(p,legacy),nationCost(civ));assert.equal(queueMembers(legacy),1)
  assert.equal(queueDuration(p,legacy),spec(p,'mg').singleTime)
  const copied=clone(w)
  for(const match of [w,copied]){const site=match.ids[camp.id];cancel(match,site,bare.serial);cancel(match,site,paid.serial);cancel(match,site,legacy.serial);cancel(match,site,legacy.serial);assert.deepEqual(match.players[0].stock,stock);assert.equal(match.players[0].pending,0)}
  compare(w,copied)
 }
 // Exact committed catalog: only the three proven current order fields.
 for(const a of [atlas,reference.atlas]){delete a.types.mg.cost;delete a.types.mg.prices;delete a.types.mg.national['7'].cost}
 assert.deepEqual(atlas,reference.atlas,'no unrelated atlas metadata or art changes')
 console.log('Pass: nine independent original saves, exact old paid/full bare/single bare receipts, duplicate cancel once, unchanged national non-price metadata and atlas')
}else{
 assert(!phase)
 assert.equal(types.mg.squad,6);assert.equal(types.mg.pop,6);assert.equal(types.mg.time,20)
 assert.deepEqual(types.mg.cost,[216,0,0,0,18]);assert.deepEqual(types.mg.singleCost,[53,0,0,0,4])
 for(let civ=0;civ<builtIn;civ++){
  const {w,p,camp}=arena(civ),quote=price(p,'mg'),old=oldPrice(civ)
  assert.deepEqual(quote,newPrice(civ));assert.deepEqual(atlas.types.mg.prices[civ],quote)
  assert.deepEqual(spec(p,'mg').singleCost,nationCost(civ))
  if(civ===7)assert.deepEqual(atlas.types.mg.national[civ].cost,quote)
  const before=p.stock.slice();train(w,camp);let q=camp.q[0]
  assert(q&&q.members===6);assert.deepEqual(q.paid,quote);assert.equal(p.pending,6)
  assert.equal(q.left,queueDuration(p,q)*T)
  assert.deepEqual(p.stock,before.map((v,i)=>v-quote[i]))
  cancel(w,camp,q.serial);cancel(w,camp,q.serial)
  assert.deepEqual(p.stock,before);assert.equal(p.pending,0)
  // Existing old full bare and one-person costs are still the old values.
  assert.deepEqual(queuePrice(p,{k:'mg',members:6}),old)
  assert.deepEqual(queuePrice(p,{k:'mg'}),nationCost(civ))
  // Exact affordability and real order completion under the normal cap.
  p.stock=quote.map(v=>v*2);p.stock[1]=0
  for(let i=0;i<3;i++)train(w,camp)
  assert.equal(camp.q.length,2);assert.equal(p.pending,12)
  assert.deepEqual(p.stock,zero)
  for(const q of camp.q)assert.deepEqual(q.paid,quote)
  const saved=decode(encode(w)),copied=clone(w)
  for(const match of [w,saved,copied])run(match,types.mg.time*T+1)
  compare(w,saved);compare(w,copied)
  const deployed=w.owned.filter(u=>u.i===0&&u.k==='mg')
  assert.equal(deployed.length,6);assert(deployed[0].sq&&deployed.every(u=>u.sq===deployed[0].sq))
  assert.equal(p.pending,6);assert.equal(p.used,6);assert(p.used+p.pending<=p.cap)
  console.log('Actual game order '+nations[civ][0]+': '+JSON.stringify({quote,old,newOrderCount:2,paidMembers:6}))
 }
 console.log('Pass: nine current national squad quotes, paid debit/refund and cap, full deployment, identical save/clone, current guide metadata and historical refund compatibility')
}
