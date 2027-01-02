// Actual native relocation context and local-authority export. No benchmark mode.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
function run(app,args,env,timeout,label){
 const child=spawnSync(app,args,{encoding:'utf8',env,timeout})
 process.stdout.write(child.stdout ?? '')
 process.stderr.write(child.stderr ?? '')
 assert.equal(child.status,0,label)
 assert.doesNotMatch((child.stdout ?? '')+(child.stderr ?? ''),/ERROR:/)
 return child.stdout ?? ''
}
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const dir=mkdtempSync(join(tmpdir(),'aon-scenario-relocation-'))
try{
 const file=join(dir,'relocation.json'),out=join(dir,'export.json')
 const env={...process.env,CIVS:'none',AON_SCENARIO_RELOCATION_FIXTURE:file,AON_QA_EXPORT:out,AON_QA_NODE:process.execPath,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_SCENARIO_RELOCATION_BENCH
 run(process.execPath,['tools/scenario_relocation_context_fixture.mjs',file],env,60000,'actual generated relocation fixture')
 const context=run('godot',['--headless','--audio-driver','Dummy','--script','tools/scenario_relocation_context_test.gd'],env,120000,'actual native relocation context')
 assert.match(context,/^Pass: native relocation context exact accepted selection, controls, stale authority and civilian command packet parity$/m)
 const tcp=run('godot',['--headless','--audio-driver','Dummy','--script','tools/scenario_relocation_context_tcp_qa.gd'],env,180000,'actual native relocation local TCP authority')
 const result=tcp.match(/^PASS actual native civilian selection\/face\/move local TCP authority, exact undo\/redo and export ([a-f0-9]{64})$/m)
 assert.ok(result,'actual TCP export marker')
 assert.equal(createHash('sha256').update(readFileSync(out)).digest('hex'),result[1],'actual exported canonical document')
 console.log('Pass: native relocation context and actual local TCP authority/export parity')
}finally{rmSync(dir,{recursive:true,force:true})}
