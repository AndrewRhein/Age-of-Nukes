import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {heroModels,availableHero,localHeroRecruitment} from '../engine/heroes.mjs'
import {heroStatus} from '../engine/dispatch.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {scenarioRoom} from '../engine/scenario_data.mjs'

const base={players:[{civ:0,bot:false},{civ:1,bot:false}],map:0,size:0,seed:509,mode:0,peace:true,reveal:2,resources:3,era:0,pop:200}
const local={localPlaytestRulesVersion:1,heroChoice:true}
function expansion(w,p){
 const h=p.hq
 for(let r=7;r<=18;r+=2)for(let d=0;d<12;d++){
  const a=d*Math.PI/6,spot=w.snap('townCenter',h.x+r*Math.cos(a),h.y+r*Math.sin(a))
  if(w.site('townCenter',spot,p.id))return w.add(p.id,'townCenter',spot.x,spot.y)
 }
 throw Error('No ordinary valid expansion fixture site')
}
function fixture(WorldClass=World,extra={}){
 const w=new WorldClass(structuredClone({...base,...extra}),true)
 const p=w.players[0],hq=p.hq,tc=expansion(w,p),other=expansion(w,w.players[1])
 p.stock.fill(5000);w.recount()
 return {w,p,hq,tc,other}
}
const send=(w,site,kind,what='',target=0,heroModel)=>w.command(0,{kind,what,ids:[site.id],x:0,y:0,target,...heroModel===undefined?{}:{heroModel}})
const leader=w=>w.owned.find(u=>u.i===0&&u.k==='president'&&u.hp>0)
const available=w=>heroModels.find(id=>!w.players.some(p=>p.heroModel===id))
const graph=(w,write=encode)=>deserialize(write(w))
const same=(a,b,write=encode)=>assert.deepEqual(graph(a,write),graph(b),'Exact complete saved World graph')

