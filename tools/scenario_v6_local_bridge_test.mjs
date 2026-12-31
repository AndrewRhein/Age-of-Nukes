// Actual V6 editor/local play TCP bridge. No relay requests.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
// This local-only fixture cannot reach a public relay even after V6 opens.
const deny="globalThis.fetch=async()=>{throw Error('Remote fetch forbidden by local V6 QA')}"
const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(deny),'engine/bridge.mjs',String(server.address().port),'v5-region-local'],{stdio:'inherit',env:{...process.env,AON_SCENARIO_V6_QA:'1',AON_SCENARIO_V7_QA:'0',AON_SCENARIO_V6_QA_RELAY:'https://example.invalid/'}})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data={})=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 await read(p=>p.token==='v5-region-local')
 const s=scenarioV5RegionFixture();s.version=6;s.surfaces=[[20,20,6,'grass'],[20,21,6,'dead_grass'],[20,22,6,'desert'],[20,23,6,'snow']]
 // Put the named rectangle around the existing worker for a quick actual
 // local dwell; the dedicated World test handles real movement/reset.
 s.triggers.regions[0]={id:'yard',name:'Town yard',x:41,y:44,width:4,height:4}
 s.triggers.triggers[0].when[0].holdTicks=3;s.triggers.triggers[1].when[1].holdTicks=2
 const doc=JSON.stringify(s.triggers)
 const rejected=await request('scenario_triggers_validate',{document:doc,seatCount:2});assert(!rejected.ok&&/unsupported/.test(rejected.error))
 const invalid=await request('scenario_triggers_validate',{document:doc,seatCount:2,scenarioVersion:6,mapEdge:100});assert(!invalid.ok&&/mapEdge/.test(invalid.error))
 const tv=await request('scenario_triggers_validate',{document:doc,seatCount:2,scenarioVersion:6,mapEdge:184});assert(tv.ok,tv.error);assert.equal(tv.document.version,3)
 const duplicate=await request('scenario_triggers_validate',{document:doc.replace('"version":3','"version":3,"version":3'),seatCount:2,scenarioVersion:6,mapEdge:184});assert(!duplicate.ok&&/repeated/.test(duplicate.error))
 const p=await request('scenario_preview',{scenario:s});assert(p.ok,p.error);assert.deepEqual(p.authoredRegions,s.triggers.regions);assert.equal(p.authoredBerths.length,0)
 const old=await request('scenario_preview',{scenario:{...s,version:5}});assert(!old.ok&&/unexpected/.test(old.error))
 const palette=await request('scenario_palette',{version:6,civ:'builtin:france',era:0});assert(palette.ok&&palette.sites.length===35&&palette.berths.length===6)
 const apply=await request('scenario_apply',{scenario:p.canonical,expectedHash:p.hash,operations:[{op:'set_triggers',document:tv.canonical}]});assert(apply.ok&&apply.hash===p.hash);assert.deepEqual(apply.authoredRegions,p.authoredRegions)
 const imported=await request('scenario_import',{scenario:p.canonical});assert(imported.ok&&imported.hash===p.hash)
 send({op:'scenario_play',scenario:p.canonical,watch:false,seat:0,requestId:++next})
 const init=await read(x=>x.init);assert.equal(init.scenarioVersion,6);assert.equal(init.surfaceMask,p.surfaceMask);assert.equal(Buffer.from(init.surfaceMask,'base64')[20+23*184],4);assert.equal(init.terrain,p.preview);assert.equal(init.scenarioHash,p.hash);assert(!Object.hasOwn(init,'authoredRegions'))
 const opening=await read(x=>x.units);assert(opening.scenarioObjectives)
 const played=await read(x=>x.scenario_result&&x.requestId===next);assert(played.ok)
 const after=await read(x=>x.tick>=5&&x.scenarioObjectives?.objectives.some(o=>o.id==='dwell'&&o.completedAt===5))
 assert.equal(after.scenarioObjectives.version,3);assert(after.scenarioObjectives.objectives.some(o=>o.id==='arrival'&&o.completedAt===3))
 for(const key of ['regions','regionHolds','counts','holdTicks'])assert(!Object.hasOwn(after.scenarioObjectives,key))
 send({op:'reset'});send({op:'scenario_play',scenario:p.canonical,watch:true,seat:0,requestId:++next})
 const watch=await read(x=>x.init);assert(watch.watch&&watch.scenarioVersion===6&&watch.surfaceMask===p.surfaceMask)
 await read(x=>x.scenario_result&&x.requestId===next)
 send({op:'follow',seat:1})
 const followed=await read(x=>x.scenarioObjectives?.objectives.some(o=>o.id==='dwell')&&!x.scenarioObjectives.objectives.some(o=>o.id==='arrival'))
 assert(!JSON.stringify(followed.scenarioObjectives).includes('Private arrival'))
 const blocked=await request('scenario_preview',{scenario:s});assert(!blocked.ok&&/Leave/.test(blocked.error))
 send({op:'reset'})
 const solo=structuredClone(s);solo.seats[1].bot=true
 const denied=await request('scenario_room',{action:'create',scenario:solo});assert(!denied.ok&&/at least two designated human seats/i.test(denied.error))
 const invalidRelay=await request('scenario_room',{action:'create',scenario:s});assert(!invalidRelay.ok&&/Invalid isolated scenario QA relay/.test(invalidRelay.error))
 const legacy=await request('scenario_preview',{scenario:scenarioTemplate('community-prosperity').canonical});assert(legacy.ok&&!Object.hasOwn(legacy,'authoredRegions')&&!Object.hasOwn(legacy,'surfaceMask'))
 console.log('Pass actual TCP V6 appearance context validation, exact canonical preview/transactions/regions, local selected seat hold3/dependent phase5, no live hidden region stats, Watch follow privacy and unchanged V2 preview')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
