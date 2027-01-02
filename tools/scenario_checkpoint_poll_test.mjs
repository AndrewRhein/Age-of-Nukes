// Deterministic QA helper controls, no production save implementation.
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,renameSync,openSync,closeSync,rmSync} from 'node:fs'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join,basename} from 'node:path'
import {serialize} from 'node:v8'
import {completedCheckpointReader,waitForCompletedCheckpoints} from './scenario_checkpoint_poll.mjs'

const prior={code:'QA',start:23,seat:0,tick:100,scenarioHash:'a'.repeat(64)}
const client={home:'/fake-qa'}
const meta=tick=>Buffer.from(JSON.stringify({...prior,tick}))
const bin=tick=>serialize({tick,room:{code:prior.code,start:prior.start,scenarioHash:prior.scenarioHash}})
const missing=()=>Object.assign(Error('missing fixture'),{code:'ENOENT'})
// Use real file publication in a separate process, deliberately holding
// the two observable intermediate states rather than hoping to hit a race.
if(process.argv[2]==='publication-child'){
 const home=process.argv[3],binary=join(home,'match.bin'),metadata=join(home,'match.json')
 writeFileSync(binary+'.new',bin(400));renameSync(binary+'.new',binary)
 process.send('newer binary')
 await once(process,'message')
 const fd=openSync(metadata,'w') // the direct writer's truncate window
 process.send('empty metadata')
 await once(process,'message')
 writeFileSync(fd,meta(400));closeSync(fd)
 process.send('complete metadata')
 process.disconnect()
 process.exit(0)
}
function sequence(...steps){
 let cursor=0
 const read=path=>{
  assert(cursor<steps.length,'Unexpected extra checkpoint read')
  const [name,value]=steps[cursor++]
  assert.equal(basename(path),name)
  if(value instanceof Error)throw value
  return value
 }
 return {reader:completedCheckpointReader(client,prior,read),used:()=>assert.equal(cursor,steps.length)}
}
const M='match.json',B='match.bin'
function pending(label,steps,pattern){
 const {reader,used}=sequence(...steps)
 const result=reader(400)
 assert.equal(result.checkpoint,null,label)
 assert.match(result.state,pattern,label)
 used()
}
pending('initial absent',[[M,missing()],[B,missing()]],/initial checkpoint files absent/)
pending('initial binary published',[[M,missing()],[B,bin(400)]],/initial metadata absent; binary tick 400/)
pending('actual truncate empty',[[M,Buffer.alloc(0)],[B,bin(400)]],/metadata empty.*400/)
pending('truncate during read',[[M,meta(100)],[B,bin(400)],[M,Buffer.alloc(0)]],/metadata became empty.*400/)
pending('verified changed metadata',[[M,meta(100)],[B,bin(400)],[M,meta(400)]],/metadata changed 100 -> 400/)
pending('verified newer binary',[[M,meta(100)],[B,bin(400)],[M,meta(100)]],/metadata tick 100; newer binary tick 400/)
pending('stable below target',[[M,meta(100)],[B,bin(100)],[M,meta(100)]],/complete checkpoint tick 100 below 400/)
const ready=sequence([M,meta(400)],[B,bin(400)],[M,meta(400)])
const captured=ready.reader(400)
assert.deepEqual(captured.checkpoint,{meta:{...prior,tick:400},bytes:bin(400)})
ready.used()
assert.throws(()=>sequence([M,Buffer.from('{')]).reader(400),SyntaxError,'Nonempty malformed metadata must fail')
assert.throws(()=>sequence([M,meta(100)],[B,bin(400)],[M,Buffer.from('{')]).reader(400),SyntaxError,'Malformed second metadata must fail')
assert.throws(()=>sequence([M,meta(400)],[B,bin(100)],[M,meta(400)]).reader(400),/predates checkpoint/)
assert.throws(()=>sequence([M,meta(400)],[B,bin(400)],[M,meta(100)]).reader(400),/regressed/)
assert.throws(()=>sequence([M,Buffer.from(JSON.stringify({...prior,scenarioHash:'wrong',tick:400}))]).reader(400),/metadata identity scenarioHash/)
assert.throws(()=>sequence([M,meta(400)],[B,serialize({tick:400,room:{code:'wrong'}})]).reader(400),/Saved World identity code/)
assert.throws(()=>sequence([M,meta(400)],[B,Buffer.from([0])]).reader(400),/deserialize/)
assert.throws(()=>sequence([M,Object.assign(Error('access denied'),{code:'EACCES'})]).reader(400),/access denied/)
assert.throws(()=>sequence([M,meta(400)],[B,missing()]).reader(400),/missing fixture/,'Published meta but missing binary must fail')
const stableThenMissing=sequence([M,meta(100)],[B,bin(100)],[M,meta(100)],[M,missing()])
assert.equal(stableThenMissing.reader(400).checkpoint,null)
assert.throws(()=>stableThenMissing.reader(400),/missing fixture/,'Unexpected disappearance after valid pair must fail')
stableThenMissing.used()

// A persistently incomplete publication never passes. Include the last
// exact pending state in the existing bounded wait failure.
const home=mkdtempSync(join(tmpdir(),'aon-checkpoint-poll-test-'))
try{
 writeFileSync(join(home,M),Buffer.alloc(0))
 writeFileSync(join(home,B),bin(400))
 const wait=async(fn,label)=>{for(let i=0;i<3;i++)assert.equal(fn(),false);throw Error('Timed out: '+label)}
 await assert.rejects(waitForCompletedCheckpoints([{home}],[prior],400,wait,'test checkpoint',20),/Timed out: test checkpoint; last peer 0: metadata empty.*binary tick 400/)
 writeFileSync(join(home,M),Buffer.from('{'))
 await assert.rejects(waitForCompletedCheckpoints([{home}],[prior],400,wait,'test checkpoint',20),SyntaxError)
}finally{rmSync(home,{recursive:true,force:true})}
const concurrent=mkdtempSync(join(tmpdir(),'aon-checkpoint-concurrent-test-'))
let child,exited
try{
 writeFileSync(join(concurrent,M),meta(100));writeFileSync(join(concurrent,B),bin(100))
 const reader=completedCheckpointReader({home:concurrent},prior)
 child=fork(fileURLToPath(import.meta.url),['publication-child',concurrent],{stdio:['ignore','ignore','inherit','ipc']})
 exited=once(child,'exit')
 assert.equal((await once(child,'message'))[0],'newer binary')
 const ahead=reader(400);assert.equal(ahead.checkpoint,null);assert.match(ahead.state,/metadata tick 100; newer binary tick 400/)
 let next=once(child,'message');child.send('continue')
 assert.equal((await next)[0],'empty metadata')
 const empty=reader(400);assert.equal(empty.checkpoint,null);assert.match(empty.state,/metadata empty.*400/)
 next=once(child,'message');child.send('continue')
 assert.equal((await next)[0],'complete metadata')
 const complete=reader(400);assert.deepEqual(complete.checkpoint,{meta:{...prior,tick:400},bytes:bin(400)})
 assert.deepEqual(await exited,[0,null])
}finally{
 if(child&&child.exitCode===null){child.kill();await exited}
 rmSync(concurrent,{recursive:true,force:true})
}
console.log('Pass: QA completed checkpoint poll captures exact pairs; transient publication only, strict persistent/corrupt failure')
