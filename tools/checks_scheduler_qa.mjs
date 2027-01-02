// Test the actual scheduler with bounded synthetic commands, no game or assets.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,delimiter,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const runner=fileURLToPath(new URL('./checks.mjs',import.meta.url))
for(const cores of [1,2,4,8])for(const mode of ['mixed','empty-timed','timed-only','retry','strict-fail','import-fail']){
 const home=mkdtempSync(join(tmpdir(),'aon-check-slots-'))
 try{
  mkdirSync(join(home,'tools'));mkdirSync(join(home,'out'));mkdirSync(join(home,'bin'))
  writeFileSync(join(home,'override.mjs'),`import os from 'node:os';os.availableParallelism=()=>${cores}\n`)
  writeFileSync(join(home,'tools/import_art.mjs'),mode==='import-fail'?'process.exit(1)':'import {writeFileSync} from "node:fs";writeFileSync("imported","ok")')
  writeFileSync(join(home,'tools/fixture.mjs'),`import fs from 'node:fs';import assert from 'node:assert/strict'
assert(fs.existsSync('imported'));const name=process.argv[2]
await new Promise(r=>setTimeout(r,15))
if(name==='once'&&!fs.existsSync('once')){fs.writeFileSync('once','1');process.exit(1)}
if(name==='bad'){console.log('ERROR: synthetic strict failure');process.exit(0)}
console.log('PASS '+name)`)
  writeFileSync(join(home,'bin/godot'),'#!/bin/sh\nexec "'+process.execPath+'" tools/fixture.mjs godot\n',{mode:0o755})
  const timed=mode==='empty-timed'?[]:['t0','t1','t2']
  const regular=mode==='timed-only'?[]:['r0','r1','r2','r3']
  if(mode==='retry')regular.push('once')
  if(mode==='strict-fail')regular.push('bad')
  const lines=[...timed.map(n=>'5 node tools/fixture.mjs '+n+' | ^PASS '+n+' | real time'),...regular.map(n=>'5 node tools/fixture.mjs '+n+' | ^PASS '+n+' | no errors')]
  if(mode==='strict-fail')lines[lines.length-1]='5 node tools/fixture.mjs bad | no errors'
  if(mode==='import-fail'||mode==='mixed')lines.push('5 godot --headless --script fake.gd | ^PASS godot')
  const env={...process.env,PATH:[join(home,'bin'),dirname(process.execPath),process.env.PATH].join(delimiter)}
  const result=spawnSync(process.execPath,['--import',join(home,'override.mjs'),runner,join(home,'out')],{cwd:home,env,input:lines.join('\n'),encoding:'utf8',timeout:20000})
  assert(!result.error,result.error?.message)
  const output=result.stdout+'\n'+result.stderr
  assert.equal(result.status,['strict-fail','import-fail'].includes(mode)?1:0,output)
  const events=output.split('\n').filter(s=>s.startsWith('CHECK_SLOTS ')).map(s=>JSON.parse(s.slice(12)))
  const starts=events.filter(e=>e.event==='start')
  const ends=events.filter(e=>e.event==='end')
  assert.deepEqual(starts.map(e=>e.name).sort(),ends.map(e=>e.name).sort(),output)
  const expected=[...timed,...regular].map(n=>'tools/fixture.mjs '+n)
  if(mode!=='import-fail'){expected.push('export');if(mode==='mixed')expected.push('fake.gd')}
  assert.deepEqual(starts.map(e=>e.name).sort(),expected.sort(),output)
  assert(events.every(e=>e.activeTimed<=1&&e.weighted<=cores&&e.activeRegular>=0),output)
  assert.deepEqual(starts.filter(e=>e.lane==='timed').map(e=>e.name),timed.map(n=>'tools/fixture.mjs '+n),output)
  if(timed.length){const last=ends.filter(e=>e.lane==='timed').at(-1).at;assert(events.filter(e=>e.at<last).every(e=>e.activeRegular<=Math.max(0,cores-Math.min(2,cores))),output)}
  if(mode==='retry')assert(output.includes('Again on its own: tools/fixture.mjs once')&&output.includes('All '+lines.length+' checks passed'),output)
  if(mode==='strict-fail')assert(output.includes('Again on its own: tools/fixture.mjs bad')&&output.includes('printed an ERROR'),output)
  if(mode==='import-fail')assert(output.includes('Again on its own: import')&&output.includes('blocked: the art was not imported'),output)
  console.log('PASS',cores,mode,starts.length,'first-pass commands, max weighted',Math.max(0,...events.map(e=>e.weighted)))
 }finally{rmSync(home,{recursive:true,force:true})}
}
console.log('Pass: bounded exact scheduler coverage, import/strict failure and unchanged isolated retry')
