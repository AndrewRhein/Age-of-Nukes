// Ephemeral QA-only worker nearest-boundary probe. No World state, no
// product route memo, no non-worker call-site change. Captured inputs are
// numeric copies plus identity of the already-built immutable region map.
import assert from 'node:assert/strict'
import {nearest} from './regions.mjs'
const LIMIT=256
const mode=process.env.AON_QA_NEAREST_MODE
assert(mode==='baseline'||mode==='memo')
const queries=[],actual=[],ids=new WeakMap()
let nextId=1
const mapId=m=>{if(!ids.has(m))ids.set(m,nextId++);return ids.get(m)}
const numberKey=v=>Object.is(v,-0)?'-0':String(v)
const key=q=>[q.layout,q.owner,q.id,q.n,q.x,q.y,q.wide,q.half].map(numberKey).join('|')
const valid=q=>q.map&&typeof q.map==='object'&&Number.isSafeInteger(q.layout)&&Number.isSafeInteger(q.owner)&&Number.isSafeInteger(q.id)&&q.id>0&&Number.isSafeInteger(q.n)&&q.n>0&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&Number.isFinite(q.wide)&&Number.isFinite(q.half)&&q.wide>=0&&q.half>=0&&q.map.labels&&q.map.edges?.[q.id]
const original=q=>nearest(q.map,q.id,q.n,{x:q.x,y:q.y},q.wide,q.half)
function newMemo(){
 const cache=new WeakMap(),perMap=[]
 const stats={hits:0,misses:0,fullMisses:0,fallbacks:0,maxEntriesPerMap:0,maps:0,totalStored:0,totalKeyBytes:0}
 const get=q=>{
  if(!valid(q)){stats.fallbacks++;return {value:original(q),hit:false,fallback:true}}
  let r=cache.get(q.map)
  if(!r){
   r={entries:new Map(),stat:{mapId:mapId(q.map),firstLayout:q.layout,hits:0,misses:0,fullMisses:0,entries:0,keyBytes:0,firstWasHit:null}}
   cache.set(q.map,r);stats.maps++;perMap.push(r.stat)
  }
  const k=key(q),cached=r.entries.get(k)
  if(cached!==undefined){
   stats.hits++;r.stat.hits++
   if(r.stat.firstWasHit===null)r.stat.firstWasHit=true
   return {value:cached,hit:true,fallback:false}
  }
  stats.misses++;r.stat.misses++
  if(r.stat.firstWasHit===null)r.stat.firstWasHit=false
  const value=original(q)
  if(r.entries.size<LIMIT){
   r.entries.set(k,value);stats.totalStored++;const bytes=Buffer.byteLength(k);stats.totalKeyBytes+=bytes
   r.stat.entries=r.entries.size;r.stat.keyBytes+=bytes
   stats.maxEntriesPerMap=Math.max(stats.maxEntriesPerMap,r.entries.size)
  }else{stats.fullMisses++;r.stat.fullMisses++}
  assert(r.entries.size<=LIMIT)
  return {value,hit:false,fallback:false}
 }
 return {get,stats,perMap}
}
const gameplayMemo=newMemo()
const ms=c=>{const d=process.cpuUsage(c);return (d.user+d.system)/1000}
const stats=a=>{
 if(!a.length)return null
 const s=[...a].sort((x,y)=>x-y),n=s.length,r=x=>+x.toFixed(5)
 return {p50:r((s[(n-1)>>1]+s[n>>1])/2),p95:r(s[Math.ceil(n*.95)-1]),max:r(s.at(-1)),samples:n}
}
export function qaWorkerNearest(map,id,n,o,wide,half,owner,layout,tick){
 const q={map,id,n,x:o.x,y:o.y,wide,half,owner,layout,tick}
 // Keep exact actual argument copies; the immutable map reference is
 // retained only by the QA capture, not by the proposed WeakMap cache.
 const c=process.cpuUsage()
 const r=mode==='memo'?gameplayMemo.get(q):{value:nearest(map,id,n,o,wide,half),hit:false,fallback:false}
 const usec=ms(c)
 queries.push(q)
 actual.push({mapId:mapId(map),layout,tick,owner,id,x:q.x,y:q.y,wide,half,value:r.value,hit:r.hit,fallback:r.fallback,cpuMs:usec})
 return r.value
}
function grouped(seq,field){
 const out={}
 for(const q of seq)(out[q[field]]??=[]).push(q)
 return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,{calls:v.length,hits:v.filter(q=>q.hit).length,cpuMs:stats(v.map(q=>q.cpuMs)),missCpuMs:stats(v.filter(q=>!q.hit).map(q=>q.cpuMs)),hitCpuMs:stats(v.filter(q=>q.hit).map(q=>q.cpuMs))}]))
}
function uniqueInputs(list){
 const seen=new Set(),out=[]
 for(const q of list){
  if(!valid(q))continue
  const k=mapId(q.map)+'|'+key(q)
  if(seen.has(k))continue
  seen.add(k);out.push(q)
 }
 return out
}
function pairedReplay(label,list,warm=5,samples=24){
 assert(list.length>0)
 const expected=list.map(original),cpu=[[],[]],ratios=[],summary=[]
 const preGc=typeof global.gc==='function';if(preGc)global.gc()
 const before=process.memoryUsage().heapUsed
 for(let j=-warm;j<samples;j++){
  const pair=[]
  const order=j%2===0?[0,1]:[1,0]
  for(const k of order){
   const memo=k?newMemo():null
   const c=process.cpuUsage()
   const results=k?list.map(q=>memo.get(q).value):list.map(original)
   const duration=ms(c)
   assert.deepEqual(results,expected,'exact pure nearest replay '+label)
   if(k){
    assert(memo.stats.maxEntriesPerMap<=LIMIT&&memo.perMap.every(x=>x.firstWasHit===false),'bounded per-map fresh memo')
    summary.push(memo.stats)
   }
   if(j>=0){cpu[k].push(duration/list.length);pair[k]=duration}
  }
  if(j>=0)ratios.push(pair[1]/Math.max(.001,pair[0]))
 }
 if(preGc)global.gc()
 const after=process.memoryUsage().heapUsed
 const last=summary.at(-1)
 return {label,queries:list.length,warmup:warm,samples,cpuMsPerQuery:cpu.map(stats),pairedBatchRatio:stats(ratios),actualCap:LIMIT,representativeMemo:last,exactEveryQuery:true,observedHeapBeforeBytes:before,observedHeapAfterBytes:after,memoryNote:'global process estimate after optional GC; captures/measurement arrays exist in both paths; actual cap and numeric key bytes are exact, not JS object footprint'}
}
function overflowInputs(){
 const q=queries.find(valid)
 assert(q,'real captured map')
 const out=[],n=q.n
 // Actual region map, staged distinct query coordinates outside source
 // region where possible. No World movement/orders/layout changes.
 for(let i=0;i<q.map.labels.length&&out.length<512;i++){
  if(q.map.labels[i]===q.id)continue
  out.push({...q,x:i%n+.5,y:Math.floor(i/n)+.5})
 }
 if(out.length<512)for(let i=0;i<q.map.labels.length&&out.length<512;i++){
  if(q.map.labels[i]!==q.id)continue
  out.push({...q,x:i%n+.5,y:Math.floor(i/n)+.5})
 }
 assert(out.length===512,'staged unique actual-map targets')
 return out
}
function boundaryChecks(){
 const q=queries.find(valid),memo=newMemo()
 assert(q)
 const r1=memo.get(q),r2=memo.get(q)
 assert(!r1.hit&&r2.hit&&r1.value===r2.value&&r1.value===original(q))
 const otherOwner={...q,owner:q.owner+1}
 const wo=memo.get(otherOwner);assert(!wo.hit&&wo.value===original(otherOwner),'owner exact key')
 const newLayout={...q,layout:q.layout+1}
 const wl=memo.get(newLayout);assert(!wl.hit&&wl.value===original(newLayout),'layout exact key')
 const otherRegion=q.map.edges.findIndex((a,i)=>i>0&&i!==q.id&&a.length>0)
 let regionChange=null
 if(otherRegion>0){
  const r={...q,id:otherRegion}
  const z=memo.get(r);assert(!z.hit&&z.value===original(r),'region ID exact key')
  regionChange={id:otherRegion,miss:!z.hit}
 }
 const otherMap=queries.find(x=>x.map!==q.map&&valid(x))
 assert(otherMap,'actual distinct region map after obstruction/harvest')
 const om=memo.get(otherMap)
 assert(!om.hit&&om.value===original(otherMap),'actual new region identity fresh')
 return {sameHit:r2.hit,ownerMiss:!wo.hit,layoutMiss:!wl.hit,regionChange,newMapMiss:!om.hit,firstMapId:mapId(q.map),laterMapId:mapId(otherMap.map),layouts:[q.layout,otherMap.layout],exact:true}
}
export function qaFinalize(doReplay){
 const firstByMap=new Map(),layoutMaps=new Map()
 for(const a of actual){
  if(!firstByMap.has(a.mapId))firstByMap.set(a.mapId,a)
  if(!layoutMaps.has(a.layout))layoutMaps.set(a.layout,new Set())
  layoutMaps.get(a.layout).add(a.mapId)
 }
 const firsts=[...firstByMap.values()].map(a=>({mapId:a.mapId,layout:a.layout,owner:a.owner,id:a.id,hit:a.hit}))
 if(mode==='memo')assert(firsts.every(a=>!a.hit),'every actual region map starts cold')
 const summary={mode,actualCalls:actual.length,actualCpuMs:stats(actual.map(a=>a.cpuMs)),actualHitCpuMs:stats(actual.filter(a=>a.hit).map(a=>a.cpuMs)),actualMissCpuMs:stats(actual.filter(a=>!a.hit).map(a=>a.cpuMs)),byLayout:grouped(actual,'layout'),byTick:grouped(actual,'tick'),firstActualQueryPerMap:firsts,actualLayoutMapIds:Object.fromEntries([...layoutMaps].map(([k,v])=>[k,[...v]])),gameplayMemo:gameplayMemo.stats,perMap:gameplayMemo.perMap,cap:LIMIT,orderedQueries:actual.map(({cpuMs,hit,fallback,...x})=>x)}
 if(doReplay){
  const distinct=uniqueInputs(queries),overflow=overflowInputs()
  summary.purePaired=[pairedReplay('actual captured existing civilian query sequence',queries),pairedReplay('actual unique captured queries only',distinct),pairedReplay('staged 512 distinct targets on actual map then saturated last32 repeat',[...overflow,...overflow.slice(-32)])]
  summary.explicitFreshInputChecks=boundaryChecks()
 }
 return summary
}
