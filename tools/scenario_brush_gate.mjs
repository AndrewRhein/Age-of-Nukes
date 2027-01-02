// Actual generated scenario fixture and native pointer/canvas correctness.
// No benchmark mode or timing threshold in the ordinary release gate.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'aon-scenario-brush-'))
try{
 const file=join(dir,'brush.json')
 const env={...process.env,CIVS:'none',AON_SCENARIO_BRUSH_FIXTURE:file,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_SCENARIO_BRUSH_BENCH
 const fixture=spawnSync(process.execPath,['tools/scenario_brush_fixture.mjs',file],{encoding:'utf8',env,timeout:60000})
 process.stdout.write(fixture.stdout ?? '')
 process.stderr.write(fixture.stderr ?? '')
 assert.equal(fixture.status,0,'actual generated native scenario brush fixture')
 assert.doesNotMatch((fixture.stdout ?? '')+(fixture.stderr ?? ''),/ERROR:/)
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/scenario_brush_performance_test.gd'],{encoding:'utf8',env,timeout:120000})
 process.stdout.write(native.stdout ?? '')
 process.stderr.write(native.stderr ?? '')
 assert.equal(native.status,0,'actual native scenario brush correctness')
 assert.doesNotMatch((native.stdout ?? '')+(native.stderr ?? ''),/ERROR:/)
 assert.match(native.stdout,/^Pass: exact native brush pointer canvas, ordered edit layers, masks, caps and undo\/redo$/m)
}finally{rmSync(dir,{recursive:true,force:true})}
