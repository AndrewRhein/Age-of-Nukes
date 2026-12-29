// Runs the release checks side by side. tools/desktop.sh lists them, one line
// each, on standard input:
//
//   [seconds] command [| text that must appear] [| no errors] [| real time]
//
// A check passes when its command succeeds, every text (a regular expression)
// appears in its output, and, with "no errors", no line says ERROR:. The seconds
// stop a check that hangs. They count for a check with the machine to itself, so
// sharing the machine allows more. "real time" marks a check that plays against
// the clock: it goes first and the others give way to it. Godot checks wait for
// the art import and each gets a user folder of its own.
//
// A failed check never hides the others: they all run. Then each one that failed
// runs again with the machine to itself, because some are timed closely, and that
// second result counts. Any check that fails there stops the build.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
const out=path.resolve(process.argv[2]),cores=os.availableParallelism(),SHARED=4
const lines=fs.readFileSync(0,'utf8').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))
const check=line=>{
 const [head,...wants]=line.split(' | ').map(s=>s.trim()),[,seconds,command]=head.match(/^(?:(\d+) )?(.*)$/)
 return {name:command.replace(/^godot --headless( --audio-driver Dummy)? (--script|--) |^node /,''),command:command.split(' '),seconds:+seconds||0,
  clean:wants.includes('no errors'),timed:wants.includes('real time'),texts:wants.filter(w=>!['no errors','real time'].includes(w)).map(w=>new RegExp(w,'m')),godot:command.startsWith('godot ')}
}
const checks=lines.map(check)
if(!checks.length)throw Error('No checks listed')
// A test file that nobody listed would never run.
const listed=lines.join('\n')
for(const f of fs.readdirSync('tools'))if(/_test\.(mjs|gd)$/.test(f)&&f!=='model_index_test.mjs'&&!listed.includes('tools/'+f))console.log('Warning: tools/'+f+' is not in the list of checks')
const failed=[],took=[]
function run(c){
 return new Promise(done=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'check-')),began=performance.now()
  const [app,...args]=[...c.timed?[]:['nice','-n','19'],...c.command]
  const child=spawn(app,args,{detached:true,stdio:['ignore','pipe','pipe'],env:{...process.env,...c.godot?{XDG_DATA_HOME:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home}:{}}})
  let text='',late=false
  const stop=c.seconds&&setTimeout(()=>{late=true;try{process.kill(-child.pid,'SIGKILL')}catch{}},c.seconds*SHARED*1000)
  for(const s of [child.stdout,child.stderr])s.on('data',d=>text+=d)
  child.on('error',e=>{failed.push([c,'did not start: '+e.message]);done(false)})
  child.on('close',(code,signal)=>{
   clearTimeout(stop)
   fs.rmSync(home,{recursive:true,force:true})
   const why=late?'still running after '+c.seconds*SHARED+' s':code||signal?'ended with '+(code??signal):c.clean&&text.includes('ERROR:')?'printed an ERROR':c.texts.find(t=>!t.test(text))?'never printed '+c.texts.find(t=>!t.test(text)).source:''
   const seconds=(performance.now()-began)/1000
   took.push([seconds,c.name])
   c.said=text;c.ran=true
   if(why)failed.push([c,why])
   process.stdout.write((why?'FAILED ':'ok     ')+c.name+' ('+seconds.toFixed(1)+' s)'+(why?' '+why:'')+'\n'+text.replace(/^(?=.)/gm,'  ').replace(/\n*$/,'\n'))
   done(!why)
  })
 })
}
const node=checks.filter(c=>!c.godot),godot=checks.filter(c=>c.godot)
// The online matches must catch up after a dropped player as fast as a PC would,
// so they have a core to spare: the other checks get every core only when the
// matches are over. One check to a core, because Godot's are timed as well.
const timed=node.filter(c=>c.timed),queue=node.filter(c=>!c.timed)
const step=(name,command)=>({name,command,seconds:0,texts:[],clean:false,godot:false})
let free=Math.max(1,cores-1),busy=0,finished
const done=new Promise(ok=>finished=ok)
function start(c,after=()=>{}){
 free--;busy++
 run(c).then(after).then(()=>{free++;busy--;fill()})
}
function fill(){
 while(queue.length&&free>0)start(queue.shift())
 if(!busy&&!queue.length)finished()
}
// Art generation and cache cleanup must finish before starting any
// test that creates temporary project directories or runs Godot. Retry
// the prerequisite now, while the machine is alone, rather than marking
// every dependent check failed before the import retry has happened.
const importGate=step('import',['node','tools/import_art.mjs'])
let artReady=await run(importGate)
if(!artReady){
 failed.pop()
 console.log('Again on its own: import')
 artReady=await run({...importGate,timed:true})
}
if(artReady)queue.unshift({...check('godot --headless --export-pack Windows '+path.join(out,'game.pck')),name:'export'},...godot)
else for(const c of godot)failed.push([c,'blocked: the art was not imported'])
fill()
await Promise.all([done,Promise.all(timed.map(run)).then(()=>{if(cores>1)free++;fill()})])
for(const c of checks)if(!c.ran&&!failed.some(([f])=>f===c))failed.push([c,'never ran'])
// Once more, alone. The online check names its cases, so only those play again.
const first=failed.splice(0)
for(const [c,why] of first){
 const cases=(c.said||'').match(/^Online cases that failed: (.*)$/m)?.[1].split(', ')||['']
 if(!c.ran||c.name==='import'&&!artReady){failed.push([c,why]);continue}
 for(const name of cases){
  console.log('Again on its own: '+c.name+(name&&' '+name))
  await run({...c,timed:true,name:c.name+(name&&' '+name),command:[...c.command,...name?[name]:[]]})
 }
}
console.log('Longest: '+took.sort((a,b)=>b[0]-a[0]).slice(0,8).map(([s,n])=>n+' '+s.toFixed(0)+' s').join(', '))
if(failed.length){console.log('\n'+failed.length+' of '+checks.length+' checks failed:\n  '+failed.map(([c,why])=>c.name+': '+why).join('\n  '));process.exit(1)}
console.log('All '+checks.length+' checks passed on '+cores+' processors'+(first.length?'; needed a second run alone: '+first.map(([c])=>c.name).join(', '):''))
