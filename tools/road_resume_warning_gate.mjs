import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'road-resume-ui-'))
try{
 for(const part of ['data','config','cache'])mkdirSync(join(dir,part))
 const env={...process.env,CIVS:'none',XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config'),XDG_CACHE_HOME:join(dir,'cache'),AON_ROAD_RESUME_FIXTURE:join(dir,'actual.json')}
 assert.equal(spawnSync(process.execPath,['tools/road_resume_warning_test.mjs'],{env,stdio:'inherit',timeout:60000}).status,0,'actual paid road abandonment and replacement recovery')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/road_resume_warning_ui_test.gd'],{env,stdio:'inherit',timeout:90000}).status,0,'native actual TCP road/resume warning')
}finally{rmSync(dir,{recursive:true,force:true})}
