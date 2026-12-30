// Read-only actual captured pure nearest probes for the worker-only cache.
// Calls the product helper directly, not a reimplemented memo.
import assert from 'node:assert/strict'
import {nearest,workerNearest,WORKER_NEAREST_LIMIT} from '../engine/regions.mjs'
assert.equal(WORKER_NEAREST_LIMIT,256)
const cpu=()=>process.cpuUsage()
const ms=c=>{const d=process.cpuUsage(c);return (d.user+d.system)/1000}
const stats=a=>{
 const s=[...a].sort((x,y)=>x-y),n=s.length,r=x=>+x.toFixed(5)
 return {p50:r((s[(n-1)>>1]+s[n>>1])/2),p95:r(s[Math.ceil(n*.95)-1]),max:r(s.at(-1)),samples:n}
}
const old=q=>nearest(q.map,q.id,q.n,{x:q.x,y:q.y},q.wide,q.half)
const now=q=>workerNearest(q.map,q.id,q.n,{x:q.x,y:q.y},q.wide,q.half,q.owner,q.layout)
const numberKey=v=>Object.is(v,-0)?'-0':String(v)
const key=q=>[q.layout,q.owner,q.id,q.n,q.x,q.y,q.wide,q.half].map(numberKey).join('|')
const boundary=q=>q.map.labels[Math.max(0,Math.ceil(q.x)-1)+Math.max(0,Math.ceil(q.y)-1)*q.n]!==q.id
function uniqueInputs(list){
 const seen=new WeakMap(),out=[]
 for(const q of list){
  let keys=seen.get(q.map);if(!keys){keys=new Set();seen.set(q.map,keys)}
  const k=key(q);if(keys.has(k))continue
  keys.add(k);out.push(q)
 }
 return out
}
function prepared(list){
 // New identity for each immutable actual region map per pair, same
 // labels/ordered edges and query inputs. No mutation or stored snapshots.
 const identities=new Map()
 return list.map(q=>{
  let map=identities.get(q.map)
  if(!map){map={labels:q.map.labels,edges:q.map.edges};identities.set(q.map,map)}
  return {...q,map}
 })
}
function exactCounts(list){
 const ids=new WeakMap(),per=[]
 let hits=0,misses=0,fullMisses=0,stored=0,keyBytes=0,maxEntries=0
 for(const q of list){
  let r=ids.get(q.map);if(!r){r={keys:new Set(),hits:0,misses:0,fullMisses:0,keyBytes:0};ids.set(q.map,r);per.push(r)}
  const k=key(q)
  if(r.keys.has(k)){hits++;r.hits++;continue}
  misses++;r.misses++
  if(r.keys.size<WORKER_NEAREST_LIMIT){const bytes=Buffer.byteLength(k);r.keys.add(k);r.keyBytes+=bytes;stored++;keyBytes+=bytes;maxEntries=Math.max(maxEntries,r.keys.size)}
  else{fullMisses++;r.fullMisses++}
 }
 return {hits,misses,fullMisses,stored,keyBytes,maxEntries,regionMaps:per.length,cap:WORKER_NEAREST_LIMIT,note:'exact input-key/cap accounting; product cache itself is private weak storage, verified by separate iterator-spy cap tests'}
}
function paired(label,list){
 assert(list.length)
 const expected=list.map(old),samples=[[],[]],ratios=[]
 if(typeof global.gc==='function')global.gc()
 const before=process.memoryUsage().heapUsed
 for(let j=-5;j<24;j++){
  const inputs=prepared(list),pair=[]
  for(const k of j%2===0?[0,1]:[1,0]){
   const c=cpu()
   const values=inputs.map(k?now:old)
   const elapsed=ms(c)
   assert.deepEqual(values,expected,'actual exact product pure nearest: '+label)
   if(j>=0){samples[k].push(elapsed/list.length);pair[k]=elapsed}
  }
  if(j>=0)ratios.push(pair[1]/Math.max(.001,pair[0]))
 }
 if(typeof global.gc==='function')global.gc()
 const after=process.memoryUsage().heapUsed
 return {label,queries:list.length,warmup:5,samples:24,cpuMsPerQuery:samples.map(stats),pairedBatchRatio:stats(ratios),exactEveryQuery:true,exactKeyAccounting:exactCounts(list),observedGlobalHeapBeforeBytes:before,observedGlobalHeapAfterBytes:after,memoryNote:'process-wide/noisy GC observation, exact cap and key storage separate, not actual heap footprint'}
}
function stagedDistinct(q,count){
 const out=[]
 for(let j=0;j<q.map.labels.length&&out.length<count;j++)if(q.map.labels[j]!==q.id)out.push({...q,x:j%q.n+.5,y:Math.floor(j/q.n)+.5})
 assert.equal(out.length,count,'actual map enough outside-region distinct targets')
 return out
}
function spyMap(map){
 const counts=new Map()
 const edges=map.edges.map((row,id)=>({[Symbol.iterator](){counts.set(id,(counts.get(id)||0)+1);return row[Symbol.iterator]()}}))
 return {map:{labels:map.labels,edges},count:id=>counts.get(id)||0}
}
function explicit(productQueries){
 const q=productQueries.find(boundary)
 assert(q,'actual captured nearest boundary scan input')
 const spy=spyMap(q.map),a={...q,map:spy.map}
 assert.equal(now(a),old(q));assert.equal(spy.count(q.id),1)
 assert.equal(now(a),old(q));assert.equal(spy.count(q.id),1,'actual product repeated query did not rescan')
 const owner={...a,owner:a.owner+1}
 assert.equal(now(owner),old(q));assert.equal(spy.count(q.id),2,'owner fresh key')
 const layout={...a,layout:a.layout+1}
 assert.equal(now(layout),old(q));assert.equal(spy.count(q.id),3,'layout fresh key even if same map object')
 const otherId=q.map.edges.findIndex((r,id)=>id>0&&id!==q.id&&r.length>0)
 assert(otherId>0,'actual generated map has another component')
 const otherBase={...q,id:otherId}
 const otherTarget=stagedDistinct(otherBase,1)[0],other={...otherTarget,map:spy.map}
 assert.equal(now(other),old(otherTarget));assert.equal(spy.count(otherId),1,'different region ID fresh key')
 const otherMap=productQueries.find(x=>x.map!==q.map&&boundary(x))
 assert(otherMap,'actual new region map after civilian obstruction/harvest')
 const otherSpy=spyMap(otherMap.map)
 assert.equal(now({...otherMap,map:otherSpy.map}),old(otherMap))
 assert.equal(otherSpy.count(otherMap.id),1,'actual new map identity starts cold')
 // Invalid metadata and unusual coordinate getters retain the original
 // nearest behavior, not a stale memo entry. Actual World uses data rows.
 const fallback=spyMap(q.map)
 const f={...q,map:fallback.map}
 assert.equal(workerNearest(f.map,f.id,f.n,{x:f.x,y:f.y},f.wide,f.half,undefined,f.layout),old(q))
 assert.equal(workerNearest(f.map,f.id,f.n,{x:f.x,y:f.y},f.wide,f.half,undefined,f.layout),old(q))
 assert.equal(fallback.count(q.id),2,'invalid owner fallback rescans')
 const accessor=spyMap(q.map)
 const o={get x(){return q.x},y:q.y}
 assert.equal(workerNearest(accessor.map,q.id,q.n,o,q.wide,q.half,q.owner,q.layout),old(q))
 assert.equal(workerNearest(accessor.map,q.id,q.n,o,q.wide,q.half,q.owner,q.layout),old(q))
 assert.equal(accessor.count(q.id),2,'unusual coordinate descriptor fallback rescans')
 const saturated=spyMap(q.map),unique=stagedDistinct(q,512)
 for(const x of unique)assert.equal(now({...x,map:saturated.map}),old(x))
 assert.equal(saturated.count(q.id),512)
 assert.equal(now({...unique[0],map:saturated.map}),old(unique[0]))
 assert.equal(saturated.count(q.id),512,'first stored query still cached after cap')
 assert.equal(now({...unique[255],map:saturated.map}),old(unique[255]))
 assert.equal(saturated.count(q.id),512,'entry 256 retained')
 assert.equal(now({...unique[256],map:saturated.map}),old(unique[256]))
 assert.equal(saturated.count(q.id),513,'entry 257 not retained')
 assert.equal(now({...unique[511],map:saturated.map}),old(unique[511]))
 assert.equal(saturated.count(q.id),514,'later unseen query remains uncached')
 return {cap:WORKER_NEAREST_LIMIT,actualBoundaryScanOnceOnHit:true,freshOwner:true,freshLayout:true,freshRegion:true,freshActualMap:true,actualLayouts:[q.layout,otherMap.layout],invalidMetadataFallback:true,unusualCoordinateFallback:true,saturation:{distinct:512,scanCountAfterDistinct:512,firstAnd256thHit:true,entry257And512Miss:true,scanCountAfterRetest:514},exact:true}
}
export function pureProductProbe(capture){
 assert(capture.length,'actual captured region-nearest inputs')
 const distinct=uniqueInputs(capture),q=capture.find(boundary)
 assert(q)
 const over=stagedDistinct(q,512)
 const out=[paired('actual captured existing civilian nearest queries',capture),paired('actual unique captured inputs only',distinct),paired('staged actual-map 512 unique then saturated last32 repeats',[...over,...over.slice(-32)])]
 return {actualCaptured:capture.length,paired:out,explicit:explicit(capture),note:'actual unchanged product workerNearest direct function, no instrumentation/source substitution; exact every result; no FPS'}
}
