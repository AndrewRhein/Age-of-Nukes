import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {World,types,nations,builtIn} from '../engine/sim.mjs'
import {decode,encode} from '../engine/save.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {canonicalScenario,BUILTIN_KEYS,FORMAT} from '../engine/scenario_data.mjs'
const base=process.env.AON_SCOUT_PRIOR_ENGINE?.replace(/[/\\]+$/,'')+'/'
assert(process.env.AON_SCOUT_PRIOR_ENGINE,'Require exact prior engine path in AON_SCOUT_PRIOR_ENGINE')
const prior=await import(pathToFileURL(base+'sim.mjs'))
const oldSave=await import(pathToFileURL(base+'save.mjs'))
const oldFront=await import(pathToFileURL(base+'conquest.mjs'))
const newFront=await import('../engine/conquest.mjs')
const oldScenario=await import(pathToFileURL(base+'scenario_data.mjs'))
assert.deepEqual(Object.fromEntries(Object.entries(types.scout).filter(([k])=>k!=='retired')),prior.types.scout)
assert(types.scout.retired&&!types.scout.transient&&!types.camp.train.includes('scout'))
assert(types.dog&&!types.dog.retired&&types.humvee&&!types.humvee.retired)
for(const {civ,seed} of [{civ:0,seed:41},{civ:3,seed:329},{civ:8,seed:752}]){
 const room={players:[{civ},{civ}],mode:1,conquest:true,seed,map:0,size:0,resources:1,pop:500,hard:true}
 const w=new World(room),before=new prior.World(room)
 assert(!w.owned.some(o=>o.k==='scout'))
 const camp=w.owned.find(o=>o.i===0&&o.k==='camp'&&!o.build);assert(camp)
 assert(!w.orders(camp).includes('scout')&&w.orders(camp).includes('rifle'))
 const stock=w.players[0].stock.slice(),q=camp.q.length
 w.command(0,{kind:'train',what:'scout',ids:[camp.id],x:0,y:0,target:0});assert.equal(camp.q.length,q);assert.deepEqual(w.players[0].stock,stock)
 const oldCamp=before.owned.find(o=>o.i===0&&o.k==='camp'&&!o.build);assert(before.orders(oldCamp).includes('scout'));before.command(0,{kind:'train',what:'scout',ids:[oldCamp.id],x:0,y:0,target:0});assert(oldCamp.q.some(q=>q.k==='scout'));const oldQueue=decode(oldSave.encode(before));assert.deepEqual(oldQueue.ids[oldCamp.id].q,oldCamp.q);assert(!oldQueue.orders(oldQueue.ids[oldCamp.id]).includes('scout'));
 oldFront.front(before);newFront.front(w);assert(before.owned.some(o=>o.k==='scout'));assert(!w.owned.some(o=>o.k==='scout'))
 const inherited=before.owned.filter(o=>o.k==='scout').map(o=>[o.id,o.i,o.k,o.hp,o.sq])
 const restored=decode(oldSave.encode(before));assert.deepEqual(restored.owned.filter(o=>o.k==='scout').map(o=>[o.id,o.i,o.k,o.hp,o.sq]),inherited)
 assert.deepEqual(decode(encode(restored)).owned.filter(o=>o.k==='scout').map(o=>[o.id,o.i,o.k,o.hp,o.sq]),inherited)
}
for(const civ of BUILTIN_KEYS)for(const v of [3,4,5,6,7]){
 const pal=scenarioPalette(v,'builtin:'+civ,1);assert(!pal.units.some(x=>x.id==='scout'));assert(pal.units.some(x=>x.id==='dog'))
}
const doc={format:FORMAT,version:3,name:'Historic scout input',description:'',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[0,1].map((i)=>({civ:'builtin:'+BUILTIN_KEYS[i],team:0,color:i,bot:false,stock:null,era:null,start:i?[140,140]:[40,40]})),terrain:[],resources:[],removals:[],sites:[],units:[[0,'scout',58,55,null]],triggers:null}
assert.deepEqual(canonicalScenario(doc),oldScenario.canonicalScenario(doc));assert(canonicalScenario(doc).scenario.units.some(a=>a[1]==='scout'))
const oldTx=await import(pathToFileURL(base+'scenario_transactions.mjs'))
const baseDoc=canonicalScenario(doc),move=[{op:'remove_unit',seat:0,x:58,y:55},{op:'add_units',rows:[[0,'scout',60,55,null]]}]
const moved=applyScenario(baseDoc.scenario,baseDoc.hash,move);assert.deepEqual(moved,oldTx.applyScenario(baseDoc.scenario,baseDoc.hash,move));assert(moved.scenario.units.some(a=>a[1]==='scout'&&a[2]===60&&a[3]===55))
const remove=[{op:'remove_unit',seat:0,x:60,y:55}];const removed=applyScenario(moved.scenario,moved.hash,remove);assert.deepEqual(removed,oldTx.applyScenario(moved.scenario,moved.hash,remove));assert(!removed.scenario.units.some(a=>a[1]==='scout'))
const atlas=JSON.parse(fs.readFileSync('data/atlas.json','utf8'));assert(atlas.types.scout.retired&&!atlas.types.camp.train.includes('scout')&&atlas.types.dog)
console.log('Pass: ordinary Conquest has no scout; prior Frontline scout spawn removed, new paid offer denied, old paid scout queue retained, old scout objects preserved through prior save + current re-save, old authored V3 canonical/move/delete exact, new palette V3–7 hidden for all builtin civs, dog and recon type preserved')
