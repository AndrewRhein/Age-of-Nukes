// QA-only bounded deterministic native save segment; timing includes only ordinary step and Results.record.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {deserialize} from 'node:v8'
import {performance,PerformanceObserver} from 'node:perf_hooks'
assert.equal(process.version,'v22.17.0')
assert.equal(process.env.CIVS,'none')
const spec=JSON.parse(process.env.AON_SEGMENT_SPEC||'{}')
delete process.env.AON_SEGMENT_SPEC
assert(['auto','target300'].includes(spec.arm));assert(typeof spec.observeRegistry==='boolean')
assert(dirname(resolve(spec.path))===resolve(process.env.RUNNER_TEMP,'aon-target-perf'))
const url=k=>pathToFileURL(resolve(spec.engine,k)).href
const {World,useSize}=await import(url('sim.mjs'))
const {encode,decode}=await import(url('save.mjs'))
const {scores}=await import(url('investment.mjs'))
const {types}=await import(url('roster.mjs'))
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
function digestGraph(b) {
 const h=createHash('sha256'),seen=new WeakMap();let next=0
 const put=(tag,value='')=>{const x=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+x.length+':');h.update(x)}
 function walk(v) {
  if(v===null){put('null');return}
  const t=typeof v
  if(t==='undefined'){put('undef');return}
  if(t==='number'){const x=Buffer.allocUnsafe(8);x.writeDoubleLE(v);put('num',x);return}
  if(t==='boolean'||t==='string'||t==='bigint'){put(t,String(v));return}
  assert.equal(t,'object')
  if(seen.has(v)){put('ref',seen.get(v));return}
  seen.set(v,next);put('obj',next++)
  if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}
  if(v instanceof ArrayBuffer){put('buf',Buffer.from(v));return}
  if(v instanceof Map){put('map',v.size);for(const [k,x] of v){walk(k);walk(x)}return}
  if(v instanceof Set){put('set',v.size);for(const x of v)walk(x);return}
  if(v instanceof Date){put('date',v.getTime());return}
  put(Array.isArray(v)?'array':'proto',Array.isArray(v)?v.length:(Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object'))
  const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);walk(v[k])}
 }
 walk(deserialize(b));return {graph:h.digest('hex'),objects:next}
}

