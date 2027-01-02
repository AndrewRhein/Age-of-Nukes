// Persistent exact civilian footprint parity against the current engine
// with only the frozen invalid-footprint fast-return removed in a temp copy.
// No timing assertion and no modification of live sources.
import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'aon-site-geometry-'))
try{
 const base=join(dir,'engine'),candidate=resolve('engine')
 cpSync(candidate,base,{recursive:true})
 cpSync(resolve('data'),join(dir,'data'),{recursive:true})
 const sim=join(base,'sim.mjs'),source=readFileSync(sim,'utf8')
 const guard=" // A rejected footprint cannot become legal from an occupancy check.\n // Only skip it for ordinary large game worlds and native row arrays.\n if(!ok&&N>=376&&Object.getPrototypeOf(this)===World.prototype){\n  const army=Object.getOwnPropertyDescriptor(this,'army')?.value\n  if(Array.isArray(army)&&army.length>=128&&Object.getPrototypeOf(army)===Array.prototype&&!Object.hasOwn(army,'some')&&Object.getPrototypeOf(o)===Object.prototype&&Object.hasOwn(types,k)&&Number.isSafeInteger(owner)&&Number.isFinite(half)&&half>0&&Number.isFinite(deep)&&deep>0){\n   const x=Object.getOwnPropertyDescriptor(o,'x')?.value,y=Object.getOwnPropertyDescriptor(o,'y')?.value,size=Object.getOwnPropertyDescriptor(o,'size')?.value\n   if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(size)&&size>0)return false\n  }\n }\n"
 assert.equal(source.split(guard).length,2,'current exact invalid-footprint guard must remain unique')
 writeFileSync(sim,source.replace(guard,''))
 const env={...process.env,CIVS:'none',BASE:base,CAND:candidate,SEATS:'8',MAP:'12',SIZE:'4',SEED:'123',TICKS:'1800',PEACE:'1',CONQUEST:'1',POP:'500',WARM:'600',REPS:'1'}
 function run(script,extra,timeout){
  const child=spawnSync(process.execPath,[script],{encoding:'utf8',env:{...env,...extra},timeout})
  process.stdout.write(child.stdout ?? '')
  process.stderr.write(child.stderr ?? '')
  assert.equal(child.status,0,script)
  assert.doesNotMatch((child.stdout ?? '')+(child.stderr ?? ''),/ERROR:/)
  return (child.stdout ?? '').split('\n').filter(x=>x.startsWith('{')).map(x=>JSON.parse(x))
 }
 const replay=run('tools/site_geometry_replay.mjs',{CONTROLS:'1'},240000)
 assert.ok(replay.some(x=>x.actual>0&&x.actual===x.replayed&&x.edge>=376),'actual ordered site verdicts')
 assert.ok(replay.some(x=>x.alternateControls?.bridgeValid>0&&x.alternateControls?.bridgeInvalid>0&&x.alternateControls?.observerFallback==='exact'),'alternate geometry and observable fallback controls')
 const pair=run('tools/site_geometry_world_test.mjs',{MODE:'pair'},300000)
 assert.ok(pair.some(x=>x.tick===1800&&x.edge>=376&&x.final&&x.saved),'strict actual world and restored bytes')
 const paid=run('tools/site_geometry_world_test.mjs',{MODE:'paid'},300000)
 assert.ok(paid.some(x=>x.blocked==='field'&&x.cost.every(v=>v===0)),'blocked placement not paid')
 assert.ok(paid.some(x=>x.completed?.field&&x.completed?.bridge&&x.sha),'actual paid civilian field and bridge completion')
 console.log('Pass: exact civilian footprint verdicts, paid plans and saved-world parity')
}finally{rmSync(dir,{recursive:true,force:true})}
