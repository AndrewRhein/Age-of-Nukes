// Reproduce the native locator regression on actual local bridge snapshots.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.minimap-camera-fixtures-'))
try{
 const env={...process.env,CIVS:'none',AON_MINIMAP_FIXTURE_DIR:dir,AON_CAMERA_BASELINE:'0'}
 const fixture=spawnSync(process.execPath,['tools/minimap_resource_fixture.mjs',dir],{stdio:'inherit',env,timeout:120000})
 assert.equal(fixture.status,0,'real civilian bridge fixture')
 const locator=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/minimap_camera_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(locator.status,0,'native locator')
 console.log('Pass: local bridge/native camera outline geometry, contrast and local navigation')
}finally{rmSync(dir,{recursive:true,force:true})}
