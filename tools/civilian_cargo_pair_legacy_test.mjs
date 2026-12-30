// Exact old valid civilian container routes and prior saves. The
// optional local connectivity quote is never used in legacy contexts.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {decode} from '../engine/save.mjs'
import * as scenario from '../engine/scenario_data.mjs'
import {current,fixture,decision,vessels,queues,graph} from './civilian_cargo_pair_fixture.mjs'
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const prior=source?Object.assign({},...await Promise.all(['sim.mjs','city.mjs','roster.mjs','save.mjs','regions.mjs','intel.mjs','scenario_data.mjs'].map(f=>import(new URL(f,source))))):{...current,...scenario}
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a,prior),graph(b)),why)
function paired(n,flags={},split=true,god=false,label='legacy'){
 const f=fixture(n,{split,flags},prior),g=fixture(n,{split,flags}),a=f.w,b=g.w
 if(god){f.p.god=true;g.p.god=true}
 same(a,b,label+' initial')
 decision(a,false,prior);decision(b)
 assert.equal(queues(a).length,1);assert.equal(queues(b).length,1)
 same(a,b,label+' original paid queue')
 for(let t=0;t<1000&&!vessels(a).length;t++){a.step();b.step()}
 assert(vessels(a).length===1&&vessels(b).length===1)
 same(a,b,label+' actual ordinary production')
 decision(a,true,prior);decision(b,true)
 assert.equal(vessels(a)[0].job,'trade');assert.equal(vessels(b)[0].job,'trade')
 same(a,b,label+' ordinary original route')
 for(let t=0;t<120;t++){a.step();b.step()}
 same(a,b,label+' original route ticks')
 const restored=decode(prior.encode(a));same(a,restored,label+' decode old save')
 for(let t=0;t<60;t++){a.step();restored.step()}
 same(a,restored,label+' resumed old save')
}
for(const [label,flags] of [
 ['default',{localPlaytestRulesVersion:undefined,civilianPlanner:undefined}],
 ['raw',{localPlaytestRulesVersion:undefined}],['Watch',{watch:true}],
 ['network',{code:'LEGACY'}],['fixed-mode',{mode:1}],['fixed-victory',{victory:'hill'}]
])paired(2,flags,true,false,label)
for(const n of [2,4,12])paired(n,{},false,false,n+' valid original connected opt-in pair')
paired(2,{},true,true,'unchanged mature God ordinary queue')

// Genuine immutable authored V2 island with eighteen civilian workers,
// two owned legal ports and a container boat. The raw room marker does
// not activate local adaptive route selection on authored gameplay.
{
 const input={format:scenario.FORMAT,version:2,name:'Authored island container commerce',description:'Civilian container harbor test.',tags:['city'],
  template:{map:'islands',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:1,pop:100,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[{civ:'builtin:'+scenario.BUILTIN_KEYS[0],team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},
   {civ:'builtin:'+scenario.BUILTIN_KEYS[1],team:2,color:1,bot:true,stock:[0,1000,1000,0,0],era:1,start:[140,140]}],
  terrain:[],resources:[],removals:[],sites:[[1,'port',110,105],[1,'port',146,105],[1,'home',130,139],[1,'home',150,139],[1,'home',130,149]],
  units:[[1,'cargo',127,103],...Array.from({length:18},(_,i)=>[1,'worker',142+i%6,145+Math.floor(i/6)])],triggers:null}
 for(let y=100;y<108;y++)input.terrain.push([111,y,35,'deep-water'])
 const av=prior.canonicalScenario(input),bv=scenario.canonicalScenario(input)
 assert.equal(av.hash,bv.hash);assert.equal(av.canonical,bv.canonical)
 const opts={watch:false,seat:0,name:'Authored island container'}
 const ar=prior.scenarioRoom(av.scenario,opts),br=scenario.scenarioRoom(bv.scenario,opts)
 for(const room of [ar,br]){room.localPlaytestRulesVersion=1;room.civilianPlanner=1;room.peace=true}
 const a=new prior.World(ar),b=new current.World(br)
 assert(a.islands&&b.islands&&a.players[1].bot&&b.players[1].bot)
 assert.equal(b.owned.filter(v=>v.i===1&&v.k==='port').length,2)
 assert.equal(b.owned.filter(v=>v.i===1&&v.k==='worker').length,18)
 assert.equal(b.owned.filter(v=>v.i===1&&v.k==='cargo').length,1)
 same(a,b,'canonical authored island civilian container harbor')
 for(let i=0;i<120;i++){a.step();b.step()}
 same(a,b,'actual authored scheduled ordinary decisions')
 const restored=decode(prior.encode(a));same(a,restored,'authored old save')
 for(let i=0;i<60;i++){a.step();restored.step()}
 same(a,restored,'authored old save resumed')
}
console.log(source?'Pass: exact prior-engine civilian cargo default/raw/Watch/network/fixed, mature God, canonical authored V2 and valid 2/4/12 opt-in route full graphs and old-save resume':'Pass: deterministic civilian cargo legacy and valid opt-in routes, canonical authored scope and old-save-compatible replay')
