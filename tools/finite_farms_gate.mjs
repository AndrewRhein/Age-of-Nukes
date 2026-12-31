import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'finite-farm-ui-'))
try{
 for(const part of ['data','config','cache'])mkdirSync(join(dir,part))
 const env={...process.env,CIVS:'none',XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config'),XDG_CACHE_HOME:join(dir,'cache'),AON_FINITE_FARM_NATIVE_FIXTURE:join(dir,'actual.json')}
 assert.equal(spawnSync(process.execPath,['tools/finite_farms_bridge_test.mjs'],{env,stdio:'inherit',timeout:180000}).status,0,'actual TCP finite field trial')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/finite_farms_ui_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'native finite field text gate')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/finite_field_command_tooltip_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'native finite field command tooltip gate')
}finally{rmSync(dir,{recursive:true,force:true})}
