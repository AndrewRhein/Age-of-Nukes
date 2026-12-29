import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {scenarioTemplate,scenarioTemplates} from '../engine/scenario_templates.mjs'
import {scenarioTemplateOptions,configureScenarioTemplate} from '../engine/scenario_template_config.mjs'
import {MAP_KEYS,SIZE_KEYS,canonicalScenario,scenarioRoom,scenarioHumans} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioLint} from '../engine/scenario_lint.mjs'
const copy=structuredClone,make=s=>new World(scenarioRoom(s,{watch:true}))
const templates=scenarioTemplates()
for(const info of templates){
 const original=scenarioTemplate(info.id),options=scenarioTemplateOptions(info.id),a=configureScenarioTemplate(info.id,{}),b=configureScenarioTemplate(info.id,options.defaults),c=configureScenarioTemplate(info.id,'{}')
 for(const value of [a,b,c]){assert.equal(value.hash,original.hash);assert.equal(value.canonical,original.canonical);assert.equal(value.baseTemplateHash,original.hash)}
 assert.equal(options.configurable,!['community-prosperity','coastal-logistics'].includes(info.id))
 const changed=copy(options);if(changed.fields.length)changed.fields[0].label='local edit'
 assert.deepEqual(scenarioTemplateOptions(info.id),options)
 assert.deepEqual(scenarioTemplates(),templates)
}
assert.equal(templates.length,7)
const generated=scenarioTemplateOptions('river-valley-classic'),balanced=scenarioTemplateOptions('balanced-two-townships'),blank=scenarioTemplateOptions('blank-city-canvas'),river=scenarioTemplateOptions('four-river-crossings'),fixed=scenarioTemplateOptions('community-prosperity')
assert.deepEqual(generated.fields.find(f=>f.key==='map').values,MAP_KEYS)
assert.deepEqual(balanced.fields.find(f=>f.key==='startWorkers').values,[0,2,4,6,8,12])
assert.deepEqual(blank.fields.find(f=>f.key==='layout').values,['auto','grid','ring'])
assert(!river.fields.some(f=>f.key==='layout'));assert.deepEqual(fixed.fields,[])
assert.equal(generated.fields.find(f=>f.key==='humanCount').maxFrom,'seatCount')
console.log('Pass all 7 exact immutable default canonical files/hashes incl explicit defaults and raw {}, separate bounded availability metadata and fixed curated geometry')
{
 const id='balanced-two-townships',bad=(x,re)=>assert.throws(()=>configureScenarioTemplate(id,x),re)
 bad(undefined,/JSON|KiB/);bad([],/object/);bad('[]',/object/);bad('not json',/Invalid/);bad(' '.repeat(2049),/2 KiB/)
 bad('{"size":"small","size":"medium"}',/repeated/)
 bad('{"__proto__":{"x":1}}',/unavailable/)
 let invoked=false;bad({toJSON(){invoked=true;return {}}},/scalar/);bad({get seed(){invoked=true;return 0}},/scalar/);assert(!invoked,'parameter parser must never invoke accessor or toJSON')
 bad({map:'heartland'},/unavailable/);bad({density:9},/unavailable/)
 bad({size:'tiny'},/Invalid Map size/);bad({seatCount:1},/Invalid Seats/);bad({seatCount:13},/Invalid Seats/);bad({seatCount:2,humanCount:3},/cannot exceed/)
 bad({humanCount:0},/Invalid Human slots/);bad({humanCount:2.2},/Invalid Human slots/)
 bad({seed:-1},/Invalid Map seed/);bad({seed:0x7fffffff},/Invalid Map seed/);bad({seed:'0'},/Invalid Map seed/)
 bad({layout:'dense'},/Invalid Start layout/);bad({resourceStock:'free'},/Invalid Authored deposit stock/);bad({startWorkers:2000},/Invalid Workers/)
 assert.throws(()=>configureScenarioTemplate('community-prosperity',{seatCount:4}),/unavailable/);assert.throws(()=>configureScenarioTemplate('coastal-logistics',{size:'large'}),/unavailable/)
 assert.throws(()=>configureScenarioTemplate('four-river-crossings',{layout:'ring'}),/unavailable/);assert.throws(()=>configureScenarioTemplate('blank-city-canvas',{resourceStock:'rich'}),/unavailable/)
 assert.throws(()=>configureScenarioTemplate('../private.json',{}),/template/)
 const a=configureScenarioTemplate(id,{seatCount:4,humanCount:1,seed:0,resourceStock:'sparse',startWorkers:0}),b=configureScenarioTemplate(id,'{"startWorkers":0,"resourceStock":"sparse","seed":0,"humanCount":1,"seatCount":4}')
 assert.equal(a.hash,b.hash);assert.equal(a.scenario.template.seed,0);assert.equal(scenarioHumans(a.scenario),1);assert.deepEqual(a.scenario.seats.map(p=>p.bot),[false,true,true,true])
 assert.equal(a.scenario.resources.length,12);assert.equal(a.scenario.units.length,0)
 const w=new World(scenarioRoom(a.canonical,{watch:false,seat:0}));assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0));assert.equal(w.players[0].bot,false)
 assert.throws(()=>scenarioRoom(a.canonical,{server:{code:'TEST',start:1000},members:[{name:'Only'}],seat:0}),/human seats/)
 const all=configureScenarioTemplate(id,{seatCount:8});assert.equal(scenarioHumans(all.scenario),8);assert.equal(all.parameters.humanCount,8)
 assert.equal(canonicalScenario(a.canonical).hash,a.hash)
 const original=scenarioTemplate(id),nonGeometry=configureScenarioTemplate(id,{resourceStock:'rich',startWorkers:6,humanCount:1,seed:0})
 assert.deepEqual(nonGeometry.scenario.seats.map(p=>p.start),original.scenario.seats.map(p=>p.start))
 assert.deepEqual(nonGeometry.scenario.resources.map(r=>r[3]).sort((a,b)=>a-b),[360,360,600,600,1000,1000]);assert.equal(nonGeometry.scenario.units.length,12)
 console.log('Pass malformed/ambiguous/oversize/unknown/fixed parameter, impossible slot count and geometry options fail closed; explicit zero seed, omitted all-human policy, one-human local only, no geometry drift for nongeometry knobs')
}
function assertCustom(id,p,{preview=true}={}){
 const a=configureScenarioTemplate(id,p),b=configureScenarioTemplate(id,p)
 assert.equal(a.hash,b.hash);assert.equal(a.canonical,b.canonical);assert.equal(a.hash,canonicalScenario(a.canonical).hash)
 const w=make(a.canonical);assert.equal(w.n,a.n);assert.equal(w.players.length,p.seatCount);assert.equal(w.room.seed,p.seed);assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0&&p.used<=p.cap))
 if(a.scenario.version>=2){
  const bases=a.scenario.seats.map(s=>s.start)
  assert.deepEqual(w.bases,bases)
  for(let i=0;i<bases.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(bases[i][0]-bases[j][0],bases[i][1]-bases[j][1])>=32)
  if(id==='blank-city-canvas'){assert(w.owned.length===p.seatCount&&w.land.every(v=>v===1));assert.equal(a.scenario.resources.length,0)}
  else{
   assert.equal(a.scenario.resources.length,p.seatCount*3);assert.equal(a.scenario.sites.length,p.seatCount);assert.equal(a.scenario.units.length,p.seatCount*p.startWorkers)
   assert.equal(w.scenarioLayout.fairness.warnings.length,0)
  }
 }
 if(preview){const q=scenarioPreview(w);assert.equal(q.seed,p.seed);assert.equal(q.bases.length,p.seatCount)}
 return {a,w}
}
{
 const began=performance.now(),ids=['blank-city-canvas','balanced-two-townships','four-river-crossings','twelve-boroughs'];let count=0
 // Every admitted 2–12 seat count and all six sizes on all four custom
 // geometry templates. Vary the actual supported layout/stock/workers
 // across the matrix, plus extra full ring/grid checks for 2/4/12.
 for(const id of ids)for(const size of SIZE_KEYS)for(let seats=2;seats<=12;seats++){
  const p={size,seatCount:seats,humanCount:Math.min(2,seats),seed:0}
  if(id!=='four-river-crossings')p.layout=seats%3===0?'ring':seats%3===1?'grid':'auto'
  if(id!=='blank-city-canvas'){p.resourceStock=seats%3===0?'rich':seats%3===1?'sparse':'standard';p.startWorkers=[0,2,4,6,8,12][seats%6]}
  assertCustom(id,p,{preview:[2,4,12].includes(seats)});count++
 }
 for(const id of ['blank-city-canvas','balanced-two-townships','twelve-boroughs'])for(const size of SIZE_KEYS)for(const seats of [2,4,12])for(const layout of ['grid','ring']){
  const p={size,seatCount:seats,humanCount:2,seed:12345,layout,...id==='blank-city-canvas'?{}:{resourceStock:'rich',startWorkers:12}}
  assertCustom(id,p,{preview:true});count++
 }
 console.log('Pass '+count+' actual custom Worlds across all 2–12 seat counts, all six sizes, grid/ring/auto, scaled river banks, resource tiers and worker counts; actual 2/4/12 previews, legal HQ/resources/fairness/caps ('+Math.round(performance.now()-began)+' ms)')
}
{
 const opts={map:'river-valley',size:'medium',seatCount:4,humanCount:2,seed:0}
 const a=configureScenarioTemplate('river-valley-classic',opts),b=configureScenarioTemplate('river-valley-classic',{...opts,seed:12345})
 const x=make(a.canonical),y=make(b.canonical),repeat=make(a.canonical)
 assert.notEqual(a.hash,b.hash);assert.notDeepEqual(x.terrain,y.terrain);assert.deepEqual(x.terrain,repeat.terrain);assert.deepEqual(x.bases,repeat.bases)
 assert.equal(x.room.seed,0);assert.equal(y.room.seed,12345)
 const began=performance.now();let count=0,full=process.env.AON_TEMPLATE_FULL_MATRIX==='1'
 // Representative desktop gate: every map at both extremes and all sizes
 // for the original map. Optional full matrix also checks every map size.
 for(const map of MAP_KEYS)for(const size of full||map==='river-valley'?SIZE_KEYS:['small','colossal'])for(const seats of [2,4,12]){
  const a=configureScenarioTemplate('river-valley-classic',{map,size,seatCount:seats,humanCount:2,seed:0}),w=make(a.canonical)
  assert.equal(w.players.length,seats);assert.equal(w.n,a.n);assert.equal(w.room.seed,0);assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0));assert.equal(a.scenario.version,1)
  assert.equal(a.scenario.terrain.length,0);assert.equal(a.scenario.resources.length,0);count++
 }
 if(full)for(const map of MAP_KEYS)for(const seats of [3,5,6,7,8,9,10,11]){const a=configureScenarioTemplate('river-valley-classic',{map,size:'small',seatCount:seats,humanCount:2,seed:0}),w=make(a.canonical);assert.equal(w.players.length,seats);assert.equal(w.n,a.n);assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0));count++}
 console.log('Pass '+count+' actual generated standard opening Worlds across all 14 map keys ('+(full?'full matrix: 6 sizes, 2/4/12 + all other counts at small':'gate: minimum/maximum and original map all sizes, 2/4/12')+'), explicit seed zero and seeded variation/repeat ('+Math.round(performance.now()-began)+' ms)')
}
{
 const a=configureScenarioTemplate('four-river-crossings',{size:'colossal',seatCount:12,humanCount:2,seed:0,resourceStock:'rich',startWorkers:12}),w=make(a.canonical),p=scenarioPreview(w)
 assert.equal(w.n,448);assert.equal(p.authoredUnits.length,144);assert.equal(p.authoredSites.length,12);assert.equal(p.fairness.warnings.length,0);assert.equal(scenarioLint(w).summary.warning,0)
 const y=[Math.round(w.n*70/224),Math.round(w.n*156/224)],x=Math.floor(w.n/2)
 assert.equal(w.terrain[x+y[0]*w.n],3);assert.equal(w.terrain[x+y[1]*w.n],3);assert.equal(w.terrain[x+Math.round(w.n*100/224)*w.n],-1)
 const members=[{name:'First'},{name:'Second'}],server={code:'CONFIG-TEMPLATE',start:1000}
 const left=new World(scenarioRoom(a.canonical,{server,members,seat:0})),right=new World(scenarioRoom(a.canonical,{server,members,seat:1}))
 assert.equal(left.room.scenarioHash,right.room.scenarioHash);assert.deepEqual(left.terrain,right.terrain);assert.deepEqual(left.bases,right.bases)
 console.log('Pass actual configured 12-seat Colossal river crossing geometry, 2 human slots/10 AI, 144 workers/12 homes/36 deposits, zero actual fairness warnings and identical online-shaped peer openings')
}
