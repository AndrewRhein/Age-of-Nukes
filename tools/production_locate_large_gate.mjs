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
const dir=mkdtempSync(join(tmpdir(),'aon-production-locate-large-'))
try{
 const fixture=join(dir,'fixture.json')
 const env={...process.env,CIVS:'none',AON_PRODUCTION_LOCATE_FIXTURE:fixture,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_PRODUCTION_LOCATE_BENCH
 run(process.execPath,['tools/production_locate_large_fixture.mjs',fixture],env,120000,'actual generated production_locate_large fixture')
 const log=run('godot',['--headless','--audio-driver','Dummy','--script','tools/production_locate_large_regression.gd'],env,180000,'actual native production_locate_large correctness')
 assert.ok(log.split(/\r?\n/).includes("Pass: actual large civilian World, accepted paid queues, native exact F8/Shift/Ctrl+F8 ordering and same-dictionary corrections"),'exact native pass marker')
}finally{rmSync(dir,{recursive:true,force:true})}
