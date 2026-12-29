// Actual desktop TCP comparison. Both raw revisions are validated through
// actual temporary Worlds; no relay, import/cache or live match mutation.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,existsSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
import {canonicalScenario} from '../engine/scenario_data.mjs'
const dir=mkdtempSync(join(tmpdir(),'aon-compare-')),server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'scenario-compare',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data={})=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 await read(p=>p.token==='scenario-compare')
 const solo={op:'solo',seed:3210,count:2,civ:0,name:'Local',map:12,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1,watch:true}
 send(solo);const beforeMatch=await read(p=>p.init);assert(!beforeMatch.scenarioHash);send({op:'reset'})
 const initialDisk=disk(),all=[scenarioTemplate('river-valley-classic').scenario,scenarioTemplate('balanced-two-townships').scenario,scenarioTemplate('four-river-crossings').scenario,scenarioTemplate('coastal-logistics').scenario,scenarioV5RegionFixture()]
 for(const s of all){
  const a=canonicalScenario(s),b=JSON.stringify(Object.fromEntries(Object.entries(s).reverse()),null,2)
  const noOp=await request('scenario_compare',{before:a.canonical,after:b,expectedBeforeHash:a.hash,expectedAfterHash:a.hash})
  assert(noOp.ok,noOp.error);assert.equal(noOp.beforeHash,a.hash);assert.equal(noOp.afterHash,a.hash);assert(noOp.report.sameHash);assert.equal(noOp.report.validation.worlds,1)
  const changed=structuredClone(s);changed.name='Compare '+s.name;const c=canonicalScenario(changed)
  const diff=await request('scenario_compare',{before:a.canonical,after:c.canonical,expectedBeforeHash:a.hash,expectedAfterHash:c.hash})
  assert(diff.ok);assert.equal(diff.action,'compare');assert.equal(diff.report.validation.worlds,2);assert.equal(diff.report.summary.metadataFields,1);assert.equal(diff.report.actual.terrain.mask.changedTiles,0)
  const again=await request('scenario_compare',{before:a.canonical,after:c.canonical});assert.deepEqual(again.report,diff.report)
  assert(!Object.hasOwn(diff,'canonical')&&!Object.hasOwn(diff,'preview'))
 }
 const s=all[1],a=canonicalScenario(s),b=structuredClone(s);b.terrain=[[70,70,3,'water']]
 const c=canonicalScenario(b),before=await request('scenario_preview',{scenario:a.canonical}),after=await request('scenario_preview',{scenario:c.canonical})
 const diff=await request('scenario_compare',{before:a.canonical,after:c.canonical,detailLimit:0})
 assert(diff.ok&&diff.report.terrain.details.length===0&&diff.report.terrain.mask.changedTiles===3)
 assert.equal(diff.report.actual.terrain.mask.changedTiles,3);assert.equal(diff.report.summary.actualTerrainTiles,3)
 assert.equal(Buffer.from(diff.report.terrain.mask.bits,'base64').length,Math.ceil(before.n**2/8))
 const staleBefore=await request('scenario_compare',{before:a.canonical,after:c.canonical,expectedBeforeHash:c.hash})
 assert(!staleBefore.ok&&staleBefore.stage==='before'&&staleBefore.beforeHash===a.hash&&!Object.hasOwn(staleBefore,'report'))
 const staleAfter=await request('scenario_compare',{before:a.canonical,after:c.canonical,expectedAfterHash:a.hash})
 assert(!staleAfter.ok&&staleAfter.stage==='after'&&staleAfter.afterHash===c.hash&&!Object.hasOwn(staleAfter,'report'))
 const dupe=await request('scenario_compare',{before:a.canonical,after:'{"version":2,"version":2}'})
 assert(!dupe.ok&&dupe.stage==='after'&&/repeated/.test(dupe.error)&&!Object.hasOwn(dupe,'report'))
 const invalid=structuredClone(s);invalid.terrain.push([40,40,1,'water']);const invalidRaw=canonicalScenario(invalid).canonical
 const strict=await request('scenario_validate',{scenario:invalidRaw});assert(!strict.ok)
 const failBefore=await request('scenario_compare',{before:invalidRaw,after:a.canonical})
 assert(!failBefore.ok&&failBefore.stage==='before'&&failBefore.error===strict.error)
 const failAfter=await request('scenario_compare',{before:a.canonical,after:invalidRaw})
 assert(!failAfter.ok&&failAfter.stage==='after'&&failAfter.error===strict.error)
 const tooMuch=await request('scenario_compare',{before:a.canonical,after:c.canonical,detailLimit:33});assert(!tooMuch.ok&&tooMuch.stage==='request')
 assert.equal((await request('scenario_preview',{scenario:a.canonical})).preview,before.preview)
 assert.equal((await request('scenario_preview',{scenario:c.canonical})).preview,after.preview)
 assert.deepEqual(disk(),initialDisk);assert(!existsSync(join(dir,'scenario-cache')))
 send(solo);const afterMatch=await read(p=>p.init);assert.equal(afterMatch.seed,beforeMatch.seed);assert.equal(afterMatch.terrain,beforeMatch.terrain)
 const blocked=await request('scenario_compare',{before:a.canonical,after:c.canonical});assert(!blocked.ok&&blocked.stage==='request'&&/Leave/.test(blocked.error));assert(!Object.hasOwn(blocked,'report'))
 send({op:'reset'})
 send({op:'scenario_play',scenario:c.canonical,watch:true,seat:0,requestId:++next})
 const init=await read(p=>p.init);assert(init.watch&&init.scenarioHash===c.hash&&init.terrain===after.preview)
 const played=await read(p=>p.scenario_result&&p.requestId===next);assert(played.ok)
 send({op:'reset'})
 const replay=await request('scenario_compare',{before:a.canonical,after:c.canonical,detailLimit:0});assert.deepEqual(replay.report,diff.report)
 assert(!existsSync(join(dir,'scenario-cache')))
 console.log('Pass actual TCP all five scenario versions, same-hash single World, changed revisions deterministic, exact masks/strict before-after errors/stale/active guard, unchanged ordinary seed/play/preview and no file/cache writes')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
