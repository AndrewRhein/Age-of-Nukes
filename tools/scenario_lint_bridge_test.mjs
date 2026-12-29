// Real local desktop TCP advisory, with actual World construction and
// strict validation behavior. No relay is contacted.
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
const dir=mkdtempSync(join(tmpdir(),'aon-lint-')),server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'scenario-lint',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data={})=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 await read(p=>p.token==='scenario-lint')
 const solo={op:'solo',seed:24680,count:2,civ:0,name:'Local',map:12,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1,watch:true}
 send(solo);const before=await read(p=>p.init);assert(!before.scenarioHash);send({op:'reset'})
 const list=await request('scenario_templates');assert(list.ok)
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 const initialDisk=disk()
 let last
 for(const info of list.templates){
  const selected=await request('scenario_template',{id:info.id});assert(selected.ok);assert(!Object.hasOwn(selected,'report'))
  const started=performance.now(),lint=await request('scenario_lint',{scenario:selected.canonical});assert(lint.ok,lint.error)
  assert.equal(lint.action,'lint');assert.equal(lint.canonical,selected.canonical);assert.equal(lint.hash,selected.hash);assert(!Object.hasOwn(lint,'preview'))
  assert.equal(lint.report.version,1);assert.equal(lint.report.seats.length,info.seatCount);assert.equal(lint.report.summary.warning,0)
  assert.equal(lint.report.summary.info,info.id==='blank-city-canvas'?8:0)
  const repeated=await request('scenario_lint',{scenario:JSON.parse(selected.canonical)});assert.deepEqual(repeated.report,lint.report)
  const preview=await request('scenario_preview',{scenario:selected.canonical});assert(preview.ok);assert.equal(preview.hash,lint.hash);assert.equal(preview.preview,selected.preview);assert(!Object.hasOwn(preview,'report'))
  const valid=await request('scenario_validate',{scenario:selected.canonical});assert(valid.ok&&valid.hash===lint.hash);assert(!Object.hasOwn(valid,'report'))
  last=selected
  console.log('Pass actual TCP advisory '+info.id+' ('+Math.round(performance.now()-started)+' ms incl repeated lint, preview, validate)')
 }
 const s=scenarioTemplate('balanced-two-townships').scenario;s.template.fairStarts=false;s.resources=s.resources.filter(r=>r[2]!=='food'||r[0]!==148)
 const asym=await request('scenario_lint',{scenario:s});assert(asym.ok&&asym.report.summary.warning>0)
 assert(asym.report.issues.some(i=>i.code==='no-nearby-resource'&&i.seat===1&&i.tile[0]===140))
 assert.equal(asym.hash,canonicalScenario(s).hash)
 s.template.fairStarts=true
 const strict=await request('scenario_lint',{scenario:s}),validate=await request('scenario_validate',{scenario:s})
 assert(!strict.ok&&!validate.ok);assert.equal(strict.error,validate.error);assert(!Object.hasOwn(strict,'report'))
 const malformed=await request('scenario_lint',{scenario:'{"version":1,"version":2}'});assert(!malformed.ok&&/repeated/.test(malformed.error));assert(!Object.hasOwn(malformed,'canonical'))
 assert.deepEqual(disk(),initialDisk);assert(!existsSync(join(dir,'scenario-cache')))
 send(solo);const after=await read(p=>p.init);assert.equal(after.terrain,before.terrain);assert.equal(after.seed,before.seed);assert(!Object.hasOwn(after,'report'))
 const blocked=await request('scenario_lint',{scenario:last.canonical});assert(!blocked.ok&&/Leave/.test(blocked.error));assert(!Object.hasOwn(blocked,'report'))
 send({op:'reset'});const reset=await request('scenario_lint',{scenario:last.canonical});assert(reset.ok&&reset.hash===last.hash)
 send({op:'scenario_play',scenario:last.canonical,watch:true,seat:0,requestId:++next})
 const init=await read(p=>p.init);assert.equal(init.scenarioHash,last.hash);assert.equal(init.terrain,last.preview);assert(!Object.hasOwn(init,'report'))
 const played=await read(p=>p.scenario_result&&p.requestId===next);assert(played.ok)
 send({op:'reset'})
 console.log('Pass actual TCP lint deterministic report/revision, advisory remains valid, strict identical error/no report, active refusal, ordinary seed/play path unaffected, no file/cache changes')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
