// Standalone current catalog plus actual predecessor saves. Exact source-to-source
// canonical and queue comparisons remain in scout_retirement_test.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World,types} from '../engine/sim.mjs'
import {decode,encode} from '../engine/save.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {canonicalScenario,BUILTIN_KEYS,FORMAT} from '../engine/scenario_data.mjs'
import {manifest,savedBytes} from './civilian_historical_fixture.mjs'
assert(types.scout.retired&&!types.scout.transient&&!types.camp.train.includes('scout'))
assert(types.dog&&!types.dog.retired&&types.humvee&&!types.humvee.retired)
assert.deepEqual(manifest.scout.map(x=>x.civ),[0,3,8])
for(const row of manifest.scout){
 const w=decode(savedBytes(row)),camp=w.ids[row.camp]
 assert(camp.q.some(q=>q.k==='scout'));assert.deepEqual(JSON.parse(JSON.stringify(camp.q)),row.queue)
 assert(!w.orders(camp).includes('scout'))
 const inherited=x=>x.owned.filter(o=>o.k==='scout').map(o=>[o.id,o.i,o.k,o.hp,o.sq??null])
 assert.deepEqual(inherited(w),row.inherited);assert.deepEqual(inherited(decode(encode(w))),row.inherited)
 const round=decode(encode(w));assert.deepEqual(JSON.parse(JSON.stringify(round.ids[row.camp].q)),row.queue)
 const live=new World({players:[{civ:row.civ},{civ:row.civ}],mode:1,conquest:true,seed:row.seed,map:0,size:0,resources:1,pop:500,hard:true})
 assert(!live.owned.some(o=>o.k==='scout'))
 const c=live.owned.find(o=>o.i===0&&o.k==='camp'&&!o.build);assert(c);assert(!live.orders(c).includes('scout'))
 const stock=live.players[0].stock.slice(),q=c.q.length
 live.command(0,{kind:'train',what:'scout',ids:[c.id],x:0,y:0,target:0});assert.equal(c.q.length,q);assert.deepEqual(live.players[0].stock,stock)
}
for(const civ of BUILTIN_KEYS)for(const v of [3,4,5,6,7]){
 const pal=scenarioPalette(v,'builtin:'+civ,1);assert(!pal.units.some(x=>x.id==='scout'));assert(pal.units.some(x=>x.id==='dog'))
}
const doc={format:FORMAT,version:3,name:'Historic scout input',description:'',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[0,1].map(i=>({civ:'builtin:'+BUILTIN_KEYS[i],team:0,color:i,bot:false,stock:null,era:null,start:i?[140,140]:[40,40]})),terrain:[],resources:[],removals:[],sites:[],units:[[0,'scout',58,55,null]],triggers:null}
const base=canonicalScenario(doc);assert(base.scenario.units.some(a=>a[1]==='scout'))
const moved=applyScenario(base.scenario,base.hash,[{op:'remove_unit',seat:0,x:58,y:55},{op:'add_units',rows:[[0,'scout',60,55,null]]}]);assert(moved.scenario.units.some(a=>a[1]==='scout'&&a[2]===60&&a[3]===55))
const removed=applyScenario(moved.scenario,moved.hash,[{op:'remove_unit',seat:0,x:60,y:55}]);assert(!removed.scenario.units.some(a=>a[1]==='scout'))
const atlas=JSON.parse(readFileSync(new URL('../data/atlas.json',import.meta.url),'utf8'))
assert(atlas.types.scout.retired&&!atlas.types.camp.train.includes('scout')&&atlas.types.dog)
console.log('Pass: retired catalogue preserves three exact predecessor saves and historical authored edits while denying new offers')
