// Exact passive civilian road reverse-graph parity. The optional baseline
// is the unchanged engine directory; the default independently exercises
// the existing slow path with a transparent noncanonical ids container.
// Benchmark processes contain one actual World, not two large save copies.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual,types as nodeTypes} from 'node:util'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const args=process.argv.slice(2),currentURL=new URL('../engine/',import.meta.url)
async function api(url){
 const [sim,trade,save,results]=await Promise.all(['sim.mjs','trade.mjs','save.mjs','results.mjs'].map(k=>import(new URL(k,url))))
 return {...sim,...trade,encode:save.encode,decode:save.decode,Results:results.Results}
}
const baseline=args.find(a=>!a.startsWith('--'))
const priorURL=baseline?pathToFileURL(resolve(baseline)+'/'):currentURL
function blank(api,seats=2,size=0){
 const w=new api.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),map:0,size,seed:301,mode:0,peace:true,era:1,pop:2000},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[];w.recount()
 return w
}
const ordered=w=>[...w.roadCache.ends].map(([id,road])=>[id,[...road]])
function legalPlace(w,i,k,x,y){
 const spot=w.snap(k,x,y)
 assert(w.site(k,spot,i),JSON.stringify({i,k,x,y,spot}))
 return w.add(i,k,spot.x,spot.y,false,spot)
}
function district(api){
 const w=blank(api)
 w.players[0].hq.x=15;w.players[0].hq.y=15;w.players[1].hq.x=150;w.players[1].hq.y=150
 for(const p of w.players)w.footprint(p.hq,j=>w.block[j]=p.hq.id)
 const add=(k,x,y)=>legalPlace(w,0,k,x,y)
 const a=add('market',40,40),b=add('market',80,40),c=add('market',40,76)
 for(let x=42;x<=76;x+=2)if(x!==60)add('road',x+1,39)
 for(let y=40;y<=74;y+=2)add('road',43,y+1)
 for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)w.land[api.cell(60+dx,38+dy)]=0
 w.layoutChanged();w.recount();w.results=new api.Results(w)
 return {api,w,a,b,c,add}
}
function slow(f,i,fn){
 if(i||baseline)return fn()
 const w=f.w,desc=Object.getOwnPropertyDescriptor(w,'ids')
 if(!desc?.writable||!desc.value||nodeTypes.isProxy(desc.value))return fn()
 w.ids=new Proxy(desc.value,{})
 try{return fn()}finally{w.ids=desc.value}
}
function turnover(api,seats){
 const width=112,height=80,spacing=12,w=blank(api,seats,5),rows=[]
 const place=(i,k,x,y)=>legalPlace(w,i,k,x,y)
 for(const p of w.players){
  const i=p.id,X=10+(i%3)*140,Y=10+(i/3|0)*104
  p.hq.x=X+width+7;p.hq.y=Y+height+7;w.footprint(p.hq,j=>w.block[j]=p.hq.id)
  p.stock=[500,100000,100000,500,5000]
  const roads=[],markets=[],trucks=[]
  for(let y=0;y<=height;y+=2)for(let x=0;x<=width;x+=2)if(x%spacing===0||y%spacing===0)roads.push(place(i,'road',X+x+1,Y+y+1))
  for(let col=0;col<4;col++)for(let row=0;row<2;row++)markets.push(place(i,'market',X+col*spacing+4,Y+row*spacing+6))
  for(let j=0;j<3;j++)place(i,'flats',X+width+7,Y+10+j*8)
  for(let j=0;j<markets.length;j++){
   const a=markets[j],b=markets[j^1],u=w.add(i,'trade',a.x-3,a.y+.5);u.home=a.id
   assert(api.paved(w,api.cell(u.x,u.y)),'actual truck on finished legal road')
   trucks.push({u,a,b})
  }
  rows.push({p,X,Y,roads,markets,trucks})
 }
 w.layoutChanged();w.recount();assert(w.players.every(p=>p.used<=p.cap));w.results=new api.Results(w)
 const query=()=>rows.every(r=>r.trucks.every(t=>api.linked(w,t.a,t.b)))
 assert(query())
 for(const row of rows)for(const {u,b} of row.trucks){w.order(u,b.x,b.y,b);assert.equal(u.job,'trade')}
 return {w,rows,place,query}
}
const med=a=>{const b=a.slice().sort((x,y)=>x-y);return(b[(b.length-1)>>1]+b[b.length>>1])*.5}
const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]
const timed=fn=>{const start=process.cpuUsage(),wall=performance.now(),value=fn(),d=process.cpuUsage(start);return{value,cpu:(d.user+d.system)/1000,wall:performance.now()-wall}}
async function child(){
 const root=args[1],seats=Number(args[2]),engine=await api(pathToFileURL(resolve(root)+'/'))
 const {w,rows,place,query}=turnover(engine,seats),r=rows[0],graph=[],tick=[],wall=[]
 const step=()=>{w.step();w.results.record(w)}
 for(let i=0;i<40;i++)step()
 let extra
 // 8 warmup and 80 measured invalidation waves. Half the latter
 // explicitly rebuild all live directions, half rebuild in World.step.
 // Both observe actual additions/removals and keep paid trucks running.
 for(let i=0;i<88;i++){
  if(i%2===0)extra=place(r.p.id,'road',r.X+112+3,r.Y+1)
  else{extra.hp=0;step();assert(!w.ids[extra.id],'real road removal')}
  if(i%4<2){
   const sample=timed(query);assert(sample.value)
   if(i>=8)graph.push(sample.cpu)
   step()
  }else{
   const sample=timed(step);assert(query())
   if(i>=8){tick.push(sample.cpu);wall.push(sample.wall)}
  }
 }
 for(let i=0;i<300;i++)step()
 const receipts=w.results.rows.map(r=>r.freightDelivered)
 assert(receipts.every(r=>r.truckTrips>0))
 const stats=a=>({total:a.reduce((n,x)=>n+x,0),p50:med(a),p95:p95(a)})
 const digest=createHash('sha256').update(engine.encode(w)).digest('hex')
 const order=createHash('sha256').update(JSON.stringify(ordered(w))).digest('hex')
 console.log(JSON.stringify({seats,roads:w.owned.filter(o=>o.k==='road').length,markets:seats*8,actualTicks:w.tick,digest,order,receipts,graph:stats(graph),tick:stats(tick),wall:stats(wall)}))
}
if(args[0]==='--child'){
 await child()
 process.exit(0)
}

