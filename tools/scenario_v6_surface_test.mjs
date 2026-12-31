import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,scenarioRoom,canonicalScenarioTriggers,surfaceBytes,scenarioAnnouncement,announcedHash,hashPrefix,SURFACES,MAX_RUNS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioPalette} from '../engine/scenario_palette.mjs'
import {compareScenarioRevisions,prepareScenarioComparison,scenarioRevisionSnapshot} from '../engine/scenario_compare.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
const original=scenarioV5RegionFixture()
const a=canonicalScenario(original),v6={...structuredClone(original),version:6,surfaces:[]}
const empty=canonicalScenario(v6)
assert.notEqual(a.hash,empty.hash)
assert.equal(surfaceBytes(empty.scenario,empty.n),null)
assert.throws(()=>canonicalScenario({...original,surfaces:[]}),/unexpected/)
const absent=structuredClone(v6);delete absent.surfaces
assert.throws(()=>canonicalScenario(absent),/unexpected/)
const bad=rows=>canonicalScenario({...v6,surfaces:rows})
assert.throws(()=>bad([[0,0,1,'default']]),/appearance/)
assert.throws(()=>bad([[1,0,2,'grass'],[2,0,1,'snow']]),/overlap/)
assert.throws(()=>bad([[183,0,2,'grass']]),/length/)
assert.throws(()=>bad([[0,-1,1,'grass']]),/Surface y/)
assert.throws(()=>bad([[0,0,1,'grass',0]]),/needs/)
assert.throws(()=>bad(Array(MAX_RUNS+1).fill([0,0,1,'grass'])),/Too many/)
const painted=bad([[5,4,2,'snow'],[1,4,2,'grass'],[3,4,2,'grass'],[7,4,1,'desert'],[0,0,1,'dead_grass']])
assert.deepEqual(painted.scenario.surfaces,[[0,0,1,'dead_grass'],[1,4,4,'grass'],[5,4,2,'snow'],[7,4,1,'desert']])
assert.equal(canonicalScenario(painted.canonical).hash,painted.hash)
const reverse=bad([...painted.scenario.surfaces].reverse())
assert.equal(reverse.hash,painted.hash)
const bytes=surfaceBytes(painted.scenario,painted.n)
assert.equal(bytes.length,painted.n**2)
assert.deepEqual([...bytes.subarray(4*painted.n,4*painted.n+9)],[0,1,1,1,1,4,4,3,0])
assert.equal(bytes[0],2)
assert.deepEqual(SURFACES,['grass','dead_grass','desert','snow'])
const worlds=[original,empty.scenario,painted.scenario].map(s=>new World(scenarioRoom(s)))
const gameplay=w=>[w.n,w.terrain,w.land,w.block,w.fields,w.oilLand,w.bases,w.random.state,w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.stock,o.build]),w.players.map(p=>[p.used,p.cap,p.stock,p.era]),[...w.reserves.values()]]
assert.deepEqual(gameplay(worlds[0]),gameplay(worlds[1]))
assert.deepEqual(gameplay(worlds[0]),gameplay(worlds[2]))
const previews=worlds.map(w=>scenarioPreview(w,true))
assert.equal(previews[0].surfaceMask,undefined);assert.equal(previews[1].surfaceMask,undefined)
assert.equal(previews[2].surfaceMask,Buffer.from(bytes).toString('base64'))
assert.deepEqual({...previews[2],surfaceMask:undefined},{...previews[0],surfaceMask:undefined})
for(const w of [clone(worlds[2]),decode(encode(worlds[2]))]){assert.deepEqual(gameplay(w),gameplay(worlds[2]));assert.equal(scenarioPreview(w).surfaceMask,previews[2].surfaceMask)}
assert.deepEqual(canonicalScenarioTriggers(JSON.stringify(original.triggers),2,6,painted.n),canonicalScenarioTriggers(JSON.stringify(original.triggers),2,5,painted.n))
const ann=scenarioAnnouncement(painted.hash,6);assert.equal(announcedHash(['Host: '+ann],hashPrefix(painted.hash),6),painted.hash);assert.equal(announcedHash(['Host: '+ann],hashPrefix(painted.hash),5),null)
const colossal=canonicalScenario({...v6,template:{...v6.template,size:'colossal'},surfaces:Array.from({length:448},(_,y)=>[0,y,448,'desert'])})
assert.equal(colossal.n,448);assert.equal(surfaceBytes(colossal.scenario,448).length,200704)
console.log('V6 surface canonical/World/preview/legacy/clone/Colossal material invariants OK')

const paintOp={op:'paint_surface',x:10,y:10,width:4,height:2,surface:'snow'}
const applied=applyScenario(empty.scenario,empty.hash,[paintOp])
assert.deepEqual(applied.scenario.surfaces,[[10,10,4,'snow'],[10,11,4,'snow']])
assert.deepEqual(applied.scenario.terrain,empty.scenario.terrain)
assert.throws(()=>applyScenario(a.scenario,a.hash,[paintOp]),/not available/)
const erased=applyScenario(applied.scenario,applied.hash,[{op:'erase_surface',x:11,y:10,width:2,height:1}])
assert.deepEqual(erased.scenario.surfaces,[[10,10,1,'snow'],[13,10,1,'snow'],[10,11,4,'snow']])
const copied=applyScenario(erased.scenario,erased.hash,[{op:'copy_region',source:[10,10,4,2],destination:[20,20],transform:'rotate-90',layers:['surfaces'],terrainMode:'overlay',seatMap:[]}])
assert.equal(surfaceBytes(copied.scenario,copied.n)[20+20*copied.n],4)
const pasted=applyScenario(empty.scenario,empty.hash,[{op:'paste_region',sourceScenario:erased.canonical,sourceHash:erased.hash,source:[10,10,4,2],destination:[20,20],transform:'rotate-90',layers:['surfaces'],seatMap:[]}])
assert.deepEqual(pasted.scenario.surfaces,copied.scenario.surfaces.filter(r=>r[1]>=20))
assert.throws(()=>applyScenario(pasted.scenario,pasted.hash,[{op:'paste_region',sourceScenario:erased.canonical,sourceHash:erased.hash,source:[10,10,4,2],destination:[20,20],transform:'rotate-90',layers:['surfaces'],seatMap:[]}]),/unrelated authored surface/)
const moved=applyScenario(pasted.scenario,pasted.hash,[{op:'move_region',source:[20,20,2,4],destination:[25,25],transform:'copy',layers:['surfaces']}])
assert.equal(surfaceBytes(moved.scenario,moved.n)[20+20*moved.n],0)
assert.equal(surfaceBytes(moved.scenario,moved.n)[25+25*moved.n],4)
const cleared=applyScenario(copied.scenario,copied.hash,[{op:'clear_authored',starts:false}])
assert.deepEqual(cleared.scenario.surfaces,[])
console.log('V6 independent authored surface rectangle/erase/copy/paste/move/clear atomic transactions OK')

const compared=compareScenarioRevisions(prepareScenarioComparison(empty.scenario,painted.scenario,empty.hash,painted.hash),scenarioRevisionSnapshot(worlds[1]),scenarioRevisionSnapshot(worlds[2]))
assert.equal(compared.summary.authoredSurfaceTiles,8)
assert.equal(compared.summary.authoredTerrainTiles,0)
assert.equal(compared.summary.actualTerrainTiles,0)
assert.equal(compared.surfaces.mask.changedTiles,8)
console.log('V6 independent exact visual comparison, no gameplay terrain changes')
