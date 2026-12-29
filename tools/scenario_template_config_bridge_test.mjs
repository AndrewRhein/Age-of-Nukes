// Actual local desktop TCP configurable template metadata and selection.
// No public relay, upload, arbitrary file or profile mutation.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,existsSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {canonicalScenario} from '../engine/scenario_data.mjs'
const dir=mkdtempSync(join(tmpdir(),'aon-configure-template-')),server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'template-config',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data={})=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 await read(p=>p.token==='template-config')
 const solo={op:'solo',seed:3210,count:2,civ:0,name:'Local',map:12,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1,watch:true}
 send(solo);const before=await read(p=>p.init);assert(!before.scenarioHash);send({op:'reset'})
 const list=await request('scenario_templates');assert(list.ok&&list.templates.length===7)
 const initialDisk=disk(),ids=[]
 for(const info of list.templates){
  const o=await request('scenario_template_options',{id:info.id});assert(o.ok&&o.action==='template_options');assert.equal(o.id,info.id)
  const original=await request('scenario_template',{id:info.id});assert(original.ok)
  const exact=await request('scenario_template_configure',{id:info.id,parameters:o.defaults});assert(exact.ok&&exact.action==='template_configure')
  assert.equal(exact.baseTemplateHash,original.hash);assert.equal(exact.hash,original.hash);assert.equal(exact.canonical,original.canonical);assert.equal(exact.preview,original.preview)
  if(o.configurable)ids.push(info.id)
  else{
   const rejected=await request('scenario_template_configure',{id:info.id,parameters:{seed:1}});assert(!rejected.ok&&/unavailable/.test(rejected.error));assert(!Object.hasOwn(rejected,'canonical'))
  }
 }
 assert.equal(ids.length,5)
 const configurations=[
  ['river-valley-classic',{map:'alpine-pass',size:'large',seatCount:4,humanCount:2,seed:0}],
  ['blank-city-canvas',{size:'small',seatCount:12,humanCount:1,layout:'ring',seed:13}],
  ['balanced-two-townships',{size:'medium',seatCount:4,humanCount:2,layout:'grid',resourceStock:'sparse',startWorkers:6,seed:0}],
  ['twelve-boroughs',{size:'large',seatCount:4,humanCount:2,layout:'ring',resourceStock:'standard',startWorkers:0,seed:123}],
  ['four-river-crossings',{size:'colossal',seatCount:12,humanCount:2,resourceStock:'rich',startWorkers:12,seed:0}]
 ]
 let selected
 for(const [id,parameters] of configurations){
  const a=await request('scenario_template_configure',{id,parameters:JSON.stringify(parameters)});assert(a.ok,a.error);assert.equal(a.id,id)
  const doc=canonicalScenario(a.canonical).scenario;assert.equal(doc.template.seed,parameters.seed);assert.equal(doc.seats.length,parameters.seatCount);assert.equal(doc.seats.filter(u=>!u.bot).length,parameters.humanCount)
  const b=await request('scenario_template_configure',{id,parameters});assert(b.ok&&b.hash===a.hash&&b.canonical===a.canonical);assert.deepEqual(a.parameters,b.parameters)
  const direct=await request('scenario_preview',{scenario:a.canonical});assert(direct.ok);assert.equal(direct.hash,a.hash);assert.equal(direct.preview,a.preview);assert.deepEqual(direct.bases,a.bases)
  if(a.fairness&&id!=='blank-city-canvas')assert.equal(a.fairness.warnings.length,0)
  selected=a
 }
 const duplicate=await request('scenario_template_configure',{id:'four-river-crossings',parameters:'{"size":"small","size":"medium"}'})
 assert(!duplicate.ok&&/repeated/.test(duplicate.error)&&!Object.hasOwn(duplicate,'canonical'))
 const invalid=await request('scenario_template_configure',{id:'four-river-crossings',parameters:{seatCount:2,humanCount:3}})
 assert(!invalid.ok&&/cannot exceed/.test(invalid.error)&&!Object.hasOwn(invalid,'preview'))
 const unknown=await request('scenario_template_options',{id:'../private.json'});assert(!unknown.ok)
 const stale=await request('scenario_apply',{scenario:selected.canonical,expectedHash:selected.baseTemplateHash,operations:[{op:'set_metadata',changes:{name:'Stale original'}}]})
 assert(!stale.ok&&stale.stage==='base')
 const unchanged=await request('scenario_template_configure',{id:'four-river-crossings',parameters:configurations.at(-1)[1]});assert(unchanged.ok&&unchanged.hash===selected.hash)
 assert.deepEqual((await request('scenario_templates')).templates,list.templates)
 assert.deepEqual(disk(),initialDisk);assert(!existsSync(join(dir,'scenario-cache')))
 send(solo);const after=await read(p=>p.init);assert.equal(after.seed,before.seed);assert.equal(after.terrain,before.terrain);assert(!after.scenarioHash)
 const blocked=await request('scenario_template_configure',{id:'four-river-crossings',parameters:{}});assert(!blocked.ok&&/Leave/.test(blocked.error));assert(!Object.hasOwn(blocked,'canonical'))
 assert((await request('scenario_template_options',{id:'four-river-crossings'})).ok)
 send({op:'reset'})
 send({op:'scenario_play',scenario:selected.canonical,watch:true,seat:0,requestId:++next})
 const init=await read(p=>p.init);assert(init.watch&&init.scenarioVersion===3&&init.scenarioHash===selected.hash);assert.equal(init.terrain,selected.preview);assert.equal(init.players.length,12)
 const played=await read(p=>p.scenario_result&&p.requestId===next);assert(played.ok)
 send({op:'reset'})
 const imported=await request('scenario_import',{scenario:selected.canonical});assert(imported.ok&&imported.hash===selected.hash)
 assert.deepEqual(readdirSync(join(dir,'scenario-cache')),[selected.hash+'.json'])
 console.log('Pass actual TCP five configurable starts and all seven exact original/default previews, strict invalid/stale/active guards, deterministic independent selections, 12-seat actual Watch play, unchanged ordinary seed and no disk/cache writes until explicit import')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
