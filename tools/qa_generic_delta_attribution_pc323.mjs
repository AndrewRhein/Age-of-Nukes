// QA-only exact PC323 generic transport attribution, no product edit.
// Derived exact existing authored/activeFullFrames/wireSession/edge controls:
// tools/civilian_row_cache_test.mjs ae1778ad8d1b92c2c5f5ac3566aedbcf17c703a6.
// Only active capture returns ephemeral raw strings and stricter preconditions.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {types as utilTypes} from 'node:util'
import {createHash} from 'node:crypto'
import {serialize,deserialize} from 'node:v8'
import {encode as saveEncode,decode as saveDecode} from '../engine/save.mjs'
import {encodeCivilianDelta as encodeDelta} from '../engine/civilian_row_cache.mjs'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS,MAX_BYTES,MAX_UNITS,MAX_SITES} from '../engine/scenario_data.mjs'
const currentRoot=fileURLToPath(new URL('..',import.meta.url)),oldRoot=currentRoot
const out=mkdtempSync(resolve(tmpdir(),'aon-generic-delta-attribution-'))
process.on('exit',()=>rmSync(out,{recursive:true,force:true}))
process.on('uncaughtException',()=>{console.error('FAIL: bounded attribution fixture or strict invariant');process.exit(1)})
process.on('unhandledRejection',()=>{console.error('FAIL: bounded attribution fixture or strict invariant');process.exit(1)})
const CIVILIAN=new Set(['hq','home','flats','worker','townCenter','farm','lumber','mine','market','road','bridge','warehouse','trade','cargo','university'])
function authored(count,size,workers,reveal=2){
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian overview benchmark',description:'Generated city overview fixture',tags:['qa'],
  template:{map:'heartland',size,seed:42,kind:'generated',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal,speed:1},
  seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),
  terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
 const w=new World(scenarioRoom(s,{watch:true})),occupied=new Set(w.wild.map(o=>Math.floor(o.x)+Math.floor(o.y)*w.n))
 for(const [i,p] of w.players.entries()){
  const [bx,by]=w.bases[i],targets=Math.floor(workers/count)+(i<workers%count?1:0)
  const homes=Math.max(0,Math.ceil((targets-p.cap)/8))
  let found=0
  for(let y=Math.floor(by)-32;y<=by+32&&found<homes;y+=2)for(let x=Math.floor(bx)-32;x<=bx+32&&found<homes;x+=2){
   if(x<2||y<2||x>=w.n-2||y>=w.n-2)continue
   const spot=w.snap('home',x+.5,y+.5)
   if(!w.site('home',spot,i))continue
   let touched=false;w.footprint(spot,j=>{if(occupied.has(j))touched=true})
   if(touched)continue
   w.add(i,'home',spot.x,spot.y,false,spot);s.sites.push([i,'home',x,y]);found++
  }
  assert.equal(found,homes,'legal homes')
 }
 w.recount()
 for(const [i,p] of w.players.entries()){
  const [bx,by]=w.bases[i],targets=Math.floor(workers/count)+(i<workers%count?1:0)
  let found=0
  for(let y=Math.floor(by)-32;y<=by+32&&found<targets;y++)for(let x=Math.floor(bx)-32;x<=bx+32&&found<targets;x++){
   const j=x+y*w.n;if(x<2||y<2||x>=w.n-2||y>=w.n-2||occupied.has(j)||!w.walkable({k:'worker',i},j))continue
   occupied.add(j);s.units.push([i,'worker',x,y]);found++
  }
  assert.equal(found,targets,'legal workers')
 }
 const {canonical}=canonicalScenario(s),check=new World(scenarioRoom(s,{watch:true}))
 assert(Buffer.byteLength(canonical)<=MAX_BYTES&&s.units.length<=MAX_UNITS&&s.sites.length<=MAX_SITES,'canonical limits');assert(check.players.every(p=>p.used<=p.cap),'legal paid-capacity geometry');assert.equal(check.n,size==='small'?184:448)
 assert.equal(check.owned.filter(x=>x.k==='worker').length,workers)
 return canonical
}

