// Actual local civilian fixture and strict native display correctness.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
function run(app,args,env,timeout,label){
 const child=spawnSync(app,args,{encoding:'utf8',env,timeout,maxBuffer:16*1024*1024})
 process.stdout.write(child.stdout ?? '')
 process.stderr.write(child.stderr ?? '')
 assert.equal(child.status,0,label)
 assert.doesNotMatch((child.stdout ?? '')+(child.stderr ?? ''),/ERROR:/)
 return child.stdout ?? ''
}
const dir=mkdtempSync(join(tmpdir(),'aon-workforce-display-'))
try{
 const fixture=join(dir,'fixtures')
 const env={...process.env,CIVS:'none',AON_WORKFORCE_FIXTURE_DIR:fixture,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}
 delete env.AON_WORKFORCE_PROFILE
 run(process.execPath,['tools/control_group_strip_fixture.mjs',fixture],env,120000,'actual generated civilian workforce fixture')
 const log=run('godot',['--headless','--audio-driver','Dummy','--path','.','--script','tools/workforce_display_performance_test.gd'],env,180000,'native workforce display parity')
 const lines=log.split(/\r?\n/)
 for(const size of ['small','medium','colossal'])for(const cold of ['true','false']){
  const rows=lines.filter(line=>line.startsWith(size+' rows=')&&line.includes(' cold='+cold+' modal p50/p95 us '))
  assert.equal(rows.length,1,size+' cold='+cold+' native display receipt')
  const match=rows[0].match(/ rows=(\d+) index=(true|false) /)
  assert.ok(match&&Number(match[1])>0,'nonempty actual snapshot')
  if(size==='colossal')assert.ok(Number(match[1])>=2000&&match[2]==='true','large accepted index')
 }
 assert.equal(lines.filter(line=>line==='failures=0').length,1,'native parity and budget/fallback assertions')
 console.log('Pass: current accepted workforce display parity, cached and cold modal, live references, untouched budget and fallback')
}finally{rmSync(dir,{recursive:true,force:true})}
