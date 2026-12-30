// QA-only CPU profile of actual ordinary worker move/gather/haul operations
// in a local generated peaceful authored setup; no public network or combat.
// Independent processes must produce the same route/order/serialized graphs.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL,fileURLToPath} from 'node:url'
const source=resolve(process.argv[2]||'.'),engine=join(source,'engine')
const load=name=>import(pathToFileURL(join(engine,name)).href)
const hash=v=>createHash('sha256').update(v instanceof Uint8Array?v:JSON.stringify(v)).digest('hex')
// Canonical ordered graph traversal, including alias/back references,
// array holes/key order, ordered Map/Set, typed-array bytes and exact scalars.
// The raw V8 byte stream is reported independently, never mistaken for
// logical World graph identity if packing representations can differ.
function orderedGraphDigest(root){
 const h=createHash('sha256'),seen=new Map()
 const token=(tag,v='')=>{const b=Buffer.from(String(v));h.update(tag+':'+b.length+':');h.update(b)}
 const walk=v=>{
  if(v===null){token('null');return}
  const t=typeof v
  if(t!=='object'){
   if(t==='number')token(t,Object.is(v,-0)?'-0':String(v))
   else if(t==='undefined')token(t)
   else if(t==='string'||t==='boolean'||t==='bigint')token(t,v)
   else throw Error('unexpected serialized primitive '+t)
   return
  }
  if(seen.has(v)){token('ref',seen.get(v));return}
  const id=seen.size;seen.set(v,id);token('object-id',id)
  if(ArrayBuffer.isView(v)){
   token('view',v.constructor.name);token('byte-length',v.byteLength)
   token('length',v.length??'data-view')
   const bytes=Buffer.from(v.buffer,v.byteOffset,v.byteLength);h.update(bytes);return
  }
  if(v instanceof ArrayBuffer){token('array-buffer',v.byteLength);h.update(Buffer.from(v));return}
  if(v instanceof Date){token('date',v.getTime());return}
  if(v instanceof Map){token('map',v.size);for(const [k,x] of v){walk(k);walk(x)}return}
  if(v instanceof Set){token('set',v.size);for(const x of v)walk(x);return}
  if(Array.isArray(v))token('array-length',v.length)
  else token('prototype',Object.getPrototypeOf(v)?.constructor?.name??'null')
  const keys=Object.keys(v);token('keys',keys.length)
  for(const key of keys){token('key',key);walk(v[key])}
 }
 walk(root);return h.digest('hex')
}
const stats=a=>{
 if(!a.length)return null
 const s=[...a].sort((x,y)=>x-y),n=s.length,r=x=>+x.toFixed(4)
 return {p50:r((s[(n-1)>>1]+s[n>>1])/2),p95:r(s[Math.ceil(n*.95)-1]),max:r(s.at(-1)),samples:n}
}
if(process.argv[3]!=='child'){
 assert.equal(process.env.CIVS,'none');assert.equal(process.version,'v22.17.0')
 const oldSource=resolve(process.argv[3]||'')
 assert(process.argv[3],'supply exact unchanged baseline repository path')
 const script=fileURLToPath(import.meta.url)
 const compare=(a,b,dir,modeA,modeB,label)=>{
  const normalize=x=>({...x,graphs:x.graphs.map(({rawGraphHash,...g})=>g)})
  assert.deepEqual(normalize(a.parity),normalize(b.parity),label+' independent route/order/state summaries diverged')
  assert.deepEqual(a.orderedNearest,b.orderedNearest,label+' exact actual nearest query inputs/results')
  const savedGraphs=[]
  for(let j=0;j<a.parity.graphs.length;j++){
   const bytesA=readFileSync(join(dir,modeA+'-'+j+'.bin')),bytesB=readFileSync(join(dir,modeB+'-'+j+'.bin'))
   const da=deserialize(bytesA),db=deserialize(bytesB),name=a.parity.graphs[j].label
   const orderedA=orderedGraphDigest(da),orderedB=orderedGraphDigest(db)
   const deep=isDeepStrictEqual(da,db),ordered=orderedA===orderedB
   if(!deep||!ordered)console.log(JSON.stringify({failedCompleteSavedGraph:name,deep,ordered,orderedA,orderedB,rawA:hash(bytesA),rawB:hash(bytesB)}))
   assert(deep&&ordered,label+' actual complete ordered alias World graph mismatch: '+name)
   assert.equal(hash(bytesA),a.parity.graphs[j].rawGraphHash);assert.equal(hash(bytesB),b.parity.graphs[j].rawGraphHash)
   savedGraphs.push({label:name,orderedGraphDigest:orderedA,strictDeepGraph:true,strictOrderedAliasGraph:true,rawBytesEqual:bytesA.equals(bytesB),rawBaselineHash:hash(bytesA),rawCandidateHash:hash(bytesB)})
  }
  return {parity:normalize(a.parity),savedGraphs,exactOrderedNearestDigest:hash(a.orderedNearest)}
 }
 for(const [seats,size,count] of [[2,'small',30],[12,'colossal',2000]]){
  const dir=mkdtempSync(join(tmpdir(),'aon-worker-nearest-product-'))
  const run=(mode,repo,save='',meta='')=>{
   const args=[script,repo,'child',String(seats),size,String(count),mode,dir,source,save,meta]
   const p=spawnSync(process.execPath,['--expose-gc',...args],{env:process.env,encoding:'utf8',maxBuffer:32*1024*1024,timeout:180000})
   if(p.status!==0){console.log(p.stdout,p.stderr);throw Error('independent '+mode+' failed: '+p.status+' '+p.signal)}
   const line=p.stdout.trim().split('\n').findLast(s=>s.startsWith('{"result":'))
   assert(line,'independent result missing');return JSON.parse(line).result
  }
  try{
   const old=run('baseline',oldSource),now=run('candidate',source)
   const initial=compare(old,now,dir,'baseline','candidate','uninterrupted actual original/current')
   assert.deepEqual(old.resumeMeta,now.resumeMeta,'exact civilian replay inputs')
   const save=join(dir,'baseline-3.bin'),meta=JSON.stringify(old.resumeMeta)
   const oldResume=run('baseline-resume',oldSource,save,meta),newResume=run('candidate-resume',source,save,meta)
   const resumed=compare(oldResume,newResume,dir,'baseline-resume','candidate-resume','actual original save decoded and civilian orders replayed')
   for(const mode of ['baseline-resume','candidate-resume']){
    const a=deserialize(readFileSync(join(dir,mode+'-3.bin'))),b=deserialize(readFileSync(join(dir,'baseline-6.bin')))
    assert(isDeepStrictEqual(a,b)&&orderedGraphDigest(a)===orderedGraphDigest(b),'old save replay also matches uninterrupted exact graph: '+mode)
   }
   console.log(JSON.stringify({fixture:'actual peaceful worker nearest product exact original differential and old save replay',seats,size,count,node:process.version,initial,resumed,baselineRouteMetrics:old.metrics,candidateRouteMetrics:now.metrics,pureProductProbe:old.pureProductProbe,uninterruptedOldSaveReplayGraphExact:true,proof:'strict complete ordered/alias/typed graph and exact route/move/nearest order; raw V8 representation explicitly reported; isolated CPU only'}))
  }finally{rmSync(dir,{recursive:true,force:true})}
 }
 console.log('Pass: exact actual civilian worker nearest original/current route and saved old replay graph, product pure measured cache')
 process.exit(0)
}
const seats=Number(process.argv[4]),size=process.argv[5],count=Number(process.argv[6]),mode=process.argv[7],timed=true,saveDir=process.argv[8],candidateSource=process.argv[9],resumeFile=process.argv[10],resumeMeta=process.argv[11]?JSON.parse(process.argv[11]):null
const {World,cell,useSize}=await load('sim.mjs')
const {encode,decode}=await load('save.mjs')
const {deliver}=await load('economy.mjs')
const {workTicks}=await load('gathering.mjs')
const {regionKey,nearest}=await load('regions.mjs')
const {pureProductProbe}=await import(pathToFileURL(join(candidateSource,'tools/worker_nearest_pure_probe.mjs')).href)
const {canonicalScenario,scenarioRoom,BUILTIN_KEYS}=await load('scenario_data.mjs')
const {types}=await load('roster.mjs')
// Actual canonical generated minimal peaceful opening, all seats explicitly
// human in a local World. Online-shaped room is only data; no relay/network.
function makeWorld(){
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian navigation benchmark',description:'Local peaceful village navigation profile',tags:['qa'],
  template:{map:'river-valley',size,seed:42,kind:'generated',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:Array.from({length:seats},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:false,stock:null,era:null,start:null})),
  terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
 const draft=new World(scenarioRoom(s,{watch:true})),occupied=new Set(draft.wild.map(o=>Math.floor(o.x)+Math.floor(o.y)*draft.n))
 for(const [i,p] of draft.players.entries()){
  const [bx,by]=draft.bases[i],target=Math.floor(count/seats)+(i<count%seats?1:0)
  const homes=Math.max(0,Math.ceil((target-p.cap)/8))
  let found=0
  for(let y=Math.floor(by)-38;y<=by+38&&found<homes;y+=2)for(let x=Math.floor(bx)-38;x<=bx+38&&found<homes;x+=2){
   if(x<2||y<2||x>=draft.n-2||y>=draft.n-2)continue
   const spot=draft.snap('home',x+.5,y+.5)
   if(!draft.site('home',spot,i))continue
   let touched=false;draft.footprint(spot,j=>{if(occupied.has(j))touched=true})
   if(touched)continue
   draft.add(i,'home',spot.x,spot.y,false,spot);s.sites.push([i,'home',x,y]);found++
  }
  assert.equal(found,homes,'legal generated housing for workers')
 }
 draft.recount()
 for(const [i,p] of draft.players.entries()){
  const [bx,by]=draft.bases[i],target=Math.floor(count/seats)+(i<count%seats?1:0)
  let found=0
  for(let y=Math.floor(by)-40;y<=by+40&&found<target;y++)for(let x=Math.floor(bx)-40;x<=bx+40&&found<target;x++){
   const j=x+y*draft.n
   if(x<2||y<2||x>=draft.n-2||y>=draft.n-2||occupied.has(j)||!draft.walkable({k:'worker',i},j))continue
   occupied.add(j);s.units.push([i,'worker',x,y]);found++
  }
  assert.equal(found,target,'legal generated workers')
 }
 const {canonical}=canonicalScenario(s)
 const w=new World(scenarioRoom(canonical,{server:{code:'peaceful-path-qa',start:0},members:Array.from({length:seats},(_,i)=>({name:'Seat '+i}))}))
 assert.equal(w.owned.filter(o=>o.k==='worker').length,count)
 assert(w.players.every(p=>!p.bot),'all towns human; no AI or combat orders')
 assert(w.active.every(o=>o.b||o.k==='worker'),'only civilian workers and structures')
 // No wildlife interactions in this controlled civilian-only fixture.
 // Terrain, neutral resources and ordinary navigation stay generated.
 w.wild=[]
 return w
}
const w=resumeFile?decode(readFileSync(resumeFile)):makeWorld()
// Real reload is after World construction selects the map size. A fresh
// independent decoder needs the same existing dimension context.
if(resumeFile)useSize(w.n)
const n=w.n,workers=w.owned.filter(o=>o.k==='worker')
const capture=[],mapIds=new WeakMap();let nextMapId=1
const mapId=m=>{if(!mapIds.has(m))mapIds.set(m,nextMapId++);return mapIds.get(m)}
const bySeat=w.players.map(p=>workers.filter(u=>u.i===p.id))
const nodes=w.objs.filter(o=>o.i<0&&o.hp>0&&o.stock>0&&[0,1,2].includes(o.r))
assert(nodes.length>0)
let phase='staging',depth=0,routeCount=0,outerCount=0,moveCount=0
const metrics={},orderedRoute=createHash('sha256'),orderedMove=createHash('sha256'),graphs=[]
const bucket=()=>metrics[phase]??={route:{},move:{},step:[],routeRequests:{},duplicates:0,nearestRequests:{},nearestDuplicates:0,coldRegionBuilds:0,sharedRegionAliases:0,actualRoutes:0,cachePathMoves:0}
const record=(group,key,v)=>{const b=bucket()[group];(b[key]??=[]).push(v)}
const cpu=()=>process.cpuUsage()
const ms=c=>{const x=process.cpuUsage(c);return (x.user+x.system)/1000}
const routeOriginal=World.prototype.route,moveOriginal=World.prototype.moveTo
World.prototype.route=function(u,o,range,projected=false,busy=null,goals=null){
 if(u.k!=='worker')return routeOriginal.call(this,u,o,range,projected,busy,goals)
 routeCount++
 const top=depth===0,cacheBefore=this.regions?.[regionKey(u)],commonBefore=this.regions?.land
 const start=cell(u.x,u.y),beforeLayout=this.layout
 const key=JSON.stringify([beforeLayout,u.i,u.k,u.x,u.y,o.id??null,o.x,o.y,o.size??null,o.span??null,o.b??null,u.job,range,!!projected,!!busy,!!goals])
 if(top){
  outerCount++;bucket().actualRoutes++
  if(!projected&&!busy&&!goals){
   if(bucket().routeRequests[key])bucket().duplicates++
   bucket().routeRequests[key]=(bucket().routeRequests[key]||0)+1
  }
  // Exact condition under which the existing route loop immediately asks
  // its already-built component map for a civilian nearest boundary.
  if(cacheBefore&&!projected&&!o.diagonal&&!goals&&u.job!=='build'){
   const id=cacheBefore.labels[start]
   if(id&&cacheBefore.labels[cell(o.x,o.y)]!==id){
    const half=o.b||o.i<0?o.size/2:0,wide=o.span?o.span/2:half
    capture.push({map:cacheBefore,id,n:this.n,x:o.x,y:o.y,wide,half,owner:u.i,layout:beforeLayout,tick:this.tick})
    const k=JSON.stringify([beforeLayout,u.i,id,o.x,o.y,wide,half])
    if(bucket().nearestRequests[k])bucket().nearestDuplicates++
    bucket().nearestRequests[k]=(bucket().nearestRequests[k]||0)+1
   }
  }
 }
 orderedRoute.update(JSON.stringify(['begin',u.id,start,u.job,beforeLayout,o.id??null,o.x,o.y,range,!!projected,!!busy,!!goals]))
 depth++
 const c=timed&&top?cpu():null
 let result
 try{result=routeOriginal.call(this,u,o,range,projected,busy,goals)}finally{depth--}
 const after=this.regions?.[regionKey(u)]
 if(top&&timed){
  const label=!cacheBefore&&after?(commonBefore?'shared-label-alias':'cold-label-build'):cacheBefore?'region-label-ready':'no-label-local'
  if(label==='cold-label-build')bucket().coldRegionBuilds++
  if(label==='shared-label-alias')bucket().sharedRegionAliases++
  record('route',label,ms(c))
 }
 orderedRoute.update(JSON.stringify(['end',u.id,result,u.fallback??null,this.layout]))
 return result
}
World.prototype.moveTo=function(u,o,range=.47){
 if(u.k!=='worker')return moveOriginal.call(this,u,o,range)
 moveCount++
 const before=routeCount,hadPath=!!u.path?.length
 const c=timed?cpu():null
 const result=moveOriginal.call(this,u,o,range)
 const did=routeCount!==before,cache=hadPath&&!did&&result===true
 if(cache)bucket().cachePathMoves++
 if(timed)record('move',did?'A-star rebuild':cache?'existing path movement':'other civilian movement',ms(c))
 orderedMove.update(JSON.stringify([u.id,u.job,o.id??null,o.x,o.y,range,did,cache,result,u.x,u.y,u.path??null,u.routeId??null,u.repath??null]))
 return result
}
const phaseGraph=label=>{
 const bytes=encode(w);writeFileSync(join(saveDir,mode+'-'+graphs.length+'.bin'),bytes)
 const result={label,tick:w.tick,layout:w.layout,rawGraphHash:hash(bytes),ordered:hash(workers.map(u=>[u.id,u.i,u.job,u.source??null,u.target??null,u.resource??null,u.cargo??null,u.carry??null,u.x,u.y,u.dest??null,u.path??null,u.routeId??null,u.repath??null,u.retryAt??null,u.fallback??null,u.task??null])),routeCount,outerCount,moveCount,regionKeys:Object.keys(w.regions||{}).sort()}
 graphs.push(result)
}
const openNear=(u,x,y,radius=12)=>{
 const cx=Math.max(2,Math.min(n-3,Math.floor(x))),cy=Math.max(2,Math.min(n-3,Math.floor(y)))
 for(let r=0;r<=radius;r++)for(let yy=cy-r;yy<=cy+r;yy++)for(let xx=cx-r;xx<=cx+r;xx++){
  if(xx<2||yy<2||xx>=n-2||yy>=n-2||Math.max(Math.abs(xx-cx),Math.abs(yy-cy))!==r)continue
  if(w.walkable(u,xx+yy*n))return {x:xx+.5,y:yy+.5}
 }
 return null
}
const issue=(u,o)=>w.command(u.i,{kind:'go',what:'line',ids:[u.id],target:o.id||0,x:Math.round(o.x*100),y:Math.round(o.y*100),queue:false})
let sentinel,harvestTree,harvestPlace,moveOrders=0,gatherOrders=0,stagedCargo=0,longOrders=0
let moveWorkers=[]
function run(label,ticks){
 phase=label
 for(let t=0;t<ticks;t++)w.step()
 phaseGraph(label)
}
if(!resumeMeta){
const occ=new Set(workers.map(u=>cell(u.x,u.y)))
sentinel=bySeat[0][0]
const nearTrees=nodes.filter(o=>o.r===1).sort((a,b)=>Math.hypot(a.x-w.players[0].origin.x,a.y-w.players[0].origin.y)-Math.hypot(b.x-w.players[0].origin.x,b.y-w.players[0].origin.y)||a.id-b.id)

for(const o of nearTrees){
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const gap=o.size/2+.20,x=o.x+dx*gap,y=o.y+dy*gap,j=cell(x,y)
  if(j>=0&&j<n*n&&!occ.has(j)&&w.walkable(sentinel,j)&&w.block[j]!==o.id){harvestTree=o;harvestPlace={x,y};break}
 }
 if(harvestTree)break
}
assert(harvestTree,'actual generated timber and adjacent legal civilian harvest tile')
sentinel.x=harvestPlace.x;sentinel.y=harvestPlace.y
w.recount()
phaseGraph('actual opening and staged near-completion sentinel')
phase='ordinary-orders'

