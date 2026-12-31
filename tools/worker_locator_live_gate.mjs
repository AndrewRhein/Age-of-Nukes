import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'worker-locator-ui-'))
try{
 for(const part of ['data','config','cache'])mkdirSync(join(dir,part))
 const env={...process.env,CIVS:'none',XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config'),XDG_CACHE_HOME:join(dir,'cache'),AON_WORKER_LOCATOR_FIXTURE:join(dir,'worker.json'),AON_FIELD_SUPPLY_FIXTURE:join(dir,'field.json')}
 assert.equal(spawnSync(process.execPath,['tools/worker_locator_live_fixture.mjs'],{env,stdio:'inherit',timeout:120000}).status,0,'actual raw TCP worker transitions')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/worker_locator_live_native_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'actual production receive + native locator')
 assert.equal(spawnSync(process.execPath,['tools/field_supply_status_fixture.mjs'],{env,stdio:'inherit',timeout:60000}).status,0,'actual field and disconnected worker')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/worker_locator_field_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'native Ctrl field/route locator')
}finally{rmSync(dir,{recursive:true,force:true})}
