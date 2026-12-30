// Run the source-backed native sequential civilian research command test.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'aon-resource-research-'))
try{
 const path=join(dir,'fixture.json')
 const fixture=spawnSync(process.execPath,['tools/resource_research_cards_fixture.mjs',path],{stdio:'inherit',timeout:30000})
 assert.equal(fixture.status,0,'actual World paid civilian research fixture')
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/resource_research_cards_test.gd'],{stdio:'inherit',env:{...process.env,AON_RESOURCE_RESEARCH_FIXTURE:path,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir},timeout:120000})
 assert.equal(native.status,0,'actual native sequential resource research command panel')
 console.log('Pass: source-backed native sequential resource research cards')
}finally{rmSync(dir,{recursive:true,force:true})}