const current=await api(currentURL),prior=baseline?await api(priorURL):current
const worlds=[district(prior),district(current)]
let cases=0
function exact(label,expected,graph=true){
 const values=worlds.map((f,i)=>slow(f,i,()=>[f.api.linked(f.w,f.a,f.b),f.api.linked(f.w,f.a,f.c),f.api.linked(f.w,f.b,f.c)]))
 assert.deepEqual(values[0],values[1]);assert.deepEqual(values[0],expected,label+' expected connectivity')
 assert.deepEqual(ordered(worlds[0].w),ordered(worlds[1].w),label+' exact ordered predecessor graph')
 if(graph)assert(isDeepStrictEqual(deserialize(prior.encode(worlds[0].w)),deserialize(current.encode(worlds[1].w))),label+' complete saved graph')
 cases++
}
const reset=fn=>{for(const f of worlds){fn(f);f.w.roadVersion++;f.w.layoutChanged()}}
exact('disconnected legal corridor',[false,true,false])
reset(f=>f.bridge=f.add('bridge',61,39));exact('completed bridge',[true,true,true])
reset(f=>f.w.closed=new Set([f.api.cell(60,38)]));exact('canonical road closed',[false,true,false])
reset(f=>f.w.closed.clear());exact('reopen bridge',[true,true,true])
reset(f=>f.bridge.build=10);exact('unfinished bridge',[false,true,false])
reset(f=>f.bridge.build=0);exact('bridge completes',[true,true,true])
reset(f=>f.w.ids[0]={hp:1,build:0,k:'road'});exact('zero dictionary sentinel',[true,true,true]);reset(f=>delete f.w.ids[0])
reset(f=>{f.typed=f.w.fields;f.w.fields=Array.from(f.w.fields)})
exact('custom noncanonical tile grid',[true,true,true]);reset(f=>f.w.fields=f.typed)
reset(f=>{f.ids=f.w.ids;f.trace=[];f.w.ids=new Proxy(f.ids,{get(o,k,r){f.trace.push(String(k));return Reflect.get(o,k,r)}})})
exact('custom proxy dictionary',[true,true,true],false);assert.deepEqual(worlds[0].trace,worlds[1].trace,'custom proxy exact get trace')
reset(f=>f.w.ids=f.ids)
reset(f=>{f.typed=f.w.fields;f.trace=[];Object.defineProperty(f.w,'fields',{configurable:true,get(){f.trace.push('fields');return f.typed}})})
exact('custom field getter',[true,true,true],false);assert.deepEqual(worlds[0].trace,worlds[1].trace,'custom field getter exact trace')
reset(f=>Object.defineProperty(f.w,'fields',{configurable:true,writable:true,enumerable:true,value:f.typed}))
reset(f=>{f.ids=f.w.ids;f.trace=[];Object.defineProperty(f.w,'ids',{configurable:true,get(){f.trace.push('ids');return f.ids}})})
exact('custom ids getter',[true,true,true],false);assert.deepEqual(worlds[0].trace,worlds[1].trace,'custom dictionary getter exact trace')
reset(f=>Object.defineProperty(f.w,'ids',{configurable:true,writable:true,enumerable:true,value:f.ids}))
reset(f=>{f.trace=[];const has=f.w.closed.has;f.w.closed.has=function(j){f.trace.push(j);return has.call(this,j)}})
exact('custom closed Set predicate',[true,true,true]);assert.deepEqual(worlds[0].trace,worlds[1].trace,'custom closed exact trace')
reset(f=>delete f.w.closed.has)
reset(f=>{f.closed=f.w.closed;f.trace=[];Object.defineProperty(f.w,'closed',{configurable:true,get(){f.trace.push('closed');return f.closed}})})
exact('custom closed getter',[true,true,true],false);assert.deepEqual(worlds[0].trace,worlds[1].trace,'custom closed getter exact trace')
reset(f=>Object.defineProperty(f.w,'closed',{configurable:true,writable:true,enumerable:true,value:f.closed}))
exact('restored ordinary',[true,true,true])
// The actual inherited projected cache used by loaded civilian recalls is
// a distinct object; it must not modify or reuse authoritative cached maps.
const projected=worlds.map(f=>{const probe=Object.create(f.w);probe.roadCache=null;assert(f.api.linked(probe,f.a,f.b));assert.notEqual(probe.roadCache,f.w.roadCache);return ordered(probe)})
assert.deepEqual(projected[0],projected[1]);cases++
for(const f of worlds){
 const u=f.w.add(0,'trade',43,40.5);u.home=f.a.id;f.u=u;f.w.order(u,f.b.x,f.b.y,f.b);assert.equal(u.job,'trade');f.w.recount()
}
const restored=current.decode(current.encode(worlds[1].w))
for(let i=0;i<700;i++){
 for(const [j,f] of worlds.entries())slow(f,j,()=>{f.w.step();f.w.results.record(f.w)})
 restored.step();restored.results.record(restored)
 if((i+1)%50===0){
  assert.deepEqual(ordered(worlds[0].w),ordered(worlds[1].w),'actual freight predecessor order')
  assert(isDeepStrictEqual(deserialize(prior.encode(worlds[0].w)),deserialize(current.encode(worlds[1].w))),'actual freight complete graph')
  assert(isDeepStrictEqual(deserialize(current.encode(worlds[1].w)),deserialize(current.encode(restored))),'actual freight old save continuation')
 }
}
const receipt=worlds[1].w.results.rows[0].freightDelivered
assert(receipt.truckTrips>0);assert.deepEqual(receipt,worlds[0].w.results.rows[0].freightDelivered)
console.log('Pass: '+cases+' exact legal road/bridge/custom/proxy graph cases, ordered maps, actual paid '+receipt.truckTrips+' trips / '+receipt.truckSteel+' Steel and exact 700-tick save continuation')

