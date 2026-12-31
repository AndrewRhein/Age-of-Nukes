// Actual future V7 local editor bridge, external fetch disabled; public hosting must fail closed.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
const home=mkdtempSync(join(tmpdir(),'v7-flow-local-')),server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const deny="globalThis.fetch=async()=>{throw Error('External fetch prohibited in V7 local QA')}"
const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(deny),'engine/bridge.mjs',String(server.address().port),'v7-flow-local',home],{stdio:'inherit',env:{...process.env,AON_SCENARIO_V6_QA:'0',AON_SCENARIO_V7_QA:'1',AON_SCENARIO_V7_QA_RELAY:'http://example.invalid/'}})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 let id=0;const send=p=>socket.write(JSON.stringify(p)+'\n')
 const req=async(op,data={})=>{const requestId=++id;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 await read(p=>p.token==='v7-flow-local')
 const s=scenarioV5RegionFixture();s.version=7;s.surfaces=[[20,20,3,'snow']]
 s.triggers={format:'age-of-nukes-scenario-triggers',version:4,regions:[],objectives:[{id:'arrival',title:'Private arrival',audience:0}],triggers:[
  {id:'boot',name:'Boot',initiallyEnabled:true,maxFires:1,cooldownTicks:0,when:[{kind:'start'}],effects:[{kind:'setTriggerEnabled',trigger:'arrival',enabled:true}]},
  {id:'arrival',name:'Arrival',initiallyEnabled:false,maxFires:2,cooldownTicks:100,when:[{kind:'timer',ticks:1}],effects:[{kind:'complete',objective:'arrival'},{kind:'message',audience:0,title:'Private arrival',text:'Civilian update'}]}
 ]}
 const doc=JSON.stringify(s.triggers)
 const old=await req('scenario_triggers_validate',{document:doc,seatCount:2,scenarioVersion:6,mapEdge:184});assert(!old.ok&&/unsupported/.test(old.error))
 const canonical=await req('scenario_triggers_validate',{document:doc,seatCount:2,scenarioVersion:7,mapEdge:184});assert(canonical.ok,canonical.error);assert.equal(canonical.document.version,4)
 const duplicate=await req('scenario_triggers_validate',{document:doc.replace('"version":4','"version":4,"version":4'),seatCount:2,scenarioVersion:7,mapEdge:184});assert(!duplicate.ok&&/repeated/.test(duplicate.error))
 const p=await req('scenario_preview',{scenario:s});assert(p.ok,p.error);assert(p.surfaceMask)
 const palette=await req('scenario_palette',{version:7,civ:'builtin:france',era:0});assert(palette.ok&&palette.sites.length===35)
 const renamed=await req('scenario_apply',{scenario:p.canonical,expectedHash:p.hash,operations:[{op:'rename_trigger',from:'arrival',to:'renamed'}]});assert(renamed.ok,renamed.error)
 assert.equal(JSON.parse(renamed.canonical).triggers.triggers[0].effects[0].trigger,'renamed')
 const stale=await req('scenario_apply',{scenario:p.canonical,expectedHash:renamed.hash,operations:[{op:'rename_trigger',from:'arrival',to:'renamed'}]});assert(!stale.ok)
 const restored=await req('scenario_apply',{scenario:renamed.canonical,expectedHash:renamed.hash,operations:[{op:'rename_trigger',from:'renamed',to:'arrival'}]});assert(restored.ok&&restored.hash===p.hash)
 const imported=await req('scenario_import',{scenario:p.canonical});assert(imported.ok&&imported.hash===p.hash)
 send({op:'scenario_play',scenario:p.canonical,watch:false,seat:0,requestId:++id})
 const init=await read(x=>x.init);assert.equal(init.scenarioVersion,7);assert.equal(init.scenarioHash,p.hash);assert.equal(init.surfaceMask,p.surfaceMask)
 await read(x=>x.scenario_result&&x.requestId===id)
 const after=await read(x=>x.tick>=2&&x.scenarioObjectives?.objectives.some(o=>o.id==='arrival'&&o.completedAt===2));assert.equal(after.scenarioObjectives.version,4)
 assert.deepEqual(after.scenarioObjectives.messages.filter(m=>m.title==='Private arrival').map(m=>m.tick),[2])
 for(const key of ['flow','fired','regionHolds','document'])assert(!Object.hasOwn(after.scenarioObjectives,key))
 send({op:'reset'})
 const denied=await req('scenario_room',{action:'create',scenario:s});assert(!denied.ok&&/V7.*not yet enabled/.test(denied.error),'malformed QA relay must not enable public hosting')
 socket.end()
 console.log('Pass actual local V7 bridge strict V4 validation, rename/inverse, stale refusal, exact Playtest/appearance/private report and malformed QA relay public Host denied')
}finally{clearTimeout(timer);child.kill();server.close();rmSync(home,{recursive:true,force:true})}
