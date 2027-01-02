// Actual fictional Conquest task lifecycle regression. All fixtures use
// existing lawful game observations, public seat defeat, and normal commands.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const current={World,encode,decode,clone}
const base=process.argv.find(a=>a.startsWith('--baseline-engine='))?.slice('--baseline-engine='.length)
const url=base?pathToFileURL(resolve(base)+'/'):null
const prior=url?{World:(await import(new URL('sim.mjs',url))).World,encode:(await import(new URL('save.mjs',url))).encode,decode:(await import(new URL('save.mjs',url))).decode,clone:(await import(new URL('clone.mjs',url))).clone}:null
const fixtures=[[1,3,41],[0,3,41],[1,3,73]],game=(map,n,seed,hard=true,conquest=true,peace=false)=>({mode:1,conquest,watch:true,players:Array.from({length:n},(_,i)=>({name:'Seat '+(i+1),civ:i,color:i,bot:true,team:0})),map,size:2,seed,peace,hard,resources:1,era:0,pop:300,victory:'conquest',minutes:30,reveal:0,speed:1,god:false});
const bytes=(api,w)=>Buffer.from(api.encode(w)),graph=(api,w)=>deserialize(bytes(api,w));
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

function withoutOwner(api,w){
 const restore=[];
 for(const p of w.players)for(const t of p.mind?.missions||[])if(t.type==='drop'&&Object.hasOwn(t.at,'owner')){restore.push([t.at,t.at.owner]);delete t.at.owner}
 try{return graph(api,w)}finally{for(const [at,owner] of restore)at.owner=owner}
}
function prepare(api,f,phase='empty',hard=true,conquest=true){
 const w=new api.World(game(...f,hard,conquest));while(w.tick<12000&&w.win===-1){w.step();for(const p of w.players){
  if(p.dead||!p.mind)continue;
  for(const task of p.mind.missions||[]){
   if(task.type!=='drop')continue;
   const lift=w.ids[task.lift],remembered=p.mind.known.get(task.at.id);
   if(!lift||lift.hp<=0||!remembered||w.players[remembered.i].dead||w.allied(p.id,remembered.i))continue;
   const aboard=lift.passengers.length;
   if(phase==='empty'&&(task.stage!=='board'||aboard!==0))continue;
   if(phase==='occupied'&&(task.stage!=='board'||aboard===0))continue;
   if(phase==='active'&&(task.stage!=='fly'||aboard===0))continue;
   assert(w.players.filter(q=>!q.dead).length>=3);
   return {w,seat:p.id,target:remembered.i,objective:task.at.id,lift:lift.id,created:task.t,stage:task.stage,owner:task.at.owner,aboard};
  }
 }}
 assert.fail('actual game did not enter '+phase+' transport task');
}
function find(w,p){const t=w.players[p.seat].mind.missions.find(t=>t.type==='drop'&&t.lift===p.lift&&t.at.id===p.objective&&t.t===p.created&&t.stage===p.stage);assert(t,'find same game task after save/clone');return t}
function finish(w,p,expectCancel=false){
 const seat=w.players[p.seat],victim=w.players[p.target],task=find(w,p),lift=w.ids[p.lift],ids=task.ids.slice(),resigned=w.tick;
 assert(!seat.dead&&!victim.dead&&!victim.forfeit);
 w.command(victim.id,{kind:'giveup',ids:[]});assert.equal(victim.forfeit,'resigned');assert(!victim.dead);
 let defeated=null,exit=null,outcome=null,peak=0,initial=null,carriedAtExit=null;
 while(w.tick<resigned+4000&&w.win===-1){w.step();if(victim.dead&&defeated===null)defeated=w.tick;
  if(defeated!==null){const carried=lift?.passengers?.length||0;if(initial===null)initial=carried;peak=Math.max(peak,carried);
   const remembered=seat.mind.known.get(task.at.id);
   if(!seat.mind.missions.includes(task)||task.stage==='home'){exit=w.tick;outcome='return-or-complete';carriedAtExit=carried;break}
   if(remembered&&remembered.i!==victim.id&&!w.players[remembered.i].dead){exit=w.tick;outcome='new-lawful-existing-task';carriedAtExit=carried;break}
  }
 }
 assert(defeated!==null&&exit!==null);assert.equal(w.win,-1);assert(!seat.dead);assert(w.players.filter(q=>!q.dead).length>=2);
 const boarders=ids.filter(id=>w.ids[id]?.job==='board'&&w.ids[id]?.target===p.lift).length;
 let naturalRelease=null;
 if(expectCancel){
  assert(exit-defeated<=20&&outcome==='return-or-complete'&&!seat.mind.missions.includes(task),'prompt ordinary task removal');
  assert.equal(initial,0);assert.equal(peak,0);assert.equal(carriedAtExit,0);assert.equal(boarders,0,'no stale game boarding orders');
  assert.equal(ids.filter(id=>w.ids[id]?.inside).length,0,'no game passenger abandoned');
  assert(!seat.mind.known.has(p.objective),'public defeated game objective absent from current memory');
  // The existing transport pickup lifecycle observes there are no boarders.
  // No new movement destination or transport state is issued here.
  while(w.tick<exit+10&&lift.job==='pickup')w.step();
  assert.notEqual(lift.job,'pickup','normal empty pickup bookkeeping releases');
  assert.equal(lift.passengers.length,0);naturalRelease=w.tick;
 }
 return {resigned,defeated,exit,delay:exit-defeated,outcome,initial,peak,carriedAtExit,boarders,naturalRelease,remaining:w.players.filter(q=>!q.dead).length};
}
for(const f of fixtures){
 const a=prepare(current,f),b=prior?prepare(prior,f):null;assert.equal(a.owner,a.target)
 if(b){assert.equal(a.w.tick,b.w.tick);assert.equal(a.seat,b.seat);assert.equal(a.target,b.target);assert.equal(a.objective,b.objective);assert.equal(b.owner,undefined);equalGraphValues(withoutOwner(current,a.w),graph(prior,b.w),'opening identical except lawful task ownership')}
 const saved=bytes(current,a.w),replay=current.decode(Buffer.from(saved)),copied=current.decode(bytes(current,current.clone(a.w)));
 assert.equal(find(replay,a).at.owner,a.target);assert.equal(find(copied,a).at.owner,a.target);
 const direct=finish(a.w,a,true),restored=finish(replay,a,true),cloned=finish(copied,a,true),baseline=b?finish(b.w,b):null
 if(baseline){assert.equal(direct.defeated,baseline.defeated);assert(baseline.delay>=100&&baseline.delay>direct.delay)}
 assert.deepEqual(restored,direct);assert.deepEqual(cloned,direct);equalGraphValues(graph(current,replay),graph(current,a.w),'saved continuation full graph');equalGraphValues(graph(current,copied),graph(current,a.w),'clone continuation full graph');
 console.log(JSON.stringify({fixture:f,baseline,candidate:direct}));
 if(f===fixtures[0]){
  const legacy=current.decode(Buffer.from(saved));delete find(legacy,a).at.owner;
  const result=finish(legacy,a);assert(result.delay>direct.delay,'legacy task without ownership cannot be cancelled on a guess')
  if(baseline){assert.deepEqual(result,baseline,'legacy task does not guess hidden ownership');equalGraphValues(withoutOwner(current,legacy),graph(prior,b.w),'legacy complete normalized graph')}
  console.log(JSON.stringify({legacy:result}));
 }
}
if(prior)for(const phase of ['occupied','active']){
 console.log('actual existing lifecycle control',phase);const f=fixtures[0],a=prepare(current,f,phase),b=prepare(prior,f,phase);
 assert.equal(a.w.tick,b.w.tick);assert.equal(a.seat,b.seat);assert.equal(a.target,b.target);assert(a.aboard>0&&b.aboard>0);
 equalGraphValues(withoutOwner(current,a.w),graph(prior,b.w),phase+' before defeat full graph');
 const ra=finish(a.w,a),rb=finish(b.w,b);assert.deepEqual(ra,rb,phase+' task lifecycle unchanged');
 equalGraphValues(withoutOwner(current,a.w),graph(prior,b.w),phase+' after defeat full graph');
 console.log(JSON.stringify({control:phase,receipt:ra}));
}
if(prior)for(const [hard,conquest,peace] of [[false,true,false],[true,false,false],[true,true,true]]){
 console.log('actual mode control',hard,conquest,peace);const f=fixtures[0],a=new current.World(game(...f,hard,conquest,peace)),b=new prior.World(game(...f,hard,conquest,peace));
 while(a.tick<6000&&a.win===-1&&b.win===-1){a.step();b.step()}
 assert.equal(a.tick,b.tick);assert.equal(a.win,b.win);equalGraphValues(graph(current,a),graph(prior,b),'untouched mode complete full graph');
 console.log(JSON.stringify({modeControl:{hard,conquest,peace,tick:a.tick,remaining:a.players.filter(p=>!p.dead).length}}));
}
console.log('Pass: three actual public-defeat fixtures, entire saved/clone graph, legacy no-guess'+(prior?', occupied/active game-task and Normal/other mode exact controls':''))