async function activeFullFrames(countSeats,size,workers,watch){
 const scenario=authored(countSeats,size,workers,watch?2:0)
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'active-overview-fixture',out],{stdio:'inherit'})
 const done=once(child,'exit'),timer=setTimeout(()=>child.kill(),90000)
 let socket
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return {p,raw:q.value}}}
  await read(p=>p.token==='active-overview-fixture')
  // Existing full packet transport exposes the exact ordered native
  // rows at each real opening packet; no reconstruction of delta order.
  socket.write(JSON.stringify({op:'scenario_play',scenario,watch,seat:0,requestId:1})+'\n')
  const init=(await read(p=>p.init)).p,frames=[],raws=[]
  assert.equal(init.n,size==='small'?184:448);assert.equal(init.players.length,countSeats)
  for(let j=0;j<9;j++){
   const x=await read(p=>Array.isArray(p.units)),p=x.p;assert(JSON.stringify(p)===x.raw,'actual full raw ordered native packet roundtrip')
   if(!p.units.every(u=>CIVILIAN.has(u[1]))){
    throw Error('noncivil row before required capture end')
   }
   assert.equal(p.units.filter(u=>u[1]==='worker').length,workers,'exact visible civilian count');frames.push(p.units);raws.push(x.raw)
  }
  assert.equal(frames.length,9,'nine exact actual full snapshots');assert.equal(raws.length,9)
  socket.write(JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
  const p=(await read(p=>Array.isArray(p.units)&&p.pause)).p
  socket.end();const [code,signal]=await done
  assert.equal(code,0);assert.equal(signal,null)
  console.log(JSON.stringify({workload:'actual civilian opening full packet rows',map:init.n,seats:countSeats,workers,frames:frames.length,lastPausedTick:p.tick,watch}))
  return {frames,raws}
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill();if(socket&&!socket.destroyed)socket.destroy();server.close()}
}
function privateRows(p,owner){
 for(const u of p.units)if(u[2]!==owner){
  assert.deepEqual(u[18],[],'no other-seat queue details')
  assert.deepEqual(u[19],[],'no other-seat rally details')
 }
}
async function wireSession(root,scenario,watch,name,{reuse=true,ordinary=false}={}){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const storage=resolve(out,name+'-'+(root===oldRoot?'old':'new'));mkdirSync(storage,{recursive:true})
 const child=spawn(process.execPath,[resolve(root,'engine/bridge.mjs'),String(server.address().port),'fog-proof',storage],{cwd:root,stdio:'inherit'})
 const done=once(child,'exit'),timer=setTimeout(()=>child.kill(),90000)
 let socket,owner=0,mask,packets=[]
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return {p,raw:q.value}}}
  const send=m=>socket.write(JSON.stringify(m)+'\n')
  const snap=async(check=()=>true)=>{
   const x=await read(p=>Array.isArray(p.units)&&check(p))
   packets.push(x.raw);privateRows(x.p,owner)
   if(!ordinary)assert(x.p.units.every(u=>CIVILIAN.has(u[1])),'peaceful civilian scenario rows only')
   return x.p
  }
  const pause=async()=>{send({op:'speed',speed:1,pause:true});const p=await snap(x=>x.pause);assert.equal(p.tick,0,'actual peaceful fixture stays at opening tick');return p}
  await read(p=>p.token==='fog-proof')
  send({op:'changes'});if(reuse)send({op:'reuse-fog'})
  if(ordinary)send({op:'solo',count:2,civ:0,seed:301,map:0,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
  else send({op:'scenario_play',scenario,watch,seat:0,requestId:1})
  const init=await read(p=>p.init),first=await snap()
  assert.equal(first.tick,0);assert(first.fog&&first.shade)
  const initialLight=Buffer.from(first.fog,'base64')
  mask={fog:first.fog,shade:first.shade,n:init.p.n}
  if(!watch)assert(initialLight.some(x=>x!==255),'normal private sight')
  await pause()
  for(let i=0;i<3;i++){
   const p=await pause()
   if(reuse)assert(!p.fog&&!p.shade,'unchanged exact omission')
   else assert(p.fog&&p.shade,'legacy full payload')
  }
  if(!ordinary&&!watch){
   // Actual ordinary gathering/queued/Stop commands on a peaceful
   // authored civilian row while the match remains paused at tick zero.
   const worker=first.units.find(u=>u[1]==='worker'&&u[2]===0)
   assert(worker,'local civilian worker')
   const candidates=init.p.nodes.filter(r=>initialLight[Math.floor(r[1])+Math.floor(r[2])*init.p.n]===255)
   candidates.sort((x,y)=>Math.hypot(x[1]-worker[3],x[2]-worker[4])-Math.hypot(y[1]-worker[3],y[2]-worker[4]))
   assert(candidates.length>=2,'two actually visible civilian resources')
   for(let i=0;i<2;i++){
    const node=candidates[i]
    send({op:'command',data:{kind:'go',what:'line',ids:[worker[0]],target:node[0],x:node[1]*100,y:node[2]*100,queue:i===1}})
    const p=await snap();assert.equal(p.tick,0)
   }
   send({op:'command',data:{kind:'stop',what:'',ids:[worker[0]],target:0,x:worker[3]*100,y:worker[4]*100}})
   assert.equal((await snap()).tick,0)
  }
  if(ordinary){
   const god=()=>send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:100,y:100}})
   god();const entered=await snap(p=>p.god===true)
   assert.equal(entered.tick,0);assert(Buffer.from(entered.fog,'base64').every(x=>x===255))
   god();const left=await snap(p=>p.god===false)
   assert.equal(left.tick,0);assert.deepEqual(Buffer.from(left.fog,'base64'),initialLight,'temporary God sight never becomes persistent exploration')
  }else if(watch){
   owner=1;send({op:'follow',seat:1});await snap()
   owner=0;send({op:'follow',seat:0});await snap()
  }
  // Real local full/delta renegotiation and fog reset used by fresh
  // viewers/corrections: current terrain and ownership remain unchanged.
  send({op:'changes'});if(reuse)send({op:'reuse-fog'})
  const reset=await pause()
  assert(reset.full&&reset.fog&&reset.shade)
  assert.deepEqual(Buffer.from(reset.fog,'base64'),initialLight)
  if(reuse){const p=await pause();assert(!p.fog&&!p.shade)}
  socket.end();const [code,signal]=await done;assert.equal(code,0);assert.equal(signal,null)
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill();if(socket&&!socket.destroyed)socket.destroy();server.close()}
 return {packets,mask}
}

