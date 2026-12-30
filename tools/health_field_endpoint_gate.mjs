// Real local bridge fixture, native draw callback and selected mark slots.
// Optional isolated shader-pixel test: AON_HEALTH_EGL=1 (Linux/Mesa GLES).
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.health-field-fixtures-'))
try{
 const env={...process.env,CIVS:'none',AON_MINIMAP_FIXTURE_DIR:dir,AON_HEALTH_BASELINE:'0'}
 const fixture=spawnSync(process.execPath,['tools/minimap_resource_fixture.mjs',dir],{stdio:'inherit',env,timeout:120000})
 assert.equal(fixture.status,0,'actual generated civilian bridge fixture')
 for(const path of ['tools/health_field_endpoint_test.gd','tools/health_display_test.gd','tools/crowd_slots_test.gd']){
  const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script',path],{stdio:'inherit',env,timeout:120000})
  assert.equal(native.status,0,path)
 }
 if(process.env.AON_HEALTH_EGL==='1'){
  const pixels=spawnSync('python3',['tools/health_field_fragment_qa.py'],{stdio:'inherit',env,timeout:120000})
  assert.equal(pixels.status,0,'actual isolated EGL shader fragment pixels')
 }
 console.log('Pass: native field health endpoints, exact HP payloads, local settings, selected-only visibility and groups')
}finally{rmSync(dir,{recursive:true,force:true})}
