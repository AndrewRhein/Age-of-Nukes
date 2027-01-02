// Generated actual fixture and strict native correctness, not timing thresholds.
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
const dir=mkdtempSync(join(tmpdir(),'aon-terrain-relief-entry-'))
try{
 const fixture=join(dir,'fixture.json')
 const env={...process.env,CIVS:'none',AON_RELIEF_ENTRY_FIXTURE:fixture,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_RELIEF_ENTRY_BENCH
 run(process.execPath,['tools/terrain_relief_entry_fixture.mjs',fixture],env,120000,'actual generated terrain relief entry fixture')
 const log=run('godot',['--headless','--audio-driver','Dummy','--script','tools/terrain_relief_entry_performance_test.gd'],env,240000,'actual native terrain relief entry correctness')
 assert.ok(log.split(/\r?\n/).includes("Pass: exact relief bytes and real native generic battlefield entry terrain/material/mesh/minimap/forest across ordinary land/water/geographic maps, valid and malformed appearance"),'exact native pass marker')
}finally{rmSync(dir,{recursive:true,force:true})}
