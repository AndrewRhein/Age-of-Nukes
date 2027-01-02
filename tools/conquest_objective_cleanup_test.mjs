// Actual fictional Conquest objective lifecycle regression. No scripted
// targeting or altered victory/stock/terrain; use the ordinary legal giveup
// command in a running game and compare the existing game-state cleanup.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const current={World,encode,decode,clone}
const base=process.argv.find(a=>a.startsWith('--baseline-engine='))?.slice('--baseline-engine='.length)
const url=base?pathToFileURL(resolve(base)+'/'):null
const prior=url?{World:(await import(new URL('sim.mjs',url))).World,encode:(await import(new URL('save.mjs',url))).encode,decode:(await import(new URL('save.mjs',url))).decode,clone:(await import(new URL('clone.mjs',url))).clone}:null
const fixtures=[[0,0,3,41],[12,1,4,123]]
const game=(map,size,n,seed,hard)=>({mode:1,conquest:true,watch:true,players:Array.from({length:n},(_,i)=>({name:'Seat '+(i+1),civ:i,color:i,bot:true,team:0})),map,size,seed,peace:false,hard,resources:1,era:0,pop:300,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
function prepare(api,args,hard){
 const w=new api.World(game(...args,hard))
 let bot=null
 while(w.tick<4600&&w.win===-1){w.step();bot=w.players.find(p=>p.mind?.op?.stage==='march');if(bot)break}
 assert(bot,'actual normal game must enter the preparing objective state')
 const target=w.players[bot.mind.op.victim]
 assert(!target.dead&&!target.forfeit&&!bot.dead&&!w.allied(bot.id,target.id))
 assert(w.players.filter(p=>!p.dead).length>=3)
 return {w,seat:bot.id,target:target.id}
}
function finish(api,w,seat,target,limit=4000){
 const resigned=w.tick
 w.command(target,{kind:'giveup',ids:[]})
 assert.equal(w.players[target].forfeit,'resigned','normal legal game command')
 assert(!w.players[target].dead,'do not treat a pending resignation as actual defeat')
 let defeated=null,exit=null,reason=null
 while(w.tick<resigned+limit&&w.win===-1){
  w.step()
  if(w.players[target].dead&&defeated===null)defeated=w.tick
  const op=w.players[seat].mind.op
  if(defeated!==null&&(!op||op.victim!==target||op.stage==='withdraw')){
   exit=w.tick;reason=op?.why??null;break
  }
 }
 assert(defeated!==null&&exit!==null,'existing game-victory machinery and objective cleanup must resolve')
 assert.equal(w.win,-1,'other seats remain, not an artificial match win')
 assert(w.players.filter(p=>!p.dead).length>=2)
 assert(!w.players[seat].dead,'objective owner remains in the game')
 return {resigned,defeated,exit,staleTicks:exit-defeated,reason,remaining:w.players.filter(p=>!p.dead).length}
}
const bytes=(api,w)=>Buffer.from(api.encode(w))
const graph=(api,w)=>deserialize(bytes(api,w))
// Compare complete decoded state, preserving ordered collections, typed
// bytes and shared-reference identity while avoiding generic cyclic graph
// comparison timeouts. No save/replay acceptance checks are omitted.
function equalGraphValues(left,right,label){
 const pending=[[left,right,'world']],seenLeft=new WeakMap(),seenRight=new WeakMap()
 const fail=(path,detail)=>assert.fail(label+' at '+path+': '+detail)
 while(pending.length){
  const [a,b,path]=pending.pop()
  if(Object.is(a,b))continue
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object')fail(path,'different value '+String(a)+' / '+String(b))
  if(Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))fail(path,'different type')
  if(seenLeft.has(a)||seenRight.has(b)){
   if(seenLeft.get(a)!==b||seenRight.get(b)!==a)fail(path,'different shared-reference identity')
   continue
  }
  seenLeft.set(a,b);seenRight.set(b,a)
  if(ArrayBuffer.isView(a)){
   if(a.byteLength!==b.byteLength||!Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength)))fail(path,'different typed-array contents')
   continue
  }
  if(a instanceof ArrayBuffer){
   if(a.byteLength!==b.byteLength||!Buffer.from(a).equals(Buffer.from(b)))fail(path,'different byte contents')
   continue
  }
  if(a instanceof Date){if(a.getTime()!==b.getTime())fail(path,'different date');continue}
  if(a instanceof Map){
   if(a.size!==b.size)fail(path,'different Map size')
   const bi=b.entries();let i=0
   for(const [k,v] of a){const [bk,bv]=bi.next().value;pending.push([k,bk,path+'.mapKey['+i+']'],[v,bv,path+'.mapValue['+i+']']);i++}
   continue
  }
  if(a instanceof Set){
   if(a.size!==b.size)fail(path,'different Set size')
   const bi=b.values();let i=0
   for(const v of a)pending.push([v,bi.next().value,path+'.set['+(i++)+']'])
   continue
  }
  if(Array.isArray(a)&&a.length!==b.length)fail(path,'different array length')
  const ak=Object.keys(a).sort(),bk=Object.keys(b).sort()
  if(ak.length!==bk.length||ak.some((k,i)=>k!==bk[i]))fail(path,'different object keys')
  for(const k of ak)pending.push([a[k],b[k],path+'.'+k])
 }
}
for(const f of fixtures){
 const prep=prepare(current,f,true),before=bytes(current,prep.w)
 const replay=current.decode(Buffer.from(before)),copied=current.decode(bytes(current,current.clone(prep.w)))
 const direct=finish(current,prep.w,prep.seat,prep.target)
 const restored=finish(current,replay,prep.seat,prep.target)
 const cloned=finish(current,copied,prep.seat,prep.target)
 assert.deepEqual(restored,direct,'saved continuation')
 assert.deepEqual(cloned,direct,'saved clone continuation')
 assert(direct.staleTicks<=20&&direct.reason==='done','end on next Hardest decision, with existing cleanup status')
 equalGraphValues(graph(current,replay),graph(current,prep.w),'same saved World graph')
 equalGraphValues(graph(current,copied),graph(current,prep.w),'same cloned/saved World graph')
 if(prior){
  const old=prepare(prior,f,true)
  assert.equal(old.w.tick,direct.resigned,'identical normal opening up to legal resignation')
  const oldResult=finish(prior,old.w,old.seat,old.target)
  assert.equal(oldResult.defeated,direct.defeated,'no defeat-rule change')
  assert(oldResult.staleTicks>=100&&oldResult.staleTicks>direct.staleTicks,'baseline witness of delayed obsolete objective')
  console.log(JSON.stringify({map:f[0],seats:f[2],baseline:oldResult,candidate:direct}))
 }else console.log(JSON.stringify({map:f[0],seats:f[2],candidate:direct}))
}
// Normal control uses the same legal giveup during an actual preparing phase,
// not merely a brief game that never entered the affected branch.
if(prior){
 const f=fixtures[0],a=prepare(current,f,false),b=prepare(prior,f,false)
 assert.equal(a.w.tick,b.w.tick);equalGraphValues(graph(current,a.w),graph(prior,b.w),'non-Hardest opening entire World unchanged')
 const ra=finish(current,a.w,a.seat,a.target),rb=finish(prior,b.w,b.seat,b.target)
 assert.deepEqual(ra,rb,'non-Hardest phase and time unchanged')
 equalGraphValues(graph(current,a.w),graph(prior,b.w),'non-Hardest entire World unchanged')
 console.log(JSON.stringify({normalControl:ra}))
}
console.log('Pass: legal in-game defeat, prompt Hardest obsolete-objective cleanup, deterministic saved clone and replay, unchanged ordinary control when baseline supplied')
