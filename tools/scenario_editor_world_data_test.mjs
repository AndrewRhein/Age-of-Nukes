import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode} from '../engine/save.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalScenario,scenarioRoom,CIVILIAN_SITES,CIVILIAN_UNITS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {tileFrame} from '../engine/barriers.mjs'
const civil=new Set(['hq',...CIVILIAN_SITES,...CIVILIAN_UNITS]),round=v=>Math.round(v*1000)/1000
const samples=['river-valley-classic','balanced-two-townships','four-river-crossings','coastal-logistics']
for(const id of samples){
 const s=structuredClone(scenarioTemplate(id).scenario)
 if(s.sites)s.sites=s.sites.filter(r=>civil.has(r[1]))
 if(s.units)s.units=s.units.filter(r=>civil.has(r[1]))
 if(s.berths)s.berths=[]
 if(s.template.kind==='blank')s.template.fairStarts=false
 const c=canonicalScenario(s),w=new World(scenarioRoom(c.scenario,{watch:true}))
 const before=deserialize(encode(clone(w))),ordinary=scenarioPreview(w),p=scenarioPreview(w,true)
 const {editorVisual:visual,...unchanged}=p
 assert.deepEqual(ordinary,unchanged)
 assert.deepEqual(deserialize(encode(clone(w))),before)
 assert.equal(canonicalScenario(s).hash,c.hash)
 assert.deepEqual(visual.players,w.players.map(({civ,color},i)=>({civ,color:Number.isInteger(color)?color:i})))
 assert.deepEqual(visual.nodes,w.objs.filter(o=>o.i===-1&&o.r!==undefined&&o.hp>0).map(o=>[o.id,o.x,o.y,o.sprite,round(o.scale),o.r]))
 for(const row of visual.nodes)assert(row.every(Number.isFinite))
 assert.deepEqual(visual.oilFields,[...w.reserves.values()].map(a=>[a.x,a.y]))
 assert.deepEqual(visual.cliffs,w.cliffs||[])
 assert.deepEqual(visual.objects,w.owned.filter(o=>civil.has(o.k)&&o.hp>0&&!o.inside).map(o=>[o.id,o.k,o.i,round(o.x),round(o.y),round(o.angle||0),Math.ceil(o.hp),o.max,o.b?tileFrame(w,o,Math.floor(o.x)+Math.floor(o.y)*w.n,w.n):0]))
 for(const row of visual.objects)assert(row.slice(2).every(Number.isFinite))
 assert.deepEqual(scenarioPreview(w,true),p)
 console.log('Pass exact local visual rows, ordinary preview unchanged, canonical hash and decoded World unchanged',id,s.version,w.n,visual.nodes.length,visual.objects.length)
}
const large=structuredClone(scenarioTemplate('balanced-two-townships').scenario)
large.template.size='colossal';large.template.fairStarts=false
const c=canonicalScenario(large),w=new World(scenarioRoom(c.scenario,{watch:true})),p=scenarioPreview(w,true)
assert.equal(p.n,448);assert(p.editorVisual.objects.some(r=>r[1]==='home'));assert(p.editorVisual.objects.some(r=>r[1]==='worker'));assert(p.editorVisual.nodes.length)
console.log('Pass: actual 448 local visual metadata: neutral resources, houses and workers, canonical schema unchanged')
