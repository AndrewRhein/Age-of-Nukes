// Actual native overlay correctness. No benchmark mode or timing threshold.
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
const dir=mkdtempSync(join(tmpdir(),'aon-scenario-overlay-'))
try{
 const file=join(dir,'overlay.json')
 const env={...process.env,CIVS:'none',AON_SCENARIO_OVERLAY_FIXTURE:file,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_SCENARIO_OVERLAY_BENCH
 run(process.execPath,['tools/scenario_overlay_fixture.mjs',file],env,60000,'actual generated overlay fixture')
 const log=run('godot',['--headless','--audio-driver','Dummy','--script','tools/scenario_pending_overlay_test.gd'],env,240000,'actual native overlay correctness')
 assert.match(log,/^Pass: native pending overlay call-local layers, exact pixels, paint\/erase\/undo and lazy preference parity$/m)
}finally{rmSync(dir,{recursive:true,force:true})}
