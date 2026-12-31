import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'road-fog-ui-'))
try{
 for(const part of ['data','config','cache'])mkdirSync(join(dir,part))
 const env={...process.env,CIVS:'none',XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config'),XDG_CACHE_HOME:join(dir,'cache'),AON_ROAD_FOG_FIXTURE:join(dir,'actual.json')}
 assert.equal(spawnSync(process.execPath,['tools/road_fog_uncertainty_test.mjs'],{env,stdio:'inherit',timeout:60000}).status,0,'actual detached road quote uncertainty')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/road_fog_uncertainty_ui_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'native actual road quote caption')
}finally{rmSync(dir,{recursive:true,force:true})}
