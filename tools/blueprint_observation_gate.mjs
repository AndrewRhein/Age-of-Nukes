// Actual local TCP observer receipts followed by the native view of the same fixture.
// All fixture and Godot profile paths are private to one invocation.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,spawnSync} from 'node:child_process'
const tcp='tools/blueprint_observation_tcp_test.mjs',native='tools/blueprint_native_test.gd'
assert.deepEqual(process.argv.slice(2),[tcp,native],'explicit registered test entry points')
const home=mkdtempSync(join(tmpdir(),'aon-blueprint-observation-'))
const fixture=join(home,'blueprint.json')
const env={...process.env,AON_BLUEPRINT_FIXTURE:fixture,AON_QA_NODE:process.execPath,XDG_DATA_HOME:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home}
let active
function stop(child){
 if(!child?.pid)return
 try{
  if(process.platform==='win32'){
   const killed=spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{timeout:5000,stdio:'ignore',windowsHide:true})
   if(killed.status!==0)child.kill('SIGKILL')
  }
  else process.kill(-child.pid,'SIGKILL')
 }catch{}
}
function terminate(signal){
 stop(active)
 rmSync(home,{recursive:true,force:true,maxRetries:3,retryDelay:100})
 process.exit(signal==='SIGINT'?130:143)
}
const onInt=()=>terminate('SIGINT'),onTerm=()=>terminate('SIGTERM')
process.once('SIGINT',onInt);process.once('SIGTERM',onTerm)
async function run(app,args,timeout,label){
 let stdout='',stderr='',size=0,failed=''
 const child=spawn(app,args,{env,stdio:['ignore','pipe','pipe'],detached:process.platform!=='win32'})
 active=child
 const timer=setTimeout(()=>{failed=label+' timed out';stop(child)},timeout)
 const capture=(stream,sink,append)=>stream.on('data',bytes=>{
  size+=bytes.length
  if(size>16*1024*1024){failed=label+' exceeded output limit';stop(child);return}
  append(bytes.toString());sink.write(bytes)
 })
 capture(child.stdout,process.stdout,s=>stdout+=s);capture(child.stderr,process.stderr,s=>stderr+=s)
 let result
 try{
  result=await new Promise((resolve,reject)=>{
   child.once('error',reject)
   child.once('close',(code,signal)=>resolve({code,signal}))
  })
 }finally{clearTimeout(timer);active=undefined}
 assert.equal(failed,'')
 assert.deepEqual(result,{code:0,signal:null},label)
 assert.doesNotMatch(stdout+stderr,/ERROR:|WARNING:/,label+' native error/warning')
 return stdout
}
try{
 const log=await run(process.execPath,[tcp],160000,'actual five-seat local TCP observer')
 const lines=log.split(/\r?\n/)
 const rows=lines.filter(line=>line.startsWith('{"seat":')).map(line=>JSON.parse(line))
 assert.deepEqual(rows.map(({seat,watch,reveal})=>[seat,watch,reveal]),[[0,false,2],[1,false,2],[2,false,2],[2,true,2],[2,false,0]],'all ordered TCP receipts')
 for(const row of rows){
  assert.ok(Number.isInteger(row.tick)&&row.tick>=4&&row.tick<25,'zero-work observation window')
  assert.ok(Array.isArray(row.later)&&row.later.length===2&&Number.isInteger(row.later[0])&&row.later[0]>0&&row.later[1]>0&&row.later[1]<480,'positive-work receipt')
  if(row.seat===2&&!row.watch)assert.equal(row.early,null,'ordinary rival has no zero-work row')
  else assert.deepEqual(row.early,[row.later[0],480],'owner/ally/observer retain begun reservation')
 }
 assert.equal(lines.filter(line=>/^Actual fog loss and center rescout after remove \d+ \d+$/.test(line)).length,1,'actual fog/rescout marker')
 const f=JSON.parse(readFileSync(fixture,'utf8'))
 assert.equal(f.id,rows.at(-1).later[0],'native fixture is final actual TCP observation')
 for(const key of ['init','zero','positive','hidden','removed'])assert.ok(f[key]&&typeof f[key]==='object','actual native fixture '+key)
 const nativeLog=await run('godot',['--headless','--audio-driver','Dummy','--path','.','--script',native],90000,'native actual TCP blueprint view')
 const marker='Pass: actual TCP zero/positive/fog/rescout native registry, selection and marker source, legitimate ghost retained then removed'
 assert.equal(nativeLog.split(/\r?\n/).filter(line=>line===marker).length,1,'native exact receipt')
 console.log('Pass: all five actual TCP blueprint receipts and strict native visibility of the same fixture')
}finally{
 stop(active)
 process.removeListener('SIGINT',onInt);process.removeListener('SIGTERM',onTerm)
 rmSync(home,{recursive:true,force:true,maxRetries:3,retryDelay:100})
}
