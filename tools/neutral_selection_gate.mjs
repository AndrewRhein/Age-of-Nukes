// Actual existing bridge rows + native read-only selection. No gameplay orders.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.gaia-selection-'))
try{
 const file=join(dir,'opening.json'),home=join(dir,'profile')
 const env={...process.env,CIVS:'none',AON_NEUTRAL_FIXTURE:file,XDG_DATA_HOME:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home}
 const fixture=spawnSync(process.execPath,['tools/neutral_selection_fixture.mjs',file],{stdio:'inherit',env,timeout:120000})
 assert.equal(fixture.status,0,'actual bridge visible neutral rows')
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/neutral_selection_test.gd'],{stdio:'inherit',env,timeout:240000})
 assert.equal(native.status,0,'actual native Gaia inspection')
 console.log('Pass: actual local bridge and native neutral inspection, visibility and input isolation')
}finally{rmSync(dir,{recursive:true,force:true})}

