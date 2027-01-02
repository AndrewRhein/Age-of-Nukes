// QA-only observer. No product engine file is edited. Exact existing
// branch results and abstract lifecycle phase markers only. No target,
// location, unit, combat, selection, hidden or extra querying.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
assert.equal(process.version,'v22.17.0')
const engine=resolve(process.env.AON_LIFECYCLE_ENGINE||'')
const output=process.env.AON_LIFECYCLE_OUT
assert(output&&process.env.AON_LIFECYCLE_ENGINE)
const limit=36000, size=1200, sourceBlob='eecb19887fc6f068260e442ea5cc204e097db818'
let world=null,loaded=false,patches=0
const rows=new Map(),receipts=[],known=new WeakMap(),reason=new WeakMap(),pending=new Map()
const ordinal=Array(8).fill(0)
function include(w,id){
 if(w.tick>limit)return false
 if(world===null)world=w
 if(w!==world)return false
 assert(Number.isInteger(id)&&id>=0&&id<8&&Number.isInteger(w.tick)&&w.tick>=0)
 return true
}
function count(w,id,mode,label){
 if(!include(w,id))return
 const window=Math.max(0,Math.ceil(w.tick/size)-1),key=id+':'+window
 let r=rows.get(key)
 if(!r){r={seat:id,from:window*size,to:(window+1)*size,pulse:{},primary:{},secondary:{},sea:{}};rows.set(key,r)}
 assert(Object.hasOwn(r,mode))
 const m=r[mode];m[label]=(m[label]||0)+1
}
function phase(t){
 // Generic existing abstract phase markers only; no other object data.
 const x=t.stage
 return x==='board'||x==='sneak'?'initial':x==='fly'?'advance-1':x==='land'?'advance-2':x==='strike'?'active-marker':x==='home'?'return-marker':'other'
}
function identify(w,id,t,preexisting=false){
 let r=known.get(t)
 if(r)return r
 assert(!preexisting,'Unexpected unobserved lifecycle before ordinary call')
 r={seat:id,id:++ordinal[id],start:w.tick,phases:[{at:w.tick,phase:phase(t)}],end:null,endReason:null}
 known.set(t,r);receipts.push(r);return r
}
function update(w,id,t){
 const r=known.get(t);assert(r&&r.seat===id)
 const ph=phase(t),last=r.phases.at(-1)
 if(last.phase!==ph)r.phases.push({at:w.tick,phase:ph})
 return r
}
const O={
 count,
 primaryGate(w,id,label,value){if(value)count(w,id,'primary',label);return value},
 secondaryGate(w,id,label,value){if(value)count(w,id,'secondary',label);return value},
 seaGate(w,id,label,value){if(!value)count(w,id,'sea',label);return value},
 beforeSecondary(w,id,list){
  if(!include(w,id))return
  assert(!pending.has(id));count(w,id,'secondary','call')
  for(const t of list)identify(w,id,t,true)
  pending.set(id,list.slice())
 },
 afterSecondary(w,id,list){
  if(!include(w,id))return
  const before=pending.get(id);assert(before);pending.delete(id)
  const survivors=new Set(list)
  for(const t of before){
   const r=update(w,id,t)
   if(!survivors.has(t)){
    assert(r.end===null&&t.over===true)
    r.end=w.tick;r.endReason=reason.get(t)||'unknown'
    count(w,id,'secondary','ended')
   }
  }
  for(const t of list)if(!known.has(t)){
   identify(w,id,t);count(w,id,'secondary','accepted-lifecycle')
  }
 },
 end(w,id,t,label){
  if(include(w,id)){assert(!reason.has(t));reason.set(t,label)}
 },
 endCondition(w,id,t,label,value){if(value)this.end(w,id,t,label);return value}
}
globalThis.__aonLifecycleFunnel=O
const wanted=pathToFileURL(join(engine,'warfare.mjs')).href
registerHooks({load(url,context,nextLoad){
 const r=nextLoad(url,context)
 if(url!==wanted)return r
 assert(!loaded);loaded=true
 const bytes=Buffer.from(r.source),blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
 assert.equal(blob,sourceBlob,'Exact frozen source')
 let s=bytes.toString('utf8')
 function sub(old,replacement,expected=1){
  assert.equal(s.split(old).length-1,expected,'Observer patch anchor count')
  s=s.split(old).join(replacement);patches+=expected
 }
 // The same original booleans are evaluated once, same short-circuit
 // order. Only the first actual returned gate is counted.
 sub('if(m.op||w.islands||(!urgent&&w.tick<p.next-(idle?900:0)))return',
     'if(__F.primaryGate(w,p.id,"active-gate",m.op)||__F.primaryGate(w,p.id,"mode-unavailable",w.islands)||__F.primaryGate(w,p.id,"not-due",(!urgent&&w.tick<p.next-(idle?900:0))))return\n __F.count(w,p.id,"primary","first-gate-clear")')
 sub('if(!due||m.missions.length>=(m.keen?2:1)+(w.islands?1:0)||m.threats.length>4||w.islands&&!s.own.some(u=>u.k===\'lift\'))return',
     'if(__F.secondaryGate(w,p.id,"not-due",!due)||__F.secondaryGate(w,p.id,"capacity-gate",m.missions.length>=(m.keen?2:1)+(w.islands?1:0))||__F.secondaryGate(w,p.id,"ordinary-pressure-gate",m.threats.length>4)||__F.secondaryGate(w,p.id,"ordinary-readiness-gate",w.islands&&!s.own.some(u=>u.k===\'lift\')))return\n __F.count(w,p.id,"secondary","plan-called")')
 sub('const ok=plan(w,p,m,s,troops)','const ok=plan(w,p,m,s,troops)\n __F.count(w,p.id,"secondary",ok?"plan-returned-success":"plan-no-start")')
 sub('const start=w.tick>=p.next&&loaded.length&&screen&&(loaded.length>=want||w.tick-m.loadedAt>700)',
     'const start=__F.seaGate(w,p.id,"not-due",w.tick>=p.next)&&__F.seaGate(w,p.id,"ordinary-readiness-gate",loaded.length)&&__F.seaGate(w,p.id,"ordinary-readiness-gate",screen)&&__F.seaGate(w,p.id,"ordinary-readiness-gate",(loaded.length>=want||w.tick-m.loadedAt>700))')
 sub('if(start){\n  event(w,m,','if(start){\n  __F.count(w,p.id,"sea","dispatch-marker")\n  event(w,m,')
 // Existing end writes retain their original condition and effect.
 // Return-marker/timeout OR is still evaluated once, same order.
 sub('if(!t.ids.length){t.over=true;continue}','if(!t.ids.length){__F.end(w,p.id,t,"empty-lifecycle");t.over=true;continue}')
 sub('if(gap(at,m.stage)<18||age>1500)t.over=true',
     'if(__F.endCondition(w,p.id,t,"return-marker",gap(at,m.stage)<18)||__F.endCondition(w,p.id,t,"return-timeout",age>1500))t.over=true')
 sub('if(t.again)t.over=true;','if(t.again){__F.end(w,p.id,t,"return-retry-end");t.over=true;}')
 sub('if(!lift||lift.hp<=0){t.over=true;return}','if(!lift||lift.hp<=0){__F.end(w,p.id,t,"phase-abort");t.over=true;return}',2)
 sub('     t.over=true;return','     __F.end(w,p.id,t,"public-invalidated");t.over=true;return')
 sub("if(aboard<4){w.command(p.id,{kind:'up',ids:[lift.id],what:'unload'});t.over=true;return}",
     "if(aboard<4){w.command(p.id,{kind:'up',ids:[lift.id],what:'unload'});__F.end(w,p.id,t,'preparation-abort');t.over=true;return}")
 sub('if(!team.length){t.over=true;return}','if(!team.length){__F.end(w,p.id,t,"transition-empty");t.over=true;return}')
 sub('export function runWar(w,p,m,s){\n if(!m.stage)return',
     'export function runWar(w,p,m,s){\n __F.count(w,p.id,"pulse","called")\n if(!m.stage){__F.count(w,p.id,"pulse","no-stage");return}')
 sub('if(w.islands)seaborne(w,p,m,s,troops)\n if(m.op)campaign(w,p,m,s,troops)\n else if(!busy)launch(w,p,m,s,troops)\n missions(w,p,m,s,troops)',
     'if(w.islands){__F.count(w,p.id,"sea","called");seaborne(w,p,m,s,troops)}\n if(m.op){__F.count(w,p.id,"primary","active");campaign(w,p,m,s,troops)}\n else if(!busy){__F.count(w,p.id,"primary","called");launch(w,p,m,s,troops)}\n else __F.count(w,p.id,"primary","outer-gate-blocked")\n __F.beforeSecondary(w,p.id,m.missions)\n missions(w,p,m,s,troops)\n __F.afterSecondary(w,p.id,m.missions)')
 // All observation lives outside persisted World; exact imported function
 // definitions otherwise unchanged. Hook is only for this frozen module.
 return {...r,source:'const __F=globalThis.__aonLifecycleFunnel;\n'+s}
}})
process.once('beforeExit',()=>{
 assert(loaded&&world&&pending.size===0&&patches===15,'Incomplete exact observation')
 const data={version:1,limit,window:size,sourceBlob,patches,rows:[...rows.values()].sort((a,b)=>a.seat-b.seat||a.from-b.from),receipts}
 fs.writeFileSync(output,JSON.stringify(data))
})
