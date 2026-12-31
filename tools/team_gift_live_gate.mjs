import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'team-gift-ui-'))
try{
 for(const part of ['data','config','cache'])mkdirSync(join(dir,part))
 const env={...process.env,CIVS:'none',XDG_DATA_HOME:join(dir,'data'),XDG_CONFIG_HOME:join(dir,'config'),XDG_CACHE_HOME:join(dir,'cache'),AON_TEAM_GIFT_FIXTURE:join(dir,'actual.json')}
 assert.equal(spawnSync(process.execPath,['tools/team_gift_live_fixture.mjs'],{env,stdio:'inherit',timeout:120000}).status,0,'actual independent team peers paid gifts')
 assert.equal(spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/team_gift_live_native_test.gd'],{env,stdio:'inherit',timeout:60000}).status,0,'actual native F3 gift status/live eligibility')
}finally{rmSync(dir,{recursive:true,force:true})}
