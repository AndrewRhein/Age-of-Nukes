// Runs the release checks side by side. tools/desktop.sh lists them, one line
// each, on standard input:
//
//   [seconds] command [| text that must appear] [| no errors]
//
// A check passes when its command succeeds, every text (a regular expression)
// appears in its output, and, with "no errors", no line says ERROR:. The seconds
// stop a check that hangs. They count for a check with the machine to itself, so
// sharing the machine allows more. Godot checks wait for the art import and each
// gets a user folder of its own. A failed check never hides the others: they
// all run, then the build stops.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
const out=path.resolve(process.argv[2]),cores=os.availableParallelism(),SHARED=4
const lines=fs.readFileSync(0,'utf8').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))
const check=line=>{
 const [head,...wants]=line.split(' | ').map(s=>s.trim()),[,seconds,command]=head.match(/^(?:(\d+) )?(.*)$/)
 return {name:command.replace(/^godot --headless( --audio-driver Dummy)? (--script|--) |^node /,''),command:command.split(' '),seconds:+seconds||0,
  clean:wants.includes('no errors'),texts:wants.filter(w=>w!=='no errors').map(w=>new RegExp(w,'m')),godot:command.startsWith('godot ')}
}
const checks=lines.map(check)
if(!checks.length)throw Error('No checks listed')
// A test file that nobody listed would never run.
const listed=lines.join('\n')
for(const f of fs.readdirSync('tools'))if(/_test\.(mjs|gd)$/.test(f)&&f!=='model_index_test.mjs'&&!listed.includes('tools/'+f))console.log('Warning: tools/'+f+' is not in the list of checks')
const failed=[],took=[]
function run(c,{calm=true}={}){
 return new Promise(done=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'check-')),began=performance.now()
  // The online matches keep real time, so everything else gives way to them.
  const [app,...args]=[...calm?['nice','-n','19']:[],...c.command]
  const child=spawn(app,args,{detached:true,stdio:['ignore','pipe','pipe'],env:{...process.env,...c.godot?{XDG_DATA_HOME:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home}:{}}})
  let text='',late=false
  const stop=c.seconds&&setTimeout(()=>{late=true;try{process.kill(-child.pid,'SIGKILL')}catch{}},c.seconds*SHARED*1000)
  for(const s of [child.stdout,child.stderr])s.on('data',d=>text+=d)
  child.on('error',e=>{text+=e;done()})
  child.on('close',(code,signal)=>{
   clearTimeout(stop)
   fs.rmSync(home,{recursive:true,force:true})
   const why=late?'still running after '+c.seconds*SHARED+' s':code||signal?'ended with '+(code??signal):c.clean&&text.includes('ERROR:')?'printed an ERROR':c.texts.find(t=>!t.test(text))?'never printed '+c.texts.find(t=>!t.test(text)).source:''
   const seconds=(performance.now()-began)/1000
   took.push([seconds,c.name])
   if(why)failed.push(c.name+': '+why)
   process.stdout.write((why?'FAILED ':'ok     ')+c.name+' ('+seconds.toFixed(1)+' s)'+(why?' '+why:'')+'\n'+text.replace(/^(?=.)/gm,'  ').replace(/\n*$/,'\n'))
   done(!why)
  })
 })
}
const node=checks.filter(c=>!c.godot),godot=checks.filter(c=>c.godot)
// The online matches keep real time and must catch up after a dropped player as
// fast as a PC would. They run first and beside the rest, with a core to spare:
// the other checks get every core only when the matches are over.
const online=node.filter(c=>c.name.includes('netplay')),queue=node.filter(c=>!online.includes(c))
const step=(name,command)=>run({name,command,seconds:0,texts:[],clean:false,godot:false})
let ready=null
const importing=async()=>{
 if(await step('import',['node','tools/import_art.mjs']))queue.unshift({...check('godot --headless --export-pack Windows '+path.join(out,'game.pck')),name:'export'},...godot)
 else failed.push('Godot checks: nothing to run them on')
}
const worker=async()=>{
 for(;;){
  if(!ready)await(ready=importing())
  else if(queue.length)await run(queue.shift())
  else{
   // The list can still grow while the import runs.
   await ready
   if(!queue.length)return
  }
 }
}
const matches=Promise.all(online.map(c=>run(c,{calm:false})))
await Promise.all([...Array.from({length:Math.max(1,cores-1)},worker),matches.then(worker)])
console.log('Longest: '+took.sort((a,b)=>b[0]-a[0]).slice(0,8).map(([s,n])=>n+' '+s.toFixed(0)+' s').join(', '))
if(failed.length){console.log('\n'+failed.length+' of '+checks.length+' checks failed:\n  '+failed.join('\n  '));process.exit(1)}
console.log('All '+checks.length+' checks passed')
