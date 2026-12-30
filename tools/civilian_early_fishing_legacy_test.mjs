// Actual generated island legacy graphs, and the unchanged mature
// two-port/eighteen-worker ordinary civilian fishing branch.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {decode} from '../engine/save.mjs'
import * as scenario from '../engine/scenario_data.mjs'
import {current,arena,paidPort,decision,graph,wait,boats} from './civilian_early_fishing_fixture.mjs'
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const prior=source?Object.assign({},...await Promise.all(['sim.mjs','economy.mjs','construction.mjs','roster.mjs','city.mjs','save.mjs','scenario_data.mjs'].map(f=>import(new URL(f,source))))):{...current,...scenario}
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a,prior),graph(b)),why)
for(const [label,flags] of [
 ['default',{localPlaytestRulesVersion:undefined,civilianPlanner:undefined}],
 ['raw',{localPlaytestRulesVersion:undefined}],['Watch',{watch:true}],
 ['network',{code:'LEGACY'}],['fixed-mode',{mode:1}],['fixed-victory',{victory:'hill'}],
 ['authored-marker',{scenario:{version:1}}]
]){
 // A genuine ordinary paid harbor is constructed identically before
 // testing raw room flags. No authored fixture is installed or edited.
 const a=arena(2,{},prior),b=arena(2),pa=paidPort(a,prior),pb=paidPort(b)
 Object.assign(a.room,flags);Object.assign(b.room,flags)
 same(a,b,label+' actual initial paid port')
 // Existing old early branch did nothing: exact full graphs unchanged.
 decision(a,()=>{},true,prior);decision(b)
 assert(!pa.q.length&&!pb.q.length)
 same(a,b,label+' ordinary prior early branch')
 // World-level actual default local matches, incl Watch/online/fixed
 // guarded market and fishing scope, remain prior-save compatible.
 // A placeholder authored marker is sufficient for the direct guard but
 // must not be used as actual authored scenario content in World.step().
 if(label==='authored-marker')continue
 a.players[0].bot=true;b.players[0].bot=true
 for(let i=0;i<120;i++){a.step();b.step()}
 same(a,b,label+' ordinary scheduled city decisions')
 const restored=decode(prior.encode(a));same(a,restored,label+' old save decoded')
 for(let i=0;i<60;i++){a.step();restored.step()}
 same(a,restored,label+' resumed old save')
}
// A real immutable authored V2 island with a civilian harbor and a
// fishing boat: the raw marker cannot activate the local-only fallback.
{
 const input={format:scenario.FORMAT,version:2,name:'Authored island civilian harbor',description:'Civilian harbor test.',tags:['city'],
  template:{map:'islands',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:100,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[{civ:'builtin:'+scenario.BUILTIN_KEYS[0],team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},
   {civ:'builtin:'+scenario.BUILTIN_KEYS[1],team:2,color:1,bot:true,stock:[0,1000,1000,0,0],era:null,start:[140,140]}],
  terrain:[],resources:[],removals:[],sites:[[1,'port',110,105]],units:[[1,'fishing',115,103],[1,'worker',142,145]],triggers:null}
 for(let y=100;y<108;y++)input.terrain.push([111,y,12,'water'])
 const av=prior.canonicalScenario(input),bv=scenario.canonicalScenario(input)
 assert.equal(av.hash,bv.hash);assert.equal(av.canonical,bv.canonical)
 const opts={watch:false,seat:0,name:'Authored island harbor'}
 const ar=prior.scenarioRoom(av.scenario,opts),br=scenario.scenarioRoom(bv.scenario,opts)
 for(const room of [ar,br]){room.localPlaytestRulesVersion=1;room.civilianPlanner=1;room.peace=true}
 const a=new prior.World(ar),b=new current.World(br)
 assert(a.islands&&b.islands&&a.players[1].bot&&b.players[1].bot)
 assert(b.owned.some(v=>v.i===1&&v.k==='port')&&b.owned.some(v=>v.i===1&&v.k==='fishing'))
 same(a,b,'actual authored island civilian harbor')
 for(let i=0;i<120;i++){a.step();b.step()}
 same(a,b,'actual authored island ordinary scheduled decisions')
 const restored=decode(prior.encode(a));same(a,restored,'actual authored old save')
 for(let i=0;i<60;i++){a.step();restored.step()}
 same(a,restored,'actual authored old save resumed')
}
function mature(w,e){
 const p=w.players[0],port=paidPort(w,e),second=paidPort(w,e)
 assert.notEqual(port.id,second.id)
 // A late ordinary city fixture already has its completed housing and
 // eighteen workers. Their normal cap is recomputed, never overridden.
 while(w.owned.filter(o=>o.i===0&&o.k==='worker').length<18)assert(w.spawn(p.hq,'worker'))
 let homes=0
 for(let r=6;r<20&&homes<3;r++)for(let i=0;i<20&&homes<3;i++){
  const a=w.snap('home',p.hq.x+Math.cos(i*Math.PI/10)*r,p.hq.y+Math.sin(i*Math.PI/10)*r)
  if(w.site('home',a,p.id)){w.add(p.id,'home',a.x,a.y);homes++}
 }
 w.recount();assert(homes===3&&p.cap-p.used-p.pending>=1)
 return {port,second}
}
for(const n of [2,4,12]){
 const a=arena(n,{},prior),b=arena(n),x=mature(a,prior),y=mature(b,current)
 same(a,b,n+' mature initial two paid ports and actual capacity')
 decision(a,()=>{},true,prior);decision(b)
 assert.equal([x.port,x.second].flatMap(a=>a.q).filter(q=>q.k==='fishing').length,1)
 assert.equal([y.port,y.second].flatMap(a=>a.q).filter(q=>q.k==='fishing').length,1)
 same(a,b,n+' unchanged mature ordinary fishing payment')
 for(let i=0;i<1000&&!boats(a).length;i++){a.step();b.step()}
 assert.equal(boats(a).length,1);assert.equal(boats(b).length,1)
 same(a,b,n+' unchanged mature real civilian production')
 decision(a,()=>{},true,prior);decision(b)
 assert.equal(boats(a)[0].job,'fish');assert.equal(boats(b)[0].job,'fish')
 for(let i=0;i<100;i++){a.step();b.step()}
 same(a,b,n+' unchanged mature actual fishing income')
}
console.log(source?'Pass: exact prior-engine generated island raw/default/Watch/network/fixed/authored-marker scope, old-save decode/resume and 2/4/12 mature two-port civilian fishing graphs':'Pass: generated island deterministic raw/default/Watch/network/fixed/authored-marker scope, old-save decode/resume and mature civilian fishing replay')
