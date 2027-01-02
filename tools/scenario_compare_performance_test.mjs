// Paired exact revision reports against a frozen engine plus independent
// mask/count and reference tests. Timing is comparison CPU only, not World
// creation, total import latency, a simulation tick or rendered FPS.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {configureScenarioTemplate} from '../engine/scenario_template_config.mjs'
import {scenarioRoom} from '../engine/scenario_data.mjs'
import * as current from '../engine/scenario_compare.mjs'
const args=process.argv.slice(2),opt=args.find(a=>a.startsWith('--baseline-engine='))
assert(args.every(a=>a===opt||a==='--benchmark'),'Use --baseline-engine=/path/to/engine [--benchmark]')
const prior=opt?await import(pathToFileURL(resolve(opt.slice(18),'scenario_compare.mjs'))):null
assert(!args.includes('--benchmark')||prior,'Benchmark requires explicit prior engine')
const clone=structuredClone,json=JSON.stringify
function prepare(a,b,limit=8){
 const p=current.prepareScenarioComparison(a,b,undefined,undefined,limit)
 const l=current.scenarioRevisionSnapshot(new World(scenarioRoom(p.before.canonical,{watch:true})))
 const r=p.before.hash===p.after.hash?l:current.scenarioRevisionSnapshot(new World(scenarioRoom(p.after.canonical,{watch:true})))
 return {p,l,r}
}
function parity({p,l,r}){
 const result=current.compareScenarioRevisions(p,l,r)
 if(prior)assert.equal(json(result),json(prior.compareScenarioRevisions(p,l,r)),'Exact serialized report drift')
 return result
}
function maskTiles(m){
 if(!m.bits){assert.equal(m.changedTiles,0);assert.equal(m.bounds,null);return []}
 const bits=Buffer.from(m.bits,'base64'),out=[]
 assert.equal(bits.length,Math.ceil(m.edge*m.edge/8))
 for(let j=0;j<m.edge*m.edge;j++)if(bits[j>>3]&(1<<(j&7)))out.push([j%m.edge,j/m.edge|0])
 assert.equal(out.length,m.changedTiles)
 const xs=out.map(p=>p[0]),ys=out.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys)
 assert.deepEqual(m.bounds,[x,y,Math.max(...xs)-x+1,Math.max(...ys)-y+1])
 return out
}
function versioned(s,v){
 const out=clone(s);out.version=v
 if(v===1){delete out.description;delete out.tags;delete out.template.kind;delete out.template.opening;delete out.template.fairStarts;for(const seat of out.seats)delete seat.start;for(const k of ['removals','sites','units','triggers','berths','surfaces'])delete out[k]}
 else{
  out.description??="";out.tags??=[];out.template.kind??="generated";out.template.opening??="standard";out.template.fairStarts??=false;for(const seat of out.seats)seat.start??=null;out.removals??=[];out.sites=(out.sites??[]).map(r=>v>=4?[...r.slice(0,4),r[4]??0]:r.slice(0,4))
  out.units=(out.units??[]).map(r=>v>=3?[...r.slice(0,4),r[4]??null]:r.slice(0,4))
  out.triggers=null
  if(v>=4)out.berths??=[];else delete out.berths
  if(v>=6)out.surfaces??=[];else delete out.surfaces
 }
 return out
}
const seed=scenarioTemplate('river-valley-classic').scenario
for(let v=1;v<=7;v++){
 const a=versioned(seed,v),b=v<7?versioned(seed,v+1):clone(a)
 b.name='Revised V'+v
 const same=prepare(a,a),sameResult=parity(same)
 assert(sameResult.sameHash&&sameResult.validation.worlds===1)
 assert.equal(sameResult.summary.actualTerrainTiles,0)
 assert.equal(parity({...same,r:clone(same.l)}).validation.worlds,2)
 const mixed=parity(prepare(a,b))
 assert.equal(mixed.before.version,v)
 assert.equal(mixed.after.version,v<7?v+1:7)
 assert.equal(mixed.fields.metadata.length,1)
 assert.equal(mixed.terrain.mask.changedTiles,0)
}
const small=versioned(configureScenarioTemplate('blank-city-canvas',{size:'small'}).scenario,6)
const larger=versioned(configureScenarioTemplate('blank-city-canvas',{size:'medium'}).scenario,7)
const maskCase=clone(small),expectedTiles=[]
for(let k=0;k<8;k++){
 const x=k+1,y=75+k,length=[1,7,8,9,15,16,17,31][k]
 maskCase.terrain.push([x,y,length,'water']);maskCase.surfaces.push([x,y,length,'snow'])
 for(let i=0;i<length;i++)expectedTiles.push([x+i,y])
}
for(const limit of [0,1,8,32]){
 const caseData=prepare(small,maskCase,limit),r=parity(caseData),inverse=parity(prepare(maskCase,small,limit))
 for(const mask of [r.terrain.mask,r.surfaces.mask,r.actual.terrain.mask,inverse.terrain.mask])assert.deepEqual(maskTiles(mask),expectedTiles)
 assert.equal(r.terrain.details.length,Math.min(limit,8))
 assert.equal(r.terrain.changeRecords,8)
 assert.equal(r.terrain.omitted,8-Math.min(limit,8))
 assert.equal(r.terrain.added,expectedTiles.length);assert.equal(inverse.terrain.removed,expectedTiles.length)
 const unequal=parity(prepare(maskCase,larger,limit))
 assert.equal(unequal.actual.terrain.comparable,false)
 assert.deepEqual(maskTiles(unequal.terrain.mask),expectedTiles)
}
const city=scenarioTemplate('twelve-boroughs').scenario;city.sites=[];city.units=[];city.rules.pop=500
for(let i=0;i<12;i++){
 const [x,y]=city.seats[i].start
 for(let j=0;j<20;j++)city.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
 for(let j=0;j<(i<8?167:166);j++)city.units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14),null])
}
const dense=clone(city)
for(const row of dense.units)row[3]+=28
for(const row of dense.resources)row[3]+=100
dense.terrain=Array.from({length:81},(_,i)=>[1,100+i,446,'water'])
const sparse=clone(city);sparse.units[0][0]=1;sparse.resources[0][3]+=1;sparse.terrain=[[100,100,1,'water']]
const cases=[['unchanged',prepare(city,city)],['dense',prepare(city,dense)],['sparse',prepare(city,sparse)]]
for(const [label,c] of cases){
 const r=parity(c),inverse=parity(prepare(c.p.after.canonical,c.p.before.canonical,8))
 assert.equal(r.units.added,inverse.units.removed)
 assert.equal(r.units.modified,inverse.units.modified)
 assert.deepEqual(r.units.mask,inverse.units.mask)
 assert.equal(r.units.unchanged+r.units.modified+r.units.removed,r.units.beforeCount)
 assert.equal(r.units.unchanged+r.units.modified+r.units.added,r.units.afterCount)
 if(label==='dense'){
  assert.equal(r.units.added,2000);assert.equal(r.units.removed,2000);assert.equal(r.units.omitted,3992)
  assert.equal(r.sites.unchanged,240);assert.equal(r.terrain.mask.changedTiles,81*446)
  assert.equal(maskTiles(r.actual.terrain.mask).length,81*446)
  const ordered=r.units.details.map(d=>d.tile)
  for(let i=1;i<ordered.length;i++)assert(ordered[i][1]>ordered[i-1][1]||ordered[i][1]===ordered[i-1][1]&&ordered[i][0]>=ordered[i-1][0])
 }
 if(label==='sparse'){
  const change=r.resources.details[0]
  assert(c.p.before.scenario.resources.includes(change.before),'Before details preserve exact original row')
  assert(c.p.after.scenario.resources.includes(change.after),'After details preserve exact original row')
 }
}
// Invalid or non-scalar actual row data is not produced by validated Worlds.
// Differentially exercise the old JSON fallback on deliberately staged
// snapshots, including NaN/null equality, arrays/objects, and same tile
// distinct resource kinds. No malformed World is loaded or modified.
if(prior){
 const c=prepare(small,small)
 const l={...c.l,resources:[[50,50,'food',1,NaN],[53,50,'steel',1,{x:1}],[55,50,'oil',1,[1]],[60,60,'food',1,10],[60,60,'timber',1,10]]}
 const r={...c.r,resources:[[50,50,'food',1,null],[53,50,'steel',1,{x:1}],[55,50,'oil',1,[1]],[60,60,'food',1,11],[60,60,'timber',1,12]]}
 const report=parity({p:c.p,l,r})
 assert.equal(report.actual.neutralResources.modified,2)
 assert.equal(report.actual.neutralResources.unchanged,3)
 assert.equal(report.actual.neutralResources.mask.changedTiles,1)
 assert.deepEqual(report.actual.neutralResources.details.map(d=>d.before[2]),['food','timber'])
}
const c=prepare(small,small)
for(const m of [current,...prior?[prior]:[]]){
 assert.throws(()=>m.compareScenarioRevisions(c.p,{...c.l,edge:c.l.edge-8},c.r),e=>e.stage==='compare'&&/dimensions/.test(e.message))
 assert.throws(()=>m.prepareScenarioComparison('{"version":2,"ver\\u0073ion":2}',c.p.after.canonical),e=>e.stage==='before'&&/repeated/.test(e.message))
}
console.log('Pass exact revision reports V1–V7, identity vs separate snapshots, 0/1/8/32 detail ordering, bit edges/size mismatch, inverse sparse/dense/unchanged 12-seat real Worlds, distinct resource-kind overlap, preserved row references and malformed fallback.')
if(args.includes('--benchmark')){
 const stat=a=>{const s=a.slice().sort((a,b)=>a-b);return [s[Math.floor(s.length/2)],s[Math.ceil(s.length*.95)-1]].map(x=>+x.toFixed(3))}
 for(const [label,c] of cases){
  const expected=json(prior.compareScenarioRevisions(c.p,c.l,c.r)),times=[[],[]],ratios=[]
  for(let k=0;k<48;k++){
   const values=[]
   for(const j of k%2?[1,0]:[0,1]){
    const m=j?current:prior,q=process.cpuUsage(),r=m.compareScenarioRevisions(c.p,c.l,c.r),d=process.cpuUsage(q)
    values[j]=(d.user+d.system)/1000;assert.equal(json(r),expected)
    if(k>=8)times[j].push(values[j])
   }
   if(k>=8)ratios.push(values[1]/values[0])
  }
  console.log(json({label,node:process.version,bytes:Buffer.byteLength(expected),pairs:40,cpuMsP50P95:{before:stat(times[0]),after:stat(times[1]),ratio:stat(ratios)}}))
 }
}