for(const [i,crew] of bySeat.entries()){
 const origin=w.players[i].origin
 const localNodes=nodes.filter(o=>o!==harvestTree).sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y)||a.id-b.id).slice(0,12)
 assert(localNodes.length)
 for(const [j,u] of crew.entries()){
  if(u===sentinel)continue
  if(j===0||j===1){
   // Ordinary far civilian move on a generated river map. Destination
   // is a real walkable tile on the opposite side, no attack order.
   const dest=openNear(u,n-origin.x,n-origin.y,24)
   if(dest){issue(u,dest);moveWorkers.push(u);moveOrders++;longOrders++;continue}
  }
  if(j%5===0){
   // Benchmark staged carried materials, no fabricated economy outcome:
   // ordinary deliver chooses the team's real existing civilian depot.
   u.cargo=9;u.carry=2;u.resource=2
   deliver(w,u)
   if(u.job==='return'){stagedCargo++;continue}
   u.cargo=0;u.carry=0
  }
  if(j%2===0){
   const dest=localNodes[j%localNodes.length]
   issue(u,dest);gatherOrders++;continue
  }
  const offsets=[[13,6],[-14,7],[10,-13],[-11,-15],[20,2]]
  const [dx,dy]=offsets[j%offsets.length]
  const dest=openNear(u,u.x+dx,u.y+dy)
  if(dest){issue(u,dest);moveOrders++;moveWorkers.push(u)}
 }
}
assert(moveOrders>0&&gatherOrders>0&&stagedCargo>0)
phaseGraph('ordinary move/gather/return orders')
run('initial actual route rebuild',4)
run('existing actual path movement before changes',6)
}else{
 assert(resumeFile&&w.tick===10,'actual frozen original old save checkpoint')
 sentinel=w.ids[resumeMeta.sentinel]
 harvestTree=w.ids[resumeMeta.harvestTree]
 moveWorkers=resumeMeta.moveWorkers.map(id=>w.ids[id])
 ;({moveOrders,gatherOrders,stagedCargo,longOrders}=resumeMeta)
 assert(sentinel&&harvestTree&&moveWorkers.every(Boolean),'exact old saved worker/target IDs')
 phaseGraph('decoded actual old save')
}
const checkpointMeta={sentinel:sentinel.id,harvestTree:harvestTree.id,moveWorkers:moveWorkers.map(u=>u.id),moveOrders,gatherOrders,stagedCargo,longOrders}
phase='civic and harvest obstruction'
const layoutBefore=w.layout,buildings=[]
const occupiedNow=new Set(workers.map(u=>cell(u.x,u.y)))
for(const u of moveWorkers){
 if(!u.path?.length||buildings.some(o=>o.i===u.i))continue
 for(const j of [u.path[0],u.path.at(-1)]){
  const spot=w.snap('home',j%n+.5,(j/n|0)+.5)
  if(!w.site('home',spot,u.i))continue
  let touched=false,contains=false
  w.footprint(spot,k=>{if(occupiedNow.has(k))touched=true;if(k===j)contains=true})
  if(touched||!contains)continue
  const b=w.add(u.i,'home',spot.x,spot.y,false,spot)
  assert(!w.walkable(u,j),'actual civilian obstruction made path tile unwalkable')
  buildings.push({i:u.i,id:b.id,worker:u.id,blockedTile:j})
  break
 }
 if(buildings.length>=Math.min(4,seats))break
}
assert(buildings.length>0&&w.layout>layoutBefore,'actual civilian completed home fixture obstruction changes layout')
const blocked=moveWorkers.filter(u=>u.path?.length&&(!w.walkable(u,u.path[0])||!w.walkable(u,u.path.at(-1)))).length
assert(blocked>0,'actual existing civilian routes became blocked by homes')
const treeBefore=harvestTree.stock
issue(sentinel,harvestTree)
assert.equal(sentinel.job,'gather','actual ordinary civilian gather order')
sentinel.busy=workTicks(w.players[sentinel.i],1) // staged progress, actual next harvest/deposit remains normal
w.recount()
phaseGraph('actual home obstruction plus staged civilian gather progress')
run('actual route rebuild and finite harvest after obstruction',4)
assert(harvestTree.stock<treeBefore,'actual civilian harvest took finite timber stock')
const harvest={treeId:harvestTree.id,stockBefore:treeBefore,stockAfter:harvestTree.stock,workerId:sentinel.id}
run('existing actual path movement after changes',8)
const residents=workers.filter(u=>u.job==='move'||u.job==='gather'||u.job==='return').length
const delivered=w.players.reduce((s,p)=>s+(p.delivered||[]).reduce((q,v)=>q+v,0),0)
const parity={seats,size,count,map:n,generatedNodes:nodes.length,moveOrders,gatherOrders,stagedCargo,longOrders,buildings,blocked,harvest,delivered,residents,graphs,orderedRoutes:orderedRoute.digest('hex'),orderedMoves:orderedMove.digest('hex')}
const m={}
if(timed)for(const [p,x] of Object.entries(metrics))m[p]={routeCpuMs:Object.fromEntries(Object.entries(x.route).map(([k,v])=>[k,stats(v)])),moveCpuMs:Object.fromEntries(Object.entries(x.move).map(([k,v])=>[k,stats(v)])),actualOuterRouteCalls:x.actualRoutes,cachePathMoves:x.cachePathMoves,coldRegionBuilds:x.coldRegionBuilds,sharedRegionAliases:x.sharedRegionAliases,identicalOrdinaryRouteInputDuplicates:x.duplicates,uniqueOrdinaryRouteInputs:Object.keys(x.routeRequests).length,knownRegionNearestRequests:Object.values(x.nearestRequests).reduce((a,b)=>a+b,0),identicalNearestBoundaryInputDuplicates:x.nearestDuplicates,uniqueNearestBoundaryInputs:Object.keys(x.nearestRequests).length}
const orderedNearest=capture.map(q=>[mapId(q.map),q.layout,q.tick,q.owner,q.id,q.n,q.x,q.y,q.wide,q.half,nearest(q.map,q.id,q.n,{x:q.x,y:q.y},q.wide,q.half)])
const productMetrics=mode==='baseline'?pureProductProbe(capture):null
console.log(JSON.stringify({result:{parity,metrics:m,resumeMeta:checkpointMeta,orderedNearest,pureProductProbe:productMetrics}}))
