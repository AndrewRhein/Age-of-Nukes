// Already-dead neutral rows only. All tests are civilian resource creation,
// observation, gathering and delivery. No animal attack/death generation,
// targeting or weapon behavior is exercised.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World,cell,N} from '../engine/sim.mjs'
import {wildlife} from '../engine/frontier.mjs'
import {preserveAnimalFood,observeAnimalFood,initialResourceSources,ANIMAL_FOOD_RULES} from '../engine/animal_food.mjs'
import {observeResources} from '../engine/recon.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const baselinePath=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const prior=baselinePath?{...await import(new URL('save.mjs',baselinePath)),...await import(new URL('frontier.mjs',baselinePath))}:null
const graph=w=>deserialize(encode(w))
const same=(a,b,label)=>assert(isDeepStrictEqual(graph(a),graph(b)),label+' exact World graph')
const opts={players:[{civ:0},{civ:1}],seed:301,map:0,size:0}
const active={...opts,animalFoodRules:ANIMAL_FOOD_RULES}
const remains=w=>w.objs.filter(o=>o.animalRemains)
function arena(options=active){
 const w=new World(structuredClone(options))
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(3);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const o of w.owned)w.footprint(o,j=>w.block[j]=o.id)
 w.wild=[];w.cliffs=[];w.layoutChanged();w.recount()
 return w
}
const dead=(w,k,x,y)=>({id:++w.wildId,k,x,y,hp:0,max:1,home:0,angle:.7,move:false,next:0})
const staged=w=>[dead(w,'horse',100.5,100.5),dead(w,'cow',104.5,100.5),dead(w,'wolf',108.5,100.5),dead(w,'cave',112.5,100.5)]
function cleanup(w){
 assert(w.wild.every(v=>v.hp<=0),'fixture must contain only already-dead rows')
 wildlife(w) // real cleanup boundary, living loop necessarily empty
}
{
 const w=arena(),rows=staged(w);w.wild=rows.slice()
 const prior=w.last,rng=w.random.state,copies=[w,clone(w),decode(encode(w))]
 for(const c of copies)cleanup(c)
 for(const c of copies.slice(1))same(w,c,'already-dead cleanup clone/save/replay')
 assert.equal(w.random.state,rng);assert.equal(w.last,prior+3);assert.equal(w.wild.length,0)
 const food=remains(w)
 assert.deepEqual(food.map(o=>[o.animalRemains.kind,o.stock,o.initialStock,o.r]),[['horse',90,90,0],['cow',120,120,0],['wolf',45,45,0]])
 assert.deepEqual(food.map(o=>o.animalRemains.origin),rows.slice(0,3).map(v=>v.id))
 assert(food.every(o=>w.block[cell(o.x,o.y)]===o.id&&o.i===-1))
 preserveAnimalFood(w,rows)
 assert.equal(remains(w).length,3);assert.equal(w.last,prior+3)
 assert.equal(initialResourceSources(w).filter(o=>o.animalRemains).length,0,'no dynamic remains in initial inventory/rejoin')
 console.log('Pass: already-dead horse/cow/wolf yield finite Food once, cave excluded, no RNG, exact clone/save/replay and static init isolation')
}
{
 const w=arena(),v=dead(w,'cow',100.5,100.5)
 for(let y=98;y<=102;y++)for(let x=98;x<=102;x++)w.land[x+y*w.n]=0
 w.layoutChanged();w.wild=[v];cleanup(w)
 assert.equal(remains(w).length,0);assert.equal(w.animalFoodPending.length,1)
 const c=clone(w);same(w,c,'pending conversion saved')
 for(const a of [w,c]){
  a.land[100+99*a.n]=1;a.layoutChanged();cleanup(a)
  assert.equal(a.animalFoodPending.length,0);assert.equal(remains(a).length,1)
  assert.equal(remains(a)[0].x,100.5);assert.equal(remains(a)[0].y,99.5)
 }
 same(w,c,'pending exact retry after layout opens')
 const occupied=arena(),worker=occupied.add(0,'worker',100.5,100.5)
 occupied.wild=[dead(occupied,'wolf',100.5,100.5)]
 cleanup(occupied)
 assert.equal(occupied.block[cell(worker.x,worker.y)],0,'must not reserve a tile under a live mobile unit')
 assert.equal(remains(occupied)[0].x,100.5);assert.equal(remains(occupied)[0].y,99.5)
 console.log('Pass: blocked tile pending/retry, deterministic nearest unoccupied land without moving any actor')
}
for(const [kind,expected,partial] of [['horse',90,2.5],['cow',120,15],['wolf',45,10]]){
 const w=arena(),p=w.players[0];p.stock.fill(5000)
 const barn=w.add(0,'farm',96.5,100.5),u=w.add(0,'worker',99.4,100.5)
 w.wild=[dead(w,kind,101.5,100.5)];cleanup(w)
 const o=remains(w)[0],start=p.stock[0],rng=w.random.state
 w.recount();w.command(0,{ids:[u.id],kind:'go',what:'line',x:o.x*100,y:o.y*100,target:o.id})
 let seenLast=false
 for(let k=0;k<12000&&p.stock[0]-start<expected;k++){
  w.step()
  if(!o.stock&&u.cargo){
   assert.equal(u.cargo,partial);assert.equal(u.target,barn.id);seenLast=true
  }
 }
 assert(seenLast,kind+' final partial ordinary cargo')
 assert.equal(p.stock[0]-start,expected,kind+' exact delivered food')
 assert.equal(u.cargo||0,0);assert.equal(o.stock,0);assert(!w.ids[o.id],'normal exhausted resource removal')
 assert.equal(w.block[cell(o.x,o.y)],0)
 assert(!remains(w).length);assert(w.animalFoodSeen.has(o.animalRemains.origin))
 same(w,decode(encode(w)),kind+' saved after full depletion')
 console.log('Pass: real civilian field order, ordinary labor/carry/nearby Barn and exact '+expected+' '+kind+' Food')
}
{
 const w=arena(),other=dead(w,'horse',108.5,100.5)
 w.wild=[dead(w,'cow',100.5,100.5),other];cleanup(w)
 const [a,b]=remains(w),vis=new Uint8Array(w.n*w.n),memory=[]
 vis[cell(a.x,a.y)]=255
 const before=graph(w)
 let q=observeAnimalFood(w,memory,vis,false)
 assert.deepEqual(q.added.map(r=>r[0]),[a.id]);assert.equal(memory.length,1)
 assert.deepEqual(observeAnimalFood(w,memory,vis,false).added,[])
 assert(isDeepStrictEqual(graph(w),before),'discovery must never mutate authoritative World')
 // A resource discovered only during temporary God vision is not a
 // remembered normal discovery on exit.
 const all=vis.slice();all[cell(b.x,b.y)]=255
 q=observeAnimalFood(w,memory,all,true)
 assert.deepEqual(q.added.map(r=>r[0]),[b.id]);assert(memory.find(e=>e.id===b.id).godOnly)
 q=observeAnimalFood(w,memory,vis,false)
 assert.deepEqual(q.forgotten,[b.id]);assert.equal(memory.length,1)
 // Existing visible loss/drain observation handles all known Food stocks;
 // no hidden update is published until actually visible.
 a.stock=5
 const dark=new Uint8Array(vis.length)
 assert.deepEqual(observeResources(w,memory,dark,false).drain,[])
 assert.deepEqual(observeResources(w,memory,vis,false).drain,[[a.id,2]])
 // Reconnect uses only static initial rows; hidden remains stay undiscovered.
 assert.equal(initialResourceSources(w).some(o=>o.animalRemains),false)
 assert.deepEqual(observeAnimalFood(w,[],dark,false).added,[])
 const replacement=arena(),prior=replacement.last
 replacement.wild=[dead(replacement,'wolf',110.5,110.5)];cleanup(replacement)
 // Stable-ID pruning invalidates only previously observed dynamic IDs;
 // a replacement at a hidden location is never newly revealed.
 q=observeAnimalFood(replacement,memory,dark,false,prior)
 assert.deepEqual(q.forgotten,[a.id]);assert.equal(q.added.length,0);assert.equal(memory.length,0)
 const r=remains(replacement)[0];dark[cell(r.x,r.y)]=255
 q=observeAnimalFood(replacement,memory,dark,false)
 assert.equal(q.added[0][7].animal,'wolf')
 console.log('Pass: visible-only discovery, no authoritative mutation, God-only forget, hidden drain, reconnect omission and replay stable-ID pruning')
}
function legacy(w,label){
 const old=prior?prior.decode(encode(w)):null
 w.wild=staged(w);const expected=clone(w);expected.wild=[]
 cleanup(w);same(w,expected,label+' exact legacy cleanup')
 assert(!Object.hasOwn(w,'animalFoodSeen')&&!remains(w).length)
 if(old){
  old.wild=staged(old);prior.wildlife(old)
  assert(isDeepStrictEqual(deserialize(prior.encode(old)),graph(w)),label+' exact prior-engine dead-row cleanup')
  same(w,decode(prior.encode(old)),label+' old saved World decode')
 }
}
legacy(arena(opts),'ordinary default')
legacy(arena({...active,code:'UNCHANGED-PROTOCOL'}),'online marker fail closed')
const base=()=>({format:FORMAT,version:1,name:'Old wildlife',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:2},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i],team:0,color:i,bot:false,stock:null,era:null})),terrain:[],resources:[]})
for(let v=1;v<=5;v++){
 let s=v===1?base():scenarioTemplate('balanced-two-townships').scenario;s.version=v
 if(v>=3)s.units=s.units.map(r=>[...r,null])
 if(v>=4){s.sites=s.sites.map(r=>[...r,0]);s.berths=[]}
 const value=canonicalScenario(s)
 const room=scenarioRoom(value.scenario,{server:{code:'LEGACY',start:1000},members:[{name:'One'},{name:'Two'}],seat:0})
 room.animalFoodRules=ANIMAL_FOOD_RULES
 legacy(new World(room),'authored V'+v)
}
console.log('Pass: ordinary default, remote opt-in fail closed and immutable authored V1–V5 legacy cleanup parity')