if(args.includes('--bench')){
 assert(baseline,'Supply independent exact baseline engine root for benchmark')
 assert.equal(process.env.CIVS,'none')
 const script=fileURLToPath(import.meta.url),roots=[resolve(baseline),fileURLToPath(currentURL)]
 for(const seats of [4,12]){
  const runs=[[],[]]
  for(let round=0;round<5;round++)for(const i of round%2?[1,0]:[0,1]){
   const p=spawnSync(process.execPath,[script,'--child',roots[i],String(seats)],{env:process.env,encoding:'utf8',maxBuffer:4*1024*1024,timeout:180000})
   assert.equal(p.status,0,p.stderr||p.stdout)
   const row=JSON.parse(p.stdout.trim().split('\n').at(-1));runs[i].push(row)
   console.log(JSON.stringify({round,mode:i?'candidate':'baseline',...row}))
  }
  const reference=runs[0][0]
  for(const row of runs.flat()){
   assert.equal(row.digest,reference.digest,'exact process complete save SHA')
   assert.equal(row.order,reference.order,'exact process predecessor order')
   assert.deepEqual(row.receipts,reference.receipts)
  }
  const stats=k=>({totals:runs.map(rs=>med(rs.map(r=>r[k].total))),pairedTotal:med(runs[1].map((r,i)=>r[k].total/runs[0][i][k].total)),pairedP50:med(runs[1].map((r,i)=>r[k].p50/runs[0][i][k].p50)),pairedP95:med(runs[1].map((r,i)=>r[k].p95/runs[0][i][k].p95))})
  console.log(JSON.stringify({seats,pairs:5,samplesPerMetric:40,graph:stats('graph'),rebuildTick:stats('tick'),rebuildWall:stats('wall'),receipts:reference.receipts,note:'actual dense authored civilian roads, cold query and rebuild tick only, not game FPS'}))
 }
}
