// #616 exact authored scenario and World verification, not a mock map.
// No external geography at match start. Run after build_gaul.py.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,scenarioRoom,scenarioTitle,readScenarioTitle,scenarioAnnouncement,announcedHash,hashPrefix} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {access} from '../engine/economy.mjs'
const dir=process.argv[2]||'data',evidence=process.argv[3]||'/tmp/gaul-evidence',canonicalize=process.argv.includes('--canonicalize')
mkdirSync(evidence,{recursive:true})
const meta=JSON.parse(readFileSync(join(dir,'gaul-geography.json'),'utf8')),N=448
const fingerprint=w=>{
 const h=createHash('sha256')
 for(const a of [w.terrain,w.land,w.block,w.fields,w.oilLand])h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 h.update(JSON.stringify([w.tick,w.win,w.random.state,w.bases,[...w.reserves.values()],w.players.map(p=>[p.civ,p.team,p.color,p.stock,p.era,p.used,p.cap,p.tech]),w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.stock,o.job,o.resource,o.source,o.cargo,o.build]),w.scenarioLayout,w.scenarioTriggers]))
 return h.digest('hex')
}
const at=(x,y)=>Math.floor(x)+Math.floor(y)*N
function components(mask,value){
 const labels=new Int32Array(N*N),queue=new Int32Array(N*N),counts=[0];let max=0
 for(let seed=0;seed<labels.length;seed++){
  if((mask[seed]?1:0)!==value||labels[seed])continue
  const id=counts.length;labels[seed]=id;queue[0]=seed;let end=1
  for(let j=0;j<end;j++){
   const p=queue[j],x=p%N
   for(const q of [p-N,p+N,x?p-1:-1,x<N-1?p+1:-1]){
    if(q<0||q>=labels.length||labels[q]||(mask[q]?1:0)!==value)continue
    labels[q]=id;queue[end++]=q
   }
  }
  counts.push(end);if(!max||end>counts[max])max=id
 }
 return {labels,counts,max}
}
let four,common,all=[]
for(const seats of [2,4,12]){
 const file=join(dir,'gaul-'+seats+'.json'),input=readFileSync(file,'utf8'),v=canonicalScenario(input)
 if(canonicalize)writeFileSync(file,v.canonical)
 else assert.equal(input,v.canonical,'Packaged scenario must contain authoritative canonical bytes.')
 assert.equal(v.scenario.seats.length,seats)
 assert(v.scenario.terrain.length<=16384&&v.scenario.resources.length<=2048)
 assert(Buffer.byteLength(v.canonical)<=512*1024)
 assert.equal(v.scenario.triggers.regions.length,16)
 const title=scenarioTitle('AoN2027010105','716c',v.hash,v.scenario.name)
 assert(readScenarioTitle(title,'AoN2027010105','716c'));assert.equal(announcedHash(['Host: '+scenarioAnnouncement(v.hash,5)],hashPrefix(v.hash),5),v.hash)
 const start=performance.now(),members=Array.from({length:seats},(_,i)=>({name:'Seat '+i}))
 const opts={server:{code:'gaul-test',start:1},members}
 const w=new World(scenarioRoom(v.canonical,opts)),loadMs=performance.now()-start
 assert.equal(w.n,N);assert.deepEqual(w.bases,meta.starts.slice(0,seats))
 const p=scenarioPreview(w)
 assert.equal(p.n,N);assert.equal(Buffer.from(p.preview,'base64').length,N*N)
 assert.equal(p.fairness.warnings.length,0)
 assert(p.fairness.rows.every(r=>r.workerExit!==false&&r.stock.every(n=>n>0)&&r.oilStock>0))
 assert.equal(p.authoredRegions.length,16)
 // One common geography across seat variants, including exact water footprint.
 const landHash=createHash('sha256').update(w.land).digest('hex')
 if(common)assert.equal(landHash,common);else common=landHash
 // Exact native shallow-water terrain and logical water/ford course coverage.
 const river=meta.rivers
 const fromRuns=runs=>{
  const mask=new Uint8Array(N*N)
  for(const [x,y,len,k] of runs){assert.equal(k,"water");for(let i=0;i<len;i++)mask[x+i+y*N]=1}
  return mask
 }
 const wet=fromRuns(river.waterRuns),ford=fromRuns(river.fordRuns)
 assert.equal(wet.reduce((a,b)=>a+b),river.waterCells)
 assert.equal(ford.reduce((a,b)=>a+b),river.fordCells)
 const actualPreview=Buffer.from(p.preview,'base64')
 for(let j=0;j<wet.length;j++){
  assert(!(wet[j]&&ford[j]),"Ford cannot simultaneously be wet")
  if(wet[j]){assert.equal(w.land[j],0,"Authored river is not actual native water");assert.equal(w.terrain[j],-1,"Logical river depth stays shallow even in a widened channel");assert(actualPreview[j]<128,"River must remain water in native preview")}
  if(ford[j])assert.equal(w.land[j],1,"Actual ford must be traversable dry terrain")
 }
 const riverCoverage=[]
 for(const r of river.names){
  const rw=fromRuns(r.waterRuns),rf=fromRuns(r.fordRuns),course=new Uint8Array(N*N)
  let count=0
  for(let j=0;j<course.length;j++){if(rw[j])assert(wet[j]);if(rf[j])assert(ford[j]);course[j]=rw[j]|rf[j];count+=course[j]}
  assert.equal(count,r.courseCells)
  assert.equal(r.waterCells+r.fordCells,r.courseCells)
  assert(r.waterCells>=10&&r.waterCells/r.courseCells>.65,r.name+" insufficient continuous wet course")
  const c=components(course,1);assert(c.counts[c.max]>=Math.min(12,r.courseCells),r.name+" fragmented logical channel")
  riverCoverage.push({name:r.name,wet:r.waterCells,ford:r.fordCells,longestCourse:c.counts[c.max]})
 }
 const a=components(w.land,1),b=components(w.land,0)
 const rim=a.labels[0]
 assert.equal(a.counts[rim],N*4-4,'Immutable border must remain isolated from the playable land.')
 assert(w.bases.every(([x,y])=>a.labels[at(x,y)]!==rim))
 assert(p.nodes.every(([x,y])=>a.labels[at(x,y)]!==rim))
 const waterLabels={}
 for(const [name,xy] of Object.entries(meta.waterReferences)){
   const id=b.labels[at(...xy)]
   assert(id,name+' source-water reference is not water in the actual World')
   waterLabels[name]={id,tiles:b.counts[id]}
 }
 // Exclude the native edge gutter for real interior maritime connectivity.
 const interior=w.land.slice()
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(x<3||x>=N-3||y<3||y>=N-3)interior[x+y*N]=1
 const connected=components(interior,0)
 const waterInterior=Object.fromEntries(Object.entries(meta.waterReferences).map(([k,xy])=>[k,connected.labels[at(...xy)]]))
 assert(waterInterior.Atlantic&&waterInterior.Atlantic===waterInterior.Channel,"Atlantic and Channel must be connected by actual interior water")
 assert(waterInterior.Mediterranean&&waterInterior.Mediterranean!==waterInterior.Atlantic,"Separate Mediterranean coast should not connect through land")
 assert.deepEqual(w.bases[0],meta.zones[0].center,"Seat 1 must be the nominal Armorican village")
 for(const z of meta.zones){
  const region=p.authoredRegions.find(r=>r.name===z.name)
  assert(region,"Missing native named local region "+z.name)
 }
 const landStarts=w.bases.map(xy=>({id:a.labels[at(...xy)],tiles:a.counts[a.labels[at(...xy)]]}))
 assert(landStarts.every(x=>x.tiles>=1000),"Every regional starting seat needs a large contiguous building landscape")
 // Each opening must remain substantial and supplied; broad rivers may separate regions until players build bridges.
 assert(river.fordCount<=22,"Too many automatic dry fords")
 for(const [seat,xy] of w.bases.entries()){
  const worker=w.objs.find(o=>o.i===seat&&o.k==="worker")
  assert(worker,"Starting worker missing")
  const nearby=[0,0,0];for(const o of w.objs)if(o.i===-1&&o.r!==undefined&&Math.hypot(o.x-xy[0],o.y-xy[1])<=36&&access(w,worker,o))nearby[o.r]+=o.stock
  assert(nearby.every(n=>n>0),"Starting seat "+seat+" has inaccessible nearby resources")
 }

 const islands=meta.islands.map(o=>a.labels[at(...o.center)])
 assert.equal(new Set(islands).size,meta.islands.length,'Named islands cannot be connected by unintended land bridges.')
 assert(islands.every(i=>i&&a.counts[i]>=280))
 const state=fingerprint(w),other=new World(scenarioRoom(v.canonical,opts))
 assert.equal(fingerprint(other),state,'Same-build matching peers have same exact World.')
 const restored=decode(encode(clone(w)))
 assert.equal(fingerprint(restored),state,'Exact binary save/rejoin World.')
 for(let tick=0;tick<8;tick++){w.step();restored.step()}
 assert.equal(fingerprint(w),fingerprint(restored),'Continuing real simulation after save agrees.')
 const row={seats,sha256:v.hash,canonicalBytes:Buffer.byteLength(v.canonical),runs:v.scenario.terrain.length,resources:v.scenario.resources.length,landHash,loadMs:Math.round(loadMs),fairness:p.fairness,waterTiles:b.counts[b.max],waterLabels,waterInterior,landStarts,riverCoverage,riverCells:river.waterCells,fordCells:river.fordCells,state,afterEight:fingerprint(w)}
 all.push(row);console.log('Pass: Colossal actual World, '+seats+' seats',JSON.stringify(row))
 if(seats===4){four={world:new World(scenarioRoom(v.canonical,{watch:false,seat:0})),land:a,sea:b};writeFileSync(join(evidence,'actual-4-preview.json'),JSON.stringify(p))}
}
// Test actual native World placement rules for substantive island towns on
// disposable copies. This is legal geometry/exit/resource capacity, not a
// claim that all buildings can be purchased immediately or in all eras.
const expansion=[]
for(const island of meta.islands){
 const w=clone(four.world),owner=0,[cx,cy]=island.center,component=four.land.labels[at(cx,cy)]
 const allowed=four.land.labels,sea=four.sea
 const [wx,wy]=island.launchWater
 const choices=(center,max=26)=>{
  const list=[]
  for(let y=Math.max(4,center[1]-max);y<Math.min(N-4,center[1]+max);y++)for(let x=Math.max(4,center[0]-max);x<Math.min(N-4,center[0]+max);x++){
   list.push([x+.5,y+.5,Math.hypot(x+.5-center[0],y+.5-center[1])])
  }
  return list.sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0])
 }
 const place=(k,points,shore=false)=>{
  for(const [x,y] of points){
   const s=w.snap(k,x,y)
   if(!w.site(k,s,owner))continue
   let valid=true,dry=0
   w.footprint(s,j=>{if(w.land[j]){dry++;if(allowed[j]!==component)valid=false}else if(!shore||sea.labels[j]!==sea.max)valid=false})
   if(!dry||!valid)continue
   // One free tile of separation where possible preserves work lanes.
   if(!shore){
    const z=s.size/2,span=(s.span||s.size)/2
    for(let dy=Math.ceil(s.y-z-1);dy<=Math.floor(s.y+z);dy++)for(let dx=Math.ceil(s.x-span-1);dx<=Math.floor(s.x+span);dx++){
     if(dx<=1||dy<=1||dx>=N-1||dy>=N-1)continue
     const q=dx+dy*N,o=w.ids[w.block[q]]
     if(o?.b&&o.i===owner&&o.k!=='port')valid=false
    }
    if(!valid)continue
   }
   if(shore&&!w.spawn({...s,i:owner,k:'port'},'fishing',true))continue
   return w.add(owner,k,s.x,s.y,false,s)
  }
  return null
 }
 const port=place('port',choices([wx,wy],24),true)
 assert(port,island.name+' lacks a valid island port.')
 const tc=place('townCenter',choices([cx,cy],26))
 assert(tc,island.name+' lacks a 5×5 legal town center.')
 const buildings=['market','university','camp','farm','office','hospital','lumber','mine','home','home','home','home']
 const built=[]
 for(const k of buildings){
  const o=place(k,choices([cx,cy],30));if(o)built.push(k)
 }
 w.recount()
 assert(built.length>=10,island.name+' only fits '+built.join(','))
 for(const k of ['market','farm','lumber','mine','home'])assert(built.includes(k),island.name+' lacks '+k)
 assert(w.spawn(tc,'worker',true),island.name+' no worker exit.')
 assert(w.spawn(port,'fishing',true),island.name+' no fishing exit.')
 const worker=w.spawn(tc,'worker'),boat=w.spawn(port,'fishing')
 assert(worker&&boat&&sea.labels[at(boat.x,boat.y)]===sea.max,island.name+' boat must launch into connected open-ocean surface water.')
 const local=[0,0,0]
 for(const o of w.objs)if(o.i===-1&&o.r!==undefined&&allowed[at(o.x,o.y)]===component&&access(w,worker,o))local[o.r]+=o.stock
 assert(local.every(n=>n>0),island.name+' no connected finite supplies '+local)
 assert(access(w,worker,port),island.name+' worker cannot reach its harbor.')
 const result={name:island.name,tiles:four.land.counts[component],townCenter:1,port:1,variedBuildings:built.length,kinds:built,reachableStock:local,workerExit:true,fishingExit:true,openOcean:true}
 expansion.push(result);console.log('Pass actual island development:',JSON.stringify(result))
}
// All five local zones must support simultaneous legal civilian development.
// Work on one disposable World; no overlap between named regions is permitted.
const localWorld=clone(four.world),owner=0,localBases=[],local=[]
const allKinds=['market','university','camp','farm','office','hospital','lumber','mine','home','home','home','home']
for(const zone of meta.zones){
 const [x0,y0,width,height]=zone.rect,[cx,cy]=zone.center
 const coordinates=[]
 for(let y=y0+1;y<y0+height-1;y++)for(let x=x0+1;x<x0+width-1;x++)coordinates.push([x+.5,y+.5,Math.hypot(x+.5-cx,y+.5-cy)])
 coordinates.sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0])
 const place=k=>{
  for(const [x,y] of coordinates){
   const s=localWorld.snap(k,x,y)
   if(!localWorld.site(k,s,owner))continue
   let ok=true
   localWorld.footprint(s,j=>{
    const xx=j%N,yy=Math.floor(j/N)
    if(xx<x0||yy<y0||xx>=x0+width||yy>=y0+height)ok=false
   })
   if(!ok)continue
   // Keep an ordinary one-tile worker lane around newly placed buildings.
   const z=s.size/2,span=(s.span||s.size)/2
   for(let yy=Math.ceil(s.y-z-1);yy<=Math.floor(s.y+z);yy++)for(let xx=Math.ceil(s.x-span-1);xx<=Math.floor(s.x+span);xx++){
    const o=localWorld.ids[localWorld.block[xx+yy*N]]
    if(o?.b&&o.i===owner)ok=false
   }
   if(!ok)continue
   return localWorld.add(owner,k,s.x,s.y,false,s)
  }
  return null
 }
 // Seat 1 already has a real HQ in its village; test an extra legal Town
 // Center and ordinary development there, just like the other four regions.
 const tc=place('townCenter')
 assert(tc,zone.name+' has no legal 5×5 Town Center')
 const built=[];for(const k of allKinds){if(place(k))built.push(k)}
 assert(built.length>=10,zone.name+' only fits '+built.length+' '+built)
 for(const k of ['market','farm','lumber','mine','home'])assert(built.includes(k),zone.name+' lacks '+k)
 localWorld.recount()
 const worker=localWorld.spawn(tc,'worker')
 assert(worker,zone.name+' has no worker exit')
 localBases.push({name:zone.name,tc,worker})
 local.push({name:zone.name,townCenter:1,variedBuildings:built.length,kinds:built,workerExit:true})
}
for(const a of localBases){
 assert(localBases.every(b=>access(localWorld,a.worker,b.tc)),a.name+' has inaccessible peer region')
 const stocks=[0,0,0],[cx,cy]=meta.zones.find(z=>z.name===a.name).center
 for(const o of localWorld.objs)if(o.i===-1&&o.r!==undefined&&Math.hypot(o.x-cx,o.y-cy)<48&&access(localWorld,a.worker,o))stocks[o.r]+=o.stock
 assert(stocks.every(n=>n>0),a.name+' lacks reachable nearby food/wood/ore '+stocks)
 const row=local.find(z=>z.name===a.name);row.reachableStock=stocks;row.connectedRegions=localBases.length
 console.log('Pass actual simultaneous Armorican development:',JSON.stringify(row))
}
// Actual World path search across compact dry fords, not merely a raster
// component test. Use a disposable, real spawned worker at each dry bank.
const crossings=[],nav=clone(four.world),hq=nav.players[0].hq
const worker=nav.spawn(hq,'worker')
assert(worker)
const fordMask=new Uint8Array(N*N)
for(const [x,y,len] of meta.rivers.fordRuns)for(let i=0;i<len;i++)fordMask[x+i+y*N]=1
for(const f of meta.rivers.crossingSamples){
 const [ax,ay]=f.bankA,[bx,by]=f.bankB
 worker.x=ax+.5;worker.y=ay+.5;worker.path=null;worker.fallback=undefined
 assert(nav.walkable(worker,at(worker.x,worker.y))&&nav.walkable(worker,at(bx+.5,by+.5)),f.river+" ford banks blocked")
 const path=nav.route(worker,{x:bx+.5,y:by+.5},.1,true)
 assert(path.length>0&&path[0]===at(bx+.5,by+.5),f.river+" worker could not route to far bank")
 assert(path.length<=16&&path.some(j=>fordMask[j]),f.river+" worker did not traverse the actual nearby ford")
 assert(path.every(j=>nav.walkable(worker,j)),f.river+" route contains blocked terrain")
 const row={river:f.river,kind:f.kind,pathCells:path.length,fordCells:path.filter(j=>fordMask[j]).length}
 crossings.push(row)
}
assert(crossings.length===meta.rivers.crossingSamples.length&&crossings.length>=3)
// Use the actual existing scenario Bridge command, not a free prebuilt
// object. Choose a legal local channel site whose far bank is genuinely
// inaccessible by a short path before construction. Then pay, construct
// with workers and verify the resulting direct route.
const bridgeWorld=new World(scenarioRoom(readFileSync(join(dir,'gaul-4.json'),'utf8'),{server:{code:'river-bridge-test',start:1},members:[{name:'One'},{name:'Two'},{name:'Three'},{name:'Four'}]})),builder=bridgeWorld.spawn(bridgeWorld.players[0].hq,'worker')
assert(builder)
const wetMask=new Uint8Array(N*N)
for(const [x,y,len] of meta.rivers.waterRuns)for(let i=0;i<len;i++)wetMask[x+i+y*N]=1
let choice=null;const seen=new Set()
for(let j=0;j<wetMask.length&&!choice;j++)if(wetMask[j]){
 const x=j%N,y=Math.floor(j/N),spot=bridgeWorld.snap('bridge',x+.5,y+.5),key=spot.x+','+spot.y
 if(seen.has(key))continue;seen.add(key)
 if(!bridgeWorld.site('bridge',spot,0))continue
 const covered=[];bridgeWorld.footprint(spot,k=>covered.push(k))
 if(!covered.some(k=>wetMask[k]))continue
 const left=Math.floor(spot.x-spot.size/2),top=Math.floor(spot.y-spot.size/2)
 // Two opposing banks on a straight 2×2 bridge deck.
 for(const horizontal of [true,false]){
  if(choice)break
  for(let i=0;i<2;i++){
   const a=horizontal?[left-1,top+i]:[left+i,top-1]
   const b=horizontal?[left+2,top+i]:[left+i,top+2]
   const ai=at(...a),bi=at(...b)
   if(!bridgeWorld.land[ai]||!bridgeWorld.land[bi])continue
   const mid=horizontal?[at(left,top+i),at(left+1,top+i)]:[at(left+i,top),at(left+i,top+1)]
   if(!mid.some(k=>wetMask[k]))continue
   builder.x=a[0]+.5;builder.y=a[1]+.5
   if(!bridgeWorld.walkable(builder,ai)||!bridgeWorld.walkable(builder,bi))continue
   const before=bridgeWorld.route(builder,{x:b[0]+.5,y:b[1]+.5},.1,false)
   const reached=before.length>0&&before[0]===bi
   if(reached&&before.length<15)continue
   choice={spot,a,b,before:reached?before.length:null,covered,coarseLandSeparated:four.land.labels[ai]!==four.land.labels[bi]}
   break
  }
 }
}
assert(choice,"No legal existing bridge site across a genuinely separating/detouring channel")
const {spot,a,b,covered}=choice,player=bridgeWorld.players[0],stockBefore=player.stock.slice()
builder.x=a[0]+.5;builder.y=a[1]+.5;builder.path=null
bridgeWorld.command(0,{kind:'build',what:'bridge',ids:[builder.id],x:Math.round(spot.x*100),y:Math.round(spot.y*100),target:0,queue:false})
const bridge=bridgeWorld.objs.find(o=>o.k==='bridge'&&o.i===0&&o.x===spot.x&&o.y===spot.y)
assert(bridge&&bridge.build>0,"Actual normal paid bridge command rejected")
const cost=stockBefore.map((v,i)=>v-player.stock[i]);assert(cost.some(v=>v>0),"Bridge did not incur actual resource payment")
let ticks=0
while(bridge.build&&ticks<1600){bridgeWorld.step();ticks++}
assert.equal(bridge.build,0,"Worker did not complete the ordinary paid bridge")
builder.x=a[0]+.5;builder.y=a[1]+.5;builder.path=null;builder.fallback=undefined
const after=bridgeWorld.route(builder,{x:b[0]+.5,y:b[1]+.5},.1,true)
assert(after.length<=7&&after[0]===at(...b)&&after.some(j=>covered.includes(j)&&wetMask[j]),"Completed player bridge did not provide short actual worker route across wet channel")
const bridgeEvidence={beforePathCells:choice.before,afterPathCells:after.length,coarseLandSeparated:choice.coarseLandSeparated,paid:cost,constructionTicks:ticks,actualCompleted:true}
console.log("Pass actual player-built bridge on river:",JSON.stringify(bridgeEvidence))

console.log("Pass actual worker routes through native dry river fords:",JSON.stringify(crossings))
writeFileSync(join(evidence,'gaul-actual-checks.json'),JSON.stringify({worlds:all,expansion,local,crossings,bridgeEvidence},null,2)+'\n')
console.log('Pass: all three exact native-authored scenario variants plus actual island development capacity.')
