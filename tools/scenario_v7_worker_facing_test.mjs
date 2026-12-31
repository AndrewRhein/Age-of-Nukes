import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {prepareScenarioComparison,scenarioRevisionSnapshot,compareScenarioRevisions} from '../engine/scenario_compare.mjs'
const copy=structuredClone
const fixture=()=>{const s=scenarioTemplate('balanced-two-townships').scenario;s.version=7;s.template.fairStarts=false;s.seats[1].bot=false;s.rules.level=0;s.sites=s.sites.map(r=>[...r.slice(0,4),0]);s.units=s.units.map(r=>[...r.slice(0,4),null]);s.berths=[];s.surfaces=[];s.units.push([0,'worker',94,95,null],[0,'worker',95,95,null]);s.resources.push([80,90,'timber',567]);return s}
const workerRow=s=>s.units.find(r=>r[2]===94&&r[3]===95)
const world=s=>new World(scenarioRoom(s,{server:{code:'FACING-QA',start:1},members:s.seats.map((_,i)=>({name:'Author '+i})),seat:0}))
const actual=(w,x=94,y=95)=>w.owned.find(u=>u.k==='worker'&&u.i===0&&u.x===x+.5&&u.y===y+.5)
const base=canonicalScenario(fixture());assert.equal(workerRow(base.scenario).length,5)
const defaultWorld=world(base.scenario);assert.equal(actual(defaultWorld).angle,.7)
for(let heading=0;heading<4;heading++){
 const s=copy(base.scenario);workerRow(s).push(heading)
 const c=canonicalScenario(s);assert.equal(workerRow(c.scenario)[5],heading);assert.equal(canonicalScenario(c.canonical).hash,c.hash);assert.notEqual(c.hash,base.hash)
 const w=world(c.scenario),u=actual(w);assert.equal(u.angle,heading*Math.PI/2);assert.deepEqual({...u,angle:0},{...actual(defaultWorld),angle:0})
 const p=scenarioPreview(w,true),row=p.authoredUnits.find(r=>r[2]===94&&r[3]===95)
 assert.equal(row[7],heading);assert.equal(row[6],null);assert.equal(p.editorVisual.objects.find(r=>r[0]===u.id)[5],Math.round(u.angle*1000)/1000)
 const saved=decode(encode(w));assert.equal(actual(saved).angle,u.angle)
 const old=workerRow(base.scenario),direct=applyScenario(base.canonical,base.hash,[{op:'remove_civilian_units',rows:[old]},{op:'add_units',rows:[[...old,heading]]}])
 assert.equal(direct.hash,c.hash)
 assert.throws(()=>applyScenario(c.canonical,c.hash,[{op:'remove_civilian_units',rows:[old]}]),/no exact matching/)
 const back=applyScenario(c.canonical,c.hash,[{op:'remove_civilian_units',rows:[workerRow(c.scenario)]},{op:'add_units',rows:[old]}]);assert.equal(back.canonical,base.canonical)
 const before=scenarioRevisionSnapshot(defaultWorld),after=scenarioRevisionSnapshot(w)
 const cmp=compareScenarioRevisions(prepareScenarioComparison(base.canonical,c.canonical,base.hash,c.hash),before,after)
 assert.equal(cmp.summary.unitChanges,1)
 // Ordinary civilian gathering movement replaces the opening visual pose.
 const a=world(base.scenario),b=world(c.scenario),wa=actual(a),wb=actual(b)
 const node=a.objs.find(o=>o.i===-1&&o.x===80.5&&o.y===90.5),other=b.ids[node.id]
 assert(node&&other)
 a.dispatch(wa,{x:node.x,y:node.y,id:node.id,attack:false});b.dispatch(wb,{x:other.x,y:other.y,id:other.id,attack:false})
 for(let i=0;i<100;i++){a.step();b.step()}
 assert(Math.hypot(wa.x-94.5,wa.y-95.5)>1,'ordinary worker actually moved to gather');assert.equal(wa.x,wb.x);assert.equal(wa.y,wb.y);assert.equal(wa.angle,wb.angle);assert.equal(wa.job,wb.job);assert.deepEqual(wa.cargo,wb.cargo)
 assert.deepEqual(a.players.map(p=>p.stock),b.players.map(p=>p.stock))
}
const invalid=(fn,re)=>{const s=copy(base.scenario);workerRow(s).push(1);fn(s);assert.throws(()=>canonicalScenario(s),re)}
invalid(s=>workerRow(s)[5]=null,/heading|integer/i)
invalid(s=>workerRow(s)[5]=4,/heading|integer/i)
invalid(s=>workerRow(s)[5]=-1,/heading|integer/i)
invalid(s=>workerRow(s)[5]=1.2,/heading|integer/i)
invalid(s=>workerRow(s)[4]=1,/null squad group|individual/i)
invalid(s=>workerRow(s).push(0),/row needs/i)
invalid(s=>workerRow(s)[1]='trade',/worker|kind/i)
const v1={format:'age-of-nukes-scenario',version:1,name:'Legacy',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null}],terrain:[],resources:[]}
canonicalScenario(v1);assert.throws(()=>canonicalScenario({...v1,units:[[0,'worker',94,95,null,1]]}),/unknown field|Unexpected|Unsupported/i)
for(const version of [2,3,4,5,6]){
 const old=copy(base.scenario);old.version=version
 if(version<6)delete old.surfaces;if(version<4){delete old.berths;old.sites=old.sites.map(r=>r.slice(0,4))}
 if(version<3)old.units=old.units.map(r=>r.slice(0,4))
 const c=canonicalScenario(old),malformed=copy(c.scenario),row=workerRow(malformed);row.splice(4,row.length-4,null,1)
 assert.throws(()=>canonicalScenario(malformed),/row needs/i)
 assert.throws(()=>applyScenario(c.canonical,c.hash,[{op:'add_units',rows:[[0,'worker',110,70,null,1]]}]),/Placement row/i)
}
const table={copy:[0,1,2,3],'mirror-x':[2,1,0,3],'mirror-y':[0,3,2,1],'rotate-90':[1,2,3,0],'rotate-180':[2,3,0,1],'rotate-270':[3,0,1,2]}
for(let heading=0;heading<4;heading++)for(const [transform,headings] of Object.entries(table)){
 const s=copy(base.scenario);workerRow(s).push(heading);const headed=canonicalScenario(s),q=headings[heading]
 const move={op:'move_region',source:[94,95,2,1],destination:[110,70],transform,layers:['civilian-units']}
 const result=applyScenario(headed.canonical,headed.hash,[move]).scenario
 const changed=result.units.filter(r=>r[2]>=110&&r[2]<=111&&r[3]>=70&&r[3]<=71)
 assert.equal(changed.length,2);assert.equal(changed.find(r=>r.length===6)[5],q);assert.equal(changed.find(r=>r.length===5)[4],null)
 assert.equal(changed.find(r=>r.length===6)[0],0);world(result)
 const op={op:'copy_region',source:[94,95,2,1],destination:[110,70],transform,layers:['civilian-units'],terrainMode:null,seatMap:[[0,1]]}
 const copied=applyScenario(headed.canonical,headed.hash,[op]).scenario
 const next=copied.units.find(r=>r[0]===1&&r[2]>=110&&r[2]<=111&&r[3]>=70&&r[3]<=71&&r.length===6)
 assert(next);assert.equal(next[5],q);assert.equal(workerRow(copied)[5],heading)
 const paste={op:'paste_region',source:[94,95,2,1],destination:[110,70],transform,layers:['civilian-units'],seatMap:[[0,1]],sourceScenario:headed.canonical,sourceHash:headed.hash}
 const pasted=applyScenario(base.canonical,base.hash,[paste]).scenario
 const pastedRow=pasted.units.find(r=>r[0]===1&&r.length===6)
 assert(pastedRow);assert.equal(pastedRow[5],q);assert.equal(workerRow(pasted).length,5)
}
console.log('Pass: authored V7 civilian worker four exact opening headings/default, strict six-field schema, same-anchor replacement/inverse, compare, region transforms and ordinary gathering unchanged')
