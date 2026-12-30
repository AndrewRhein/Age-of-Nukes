// Actual paired open/fog bridge maps and dense 12-seat civilian snapshot.
// Native texture readback, source-area quality samples, marker geometry,
// reveal/reset/replay cache lifecycle. No gameplay/weapon behavior tests.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.minimap-prefilter-fixtures-'))
try{
 const pair=join(dir,'paired'),dense=join(dir,'dense')
 const env={...process.env,CIVS:'none',AON_MINIMAP_PAIRED_DIR:pair,AON_MINIMAP_DENSE_FILE:join(dense,'colossal.json')}
 for(const [script,destination] of [['tools/minimap_prefilter_fixture.mjs',pair],['tools/minimap_resource_fixture.mjs',dense]]){
  const result=spawnSync(process.execPath,[script,destination],{stdio:'inherit',env,timeout:180000})
  assert.equal(result.status,0,script)
 }
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/minimap_prefilter_test.gd'],{stdio:'inherit',env,timeout:180000})
 assert.equal(native.status,0,'actual native six-edge prefilter and legacy fog parity')
 console.log('Pass: actual native fully-revealed prefilter and exact fog fallback')
}finally{rmSync(dir,{recursive:true,force:true})}
