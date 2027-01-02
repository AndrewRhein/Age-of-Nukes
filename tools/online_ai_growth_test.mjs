// Exact room-wide opt-in codec, guard and actual own planning limit.
// No new gameplay actions, external network, or weapon-specific data.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import * as lobby from '../engine/lobby.mjs'
import {World} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {ceiling} from '../engine/commander.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {activeOnlineAiGrowth,assertOnlineAiGrowthRoom,normalizedAiTargets} from '../engine/handicaps.mjs'
import {mark} from '../engine/civs.mjs'
import {nations} from '../engine/roster.mjs'
const seats=n=>Array.from({length:n},(_,i)=>({civ:i%nations.length,team:0,color:i,bot:i>0}))
const base=(n=8,level=2,mode=1,pop=500,mask=0)=>({map:0,size:0,mode,level,resources:1,era:1,pop,victory:'conquest',minutes:30,reveal:0,speed:1,cheats:false,seats:seats(n),sharedRules:mask})
const code=opts=>lobby.encode(opts),target=300
const previousArg=process.argv.find(a=>a.startsWith('--previous='))
let prior
if(previousArg){const root=pathToFileURL(resolve(previousArg.slice(11))+'/');const [l,sim,save,co,res]=await Promise.all(['lobby','sim','save','commander','results'].map(k=>import(new URL(k+'.mjs',root))));prior={l,sim,save,co,res}}
for(const n of [2,4,8,10,12])for(const mask of [0,16,32,48]){
 const auto=base(n,2,1,500,mask),a=code(auto),b=code({...auto,aiGrowthTarget:target})
 assert.equal(a.length,b.length)
 assert.equal(a[0],String.fromCharCode('A'.charCodeAt(0)+(mask>>4)))
 assert.equal(b[0],String.fromCharCode('E'.charCodeAt(0)+(mask>>4)))
 assert.deepEqual(lobby.parse(a),lobby.parse(code({...auto,aiGrowthTarget:0})))
 assert(!Object.hasOwn(lobby.parse(a),'aiGrowthTarget'));assert(!Object.hasOwn(lobby.decode(a),'aiGrowthVersion'))
 assert.equal(lobby.parse(b).aiGrowthTarget,target);assert.equal(lobby.decode(b).aiGrowthVersion,1);assert.equal(code(lobby.parse(b)),b)
 const title=lobby.roomTitle('AoN2027010260',mark,{...auto,aiGrowthTarget:target,title:'A very long lobby 😀'})
 assert(title.length<=48);assert.equal(lobby.readRoomTitle(title,'AoN2027010260',mark).code,b)
 assert(lobby.change(a,b).length<=90)
 assert.equal(lobby.readRoomTitle(title,'AoN2027010250',mark),null)
 if(prior){assert.equal(prior.l.encode(auto),a);assert.deepEqual(prior.l.decode(a),lobby.decode(a));assert.equal(prior.l.parse(b),null)}
}
for(const value of [-1,50,100,200,400,500,'300',null,false,{},[300]])assert.throws(()=>code({...base(),aiGrowthTarget:value}),/AI growth target/)
for(const level of [0,1])assert.throws(()=>code({...base(8,level),aiGrowthTarget:target}),/Hardest Conquest/)
for(const mode of [0,5,6,7,8,9])assert.throws(()=>code({...base(8,2,mode),aiGrowthTarget:target}),/Hardest Conquest/)
assert.throws(()=>code({...base(),aiGrowthTarget:target,sharedRules:1}))
assert.throws(()=>code({...base(),aiGrowthTarget:target,aiGrowthVersion:2}))
assert.throws(()=>code({...base(),aiGrowthVersion:1}))
const a=code(base()),b=code({...base(),aiGrowthTarget:target}),aChanged=code({...base(),map:1}),bChanged=code({...base(),map:1,aiGrowthTarget:target})
assert.equal(lobby.parse('I'+a.slice(1)),null)
assert.equal(lobby.parse('E'+code(base(8,1)).slice(1)),null)
assert.equal(lobby.parse('E'+code(base(8,2,0)).slice(1)),null)
for(const [original,wrong] of [[a,b],[b,a]]){
 const originalParsed=lobby.parse(original),wrongParsed=lobby.parse(wrong)
 assert.deepEqual(lobby.merge(originalParsed,originalParsed,wrongParsed),originalParsed)
 const lines=['Host: '+lobby.change(original,wrong),'Host: sync '+wrong+' '+wrong]
 assert.equal(lobby.fold(original,lines).setup,original)
 assert.equal(lobby.fold(original,lines,{setup:wrong,lines:[]}).setup,original)
}
assert.equal(lobby.fold(b,['Host: '+lobby.change(b,bChanged)]).setup,bChanged)
assert.equal(lobby.fold(a,['Host: '+lobby.change(a,aChanged)]).setup,aChanged)
const authored={...base(4,1,0),sharedRules:0}
const authoredCode=lobby.encodeAuthoredSetup(authored)
assert.throws(()=>lobby.encodeAuthoredSetup({...authored,aiGrowthTarget:300}))
assert.throws(()=>lobby.encodeAuthoredSetup({...authored,aiGrowthVersion:1}))
if(prior)assert.equal(authoredCode,prior.l.encodeAuthoredSetup(authored))
const roster=(n)=>seats(n).map((s,i)=>({...s,name:'Seat '+i}))
function worldRoom(n,level=2,pop=500,growth=false,online=true){
 const opts=base(n,level,1,pop)
 if(growth)opts.aiGrowthTarget=target
 const decoded=lobby.decode(code(opts))
 return {...decoded,players:roster(n),seed:731,...online?{code:'QA-GROWTH',start:1000,setup:code(opts),...growth?{wireTitle:lobby.roomTitle('AoN2027010260',mark,{...opts,title:'QA'})}:{}}:{}}
}
const live=w=>w.players.map(p=>({stock:p.stock.slice(),used:p.used,pending:p.pending,cap:p.cap,workers:w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length}))
for(const [n,pop] of [[2,500],[4,200],[8,500]]){
 const a=new World(worldRoom(n,2,pop)),b=new World(worldRoom(n,2,pop,true))
 assert.deepEqual(live(a),live(b),'actual same opening receipts/no supplies or population grants')
 assert.equal(a.pop,b.pop);assert(activeOnlineAiGrowth(b.room))
 for(const p of b.players)assert.equal(ceiling(b,p),p.bot?Math.min(pop,300):ceiling(a,a.players[p.id]))
 b.results=new Results(b);for(let tick=0;tick<40;tick++){b.step();b.results.record(b)}
 assert(b.players.filter(p=>p.bot).every(p=>p.mind?.limit===Math.min(pop,300)))
 const saved=decode(encode(b)),copy=clone(b)
 assert(activeOnlineAiGrowth(saved.room));assert.deepEqual(deserialize(encode(saved)),deserialize(encode(copy)))
 assert(saved.players.filter(p=>p.bot).every(p=>p.mind?.limit===Math.min(pop,300)))
}
for(const n of [10,12])assert.throws(()=>new World(worldRoom(n,2,500,true)),/at most 8 participating players/)
const valid=worldRoom(4,2,500,true)
for(const invalid of [{...valid,aiGrowthVersion:2},{...valid,code:undefined},{...valid,level:1},{...valid,scenario:true},{...valid,aiGrowthTarget:500}])assert.throws(()=>assertOnlineAiGrowthRoom(invalid))
const local=worldRoom(8,2,500,false,false);local.aiTargets=normalizedAiTargets(Array(8).fill(300),local.players)
assert(!activeOnlineAiGrowth(local));const localW=new World(structuredClone(local));assert.equal(ceiling(localW,localW.players[1]),300)
if(prior){
 for(const room of [worldRoom(4),worldRoom(4,1),worldRoom(4,0),local]){
  const a=new World(structuredClone(room)),b=new prior.sim.World(structuredClone(room));a.results=new Results(a);b.results=new prior.res.Results(b)
  assert.deepEqual(deserialize(encode(a)),deserialize(prior.save.encode(b)),'Automatic/lower/local opening ordered graph exact')
  for(let t=0;t<40;t++){a.step();a.results.record(a);b.step();b.results.record(b)}
  assert.deepEqual(deserialize(encode(a)),deserialize(prior.save.encode(b)),'Automatic/lower/local actual continued graph exact')
 }
}
console.log('Pass: exact Automatic previous codec and actual graphs, immutable target 300 title/fold/limits, authored codec, 2/4/8 and explicit 10/12 refusal, host scope, save/clone and local unchanged.')
