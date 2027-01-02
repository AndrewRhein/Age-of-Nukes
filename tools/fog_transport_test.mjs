// Real local bridge snapshot, generated terrain/neutral deposits and
// civilian-only authored workers. No public networking or combat orders.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {mergeExplored,fogShade} from '../engine/fog_transport.mjs'
import './fog_shade_test.mjs'
import {byteBase64} from '../engine/byte_encoding.mjs'
import './byte_encoding_test.mjs'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
const oldRoot=resolve(process.argv[2]||'')
assert(process.argv[2],'Usage: CIVS=none node tools/fog_transport_test.mjs /path/to/exact-baseline-checkout')
assert.equal(process.env.CIVS,'none')
const currentRoot=fileURLToPath(new URL('..',import.meta.url))
const out=mkdtempSync(resolve(tmpdir(),'aon-fog-test-'))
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
 assert.equal(check.owned.filter(x=>x.k==='worker').length,workers)
 return canonical
}

const oldSrc=readFileSync(resolve(oldRoot,'engine/bridge.mjs'),'utf8')
const currentSrc=readFileSync(resolve(currentRoot,'engine/bridge.mjs'),'utf8')
function exactFog(src){
 const i=src.indexOf('function fogFrame(vis,god){'),j=src.indexOf('\nfunction ',i+1)
 assert(i>=0&&j>i,'original exact fog frame function')
 return src.slice(i,j)
}
const oldFog=exactFog(oldSrc),currentFog=exactFog(currentSrc)
const oldScalar=oldFog.slice(oldFog.indexOf('{')+1,oldFog.indexOf('\n if(reuseFog)'))
const scalar=(vis,explored,god)=>{for(let j=0;j<vis.length;j++){if(vis[j]){if(!god)explored[j]=108}else vis[j]=explored[j]}}
const shadeScalar=` const shade=Buffer.alloc(vis.length*2)
 for(let j=0;j<vis.length;j++)shade[2*j+1]=vis[j]===255?0:vis[j]?112:222`
