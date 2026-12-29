// Original curated scenario files run through actual World, canonical
// transactions, clone and binary save/load. No external scenario downloads.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,scenarioRoom,scenarioHumans} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioTemplates,scenarioTemplate} from '../engine/scenario_templates.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {report} from '../engine/scenario_triggers.mjs'
const fingerprint=w=>{
 const h=createHash('sha256')
 for(const a of [w.terrain,w.land,w.block,w.fields,w.oilLand])h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 h.update(JSON.stringify([w.tick,w.win,w.random.state,w.bases,w.players.map(p=>[p.civ,p.team,p.bot,p.color,p.stock,p.era,p.used,p.cap,p.sites]),w.objs.map(o=>[o.id,o.i,o.k,o.x,o.y,o.stock,o.build,o.job,o.home,o.inside,o.flight]),w.scenarioLayout,w.scenarioTriggers]))
 return h.digest('hex')
}
const catalog=scenarioTemplates()
assert.equal(catalog.length,7);assert.equal(new Set(catalog.map(t=>t.id)).size,7)
assert.deepEqual([...new Set(catalog.map(t=>t.version))].sort(),[1,2,3,4])
assert.deepEqual([...new Set(catalog.map(t=>t.seatCount))].sort((a,b)=>a-b),[2,3,4,12])
assert(catalog.every(t=>t.description.length>30&&t.description.length<200&&t.humanCount>=2))
for(const id of [null,'','constructor','../scenario.json','x'.repeat(41),{},['river-valley-classic']])assert.throws(()=>scenarioTemplate(id),/template/)
const c2=scenarioTemplates();c2[0].name='Edited list';assert.deepEqual(scenarioTemplates(),catalog)
const hashes=new Set(),ordinary={map:12,size:0,mode:0,seed:1197,peace:true,hard:false,watch:true,players:[{name:'First',civ:0,team:0,color:0,bot:true},{name:'Second',civ:1,team:0,color:1,bot:true}],resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1}
const normal=new World(structuredClone(ordinary)),normalFingerprint=fingerprint(normal);assert(!Object.hasOwn(normal.room,'scenario'))
for(const t of catalog){
 const started=performance.now(),a=scenarioTemplate(t.id),b=scenarioTemplate(t.id)
 assert.equal(a.canonical,b.canonical);assert.equal(a.hash,b.hash);assert.equal(a.hash,canonicalScenario(a.canonical).hash);assert(!hashes.has(a.hash));hashes.add(a.hash)
 assert.equal(a.scenario.version,t.version);assert.equal(a.scenario.name,t.name);assert.equal(a.scenario.template.seed,t.seed);assert.equal(a.scenario.seats.length,t.seatCount);assert.equal(scenarioHumans(a.scenario),t.humanCount)
 // Catalog data is not an alias into subsequent requests.
 b.scenario.name='Modified locally';assert.equal(scenarioTemplate(t.id).hash,a.hash)
 const noOp=applyScenario(a.canonical,a.hash,[{op:'set_metadata',changes:{name:a.scenario.name}}]);assert.equal(noOp.hash,a.hash)
 const rename=applyScenario(a.canonical,a.hash,[{op:'set_metadata',changes:{name:'Edited '+a.scenario.name}}]);assert.notEqual(rename.hash,a.hash);assert.equal(scenarioTemplate(t.id).hash,a.hash)
 const opts={watch:true},w=new World(scenarioRoom(a.canonical,opts)),p=scenarioPreview(w)
 const twin=new World(scenarioRoom(b.canonical,opts)),twinPreview=scenarioPreview(twin)
 assert.deepEqual(p,twinPreview);assert.equal(fingerprint(w),fingerprint(twin));assert.equal(w.players.length,t.seatCount)
 assert(w.players.every(p=>p.hq.hp>0&&p.pad.stock>0&&p.used<=p.cap))
 if(t.version===1)assert(!Object.hasOwn(p,'fairness'))
 else {assert.equal(p.fairness.rows.length,t.seatCount);assert.equal(p.fairness.warnings.length,t.fairStarts?0:6)}
 if(t.id==='blank-city-canvas'){assert(w.terrain.every(v=>v===3)&&w.land.every(v=>v===1));assert.equal(p.nodes.length,0);assert.equal(w.owned.length,2);assert.deepEqual(p.authoredSites,[]);assert.deepEqual(p.authoredUnits,[])}
 if(t.id==='four-river-crossings'){
  assert.equal(w.terrain[108+100*w.n],-1);assert.equal(w.terrain[108+70*w.n],3);assert.equal(w.terrain[108+155*w.n],3);assert.equal(w.terrain[108+190*w.n],-1)
 }
 if(t.id==='twelve-boroughs'){assert.equal(w.n,448);assert.equal(p.bases.length,12);assert.equal(p.authoredUnits.length,24);assert.equal(p.authoredSites.length,12);assert(p.fairness.rows.every(r=>r.stock.toString()==='180,300,500'))}
 if(t.id==='coastal-logistics'){
  assert.equal(p.authoredBerths.length,2);assert.equal(p.authoredSites.find(r=>r[1]==='airport')[6],1)
  assert(p.authoredSites.some(r=>r[1]==='port'));assert(p.authoredUnits.some(r=>r[1]==='cargo'))
  assert(p.authoredBerths.some(r=>r[1]==='airlift'&&r[7]==='inside-ready'))
 }
 const loaded=decode(encode(clone(w)));assert.equal(fingerprint(loaded),fingerprint(w));assert.equal(loaded.room.scenarioHash,a.hash)
 // At tick zero actual online-shaped two peers with all designated human
 // seats loaded independently have identical deterministic initial state.
 const members=Array.from({length:t.humanCount},(_,i)=>({name:'Player '+(i+1)})),server={code:'TEMPLATE-'+t.id,start:1000}
 const peerOne=new World(scenarioRoom(a.canonical,{server,members,seat:0})),peerTwo=new World(scenarioRoom(a.canonical,{server,members,seat:1}))
 assert.equal(fingerprint(peerOne),fingerprint(peerTwo));assert.equal(peerOne.room.scenarioHash,a.hash)
 // Normal play can advance this exact file; keep this basic authored-opening
 // test within the first normal civilian tick, no combat orders or mechanics.
 peerOne.step();peerTwo.step();assert.equal(fingerprint(peerOne),fingerprint(peerTwo))
 if(t.id==='community-prosperity'){
  assert.equal(peerOne.alliance[0],peerOne.alliance[1]);assert.notEqual(peerOne.alliance[1],peerOne.alliance[2])
  const r=report(peerOne,0);assert.equal(r.messages.length,1);assert.equal(r.messages[0].title,'City partnership');assert(r.objectives.every(o=>o.completedAt===null))
  assert.deepEqual(report(peerOne,1).objectives,r.objectives)
 }
 console.log('Pass actual template '+t.id+' canonical/preview/twin/clone/save/online-shaped opening ('+Math.round(performance.now()-started)+' ms all checks)')
}
assert.equal(fingerprint(new World(structuredClone(ordinary))),normalFingerprint,'ordinary fixed-seed opening unchanged after all selections')
{
 // Author a legal second home and stock on the actual template using its
 // supported local edit API, then verify the same real trigger path used in
 // normal play completes the two cooperative milestones on successive ticks.
 const a=scenarioTemplate('community-prosperity'),ops=[{op:'add_sites',rows:[[0,'home',28,36],[1,'home',172,180]]},{op:'set_seat',seat:0,changes:{stock:[250,350,250,250,250]}},{op:'set_seat',seat:1,changes:{stock:[250,350,250,250,250]}}]
 const changed=applyScenario(a.canonical,a.hash,ops)
 const server={code:'COOP-MILESTONES',start:1000},members=[{name:'Partner A'},{name:'Partner B'}]
 const w=new World(scenarioRoom(changed.canonical,{server,members,seat:0}))
 assert.equal(w.win,-1);w.step();assert.equal(w.win,-1);assert.equal(report(w,0).objectives[0].completedAt,1)
 const saved=decode(encode(clone(w)));w.step();saved.step();assert.equal(fingerprint(saved),fingerprint(w))
 const r=report(w,1);assert.equal(r.objectives[1].completedAt,2);assert.equal(r.outcome.winner,0);assert.equal(w.win,0);assert.equal(r.messages.length,3)
 console.log('Pass actual authored cooperative tutorial start message, both partners housing then reserve, shared alliance victory at tick2, deterministic resumed objective progression')
}