function decodedDigest(root){
 const h=createHash('sha256'),seen=new WeakMap();let next=0
 const put=(tag,value='')=>{const b=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+b.length+':');h.update(b)}
 function visit(v){
  if(v===null){put('null');return}
  const t=typeof v;if(t==='undefined'){put('undef');return}
  if(t==='number'){const b=Buffer.allocUnsafe(8);b.writeDoubleLE(v);put('number',b);return}
  if(t==='string'||t==='boolean'||t==='bigint'){put(t,String(v));return}
  if(t!=='object')throw Error('unexpected decoded type '+t)
  if(seen.has(v)){put('ref',seen.get(v));return}
  seen.set(v,next);put('objectId',next++);
  if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}
  if(v instanceof ArrayBuffer){put('buffer',Buffer.from(v));return}
  if(v instanceof Date){put('date',v.getTime());return}
  if(v instanceof Map){put('map',v.size);for(const [k,x] of v){visit(k);visit(x)}return}
  if(v instanceof Set){put('set',v.size);for(const x of v)visit(x);return}
  if(Array.isArray(v))put('array',v.length);else put('prototype',Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object')
  const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);visit(v[k])}
 }
 visit(root);return h.digest('hex')
}
const CACHE=readFileSync(new URL('../engine/civilian_row_cache.mjs',import.meta.url),'utf8')
const sha=x=>createHash('sha256').update(x).digest('hex')
function exactReplace(s,a,b,n){assert.equal(s.split(a).length-1,n,'exact observer anchors');return s.split(a).join(b)}
function makeObserver(timed){
 const counters={mapMs:0,jsonMs:0,mapCalls:0,jsonCalls:0}
 function mapNew(){if(!timed)return new Map();const t=performance.now(),r=new Map();counters.mapMs+=performance.now()-t;counters.mapCalls++;return r}
 function mapSet(m,k,v){if(!timed)return m.set(k,v);const t=performance.now(),r=m.set(k,v);counters.mapMs+=performance.now()-t;counters.mapCalls++;return r}
 function mapGet(m,k){if(!timed)return m.get(k);const t=performance.now(),r=m.get(k);counters.mapMs+=performance.now()-t;counters.mapCalls++;return r}
 function mapGone(old,now,gone){if(!timed){for(const id of old.keys())if(!now.has(id))gone.push(id);return}const t=performance.now();for(const id of old.keys())if(!now.has(id))gone.push(id);counters.mapMs+=performance.now()-t;counters.mapCalls++}
 function rowText(x){if(!timed)return JSON.stringify(x);const t=performance.now();try{return JSON.stringify(x)}finally{counters.jsonMs+=performance.now()-t;counters.jsonCalls++}}
 let body=exactReplace(CACHE,"import {types as utilTypes} from 'node:util'","",1)
 body=exactReplace(body,'export function encodeCivilianDelta','function encodeCivilianDelta',1)
 body=exactReplace(body,'new Map()','mapNew()',1)
 body=exactReplace(body,'now.set(','mapSet(now,',5)
 body=exactReplace(body,'told.get(','mapGet(told,',3)
 body=exactReplace(body,'JSON.stringify(u)','rowText(u)',3)
 body=exactReplace(body,'for(const id of told.keys())if(!now.has(id))gone.push(id)','mapGone(told,now,gone)',1)
 const f=new Function('utilTypes','mapNew','mapSet','mapGet','mapGone','rowText',body+'\nreturn encodeCivilianDelta')(utilTypes,mapNew,mapSet,mapGet,mapGone,rowText)
 return {f,counters,reset(){for(const k in counters)counters[k]=0}}
}
const timed=makeObserver(true),untimed=makeObserver(false),probeDelta=timed.f
const MIN_ROWS=512,MAX_RECORDS=4096
const textOf=x=>typeof x==='string'||x===undefined?x:x.text