const bytes=fs.readFileSync(spec.path)
const startGraph=digestGraph(bytes);assert.deepEqual(startGraph,spec.startGraph)
const w=decode(bytes);assert(w instanceof World);useSize(w.n);assert.equal(w.tick,7200);assert.equal(w.win,-1)
assert.deepEqual(w.room.aiTargets??null,spec.roomOption);assert(w.players.every(p=>p.mind?.limit===spec.expectedLimit))
const models=['hq','townCenter','farm','field','lumber','mine','market','port','oil','refinery','university']
function economic(world){
 return world.players.map(p=>{
  const own=world.owned.filter(o=>o.i===p.id&&o.hp>0),rr=world.results.rows[p.id]
  return {tick:world.tick,dead:!!p.dead,liveScore:scores(world,p.id).reduce((a,b)=>a+b,0),exitScore:rr.total??null,exit:rr.end===undefined?null:{tick:rr.end,workers:rr.workers,pop:rr.pop,era:rr.era},workers:own.filter(o=>o.k==='worker').length,pop:p.used,pending:p.pending,cap:p.cap,era:p.era,studies:Object.values(p.tech).filter(Boolean).length,stock:p.stock.slice(),spend:p.record?.spent??null,income:rr.income.slice(),productive:models.map(k=>own.filter(o=>o.k===k&&!o.build&&!o.plan).length)}
 })
}
function aggregate(world,rows){
 const paid=world.owned.filter(o=>o.i>=0&&o.hp>0&&!o.b&&!o.support&&!types[o.k]?.transient).length
 const sum=f=>rows.reduce((n,x)=>n+f(x),0)
 return {tick:world.tick,alive:rows.filter(x=>!x.dead).length,paidActors:paid,workers:sum(x=>x.workers),used:sum(x=>x.pop),pending:sum(x=>x.pending),creditedRaw:sum(x=>x.income.slice(0,3).reduce((n,y)=>n+y,0)),netSpent:sum(x=>x.spend),productive:sum(x=>x.productive.reduce((n,y)=>n+y,0))}
}
const segments=[],startAggregate=aggregate(w,economic(w))
const originalRecount=Object.getOwnPropertyDescriptor(World.prototype,'recount');assert(originalRecount&&typeof originalRecount.value==='function'&&originalRecount.configurable)
let timingActive=false,depth=0,registry=null
const emptyRegistry=()=>({calls:0,outerCalls:0,nestedCalls:0,cpuUserMicros:0,cpuSystemMicros:0,wallMs:0})
if(spec.observeRegistry)Object.defineProperty(World.prototype,'recount',{...originalRecount,value:function(...args){if(!timingActive)return originalRecount.value.apply(this,args);registry.calls++;if(depth){registry.nestedCalls++;return originalRecount.value.apply(this,args)}registry.outerCalls++;depth++;const cpu0=process.cpuUsage(),wall0=performance.now();try{return originalRecount.value.apply(this,args)}finally{const wall=performance.now()-wall0,cpu=process.cpuUsage(cpu0);registry.cpuUserMicros+=cpu.user;registry.cpuSystemMicros+=cpu.system;registry.wallMs+=wall;depth--}}})
const memory=()=>{const m=process.memoryUsage();return {rss:m.rss,heapTotal:m.heapTotal,heapUsed:m.heapUsed,external:m.external,arrayBuffers:m.arrayBuffers}}
for(const end of [7800,8400]){
 const before=w.tick,memBefore=memory();registry=emptyRegistry();let gcCount=0,gcDurationMs=0,windowStart=Infinity,windowEnd=-Infinity
 const gcObserver=new PerformanceObserver(list=>{for(const entry of list.getEntries())if(entry.startTime>=windowStart&&entry.startTime<=windowEnd){gcCount++;gcDurationMs+=entry.duration}});gcObserver.observe({entryTypes:['gc']});
 const cpu0=process.cpuUsage(),wall0=performance.now();windowStart=wall0;timingActive=true
 try{while(w.tick<end&&w.win===-1){w.step();w.results.record(w)}}finally{timingActive=false}
 windowEnd=performance.now();const wallMs=windowEnd-wall0,cpu=process.cpuUsage(cpu0)
 await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));gcObserver.disconnect();const memAfter=memory()
 assert.equal(w.tick,end);assert.equal(w.win,-1);assert.equal(depth,0);if(spec.observeRegistry)assert(registry.calls>0&&registry.outerCalls>0)
 const rows=economic(w),sampleSha=sha(rows)
 assert.equal(sampleSha,spec.samplesSha[end],'Exact prior unrestricted economic sample differs')
 segments.push({from:before,to:end,ticks:end-before,wallMs,cpuUserMicros:cpu.user,cpuSystemMicros:cpu.system,registry:spec.observeRegistry?{...registry}:null,memoryBefore:memBefore,memoryAfter:memAfter,gc:{count:gcCount,durationMs:gcDurationMs},receiptSha:sampleSha,aggregate:aggregate(w,rows)})
}
if(spec.observeRegistry)Object.defineProperty(World.prototype,'recount',originalRecount)
assert.equal(World.prototype.recount,originalRecount.value)
const endBytes=Buffer.from(encode(w)),endGraph=digestGraph(endBytes)
assert.deepEqual(endGraph,spec.endGraph,'Exact prior unrestricted endpoint decoded graph/RNG differs')
const restored=decode(endBytes);useSize(restored.n);assert.equal(restored.tick,w.tick)
for(let i=0;i<60&&w.win===-1&&restored.win===-1;i++){w.step();w.results.record(w);restored.step();restored.results.record(restored)}
assert.equal(w.tick,restored.tick);assert.equal(w.win,restored.win)
const directBytes=Buffer.from(encode(w)),restoreBytes=Buffer.from(encode(restored)),directGraph=digestGraph(directBytes),restoredGraph=digestGraph(restoreBytes)
assert.deepEqual(directGraph,restoredGraph,'Native repeat restore decoded graph differs')
console.log(JSON.stringify({arm:spec.arm,observedRegistry:spec.observeRegistry,startGraph,startAggregate,endGraph,segments,continuation:{tick:w.tick,win:w.win,graph:directGraph,rawEqual:directBytes.equals(restoreBytes)}}))