const expected=oldFog.replace(oldScalar,'\n mergeExplored(vis,explored,god)').replace(shadeScalar,' const shade=fogShade(vis)')
assert.equal(currentFog,expected,'only original explored/light merge and shade expansion replaced')
function pairs(raw,known,god){
 const a=raw.slice(),b=raw.slice(),x=known.slice(),y=known.slice()
 scalar(a,x,god);mergeExplored(b,y,god)
 assert.deepEqual(b,a);assert.deepEqual(y,x)
}
// Every possible raw/old byte pair in each of four word positions,
// arbitrary other bytes, both God modes. Additional canonical words
// stress the optimized path with arbitrary hidden remembered bytes.
for(let pos=0;pos<4;pos++){
 const raw=new Uint8Array(65536*4),known=new Uint8Array(raw.length)
 for(let i=0;i<65536;i++)for(let j=0;j<4;j++){
  raw[4*i+j]=j===pos?i>>>8:(i+j*37)&255
  known[4*i+j]=j===pos?i&255:(i*17+j*61)&255
 }
 for(const god of [false,true])pairs(raw,known,god)
 for(let i=0;i<65536;i++)for(let j=0;j<4;j++){
  raw[4*i+j]=((i>>>j)&1)*255
  known[4*i+j]=(i+j*79)&255
 }
 for(const god of [false,true])pairs(raw,known,god)
}
// Exact original scalar behavior for unaligned views, arbitrary lengths,
// overlapping same buffer views and mismatch; compare entire backing data.
for(const god of [false,true])for(let offset=0;offset<4;offset++)for(const len of [0,1,3,4,5,17,32,33]){
 for(const delta of [-1,0,1]){
  const a=new Uint8Array(80),b=new Uint8Array(80),x=new Uint8Array(80),y=new Uint8Array(80)
  for(let i=0;i<80;i++){a[i]=b[i]=(i*47+len*9)&255;x[i]=y[i]=(i*29+offset)&255}
  const n=Math.max(0,len+delta)
  scalar(a.subarray(offset,offset+len),x.subarray(1,1+n),god)
  mergeExplored(b.subarray(offset,offset+len),y.subarray(1,1+n),god)
  assert.deepEqual(b,a);assert.deepEqual(y,x)
  const c=new Uint8Array(80),d=new Uint8Array(80)
  for(let i=0;i<80;i++)c[i]=d[i]=(i*41+len)&255
  scalar(c.subarray(offset,offset+len),c.subarray(2,2+n),god)
  mergeExplored(d.subarray(offset,offset+len),d.subarray(2,2+n),god)
  assert.deepEqual(d,c)
 }
}
console.log('Pass: all 256x256 byte pairs in every word slot, canonical/noncanonical, God/normal, unaligned, mismatch and overlapping shared backing scalar parity')
function makeState(code,reuse,memory,last=null,b64=a=>Buffer.from(a).toString('base64')){
 const make=new Function('reuseFog','explored','lastFog','mergeExplored','fogShade','b64',
  code+
  "\nreturn {run:fogFrame,memory:()=>explored.slice(),last:()=>lastFog?Buffer.from(lastFog):null}")
 return make(reuse,memory.slice(),last?Buffer.from(last):null,mergeExplored,fogShade,b64)
}
function equalFrame(a,b,raw,god){
 const x=raw.slice(),y=raw.slice(),p=a.run(x,god),q=b.run(y,god)
 assert.deepEqual(y,x);assert.deepEqual(b.memory(),a.memory())
 assert.deepEqual(b.last(),a.last());assert.deepEqual(q.shade,p.shade)
 assert.equal(q.b64(y),p.b64(x));assert.equal(q.b64(q.shade),p.b64(p.shade))
}
// Old/new full fog transport state, including God visibility without
// exploration, return to old field, replay/correction-style light reset,
// unchanged reuse, legacy full payload, arbitrary malformed input bytes.
for(const reuse of [false,true]){
 const memory=Uint8Array.from({length:33},(_,i)=>i%3?108:0)
 const a=makeState(oldFog,reuse,memory),b=makeState(currentFog,reuse,memory,null,byteBase64)
 const normal=Uint8Array.from({length:33},(_,i)=>i%5?0:255)
 const full=new Uint8Array(33).fill(255),mixed=Uint8Array.from({length:33},(_,i)=>i%3?255:i*7%256)
 for(const [raw,god] of [[normal,false],[normal,false],[full,true],[full,true],[normal,false],[mixed,false],[normal,false]])equalFrame(a,b,raw,god)
 const a2=makeState(oldFog,reuse,a.memory()),b2=makeState(currentFog,reuse,b.memory(),null,byteBase64)
 equalFrame(a2,b2,normal,false);equalFrame(a2,b2,normal,false)
}
console.log('Pass: exact entire explored/light/shade/base64/lastFog sequences, unchanged omission and reset, God/ordinary, legacy/noncanonical')
const CIVILIAN=new Set(['hq','home','flats','worker','townCenter','farm','lumber','mine','market','road','bridge','warehouse','trade','cargo','university'])
function privateRows(p,owner){
 for(const u of p.units)if(u[2]!==owner){
  assert.deepEqual(u[18],[],'no other-seat queue details')
  assert.deepEqual(u[19],[],'no other-seat rally details')
 }
}
async function wire(root,scenario,watch,name,{reuse=true,ordinary=false}={}){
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
  const init=await read(p=>p.init);packets.push(init.raw);const first=await snap()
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
const actual=[]
try{
 for(const setup of [
  {count:2,size:'small',workers:30,watch:false,name:'small-normal'},
  {count:12,size:'colossal',workers:2000,watch:false,name:'colossal-normal'},
  {count:12,size:'colossal',workers:2000,watch:true,name:'colossal-watch'},
  {count:2,size:'small',workers:30,watch:false,name:'legacy',reuse:false},
  {ordinary:true,watch:false,name:'ordinary-god'}
 ]){
  const s=setup.ordinary?null:authored(setup.count,setup.size,setup.workers,setup.watch?2:0)
  const a=await wire(oldRoot,s,setup.watch,setup.name,setup),b=await wire(currentRoot,s,setup.watch,setup.name,setup)
  assert.equal(a.packets.length,b.packets.length)
  for(let i=0;i<a.packets.length;i++){
   assert.deepEqual(JSON.parse(b.packets[i]),JSON.parse(a.packets[i]),setup.name+' exact parsed actual TCP snapshot '+i)
   assert.equal(b.packets[i],a.packets[i],setup.name+' exact actual TCP JSON bytes '+i)
  }
  assert.deepEqual(b.mask,a.mask)
  if(!setup.ordinary&&setup.reuse!==false)actual.push({name:setup.name,...a.mask})
  console.log(JSON.stringify({workload:'actual paused TCP snapshot bytes',case:setup.name,packets:a.packets.length,exact:true,peacefulTick:0,privateQueueAndRally:true}))
 }
 function stats(a){const s=[...a].sort((x,y)=>x-y),n=s.length;return {p50:+((s[(n-1)/2|0]+s[n/2|0])/2).toFixed(4),p95:+s[Math.ceil(.95*n)-1].toFixed(4),max:+s.at(-1).toFixed(4)}}
 for(const fixture of actual)for(const reuse of [true,false]){
  const light=Buffer.from(fixture.fog,'base64'),shade=Buffer.from(fixture.shade,'base64')
  const raw=Uint8Array.from(light,v=>v===255?255:0),memory=Uint8Array.from(light,v=>v?108:0)
  const a=makeState(oldFog,reuse,memory,light),b=makeState(currentFog,reuse,memory,light,byteBase64)
  equalFrame(a,b,raw,false)
  const batch=20,samples=[[],[]]
  for(let k=0;k<58;k++){
   for(const j of (k%2?[1,0]:[0,1])){
    const state=j?b:a,masks=Array.from({length:batch},()=>raw.slice())
    const t=process.cpuUsage()
    for(const mask of masks)state.run(mask,false)
    const d=process.cpuUsage(t)
    if(k>=10)samples[j].push((d.user+d.system)/1000/batch)
   }
   equalFrame(a,b,raw,false)
  }
  console.log(JSON.stringify({workload:'paired exact current fogFrame source on actual civilian wire mask',name:fixture.name,map:fixture.n,reuse,bytes:raw.length,visible:raw.filter(v=>v===255).length,exactByteParity:true,node:process.version,warmupBatches:10,measuredBatches:48,snapshotsPerBatch:batch,cpuMs:samples.map(stats),pairedRatio:stats(samples[1].map((v,i)=>v/Math.max(.0001,samples[0][i])))}))
 }
 for(const fixture of actual){
  // Exact decoded wire images, same source types as the production call.
  const light=Uint8Array.from(Buffer.from(fixture.fog,'base64')),shade=Buffer.from(fixture.shade,'base64')
  const encoders=[a=>Buffer.from(a).toString('base64'),byteBase64],samples=[[],[]]
  assert.equal(encoders[1](light),fixture.fog);assert.equal(encoders[1](shade),fixture.shade)
  let checksum=0
  for(let k=0;k<58;k++)for(const j of (k%2?[1,0]:[0,1])){
   const start=process.cpuUsage()
   for(let i=0;i<20;i++)checksum+=encoders[j](light).length+encoders[j](shade).length
   const d=process.cpuUsage(start)
   if(k>=10)samples[j].push((d.user+d.system)/1000/20)
  }
  console.log(JSON.stringify({workload:'actual full wire light+shade base64 only',name:fixture.name,map:fixture.n,copyBytesRemoved:light.byteLength+shade.byteLength,checksum,exactByteParity:true,node:process.version,warmupBatches:10,measuredBatches:48,payloadsPerBatch:20,cpuMs:samples.map(stats),pairedRatio:stats(samples[1].map((v,i)=>v/Math.max(.0001,samples[0][i])))}))
 }
 console.log('PASS exact byte transport, scalar fallbacks, actual same TCP payloads, current fog parity and paired timings')
}finally{rmSync(out,{recursive:true,force:true})}