function wire(r){return JSON.stringify(r.news).slice(0,-1)+',"units":['+r.rows.join(',')+']}\n'}
function flatten(map){return [...map].map(([id,e])=>[id,textOf(e)])}
function exactPair(a,b,label){
 assert.equal(wire(b),wire(a),label+' exact row payload JSON')
 assert.deepEqual(flatten(b.told),flatten(a.told),label+' exact ordered retained text')
 assert.deepEqual(b.gone,a.gone,label+' exact gone order')
}
const current=[encodeDelta,probeDelta]
function runSequence(frames,prewarm=[]){
 const maps=current.map(()=>new Map())
 for(const rows of prewarm){
  const a=current[0](maps[0],{},rows),b=current[1](maps[1],{},rows)
  exactPair(a,b,'prewarm');maps[0]=a.told;maps[1]=b.told
 }
 for(const frame of frames){
  if(frame.reset){maps[0].clear();maps[1].clear()}
  const news=frame.news||{},rows=frame.rows||frame
  const a=current[0](maps[0],{...news},rows),b=current[1](maps[1],{...news},rows)
  exactPair(a,b,'actual/staged row sequence');maps[0]=a.told;maps[1]=b.told
 }
 return maps
}
function retained(map){return [...map.values()].filter(x=>x&&typeof x!=='string')}
function checkEdge(rows){
 const copy=rows.map(u=>u.slice()),index=copy.findIndex(r=>r[1]==='worker')
 const original=copy[index],frame=v=>{const next=copy.slice();const row=original.slice();row[3]=v;next[index]=row;return next}
 // Previous stable worker signature is challenged by real JSON special
 // values and empty/nonempty/nonplain arrays. No game behavior is tested.
 const custom={toJSON(){return "encoded object"}}
 const odd=[];odd.toJSON=()=>["encoded"]
 class OtherArray extends Array{}
 const sub=new OtherArray()
 const prox=new Proxy([],{})
 const specials=[null,undefined,NaN,Infinity,-Infinity,-0,0,[],[1],custom,odd,sub,prox,new Number(3),Symbol('special')]
 const changes=[]
 for(const v of specials)changes.push(frame(v),frame(v),copy,copy)
 // Same ID changing owner/queue/rally/private content, gone and recreate,
 // full/correction clears with order retained. These are wire-row data only.
 const transfer=copy.slice(),other=original.slice();other[2]=(Number(other[2])+1)%12
 other[18]=[['worker',2,1]];other[19]=[11,12];transfer[index]=other
 const removed=copy.filter((_,i)=>i!==index),reordered=[...copy.slice(1),copy[0]]
 changes.push(transfer,transfer,removed,copy,reordered,
  {rows:copy,reset:true,news:{correction:{stable:500,restored:[]},god:true}},
  {rows:copy,news:{god:false}})
 const subclassRows=copy.slice();subclassRows[index]=OtherArray.from(original)
 const proxyRows=copy.slice();proxyRows[index]=new Proxy(original.slice(),{})
 changes.push(subclassRows,subclassRows,proxyRows,proxyRows,copy)
 runSequence(changes,[copy,copy,copy])
 // Conservative global toJSON fallback. Do not retain old signatures if
 // the wire semantics have an unusual prototype override.
 Object.defineProperty(Array.prototype,'toJSON',{configurable:true,value(){return 'unusual array JSON'}})
 try{runSequence([copy,copy])}finally{delete Array.prototype.toJSON}
 // The previous text must not alias a mutable formerly empty follow
 // array even if it has been updated between two snapshots.
 const alias=original.slice(),nested=[]
 alias[24]=nested
 const aliasRows=copy.slice();aliasRows[index]=alias
 const a=encodeDelta(new Map(),{},aliasRows),b=probeDelta(new Map(),{},aliasRows)
 const x=encodeDelta(a.told,{},aliasRows),y=probeDelta(b.told,{},aliasRows)
 exactPair(x,y,'promote empty array')
 nested.push(123)
 const aa=encodeDelta(x.told,{},aliasRows),bb=probeDelta(y.told,{},aliasRows)
 exactPair(aa,bb,'mutable nested array transition')
 nested.pop()
 exactPair(encodeDelta(aa.told,{},aliasRows),probeDelta(bb.told,{},aliasRows),'empty restoration')
 // Original JSON errors are not hidden by a prior simple signature.
 const big=frame(1n)
 for(const f of current)assert.throws(()=>f(new Map(),{},big),TypeError)
 console.log('Pass QA candidate special/nonplain/nested mutation, owner/queue/gone/order/correction wire parity')
}
const median=a=>{const x=[...a].sort((x,y)=>x-y);return (x[x.length/2|0]+x[(x.length-1)/2|0])/2}
function changedFrames(rows,n=8){
 return Array.from({length:n},(_,i)=>rows.map(u=>{
  const r=u.slice()
  r[3]=Number(r[3])+((i+1)*.03125) // synthetic row-change stress only
  return r
 }))
}
const stats=a=>{const x=[...a].sort((a,b)=>a-b);assert(x.length);return {p50:median(x),p95:x[Math.ceil(.95*x.length)-1],max:x.at(-1)}}
function retainedMap(m){return [...m].map(([id,v])=>[id,typeof v==='string'?v:[v.text,v.signature.map(x=>typeof x==='symbol'?[0]:[1,x])]])}
function exactState(a,b,label){
 exactPair(a,b,label)
 assert.deepEqual(retainedMap(a.told),retainedMap(b.told),label+' exact retained signatures')
 assert.equal(a.told.signatureCount,b.told.signatureCount)
}
function quietRun(frames){
 let maps=[new Map(),new Map(),new Map()]
 const fs=[encodeDelta,untimed.f,timed.f]
 for(const rows of frames){
  const before=maps.map(retainedMap),rowSig=sha(JSON.stringify(rows))
  const r=fs.map((f,i)=>f(maps[i],{},rows))
  for(let i=0;i<3;i++)assert.deepEqual(retainedMap(maps[i]),before[i],'previous retained map immutable')
  assert.equal(sha(JSON.stringify(rows)),rowSig,'input rows immutable')
  for(let i=1;i<3;i++)exactState(r[0],r[i],'full actual native frame')
  const reuse=maps.map((m,k)=>[...r[k].told].filter(([id,v])=>typeof v==='object'&&v===m.get(id)).length)
  assert(reuse.every(x=>x===reuse[0]),'retained entry identity reuse exact')
  maps=r.map(x=>x.told)
 }
}
function measured(frames,label){
 quietRun(frames)
 const arms=[encodeDelta,untimed.f,timed.f],results=[]
 const prewarm=frames[0],sequence=frames.slice(1)
 assert.equal(sequence.length,8)
 for(let i=0;i<58;i++){
  const maps=arms.map(f=>f(new Map(),{},prewarm).told),outs=[],metrics=[]
  // ABBA/BAAB matched order for original/timed arms, C untimed wrapper
  // before/after alternates. All assertions are outside measured spans.
  const flip=[false,true,true,false,true,false,false,true][i%8]
  const order=flip?[2,0]:[0,2]
  if(i%2)order.unshift(1);else order.push(1)
  for(const j of order){
   let told=maps[j],framesOut=[]
   if(j===2)timed.reset()
   const startCPU=process.cpuUsage(),startWall=performance.now()
   for(const rows of sequence){let r=arms[j](told,{},rows);framesOut.push(r);told=r.told}
   const wall=performance.now()-startWall,delta=process.cpuUsage(startCPU)
   metrics[j]={cpu:(delta.user+delta.system)/1000,wall,...(j===2?{...timed.counters}:{})}
   outs[j]=framesOut
  }
  for(let j=1;j<3;j++)for(let k=0;k<8;k++)exactState(outs[0][k],outs[j][k],'matched eight-transition raw wire')
  if(i>=10)results.push(metrics)
 }
 assert.equal(results.length,48)
 const wall=results.map(m=>m.map(x=>x.wall)),cpu=results.map(m=>m.map(x=>x.cpu))
 const ratios=(j,k)=>results.map(x=>x[j][k]/Math.max(.001,x[0][k]))
 const overhead={untimedWall:stats(ratios(1,'wall')),timedWall:stats(ratios(2,'wall')),untimedCPU:stats(ratios(1,'cpu')),timedCPU:stats(ratios(2,'cpu'))}
 const valid=[overhead.untimedWall,overhead.timedWall,overhead.untimedCPU,overhead.timedCPU].every(x=>x.p50<=1.10)
 // Predeclare slow bursts: highest 12 baseline-wall batches, paired
 // median observed map interval compared to original wall budget.
 const slow=[...results].sort((a,b)=>b[0].wall-a[0].wall).slice(0,12)
 const map=stats(slow.map(x=>x[2].mapMs)),json=stats(slow.map(x=>x[2].jsonMs)),share=stats(slow.map(x=>x[2].mapMs/x[0].wall))
 const qualifies=valid&&map.p50>=16&&share.p50>=.20
 let before=new Map(),changes=[];for(const rows of frames){const r=encodeDelta(before,{},rows);changes.push(r.rows.length);before=r.told}
 const report={label,actualFrames:9,transitions:8,warmPairs:10,measuredPairs:48,rows:frames[0].length,changedRowCounts:changes,
  originalWall:stats(wall.map(x=>x[0])),originalCPU:stats(cpu.map(x=>x[0])),
  untimedWall:stats(wall.map(x=>x[1])),untimedCPU:stats(cpu.map(x=>x[1])),
  observedWall:stats(wall.map(x=>x[2])),observedCPU:stats(cpu.map(x=>x[2])),
  overhead,valid,slowTopQuartileCount:12,mapMsPerEight:map,jsonMsPerEight:json,mapShareOfOriginalWall:share,
  mapCallsPerBurst:stats(results.map(x=>x[2].mapCalls)),jsonCallsPerBurst:stats(results.map(x=>x[2].jsonCalls)),qualifies}
 console.log(JSON.stringify(report))
 return report
}
function savedGraph(scene,label){
 const a=new World(scenarioRoom(JSON.parse(scene),{watch:true})),b=new World(scenarioRoom(JSON.parse(scene),{watch:true}))
 const state=w=>decodedDigest(deserialize(saveEncode(w)))
 assert.equal(state(a),state(b),'exact same canonical ordinary World graph')
 const initial=state(a),sa=saveDecode(saveEncode(a)),sb=saveDecode(saveEncode(b))
 assert(sa instanceof World&&sb instanceof World)
 for(let i=0;i<60;i++){sa.step();sb.step()}
 assert.equal(sa.tick,60);assert.equal(sb.tick,60);assert.equal(state(sa),state(sb),'actual restored exact graph')
 console.log(JSON.stringify({label,openingGraph:initial,restoredTick:60,restoredGraph:state(sa),exact:true}))
}
async function main(){
 const cases=[{label:'448-12-2000',count:12,size:'colossal',workers:2000},{label:'448-12-3968',count:12,size:'colossal',workers:3968},{label:'184-8-2000',count:8,size:'small',workers:2000}]
 const captures=[]
 // All six legal real native capture preconditions must pass before timing.
 for(const c of cases)for(let k=0;k<2;k++){
  const f=await activeFullFrames(c.count,c.size,c.workers,true)
  assert.equal(f.raws.length,9)
  assert(f.frames.slice(1).some((rows,i)=>JSON.stringify(rows)!==JSON.stringify(f.frames[i])),'actual incremental native rows');captures.push({c,k,f})
 }
 // Actual exact paused same-product raw wire control using unchanged
 // pre-existing helper and two independently started bridge processes.
 for(const setup of [
  {count:2,size:'small',workers:30,watch:false,name:'wire-small-normal'},
  {count:12,size:'colossal',workers:2000,watch:false,name:'wire-colossal-normal'},
  {count:12,size:'colossal',workers:2000,watch:true,name:'wire-colossal-watch'},
  {count:2,size:'small',workers:30,watch:false,name:'wire-legacy',reuse:false},
  {ordinary:true,watch:false,name:'wire-ordinary-god'}]){
  const scene=setup.ordinary?null:authored(setup.count,setup.size,setup.workers,setup.watch?2:0)
  const a=await wireSession(currentRoot,scene,setup.watch,setup.name+'-a',setup)
  const b=await wireSession(currentRoot,scene,setup.watch,setup.name+'-b',setup)
  assert.equal(a.packets.length,b.packets.length)
  for(let i=0;i<a.packets.length;i++){assert(a.packets[i]===b.packets[i],'exact actual raw paused packet');assert.deepEqual(JSON.parse(a.packets[i]),JSON.parse(b.packets[i]))}
  assert.deepEqual(a.mask,b.mask)
  console.log(JSON.stringify({control:setup.name,exactRawPackets:a.packets.length,privateQueueAndRally:true}))
 }
 const base=captures.find(x=>x.c.workers===3968).f.frames[0]
 checkEdge(base)
 // Existing exact all-row changes are wire data only, never game orders.
 runSequence(changedFrames(base),[base,base,base])
 // Saved/reloaded actual canonical game graph: one representative large and
 // small control, independent forced identical snapshots (not behavior change).
 for(const c of [cases[1],cases[2]])savedGraph(authored(c.count,c.size,c.workers,2),c.label)
 const result=[]
 for(const x of captures){
  const label=x.c.label+'-'+(x.k+1)
  result.push(measured(x.f.frames,label))
  x.f.raws.length=0;x.f.frames.length=0
 }
 const near=result.filter(x=>x.label.startsWith('448-12-3968'))
 assert.equal(near.length,2)
 console.log(JSON.stringify({bounded:true,qualifiedBothNear4k:near.every(x=>x.qualifies),noProductChange:true,rawCapturePersisted:false}))
}
main().catch(()=>{console.error('FAIL: bounded attribution fixture or strict invariant');process.exitCode=1})
