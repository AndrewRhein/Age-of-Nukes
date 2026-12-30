// Exact old civilian worker recruitment queue and prior saved worlds.
// The optional bot-only exit probe is never used in legacy contexts and
// leaves a previously valid open government hall order identical.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {decode} from '../engine/save.mjs'
import * as scenario from '../engine/scenario_data.mjs'
import {current,fixture,pulse,workers,queues,graph} from './civilian_worker_exit_fixture.mjs'
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const prior=source?Object.assign({},...await Promise.all(['sim.mjs','roster.mjs','forces.mjs','save.mjs','scenario_data.mjs'].map(f=>import(new URL(f,source))))):{...current,...scenario}
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a,prior),graph(b)),why)

function paired(n,options={},label='legacy',god=false,hardQueue=false){
 const f=fixture(n,options,prior),g=fixture(n,options),a=f.w,b=g.w
 if(god){f.p.god=true;g.p.god=true}
 if(hardQueue)for(const [w,h] of [[a,f.h],[b,g.h]])w.command(0,{kind:'train',what:'worker',ids:[h.id]})
 same(a,b,label+' initial complete saved graph')
 assert.equal(pulse(a),pulse(b));same(a,b,label+' actual scheduled normal worker decision')
 const order=w=>queues(w).map(({hall,q})=>[hall.id,q.k,q.serial,q.paid])
 assert.deepEqual(order(a),order(b),label+' actual old/new hall IDs and ordinary receipts')
 if(queues(a).length)assert.equal(queues(a)[0].hall,f.h,label+' original first government hall')
 if(god)assert(queues(b).every(({q})=>q.paid.every(v=>v===0)))
 for(let t=0;t<100;t++){a.step();b.step()}
 same(a,b,label+' ordinary paid worker queue/labor')
 const restored=decode(prior.encode(a));same(a,restored,label+' old save decoded')
 for(let t=0;t<40;t++){a.step();restored.step()}
 same(a,restored,label+' old save resumed')
}
for(const [label,flags] of [
 ['default',{localPlaytestRulesVersion:undefined,civilianPlanner:undefined}],
 ['raw',{localPlaytestRulesVersion:undefined}],['Watch',{watch:true}],
 ['network',{code:'LEGACY'}],['fixed-mode',{mode:1}],['fixed-victory',{victory:'hill'}]
])paired(2,{flags},label)
paired(2,{},'unchanged existing God recruitment',true)
for(const n of [2,4,12])paired(n,{blockHQ:false},n+' valid original opt-in open hall')
paired(2,{count:18,blockHQ:false,flags:{hard:true,era:1}},'valid veteran opt-in existing queue depth',false,true)

// Real authored V2 civilian city with a legal second government hall.
// Raw markers cannot turn it into an adaptive Standard Solo match.
{
 const input={format:scenario.FORMAT,version:2,name:'Authored civilian recruitment city',description:'Civilian two-hall test.',tags:['city'],
  template:{map:'sapphire-coast',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:100,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[{civ:'builtin:'+scenario.BUILTIN_KEYS[0],team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},
   {civ:'builtin:'+scenario.BUILTIN_KEYS[1],team:2,color:1,bot:true,stock:[1000,1000,1000,0,1000],era:null,start:[140,140]}],
  terrain:[],resources:[],removals:[],sites:[[1,'townCenter',112,140],[1,'home',130,139],[1,'home',150,139],[1,'home',130,149]],
  units:Array.from({length:17},(_,i)=>[1,'worker',142+i%6,145+Math.floor(i/6)]),triggers:null}
 const av=prior.canonicalScenario(input),bv=scenario.canonicalScenario(input)
 assert.equal(av.hash,bv.hash);assert.equal(av.canonical,bv.canonical)
 const opts={watch:false,seat:0,name:'Authored worker city'},ar=prior.scenarioRoom(av.scenario,opts),br=scenario.scenarioRoom(bv.scenario,opts)
 for(const room of [ar,br]){room.localPlaytestRulesVersion=1;room.civilianPlanner=1;room.peace=true}
 const a=new prior.World(ar),b=new current.World(br)
 assert(a.players[1].bot&&b.players[1].bot)
 assert.equal(b.owned.filter(u=>u.i===1&&u.k==='worker').length,17)
 assert.equal(b.owned.filter(u=>u.i===1&&u.k==='townCenter').length,1)
 same(a,b,'real canonical authored civilian city')
 for(let t=0;t<120;t++){a.step();b.step()}
 same(a,b,'actual authored scheduled ordinary recruitment')
 const restored=decode(prior.encode(a));same(a,restored,'actual authored old save')
 for(let t=0;t<60;t++){a.step();restored.step()}
 same(a,restored,'actual authored old save resumed')
}
console.log(source?'Pass: exact prior-engine default/raw/Watch/online/fixed/God, actual canonical authored V2, valid open hall 2/4/12 and veteran queue full graphs/old-save resume':'Pass: deterministic civilian worker legacy and valid open hall graphs, actual authored and old-save-compatible replay')
