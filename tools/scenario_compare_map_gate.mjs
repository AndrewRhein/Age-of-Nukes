// Exact actual native comparison-map correctness (no benchmark thresholds).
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
const dir=mkdtempSync(join(tmpdir(),'aon-scenario-compare-map-'))
try{
 const file=join(dir,'compare.json')
 const env={...process.env,CIVS:'none',AON_SCENARIO_COMPARE_MAP_FIXTURE:file,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_SCENARIO_COMPARE_MAP_BENCH
 run(process.execPath,['tools/scenario_compare_map_fixture.mjs',file],env,120000,'actual generated comparison fixture')
 const log=run('godot',['--headless','--audio-driver','Dummy','--script','tools/scenario_compare_map_performance_test.gd'],env,360000,'actual native comparison map correctness')
 assert.match(log,/^Pass: native compare map exact RGB spans, strict ordered bitset, current\/cross-size panel sections and unchanged report parity$/m)
}finally{rmSync(dir,{recursive:true,force:true})}
