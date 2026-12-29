// Combined next-wave regression for unchanged ordinary online, fixed and
// authored scenario worlds. Actual civilian tech guards, complete decoded
// save parity to an optional independently frozen exact #242 checkout.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {encode,decode} from '../engine/save.mjs'
import {MUNICIPAL,municipalRoom} from '../engine/municipal.mjs'
import {FREIGHT_STUDIES} from '../engine/freight_research.mjs'
import {scenarioRoom,FORMAT} from '../engine/scenario_data.mjs'
import {localContinuity} from '../engine/civilian_continuity.mjs'
const keys=[...MUNICIPAL,...FREIGHT_STUDIES]
const baseline=process.env.AON_ECONOMY_FROZEN_BACKEND
let old=null
if(baseline){const load=path=>import(pathToFileURL(resolve(baseline,path)));old={...await load('engine/sim.mjs'),...await load('engine/results.mjs'),...await load('engine/save.mjs')}}
const standard={players:[{civ:3,bot:false,color:0,team:0},{civ:1,bot:true,color:1,team:0}],map:0,size:0,seed:301,mode:0,era:3,peace:true,pop:200}
function scenario(version){
 const s={format:FORMAT,version,name:'Civilian scope QA',template:{map:'heartland',size:'small',seed:42},rules:{level:0,resources:1,era:3,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null}],terrain:[],resources:[]}
 if(version>=2){Object.assign(s,{description:'Civilian authored scope.',tags:['city'],template:{...s.template,kind:'blank',opening:'minimal',fairStarts:false},removals:[],sites:[],units:[],triggers:null});s.seats[0].start=[40,40];s.seats[1].start=[140,140]}
 if(version>=4)s.berths=[]
 return s
}
const cases=[['ordinary coded',{...standard,code:'local-test',start:1}],['fixed conquest',{...standard,mode:1,conquest:true}],['fixed City',{...standard,city:true}],['fixed Death Match',{...standard,mode:6,conquest:true,deathMatch:true}]]
for(let v=1;v<=4;v++){
 const s=scenario(v);cases.push(['authored Solo V'+v,scenarioRoom(s,{seat:0})],['authored Watch V'+v,scenarioRoom(s,{watch:true})]);
}
function make(room,api){const w=new api.World(structuredClone(room),true);w.results=new api.Results(w);return w}
const current={World,Results,encode,decode}
function guard(w,label){
 assert(!municipalRoom(w.room),label+' leaked optional local research scope')
 for(const p of w.players)assert(!keys.some(k=>p.tech[k]),label+' awarded optional tech')
 assert(!w.players.some(p=>localContinuity(w,p)),label+' leaked local AI depot/housing scope')
 const p=w.players[0];if(p.bot)return
 const university=w.add(0,'university',75,75),market=w.add(0,'market',85,75),port=w.add(0,'port',95,75);w.recount();const stock=p.stock.slice()
 for(const [a,studies] of [[university,MUNICIPAL],[market,['roadFreight']],[port,['oceanManifests']]])for(const k of studies){assert(!w.orders(a).includes(k),label+' offered '+k);w.command(0,{kind:'train',what:k,ids:[a.id],x:0,y:0,target:0});assert(!a.q.length)}
 assert.deepEqual(p.stock,stock,label+' charged unavailable study')
}
for(const [label,room] of cases){
 const w=make(room,current)
 if(old){
  // No test-only placement or commands before the exact whole-graph parity
  // check, so both actual frozen worlds play their ordinary existing rules.
  const prior=make(room,old)
  for(let i=0;i<250;i++){w.step();prior.step();w.results.record(w);prior.results.record(prior)}
  assert.deepEqual(deserialize(encode(w)),deserialize(old.encode(prior)),label+' differs from frozen #242 decoded save')
 }
 guard(w,label)
}
const local=make({...standard,era:3},current);assert(municipalRoom(local.room));assert(!keys.some(k=>local.players[0].tech[k]));const a=local.add(0,'university',75,75),m=local.add(0,'market',85,75),port=local.add(0,'port',95,75);local.recount();assert(MUNICIPAL.every(k=>local.orders(a).includes(k)));assert(local.orders(m).includes('roadFreight')&&local.orders(port).includes('oceanManifests'))
console.log('Pass: combined local-only research and AI guard, no automatic grants, ordinary coded/fixed and authored V1–V4 Solo/Watch'+(old?', complete decoded save parity through 250 actual ticks in all 12 rooms with frozen #242':''))
