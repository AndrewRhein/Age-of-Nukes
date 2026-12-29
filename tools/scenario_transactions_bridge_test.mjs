// Actual local desktop TCP bridge, not a mocked validator. No relay calls.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,existsSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {canonicalScenario,FORMAT} from '../engine/scenario_data.mjs'
const dir=mkdtempSync(join(tmpdir(),'aon-authoring-'))
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'scenario-transaction',dir],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data)=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 const scenario={format:FORMAT,version:4,name:'Workshop',description:'',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null,berths:[]}
 const base=canonicalScenario(scenario),expectedHash=base.hash,raw=base.canonical,requestApply=(operations,extra={})=>request('scenario_apply',{scenario:raw,expectedHash,operations,...extra})
 await read(p=>p.token==='scenario-transaction')
 const before=await request('scenario_preview',{scenario:raw});assert(before.ok)
 const disk=()=>Object.fromEntries(readdirSync(dir).map(name=>[name,readFileSync(join(dir,name),'utf8')]))
 const initialDisk=disk()
 const invalid=await requestApply([{op:'set_metadata',changes:{name:'Do not keep'}},{op:'add_sites',rows:[[0,'home',40,40,0]]}])
 assert(!invalid.ok&&invalid.stage==='world'&&/legal footprint/.test(invalid.error));assert.equal(invalid.operationIndex,null);assert.equal(invalid.baseHash,expectedHash);assert(!Object.hasOwn(invalid,'canonical'))
 const duplicate=await requestApply('[{"op":"set_metadata","changes":{"name":"A","name":"B"}}]')
 assert(!duplicate.ok&&duplicate.stage==='operations'&&/repeated/.test(duplicate.error));assert.equal(duplicate.operationIndex,null)
 const stale=await requestApply([{op:'set_metadata',changes:{name:'Stale'}}],{expectedHash:'0'.repeat(64)})
 assert(!stale.ok&&stale.stage==='base')
 const bad=await requestApply([{op:'set_metadata',changes:{name:'Do not keep'}},{op:'put_resource',row:[0,0,'food',50]}])
 assert(!bad.ok&&bad.stage==='operation'&&bad.operationIndex===1)
 const conflict=await requestApply([{op:'set_seat',seat:0,changes:{color:1}}]);assert(!conflict.ok&&conflict.stage==='final'&&conflict.operationIndex===null)
 assert(!existsSync(join(dir,'scenario-cache')));assert.deepEqual(disk(),initialDisk)
 const operations=[{op:'set_metadata',changes:{name:'Ready workshop',tags:['city','workshop']}},{op:'paint',x:70,y:70,width:12,height:8,brush:'water'},{op:'put_resource',row:[48,48,'food',180]},{op:'add_sites',rows:[[0,'home',34,36,0],[1,'home',134,136,0]]},{op:'add_units',rows:[[0,'worker',42,45,null],[1,'worker',142,145,null]]}]
 const edit=await requestApply(JSON.stringify(operations));assert(edit.ok,edit.error);assert.equal(edit.action,'apply');assert.equal(edit.baseHash,expectedHash);assert.equal(edit.operationCount,operations.length);assert.equal(edit.authoredSites.length,2);assert.equal(edit.authoredUnits.length,2)
 const direct=await request('scenario_preview',{scenario:edit.canonical});assert(direct.ok);assert.equal(direct.hash,edit.hash);assert.equal(direct.preview,edit.preview);assert.deepEqual(direct.authoredUnits,edit.authoredUnits);assert.deepEqual(direct.authoredSites,edit.authoredSites)
 const noPreview=await requestApply(operations,{preview:false});assert(noPreview.ok&&noPreview.hash===edit.hash);assert(!Object.hasOwn(noPreview,'preview'))
 const badFlag=await requestApply(operations,{preview:'yes'});assert(!badFlag.ok&&badFlag.stage==='operations')
 const after=await request('scenario_preview',{scenario:raw});assert.equal(after.hash,before.hash);assert.equal(after.preview,before.preview);assert.deepEqual(after.authoredSites,before.authoredSites)
 assert.deepEqual(disk(),initialDisk,'successful preview also must not persist')
 const imported=await request('scenario_import',{scenario:edit.canonical});assert(imported.ok&&imported.hash===edit.hash);assert.deepEqual(readdirSync(join(dir,'scenario-cache')),[edit.hash+'.json'])
 send({op:'scenario_play',scenario:edit.canonical,watch:true,seat:0,requestId:99})
 const init=await read(p=>p.init);assert(init.watch&&init.scenarioHash===edit.hash&&init.terrain===edit.preview)
 const result=await read(p=>p.scenario_result&&p.requestId===99);assert(result.ok)
 const active=await requestApply(operations);assert(!active.ok&&active.stage==='world'&&/Leave/.test(active.error));assert(!Object.hasOwn(active,'canonical'))
 send({op:'reset'});const reset=await requestApply(operations);assert(reset.ok&&reset.hash===edit.hash)
 console.log('Pass actual TCP transaction final World rollback, authoritative preview parity, stale/indexed/duplicate/cross-operation rejection, no cache until explicit import, Watch play and active-match refusal')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close();rmSync(dir,{recursive:true,force:true})}