assert.equal(types.president.facility,'hq')
assert.equal(types.prophet.facility,'townCenter')
assert(!types.townCenter.train.includes('president')&&!types.hq.train.includes('prophet')&&!types.townCenter.train.includes('prophet'))
for(const civ of [0,3,8]){
 const {w,p,hq,tc,other}=fixture(World,{...local,players:[{civ,bot:false},{civ:1,bot:false}]})
 const original=p.heroModel,choice=available(w)
 assert(localHeroRecruitment(w,p,hq)&&localHeroRecruitment(w,p,tc))
 assert(!localHeroRecruitment(w,p,other)&&w.orders(tc).includes('president')&&w.orders(hq).includes('president'))
 assert(!w.orders(other).includes('president'),'Bot/foreign alternate provider')
 const funds=p.stock.slice(),cost=price(p,'president'),used=p.used
 // A living hero blocks both providers, including foreign and incomplete
 // direct orders. Existing actual local hero dismissal is the valid lost path.
 send(w,tc,'train','president',0,choice);send(w,hq,'train','president',0,choice);send(w,other,'train','president',0,choice)
 assert.deepEqual(p.stock,funds);assert(!hq.q.length&&!tc.q.length&&!other.q.length)
 send(w,leader(w),'delete');w.recount();assert(!leader(w));assert.equal(p.hq,hq)
 assert.equal(heroStatus(w,0).focus,hq.id)
 tc.build=1;assert(!w.orders(tc).includes('president'));send(w,tc,'train','president',0,choice);tc.build=0
 tc.plan=true;assert(!w.orders(tc).includes('president'));send(w,tc,'train','president',0,choice);delete tc.plan
 for(const bad of [w.players[1].heroModel,188,226,'189',189.5])send(w,tc,'train','president',0,bad)
 assert.deepEqual(p.stock,funds);assert(!tc.q.length)
 let paid0=p.pending
 send(w,tc,'train','president',0,choice)
 const q=tc.q[0];assert(q&&q.heroModel===choice);assert.deepEqual(q.paid,cost)
 assert.deepEqual(p.stock,funds.map((v,r)=>v-cost[r]));assert.equal(p.pending,paid0+1);assert.equal(p.heroModel,original)
 const paid=p.stock.slice()
 send(w,hq,'train','president',0,choice);send(w,tc,'train','president',0,choice)
 assert(!hq.q.length&&tc.q.length===1);assert.deepEqual(p.stock,paid)
 assert.deepEqual({status:heroStatus(w,0).status,focus:heroStatus(w,0).focus,remaining:heroStatus(w,0).remaining},{status:'training',focus:tc.id,remaining:q.left})
 assert.notEqual(heroStatus(w,1).focus,tc.id)
 // Exact queued receipt in current saved/copy worlds, and normal refund.
 const restored=decode(encode(w));const copied=clone(w);assert.equal(restored.ids[tc.id].q[0].heroModel,choice);assert.deepEqual(copied.ids[tc.id].q[0],q);assert.equal(restored.players[0].heroModel,original)
 send(w,tc,'cancel','',q.serial);assert.deepEqual(p.stock,funds);assert.equal(p.pending,paid0);assert(!tc.q.length)
 send(w,tc,'train','president',0,choice);const receipt=tc.q[0],blocked=w.block.slice()
 w.block.fill(1);w.layoutChanged();receipt.left=0;w.stepUnit(tc)
 assert.equal(tc.q[0],receipt);assert.equal(heroStatus(w,0).remaining,0);assert.equal(p.heroModel,original);assert(!leader(w));assert.deepEqual(p.stock,paid)
 w.block.set(blocked);w.layoutChanged();w.stepUnit(tc);w.recount()
 assert(!tc.q.length);assert.equal(p.heroModel,choice);assert.equal(leader(w).home,tc.id);assert.equal(p.used,used);assert.deepEqual(p.stock,paid)
 // HQ still permits ordinary chosen replacement; loss of HQ leaves the
 // actual completed expansion as the local portrait locator without
 // rewriting primary headquarters/rebuild or seat identity.
 send(w,leader(w),'delete');w.recount();send(w,hq,'train','president',0,original)
 assert.equal(hq.q[0].heroModel,original);assert.equal(heroStatus(w,0).focus,hq.id)
 send(w,hq,'cancel','',hq.q[0].serial)
 send(w,hq,'delete');w.recount()
 assert.equal(p.hq,hq);assert(w.seated(p));assert.equal(heroStatus(w,0).status,'lost');assert.equal(heroStatus(w,0).focus,tc.id)
 send(w,tc,'train','president',0,original);assert.equal(tc.q[0].heroModel,original)
}
for(const extra of [{},{heroChoice:true},{localPlaytestRulesVersion:2,heroChoice:true},{...local,code:'old'},{...local,code:'shared',sharedRulesVersion:2,sharedRules:8},{...local,watch:true},{...local,mode:1},{...local,city:true},{...local,stress:true},{...local,front:true},{...local,conquest:true}]){
 const {w,p,hq,tc}=fixture(World,extra)
 assert(!w.orders(tc).includes('president'));const stock=p.stock.slice()
 send(w,tc,'train','president',0,available(w));assert(!tc.q.length);assert.deepEqual(p.stock,stock)
 assert(w.orders(hq).includes('president'),'Existing roster HQ hero unchanged')
}
// Actual canonical authored openings cannot infer either local addition,
// even if a raw room marker is present. Keep original HQ roster behavior.
for(let version=1;version<=5;version++){
 const v2=version>=2
 const scenario={format:'age-of-nukes-scenario',version,name:'Civic recruitment exclusion '+version,
  ...v2?{description:'Ordinary initial roster only',tags:[]}:{},
  template:{map:'heartland',size:'small',seed:509,...v2?{kind:'generated',opening:'standard',fairStarts:false}:{}},
  rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:['builtin:france','builtin:united-states'].map((civ,i)=>({civ,team:i+1,color:i,bot:i>0,stock:null,era:null,...v2?{start:null}:{}})),
  terrain:[],resources:[],...v2?{removals:[],sites:[],units:[],triggers:null}:{},...version>=4?{berths:[]}:{}}
 const w=new World({...scenarioRoom(scenario,{seat:0}),...local}),p=w.players[0],tc=expansion(w,p)
 const before=p.stock.slice()
 assert(!w.orders(tc).includes('prophet')&&!w.orders(p.hq).includes('prophet')&&!w.orders(tc).includes('president'))
 send(w,tc,'train','prophet');send(w,p.hq,'train','prophet');send(w,tc,'train','president',0,available(w))
 assert(!tc.q.length&&!p.hq.q.length);assert.deepEqual(p.stock,before)
}

const priorPath=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const old=priorPath?{...await import(new URL('sim.mjs',priorPath)),...await import(new URL('save.mjs',priorPath))}:{World,encode,decode}
for(const extra of [{},local]){
 const a=fixture(old.World,extra),b=fixture(World,extra)
 // Replay only commands legal in the prior game: HQ hero receipt and
 // Town-center Prophet receipt. No historical invalid provider command.
 same(a.w,b.w,old.encode)
 for(const f of [a,b]){
  send(f.w,leader(f.w),'delete');f.w.recount()
  send(f.w,f.tc,'train','prophet')
  send(f.w,f.hq,'train','president',0,extra.heroChoice?available(f.w):undefined)
  assert.equal(f.tc.q[0].k,'prophet');assert.equal(f.hq.q[0].k,'president')
 }
 same(a.w,b.w,old.encode)
 for(let i=0;i<60;i++){a.w.step();b.w.step()}
 same(a.w,b.w,old.encode)
 const restored=decode(old.encode(a.w)),replay=clone(b.w)
 same(a.w,restored,old.encode)
 for(let i=0;i<300;i++){a.w.step();b.w.step();restored.step();replay.step()}
 same(a.w,b.w,old.encode);same(a.w,restored,old.encode);same(b.w,replay)
}
console.log('Pass: local chosen hero at both centers, global one-hero limit and paid cancel/blocked actual exit, exact saved receipt/identity and primary HQ fallback, excluded scopes, prior valid command/save/replay graph'+(priorPath?' against exact prior source':''))

