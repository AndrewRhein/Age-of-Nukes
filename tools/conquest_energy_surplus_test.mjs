// Actual ordinary fictional market transaction, no free goods or altered prices.
// Optional frozen engine compares scoped deny/ordinary paths exactly.
import assert from 'node:assert/strict'
import {World,useSize} from '../engine/sim.mjs'
import {exchange} from '../engine/city.mjs'
import {quote,proceeds,LOT,BASE} from '../engine/market.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {landTest} from '../engine/commander.mjs'
import {createHash} from 'node:crypto'
const digest=w=>createHash('sha256').update(encode(w)).digest('hex')
function state(w,p){
 const own=w.owned.filter(o=>o.i===p.id&&o.hp>0),count={},done={}
 for(const o of own){count[o.k]=(count[o.k]||0)+1;if(o.b&&!o.build)done[o.k]=(done[o.k]||0)+1}
 return {own,sites:own.filter(o=>o.b),workers:own.filter(o=>o.k==='worker'),count,done}
}
function fixture(seats=2){
 const w=new World({mode:1,conquest:true,watch:true,hard:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true})),map:0,size:seats>4?2:0,seed:41,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1})
 const p=w.players[0],s=state(w,p);let market=s.sites.find(o=>o.k==='market'&&!o.build)
 if(!market){outer:for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){const spot=w.snap('market',p.hq.x+x,p.hq.y+y);if(w.site('market',spot,p.id)){market=w.add(p.id,'market',spot.x,spot.y);break outer}}w.recount()}
 assert(market,'actual legal completed market fixture')
 p.stock=[400,360,270,1600,350]
 p.mind={want:[380,330,220],keen:true,hold:null,known:new Map(),threats:[]}
 p.mind.rivalLand=landTest(w,p,p.mind)
 w.tick=200
 return {w,p,market}
}
function decision(w,p){exchange(w,p,p.mind,state(w,p))}
for(const seats of [2,4,12]){
 const f=fixture(seats),copies=[clone(f.w),decode(encode(f.w))]
 for(const w of [f.w,...copies]){
  const p=w.players[0],q=quote(w.market,3),cash=p.stock[4],gain=proceeds(p,q.sell)
  decision(w,p)
  assert.equal(p.stock[3],1500)
  assert.equal(p.stock[4],cash+gain)
  assert.equal(w.market.sold[3],1)
  assert.equal(w.market.bought.reduce((a,b)=>a+b,0),0)
  assert(w.market.price[3]<BASE[3]);assert.equal(p.mind.energySaleAt,200)
  p.stock[3]=1600;p.stock[4]=350;w.tick=220
  decision(w,p)
  assert.equal(w.market.sold[3],1,'no repeat inside cooldown')
  assert.equal(p.stock[3],1600)
  w.tick=280
  const next=proceeds(p,quote(w.market,3).sell)
  decision(w,p)
  assert.equal(w.market.sold[3],2,'second sale at ordinary bounded cadence')
  assert.equal(p.stock[3],1500);assert.equal(p.stock[4],350+next)
 }
 const receipt=w=>[w.tick,w.random.state,w.players.map(p=>[p.stock,p.mind?.energySaleAt,p.record]),w.market]
 for(const w of copies)assert.deepEqual(receipt(w),receipt(f.w),'save and clone exact paid receipts and cooldown')
 console.log('Pass: '+seats+' seats, actual quote, 1500 retained, successful-sale cooldown, exact save/clone')
}
const cases=[
 ['Normal',f=>f.w.room.hard=false],
 ['Standard',f=>{f.w.room.mode=0;f.w.room.conquest=false}],
 ['authored',f=>f.w.room.scenario={id:'fixture'}],
 ['human',f=>f.p.bot=false],
 ['God',f=>f.p.god=true],
 ['alternate victory',f=>f.w.room.victory='hill'],
 ['cash at boundary',f=>f.p.stock[4]=600],
 ['energy one short',f=>f.p.stock[3]=1599],
 ['existing energy hold',f=>f.p.mind.hold=[0,0,0,1501,0]],
 ['low shared price',f=>f.w.market.price[3]=BASE[3]*.55],
 ['market incomplete',f=>f.market.build=1],
 ['existing cooldown',f=>f.p.mind.energySaleAt=121],
 ['ordinary sale has priority',f=>f.p.stock[0]=800],
 ['ordinary cheap purchase has priority',f=>{f.p.stock[0]=0;f.p.stock[4]=315}]
]
for(const [label,change] of cases){
 const f=fixture();change(f);const commands=[],original=f.w.command;f.w.command=function(i,c){commands.push(c.what);return original.call(this,i,c)};decision(f.w,f.p);delete f.w.command
 if(label==='ordinary sale has priority'){assert(f.w.market.sold[0]>0);assert.equal(commands[0],'sell0');assert(f.w.market.sold[3]<=1);continue}
 if(label==='ordinary cheap purchase has priority'){assert.equal(f.w.market.bought[0],1);assert.equal(commands[0],'buy0');assert.equal(f.w.market.sold[3],1);assert.equal(f.p.stock[0],100);continue}
 assert.equal(f.w.market.sold[3],0,label+' cannot sell energy')
}
if(process.argv[2]){
 const {pathToFileURL}=await import('node:url'),{resolve}=await import('node:path'),base=pathToFileURL(resolve(process.argv[2])+'/')
 const [priorCity,priorSave,priorSim,priorCommander]=await Promise.all(['city.mjs','save.mjs','sim.mjs','commander.mjs'].map(k=>import(new URL(k,base))))
 for(const [label,change] of cases.filter(([label])=>!['ordinary sale has priority','ordinary cheap purchase has priority'].includes(label))){
  const f=fixture();change(f);const raw=encode(f.w)
  const old=priorSave.decode(Buffer.from(raw)),p=old.players[0];p.mind.rivalLand=priorCommander.landTest(old,p,p.mind)
  const now=decode(Buffer.from(raw)),np=now.players[0];np.mind.rivalLand=landTest(now,np,np.mind)
  priorSim.useSize(old.n);useSize(now.n)
  priorCity.exchange(old,p,p.mind,state(old,p));decision(now,np)
  assert.equal(digest(now),createHash('sha256').update(priorSave.encode(old)).digest('hex'),label+' exact frozen control')
 }
 console.log('Pass: frozen exact ordinary scope, live quote, reserve, cooldown and missing-market controls')
}
