import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
// End-to-end runner fixture: the first import genuinely fails, and the
// dependency must be retried before export or any Godot test can start.
const root=fs.mkdtempSync(path.join(os.tmpdir(),'aon-release-checks-'))
const runner=fileURLToPath(new URL('./checks.mjs',import.meta.url))
try{
 fs.mkdirSync(path.join(root,'tools'));fs.mkdirSync(path.join(root,'bin'));fs.mkdirSync(path.join(root,'out'))
 fs.writeFileSync(path.join(root,'tools','import_art.mjs'),"import fs from 'node:fs';if(!fs.existsSync('attempt')){fs.writeFileSync('attempt','1');process.exit(1)}fs.writeFileSync('imported','yes')")
 fs.writeFileSync(path.join(root,'bin','godot'),"#!/bin/sh\nset -eu\ntest -f imported\nprintf '%s\\n' \"$*\" >> godot-invocations\nif [ \"$2\" = --export-pack ]; then touch \"$4\"; fi\necho 'Pass: fixture'\n",{mode:0o755})
 const r=spawnSync(process.execPath,[runner,path.join(root,'out')],{cwd:root,env:{...process.env,PATH:path.join(root,'bin')+path.delimiter+process.env.PATH},input:'godot --headless --script first.gd | ^Pass:\ngodot --headless --script second.gd | ^Pass:\n',encoding:'utf8',timeout:30000})
 assert.equal(r.status,0,r.stdout+'\n'+r.stderr)
 assert.match(r.stdout,/FAILED import/)
 assert.match(r.stdout,/Again on its own: import/)
 assert.match(r.stdout,/ok     export/)
 assert(fs.existsSync(path.join(root,'out','game.pck')))
 const commands=fs.readFileSync(path.join(root,'godot-invocations'),'utf8')
 assert.match(commands,/first\.gd/);assert.match(commands,/second\.gd/)
 // A genuinely broken importer must still stop the release, not hide
 // the failure or run/claim any dependent checks.
 fs.rmSync(path.join(root,'imported'));fs.rmSync(path.join(root,'godot-invocations'))
 fs.writeFileSync(path.join(root,'tools','import_art.mjs'),'process.exit(1)')
 const bad=spawnSync(process.execPath,[runner,path.join(root,'out')],{cwd:root,env:{...process.env,PATH:path.join(root,'bin')+path.delimiter+process.env.PATH},input:'godot --headless --script first.gd | ^Pass:\n',encoding:'utf8',timeout:30000})
 assert.equal(bad.status,1,bad.stdout+'\n'+bad.stderr)
 assert.match(bad.stdout,/blocked: the art was not imported/)
 assert(!fs.existsSync(path.join(root,'godot-invocations')))
 console.log('Pass: import failure retried before export and dependent checks both actually ran; permanent failure blocked export')
}finally{fs.rmSync(root,{recursive:true,force:true})}
