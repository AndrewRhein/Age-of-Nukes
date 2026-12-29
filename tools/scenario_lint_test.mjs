import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioTemplate,scenarioTemplates} from '../engine/scenario_templates.mjs'
import {scenarioLint} from '../engine/scenario_lint.mjs'
const make=s=>new World(scenarioRoom(s,{watch:true})),copy=structuredClone
const inspect=s=>{
 const w=make(s),p=scenarioPreview(w),prior=w.regions,had=Object.hasOwn(w,'regions'),encoded=encode(clone(w))
 const r=scenarioLint(w)
 assert.equal(w.regions,prior);assert.equal(Object.hasOwn(w,'regions'),had);assert(isDeepStrictEqual(deserialize(encode(clone(w))),deserialize(encoded)),'lint mutated decoded World: '+w.room.scenario.name);assert(JSON.stringify(scenarioPreview(w))===JSON.stringify(p),'lint mutated preview')
 assert.deepEqual(scenarioLint(make(s)),r)
 assert.equal(r.summary.warning,r.issues.filter(i=>i.severity==='warning').length)
 assert.equal(r.summary.info,r.issues.filter(i=>i.severity==='info').length)
 for(const issue of r.issues){assert(['info','warning'].includes(issue.severity));assert(typeof issue.message==='string'&&typeof issue.suggestion==='string');assert(issue.seat===null||issue.seat>=0&&issue.seat<w.players.length);if(issue.tile)assert(issue.tile.every(n=>Number.isInteger(n)&&n>=0&&n<w.n));assert(Array.isArray(issue.objectives))}
 return {w,r,p}
}
for(const t of scenarioTemplates()){
 const {r}=inspect(scenarioTemplate(t.id).canonical)
 assert.equal(r.summary.warning,0);assert.equal(r.seats.length,t.seatCount)
 if(t.id==='blank-city-canvas'){assert.equal(r.summary.info,8);assert.equal(r.issues.filter(i=>i.code==='no-nearby-resource').length,6);assert(r.seats.every(p=>p.workerCount===0&&p.population.workerCanQueue))}
 else assert.equal(r.summary.info,0)
}
console.log('Pass all seven actual starters: six clean, deliberate blank 8 informational only; deterministic diagnostics and identical decoded World/preview before and after')
{
 const s=scenarioTemplate('balanced-two-townships').scenario
 // A full one-tile ring beyond the protected HQ apron, not a
 // visually guessed obstacle. Existing assets remain on legal ground.
 for(let y=20;y<=60;y++){
  if(y===20||y===60)s.terrain.push([20,y,41,'water'])
  else s.terrain.push([20,y,1,'water'],[60,y,1,'water'])
 }
 s.units.push([0,'worker',80,80])
 const {r}=inspect(s);assert.equal(r.landGroups.length,2);assert.deepEqual(r.landGroups.map(g=>g.seats),[[0],[1]])
 assert.equal(r.issues.find(i=>i.code==='separate-land-starts').severity,'warning')
 const route=r.issues.find(i=>i.code==='workers-no-hq-route');assert.equal(route.seat,0);assert.deepEqual(route.tile,[80,80]);assert.equal(route.details.affectedCount,1)
 assert.equal(r.seats[0].workersWithoutHQRoute,1);assert.equal(r.seats[1].workersWithoutHQRoute,0)
 const bridged=copy(s);bridged.sites.push([0,'bridge',60,40]);const linked=inspect(bridged).r
 assert.equal(linked.landGroups.length,1);assert(!linked.issues.some(i=>['separate-land-starts','workers-no-hq-route'].includes(i.code)))
 const island=scenarioTemplate('river-valley-classic').scenario;island.template.map='islands'
 const ir=inspect(island).r
 assert(ir.landGroups.length>1);assert.equal(ir.issues.find(i=>i.code==='separate-land-starts').severity,'info')
 console.log('Pass actual isolated authored water ring, one worker disconnected from own HQ (clickable tile), real completed bridge reconnects, generated island separation informational')
}
{
 const s=scenarioTemplate('blank-city-canvas').scenario
 s.seats[0].stock=[0,0,0,0,0];s.units=Array.from({length:14},(_,i)=>[1,'trade',145+i,170])
 const {r}=inspect(s),a=r.seats[0].population,b=r.seats[1].population
 assert.equal(a.workerCanQueue,false);assert(a.workerMissingStock.some(d=>d.resource==='Food'&&d.amount>0))
 assert.equal(b.used,14);assert.equal(b.free,0);assert.equal(b.workerCanQueue,false)
 const issues=r.issues.filter(i=>i.code==='worker-training-blocked')
 assert.equal(issues.length,2);assert(issues[0].details.reasons.some(x=>x.includes('insufficient')));assert(issues[1].details.reasons.includes('no free population'))
 const full=copy(s);full.units[0][1]='worker'
 const q=inspect(full).r;assert(q.issues.some(i=>i.code==='opening-population-full'&&i.seat===1&&i.severity==='info'));assert(!q.issues.some(i=>i.code==='worker-training-blocked'&&i.seat===1))
 console.log('Pass actual zero stock and civilian population saturation warnings distinguish existing worker and current trainability')
}
{
 const s=scenarioTemplate('balanced-two-townships').scenario
 s.template.fairStarts=false;s.resources=s.resources.filter(r=>r[2]!=='food'||r[0]!==148);s.resources.find(r=>r[2]==='steel'&&r[0]===48)[3]=2500
 const {r}=inspect(s);assert(r.issues.some(i=>i.code==='no-nearby-resource'&&i.seat===1&&i.details.resource==='Food'&&i.severity==='warning'))
 assert(r.issues.some(i=>i.code==='nearby-resource-imbalance'&&i.details.resource==='Steel'))
 assert(r.fairnessWarnings.some(x=>x.includes('Steel')))
 const strict=copy(s);strict.template.fairStarts=true;assert.throws(()=>make(strict),/Fair starts.*Food.*Steel/)
 const bad=copy(s);bad.terrain.push([40,40,1,'water']);assert.throws(()=>make(bad),/protected by the template/)
 console.log('Pass actual asymmetric missing nearby food/steel imbalance advisory, strict fairStarts and protected geometry blockers unchanged')
}
{
 const s=scenarioTemplate('community-prosperity').scenario;s.seats.forEach(p=>p.team=1)
 const {w,r}=inspect(s),i=r.issues.find(i=>i.code==='single-alliance')
 assert.equal(r.allianceCount,1);assert.deepEqual(i.objectives,['homes','timber']);assert.equal(i.severity,'warning')
 w.step();assert.equal(w.win,0);assert.equal(w.scenarioTriggers.fired.length,0);assert.throws(()=>scenarioLint(w),/opening/)
 const impossible=scenarioTemplate('community-prosperity').scenario
 impossible.triggers.triggers[1].when=[{kind:'completedSite',seat:0,site:'townCenter',atLeast:5}]
 const q=inspect(impossible).r,goal=q.issues.find(i=>i.code==='objective-site-limit')
 assert.equal(goal.seat,0);assert.deepEqual(goal.tile,[40,40]);assert.deepEqual(goal.objectives,['homes']);assert.equal(goal.details.limit,4);assert.equal(goal.details.required,5)
 const possible=copy(impossible);possible.triggers.triggers[1].when[0].atLeast=4;assert(!inspect(possible).r.issues.some(i=>i.code==='objective-site-limit'))
 const unknown=copy(possible);unknown.triggers.triggers[2].when[0].objective='no-such-objective';assert.throws(()=>canonicalScenario(unknown),/unknown objective/)
 console.log('Pass actual all-allied tick-one settlement precedes objective advancement; impossible 5-town-center goal flagged with seat/tile/objective, 4 remains legal, invalid references strictly rejected')
}
{
 const s=scenarioTemplate('twelve-boroughs').scenario;s.rules.pop=500;s.sites=[];s.units=[]
 for(let i=0;i<12;i++){
  const [x,y]=s.seats[i].start
  for(let j=0;j<20;j++)s.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
  for(let j=0;j<(i<8?167:166);j++)s.units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14),null])
 }
 const started=performance.now(),w=make(s),built=performance.now(),r=scenarioLint(w),done=performance.now()
 assert.equal(w.n,448);assert.equal(r.seats.length,12);assert.equal(r.seats.reduce((n,p)=>n+p.workerCount,0),2000);assert.equal(r.summary.warning,0);assert.equal(r.summary.info,0);assert.equal(r.landGroups.length,1)
 assert(r.seats.every(p=>p.population.used<=p.population.capacity&&p.workersWithoutHQRoute===0))
 console.log('Pass actual Colossal 12-seat 2,000-worker/240-home report; '+Math.round(built-started)+' ms World, '+Math.round(done-built)+' ms advisory check, '+Buffer.byteLength(JSON.stringify(r))+' JSON bytes (not FPS)')
}
