import assert from 'node:assert/strict'
import {readFile, writeFile, rm} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'

const root=resolve(process.argv[2]||'.'),engine=join(root,'engine')
const url=name=>pathToFileURL(join(engine,name)).href
assert.equal(process.env.CIVS,'none')
assert.equal(process.version,'v22.17.0')
const {World,rng}=await import(url('sim.mjs'))
const {Results}=await import(url('results.mjs'))
const {clone}=await import(url('clone.mjs'))
const {encode,decode}=await import(url('save.mjs'))
const originals={clone:await readFile(join(engine,'clone.mjs'),'utf8'),encode:await readFile(join(engine,'save.mjs'),'utf8')}
const replace=(s,old,next)=>{
 assert.equal(s.split(old).length,2,'source anchor must be exact and unique: '+old)
 return s.replace(old,next)
}
const options={
 clone:{
  primitive:s=>replace(s,'for(const k of Object.keys(v))out[k]=copy(v[k])',
   "for(const k of Object.keys(v)){const x=v[k];out[k]=x===null||typeof x!=='object'&&typeof x!=='function'?x:copy(x)}"),
  plain:s=>replace(s,'out=Object.create(Object.getPrototypeOf(v));seen.set(v,out)',
   'const proto=Object.getPrototypeOf(v);out=proto===Object.prototype?{}:Object.create(proto);seen.set(v,out)'),
  empty:s=>replace(s,'out=new Array(v.length);seen.set(v,out)',
   'const len=v.length;out=len===0?[]:new Array(len);seen.set(v,out)')
 },
 encode:{
  primitive:s=>replace(s,'for(const k of Object.keys(v))out[k]=copy(v[k],k)',
   "for(const k of Object.keys(v)){const x=v[k];out[k]=x===null||typeof x!=='object'&&typeof x!=='function'?x:copy(x,k)}"),
  plain:s=>replace(s,'const kind=CLASSES.findIndex(c=>c.prototype===proto)\n  if(kind<0&&!PLAIN.has(proto))',
   'const kind=proto===Object.prototype?-1:CLASSES.findIndex(c=>c.prototype===proto)\n  if(kind<0&&proto!==Object.prototype&&!PLAIN.has(proto))'),
  empty:s=>replace(s,'out=new Array(v.length);seen.set(v,out)',
   'const len=v.length;out=len===0?[]:new Array(len);seen.set(v,out)')
 }
}
const variants={}
const temps=[]
for(const op of ['clone','encode']){
 variants[op]={}
 for(const name of ['primitive','plain','empty','primitivePlain','all']){
  const transforms=name==='all'?Object.values(options[op]):name==='primitivePlain'?[options[op].primitive,options[op].plain]:[options[op][name]]
  let source=transforms.reduce((s,f)=>f(s),originals[op])
  const filename='.dot-qa-checkpoint-'+op+'-'+name+'.mjs'
  const f=join(engine,filename)
  temps.push(f)
  await writeFile(f,source,{flag:'wx'})
  variants[op][name]=(await import(url(filename)))[op]
 }
}
const err=f=>{try{f();return null}catch(e){return [e.name,e.message]}}
const stat=v=>{
 const a=[...v].sort((a,b)=>a-b),n=a.length
 const round=x=>+x.toFixed(4)
 return {p50:round((a[(n-1)>>1]+a[n>>1])/2),p95:round(a[Math.ceil(n*.95)-1]),max:round(a.at(-1))}
}
const measure=f=>{let c=process.cpuUsage(),t=performance.now();let value=f();let wall=performance.now()-t;c=process.cpuUsage(c);return {value,cpu:(c.user+c.system)/1000,wall}}
const hash=b=>createHash('sha256').update(b).digest('hex')
const equalBytes=(a,b,why)=>assert(a.equals(b),why+' encoded bytes')
function cloneEdge(f){
 const shared={k:'shared',undef:undefined,big:3n,symbol:Symbol.for('qa-small')}
 const proto={custom:7};const custom=Object.assign(Object.create(proto),{z:shared})
 const nil=Object.assign(Object.create(null),{constructor:'kept',w:shared})
 const sparse=new Array(5);sparse[3]=shared
 const empty=[];empty.ignored='ignore by original';class Sub extends Array {}
 const sub=new Sub();sub.ignored=9
 const typed=new Uint8Array([1,2,3]),date=new Date(100)
 const stateful=rng(123),plainFn=()=>1
 const v={z:3,a:shared,b:shared,custom,nil,sparse,empty,emptyAgain:empty,sub,typed,typedAgain:typed,date,dateAgain:date,stateful,statefulAgain:stateful,plainFn,constructor:'own constructor',m:new Map([[shared,empty],[empty,typed]]),s:new Set([shared,empty,typed])}
 v.self=v
 const special={one:5};Object.defineProperty(special,'__proto__',{value:shared,enumerable:true,configurable:true})
 v.special=special
 const log=[];Object.defineProperty(v,'observed',{enumerable:true,get(){log.push('one');return shared}})
 const out=f(v)
 assert.equal(log.join(),'one');assert.notEqual(out,v);assert.equal(out.self,out)
 assert.equal(out.a,out.b);assert.equal(out.custom.z,out.a);assert.equal(Object.getPrototypeOf(out.custom),proto)
 assert.equal(Object.getPrototypeOf(out.nil),null);assert.equal(out.nil.constructor,'kept');assert.equal(out.nil.w,out.a)
 assert.deepEqual(Object.keys(out.sparse),['0','1','2','3','4']);assert.equal(out.sparse[3],out.a)
 assert.equal(out.sparse[0],undefined);assert.equal(out.sparse.length,5)
 assert.equal(out.empty,out.emptyAgain);assert.equal(out.empty.length,0);assert.equal(out.empty.ignored,undefined)
 assert.equal(Object.getPrototypeOf(out.sub),Array.prototype);assert.equal(out.sub.ignored,undefined)
 assert.equal(out.typed,out.typedAgain);assert.notEqual(out.typed,typed);assert.deepEqual(out.typed,typed)
 assert.equal(out.date,out.dateAgain);assert.notEqual(out.date,date);assert.equal(out.date.getTime(),100)
 assert.equal(out.stateful,out.statefulAgain);assert.notEqual(out.stateful,stateful);assert.equal(out.stateful.state,stateful.state)
 assert.equal(out.plainFn,plainFn);assert.equal(out.constructor,'own constructor');assert.equal(out.observed,out.a)
 assert.equal(out.m.get(out.a),out.empty);assert.equal(out.m.get(out.empty),out.typed)
 assert.deepEqual([...out.s],[out.a,out.empty,out.typed])
 assert.equal(out.a.undef,undefined);assert.equal(out.a.big,3n);assert.equal(out.a.symbol,Symbol.for('qa-small'))
 assert.equal(Object.getPrototypeOf(out.special),out.a);assert(!Object.hasOwn(out.special,'__proto__'))
 return Object.keys(out).join('|')
}
function codecEdge(f){
 const shared={k:'shared',undef:undefined,big:3n}
 const sparse=new Array(5);sparse[3]=shared
 const empty=[];empty.ignored='unchanged ignored property'
 const nil=Object.assign(Object.create(null),{constructor:'kept',w:shared})
 const typed=new Uint8Array([1,2,3]),date=new Date(100)
 const stateful=rng(123)
 const v={players:[],owned:[],z:3,a:shared,b:shared,nil,sparse,empty,emptyAgain:empty,typed,typedAgain:typed,date,dateAgain:date,stateful,statefulAgain:stateful,constructor:'own constructor',rivalLand:()=>true,m:new Map([[shared,empty],[empty,typed]]),s:new Set([shared,empty,typed])}
 v.self=v
 const special={one:5};Object.defineProperty(special,'__proto__',{value:shared,enumerable:true})
 v.special=special
 const read=[];Object.defineProperty(v,'observed',{enumerable:true,get(){read.push('one');return shared}})
 const bytes=f(v);assert.equal(read.join(),'one')
 const x=deserialize(bytes)
 assert.equal(x.a,x.b);assert.equal(x.self,x);assert.equal(x.nil.w,x.a);assert.equal(x.nil.constructor,'kept')
 assert.equal(x.sparse.length,5);assert.deepEqual(Object.keys(x.sparse),['0','1','2','3','4']);assert.equal(x.sparse[3],x.a)
 assert.equal(x.empty,x.emptyAgain);assert.equal(x.empty.ignored,undefined);assert.equal(x.typed,x.typedAgain);assert.equal(x.date,x.dateAgain)
 assert.deepEqual(x.stateful,{__rng:stateful.state});assert.deepEqual(x.statefulAgain,{__rng:stateful.state});assert.deepEqual(x.rivalLand,{__rivalLand:1})
 assert.equal(x.m.get(x.a),x.empty);assert.equal(x.m.get(x.empty),x.typed);assert.deepEqual([...x.s],[x.a,x.empty,x.typed])
 return {bytes,errors:[err(()=>f({bad:()=>1})),err(()=>f({bad:new class Q{}})),err(()=>f({bad:Symbol.for('qa')}))]}
}
const rejected={clone:new Set(),encode:new Set()}
const reject=(op,name,e)=>{rejected[op].add(name);console.log(JSON.stringify({rejectedVariant:true,op,name,reason:e.message,stack:e.stack?.split('\n').slice(0,3),timingNotAccepted:true}))}
try{
 let edge=cloneEdge(clone),codec=codecEdge(encode)
 for(const [name,f] of Object.entries(variants.clone)){
  try{assert.equal(cloneEdge(f),edge,name+' clone edge enumerable order')}catch(e){reject('clone',name,e)}
 }
 for(const [name,f] of Object.entries(variants.encode)){
  try{const c=codecEdge(f);equalBytes(c.bytes,codec.bytes,name+' special codec');assert.deepEqual(c.errors,codec.errors,name+' error messages')}catch(e){reject('encode',name,e)}
 }
 console.log('PASS eligible microvariants alias/cycles/prototypes/own special keys/sparse/undefined/getter order/functions/markers/typed/date/errors; exact special codec bytes; rejected variants excluded from timings')
 for(const [seats,size,n] of [[2,0,0],[4,2,0],[12,5,2000]]){
  const w=new World({code:'cloneprofile',seed:301,map:0,size,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%4,color:i,team:0,bot:false}))})
  for(let j=0;j<n;j++){const i=j%seats,p=w.players[i],k=j/seats|0;w.add(i,'worker',p.origin.x+(k%25-12)*.6,p.origin.y+((k/25|0)-4)*.6)}
  w.recount();w.results=new Results(w)
  const mark=clone(w),expected=encode(mark),expectedGraph=deserialize(expected)
  assert(isDeepStrictEqual(expectedGraph,deserialize(encode(w))),'source clone complete graph')
  assert(isDeepStrictEqual(deserialize(encode(decode(expected))),expectedGraph),'old decoder roundtrip complete')
  for(const [op,choices] of Object.entries(variants))for(const [name,f] of Object.entries({same:op==='clone'?clone:encode,...choices})){
   if(rejected[op].has(name))continue
   try{
   const baseline=op==='clone'?clone:encode, arg=op==='clone'?w:mark, results=[[],[]],cpuRatio=[],wallRatio=[]
   const verify=v=>op==='clone'?equalBytes(encode(v),expected,'clone '+name):equalBytes(v,expected,'codec '+name)
   for(let j=-4;j<20;j++){
    const pair=[]
    for(const i of j%2===0?[0,1]:[1,0])pair[i]=measure(()=>(i?f:baseline)(arg))
    for(let i=0;i<2;i++)verify(pair[i].value)
    if(j>=0){for(let i=0;i<2;i++)results[i].push({cpu:pair[i].cpu,wall:pair[i].wall});cpuRatio.push(pair[1].cpu/Math.max(.001,pair[0].cpu));wallRatio.push(pair[1].wall/Math.max(.001,pair[0].wall))}
   }
   // Clone and encoded graph values are intentionally not retained between pairs.
   // Measurements below use only CPU / wall scalars.
   console.log(JSON.stringify({fixture:'paired generic checkpoint operation exact generated peaceful World',op,name,seats,map:w.n,owned:w.owned.length,objects:w.objs.length,stagedExtraCivilianWorkers:n,node:process.version,bytes:expected.length,graphDigest:hash(expected),cpuMs:results.map(a=>stat(a.map(v=>v.cpu))),wallMs:results.map(a=>stat(a.map(v=>v.wall))),pairedCpuRatio:stat(cpuRatio),pairedWallRatio:stat(wallRatio),warmup:4,samples:20,everyPairExactSerializedBytes:true,noWorldStep:true}))
   }catch(e){if(name==='same')throw e;reject(op,name,e)}
  }
 }
 console.log('PASS eligible paired QA-only variants; no product modification or simulation step',JSON.stringify(Object.fromEntries(Object.entries(rejected).map(([op,names])=>[op,[...names]]))))
}finally{for(const f of temps)await rm(f,{force:true})}
