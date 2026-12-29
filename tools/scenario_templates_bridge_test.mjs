// Real local desktop TCP template catalog and selection. Nothing is uploaded
// and no public relay is contacted.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,existsSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {canonicalScenario} from '../engine/scenario_data.mjs'
const dir=mkdtempSync(join(tmpdir(),'aon-templates-')),server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'template-library',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data={})=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 await read(p=>p.token==='template-library')
 const solo={op:'solo',seed:24680,count:2,civ:0,name:'Local',map:12,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1,watch:true}
 send(solo);const before=await read(p=>p.init);assert(!before.scenarioHash)
 send({op:'reset'})
 const list=await request('scenario_templates');assert(list.ok&&list.action==='templates');assert.equal(list.templates.length,7)
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 const initialDisk=disk(),results=[]
 const bad=await request('scenario_template',{id:'../private.json'});assert(!bad.ok&&/template/.test(bad.error));assert(!Object.hasOwn(bad,'canonical'))
 const malformed=await request('scenario_template',{id:{path:'scenario.json'}});assert(!malformed.ok)
 for(const info of list.templates){
  const started=performance.now(),r=await request('scenario_template',{id:info.id}),elapsed=performance.now()-started
  assert(r.ok,r.error);assert.equal(r.action,'template');assert.equal(r.id,info.id);assert.equal(r.hash,canonicalScenario(r.canonical).hash)
  const direct=await request('scenario_preview',{scenario:r.canonical});assert(direct.ok,direct.error)
  for(const [k,v] of Object.entries(direct))if(!['action','requestId'].includes(k))assert.deepEqual(r[k],v,'actual preview must agree for '+info.id+' '+k)
  const noOp=await request('scenario_apply',{scenario:r.canonical,expectedHash:r.hash,operations:[{op:'set_metadata',changes:{name:info.name}}],preview:false});assert(noOp.ok&&noOp.hash===r.hash)
  results.push({info,r})
  console.log('Pass actual TCP selected '+info.id+' version '+info.version+' ('+Math.round(elapsed)+' ms request/validated preview)')
 }
 assert.deepEqual((await request('scenario_templates')).templates,list.templates)
 assert.deepEqual(disk(),initialDisk);assert(!existsSync(join(dir,'scenario-cache')))
 send(solo);const after=await read(p=>p.init);assert(!after.scenarioHash)
 assert.equal(after.terrain,before.terrain);assert.equal(after.seed,before.seed);assert.deepEqual(after.bases,before.bases)
 const blocked=await request('scenario_template',{id:list.templates[0].id});assert(!blocked.ok&&/Leave/.test(blocked.error));assert(!Object.hasOwn(blocked,'canonical'))
 send({op:'reset'})
 for(const {info,r} of results){
  const replay=await request('scenario_template',{id:info.id});assert.equal(replay.hash,r.hash)
  // Each file remains fully playable through the ordinary local route. No
  // explicit import is necessary to test locally, even for a twelve-human file.
  send({op:'scenario_play',scenario:r.canonical,watch:true,seat:0,requestId:++next})
  const init=await read(p=>p.init);assert(init.watch);assert.equal(init.terrain,r.preview);assert.equal(init.scenarioHash,r.hash);assert.equal(init.scenarioVersion??1,info.version)
  const played=await read(p=>p.scenario_result&&p.requestId===next);assert(played.ok,played.error)
  send({op:'reset'})
 }
 const selected=results.at(-1).r,imported=await request('scenario_import',{scenario:selected.canonical})
 assert(imported.ok&&imported.hash===selected.hash)
 assert.deepEqual(readdirSync(join(dir,'scenario-cache')),[selected.hash+'.json'])
 console.log('Pass actual TCP all seven template playtests, ordinary fixed-seed default unchanged, active-match refusal, no file writes on selection until explicit import')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
