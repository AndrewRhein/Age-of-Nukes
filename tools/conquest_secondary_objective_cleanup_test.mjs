// Fictional Conquest game-task lifecycle. No altered game world, legal
// resignation and actual public game defeat, then existing return cleanup.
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
const fixtures=[[1,3,41],[13,4,123]]
const game=(map,n,seed,hard)=>({mode:1,conquest:true,watch:true,players:Array.from({length:n},(_,i)=>({name:'Seat '+(i+1),civ:i,color:i,bot:true,team:0})),map,size:2,seed,peace:false,hard,resources:1,era:0,pop:300,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
function prepare(api,args,hard){
 const w=new api.World(game(...args,hard))
 while(w.tick<6000&&w.win===-1){
  w.step()
  for(const p of w.players){
   if(p.dead||!p.mind)continue
   for(const t of p.mind.missions||[]){
    if(t.type!=='raid'||t.stage!=='sneak')continue
    const remembered=p.mind.known.get(t.at.id)
    if(!remembered||w.players[remembered.i].dead||w.allied(p.id,remembered.i))continue
    assert(w.players.filter(q=>!q.dead).length>=3)
    return {w,seat:p.id,target:remembered.i,objective:t.at.id,created:t.t,owner:t.at.owner}
   }
  }
 }
 assert.fail('actual normal game must enter a preparing secondary objective with a lawful remembered seat')
}
function find(w,prep){
 const t=w.players[prep.seat].mind.missions.find(t=>t.type==='raid'&&t.stage==='sneak'&&t.at.id===prep.objective&&t.t===prep.created)
 assert(t,'find the same preparing task after save/clone')
 return t
}
function finish(w,prep){
 const p=w.players[prep.seat],q=w.players[prep.target],task=find(w,prep),resigned=w.tick
 assert(!p.dead&&!q.dead&&!q.forfeit)
 w.command(q.id,{kind:'giveup',ids:[]})
 assert.equal(q.forfeit,'resigned')
 assert(!q.dead,'do not treat a pending legal resignation as actual defeat')
 let defeated=null,exit=null
 while(w.tick<resigned+4000&&w.win===-1){
  w.step()
  if(q.dead&&defeated===null)defeated=w.tick
  if(defeated!==null&&(!p.mind.missions.includes(task)||task.stage==='home')){exit=w.tick;break}
 }
 assert(defeated!==null&&exit!==null,'actual game defeat and existing return must resolve')
 assert.equal(w.win,-1);assert(!p.dead);assert(w.players.filter(q=>!q.dead).length>=2)
 assert(!p.mind.known.has(prep.objective),'defeated objective already absent from current game memory')
 return {resigned,defeated,exit,staleTicks:exit-defeated,finalStage:task.stage,remaining:w.players.filter(q=>!q.dead).length}
}
const bytes=(api,w)=>Buffer.from(api.encode(w))
const graph=(api,w)=>deserialize(bytes(api,w))
// V8 save bytes can differ in representation even when the full decoded
// state is equal. Visit each corresponding object pair once; require value,
// ordered collections, typed bytes and shared-reference identity, with a
// bounded first mismatch instead of a potentially huge cyclic graph diff.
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
function graphWithoutOwner(api,w){
 const restore=[]
 for(const p of w.players)for(const t of p.mind?.missions||[]){
  if(Object.hasOwn(t.at,'owner')){restore.push([t.at,t.at.owner]);delete t.at.owner}
 }
 try{return graph(api,w)}finally{for(const [at,owner] of restore)at.owner=owner}
}
for(const f of fixtures){
 const prep=prepare(current,f,true)
 assert.equal(prep.owner,prep.target,'remember only existing lawful sighting ownership')
 const before=bytes(current,prep.w)
 const replay=current.decode(Buffer.from(before)),copied=current.decode(bytes(current,current.clone(prep.w)))
 assert.equal(find(replay,prep).at.owner,prep.target)
 assert.equal(find(copied,prep).at.owner,prep.target)
 let old=null
 if(prior){
  old=prepare(prior,f,true)
  assert.equal(old.w.tick,prep.w.tick)
  assert.equal(old.seat,prep.seat);assert.equal(old.target,prep.target)
  assert.equal(old.objective,prep.objective);assert.equal(old.created,prep.created)
  equalGraphValues(graphWithoutOwner(current,prep.w),graph(prior,old.w),'ordinary opening identical other than remembered owner')
 }
 const direct=finish(prep.w,prep),restored=finish(replay,prep),cloned=finish(copied,prep)
 assert(direct.staleTicks<=20&&direct.finalStage==='home','next normal Hardest decision uses existing return state')
 assert.deepEqual(restored,direct);assert.deepEqual(cloned,direct)
 equalGraphValues(graph(current,replay),graph(current,prep.w),'saved replay complete decoded graph')
 equalGraphValues(graph(current,copied),graph(current,prep.w),'saved clone complete decoded graph')
 if(prior){
  const baseline=finish(old.w,old)
  assert.equal(baseline.defeated,direct.defeated)
  assert(baseline.staleTicks>=100&&baseline.staleTicks>direct.staleTicks)
  console.log(JSON.stringify({map:f[0],seats:f[1],baseline,candidate:direct}))
 }else console.log(JSON.stringify({map:f[0],seats:f[1],candidate:direct}))
 // An older task missing the new field cannot use hidden object data to
 // infer ownership; continue its original game rules, without guessing.
 if(f===fixtures[0]){
  const legacy=current.decode(Buffer.from(before)),task=find(legacy,prep)
  delete task.at.owner
  legacy.command(prep.target,{kind:'giveup',ids:[]})
  while(legacy.tick<direct.exit)legacy.step()
  assert(legacy.players[prep.target].dead)
  assert(!legacy.players[prep.seat].mind.known.has(prep.objective))
  assert(legacy.players[prep.seat].mind.missions.includes(task)&&task.stage!=='home')
  console.log('Pass: legacy task without remembered ownership does not infer hidden information')
 }
}
if(prior){
 const f=fixtures[0],a=prepare(current,f,false),b=prepare(prior,f,false)
 assert.equal(a.owner,undefined);assert.equal(b.owner,undefined)
 assert.equal(a.w.tick,b.w.tick);equalGraphValues(graph(current,a.w),graph(prior,b.w),'Normal opening complete decoded graph')
 const ra=finish(a.w,a),rb=finish(b.w,b)
 assert.deepEqual(ra,rb);equalGraphValues(graph(current,a.w),graph(prior,b.w),'Normal final complete decoded graph')
 console.log(JSON.stringify({normalControl:ra}))
}
console.log('Pass: lawful public game defeat, prompt secondary objective cleanup, saved replay/clone, legacy no-guess and unchanged ordinary control when baseline supplied')
