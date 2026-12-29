// Actual local desktop TCP atomic region copy; no relay or real gameplay
// commands. Explicit user/editor import remains separate.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,existsSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalScenario} from '../engine/scenario_data.mjs'
const dir=mkdtempSync(join(tmpdir(),'aon-copy-region-')),server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'region-copy',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data={})=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 await read(p=>p.token==='region-copy')
 const s=scenarioTemplate('balanced-two-townships').scenario;s.template.fairStarts=false
 s.resources=s.resources.filter(r=>r[0]<100);s.sites=s.sites.filter(r=>r[0]===0);s.units=s.units.filter(r=>r[0]===0)
 s.terrain=[[70,70,1,'land'],[71,70,1,'water'],[72,70,1,'deep-water']]
 const before=await request('scenario_preview',{scenario:s});assert(before.ok,before.error)
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 const initialDisk=disk(),base=before.canonical,expectedHash=before.hash
 const apply=(operations,extra={})=>request('scenario_apply',{scenario:base,expectedHash,operations,...extra})
 const mirror={op:'copy_region',source:[31,35,19,16],destination:[131,135],transform:'mirror-x',layers:['resources','civilian-sites','civilian-units'],terrainMode:null,seatMap:[[0,1]]}
 const overlap={op:'copy_region',source:[70,70,3,1],destination:[71,70],transform:'copy',layers:['terrain'],terrainMode:'replace',seatMap:[]}
 const protectedCopy={...overlap,source:[71,70,1,1],destination:[40,40]}
 const invalid=await apply([{op:'set_metadata',changes:{name:'No partial edit'}},protectedCopy])
 assert(!invalid.ok&&invalid.stage==='world'&&/protected/.test(invalid.error));assert.equal(invalid.operationIndex,null);assert.equal(invalid.baseHash,expectedHash);assert(!Object.hasOwn(invalid,'canonical'))
 const collision=await apply([{op:'set_metadata',changes:{name:'No partial edit'}},{...mirror,source:[48,40,1,1],destination:[48,40],layers:['resources'],seatMap:[]}])
 assert(!collision.ok&&collision.stage==='operation'&&collision.operationIndex===1&&/already has/.test(collision.error))
 const stale=await apply([mirror],{expectedHash:'0'.repeat(64)});assert(!stale.ok&&stale.stage==='base')
 const operations=[overlap,mirror,{op:'set_template',template:{...s.template,fairStarts:true}}]
 const edit=await apply(JSON.stringify(operations));assert(edit.ok,edit.error);assert.equal(edit.baseHash,expectedHash);assert.equal(edit.operationCount,3)
 const doc=JSON.parse(edit.canonical);assert.equal(doc.version,2);assert.equal(doc.resources.length,6);assert.equal(doc.sites.length,2);assert.equal(doc.units.length,4)
 assert.deepEqual(doc.terrain,[[70,70,2,'land'],[72,70,1,'water'],[73,70,1,'deep-water']])
 assert.deepEqual(edit.fairness.rows.map(r=>r.stock),[[180,300,500],[180,300,500]])
 assert.equal(edit.fairness.warnings.length,0)
 const direct=await request('scenario_preview',{scenario:edit.canonical});assert(direct.ok);assert.equal(direct.hash,edit.hash);assert.equal(direct.preview,edit.preview);assert.deepEqual(direct.authoredSites,edit.authoredSites);assert.deepEqual(direct.authoredUnits,edit.authoredUnits)
 const repeated=await apply(operations,{preview:false});assert(repeated.ok&&repeated.hash===edit.hash&&!Object.hasOwn(repeated,'preview'))
 const lint=await request('scenario_lint',{scenario:edit.canonical});assert(lint.ok&&lint.report.summary.warning===0)
 const baseAgain=await request('scenario_preview',{scenario:base});assert.equal(baseAgain.hash,before.hash);assert.equal(baseAgain.preview,before.preview);assert.equal(baseAgain.authoredSites.length,1)
 assert.deepEqual(disk(),initialDisk);assert(!existsSync(join(dir,'scenario-cache')))
 send({op:'scenario_play',scenario:edit.canonical,watch:true,seat:0,requestId:++next})
 const init=await read(p=>p.init);assert.equal(init.scenarioHash,edit.hash);assert.equal(init.terrain,edit.preview);assert.equal(init.scenarioVersion,2)
 const played=await read(p=>p.scenario_result&&p.requestId===next);assert(played.ok)
 const blocked=await apply(operations);assert(!blocked.ok&&blocked.stage==='world'&&/Leave/.test(blocked.error))
 send({op:'reset'})
 const result=await apply(operations);assert(result.ok&&result.hash===edit.hash)
 const imported=await request('scenario_import',{scenario:edit.canonical});assert(imported.ok&&imported.hash===edit.hash);assert.deepEqual(readdirSync(join(dir,'scenario-cache')),[edit.hash+'.json'])
 console.log('Pass actual TCP source snapshot overlap, owned mirrored town, strict fairness, actual preview/hash/lint/Watch parity, collision and protected geometry rollback, stale revision and active match guard, no writes until explicit import')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
