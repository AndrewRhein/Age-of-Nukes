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
const dir=mkdtempSync(join(tmpdir(),'aon-control-group-strip-'))
try{
 const fixture=join(dir,'fixtures')
 const env={...process.env,CIVS:'none',AON_CONTROL_GROUP_FIXTURE_DIR:fixture,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_CONTROL_GROUP_BENCH
 run(process.execPath,['tools/control_group_strip_fixture.mjs',fixture],env,120000,'actual generated group strip fixture')
 const log=run('godot',['--headless','--audio-driver','Dummy','--script','tools/control_group_strip_performance_test.gd'],env,180000,'actual native group strip correctness')
 assert.ok(log.split(/\r?\n/).includes("Pass: actual native civilian control-group full panel exact legacy draw, master/subgroup gate and fallback, live mutations, anchored groups, local-only unchanged input"),'exact native pass marker')
}finally{rmSync(dir,{recursive:true,force:true})}
