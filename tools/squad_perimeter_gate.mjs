// UI-only regression against an actual local bridge opening; no orders or
// combat tests. Native draw callbacks, click/box, panel and visibility roles.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(process.cwd(),'.squad-perimeter-fixture-'))
try{
 const file=join(dir,'opening.json')
 const env={...process.env,CIVS:'none',AON_SQUAD_FIXTURE:file,AON_SQUAD_BASELINE:'0'}
 const fixture=spawnSync(process.execPath,['tools/squad_perimeter_fixture.mjs',file],{stdio:'inherit',env,timeout:120000})
 assert.equal(fixture.status,0,'actual local bridge opening')
 const ui=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/squad_perimeter_visual_test.gd'],{stdio:'inherit',env,timeout:120000})
 assert.equal(ui.status,0,'native selection perimeter and role')
 console.log('Pass: actual local bridge native selection-only UI and outline geometry')
}finally{rmSync(dir,{recursive:true,force:true})}
