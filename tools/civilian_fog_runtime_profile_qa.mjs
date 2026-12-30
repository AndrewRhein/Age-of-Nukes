// Real local bridge snapshot, generated terrain/neutral deposits and
// civilian-only authored workers. No public networking or combat orders.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
const out=resolve(process.argv[2]||'.minimap-fixtures')
mkdirSync(out,{recursive:true})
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

const processSource=readFileSync(new URL('../engine/bridge.mjs',import.meta.url),'utf8')
const begin=processSource.indexOf('function fogFrame(vis,god){')
const end=processSource.indexOf('\nfunction snapshot(){',begin)
assert(begin>=0&&end>begin,'exact current bridge function source')
const exactFog=processSource.slice(begin,end)
function exactFogState(reuse,explored,lastFog){
 // Bind the original bridge function verbatim, with its private closure
 // variables initialized from an actual observed civilian snapshot.
 const make=new Function('reuseFog','explored','lastFog',
  "const b64=a=>Buffer.from(a).toString('base64');\n"+exactFog+"\nreturn fogFrame")
 return make(reuse,explored,lastFog)
}
const count=160
const CIVILIAN=new Set(['hq','home','flats','worker','townCenter','farm','lumber','mine','market','road','bridge','warehouse','trade','cargo','university'])
function verifyRows(p){
 assert(p.units.every(u=>CIVILIAN.has(u[1])),'civilian-only captured packet')
}
function profileSummary(file,requests){
 const data=JSON.parse(readFileSync(file,'utf8')),byId=new Map(data.nodes.map(n=>[n.id,n]))
 const parent=new Map()
 for(const n of data.nodes)for(const c of n.children||[])parent.set(c,n.id)
 const belongs=(id,root)=>{
  for(let x=id;x!==undefined;x=parent.get(x))if(x===root)return true
  return false
 }
 const rows=[]
 for(const name of ['fogFrame','snapshot','observeResources']){
  const nodes=data.nodes.filter(n=>n.callFrame.functionName===name&&n.callFrame.url.includes('/engine/'))
  const ids=nodes.map(n=>n.id),self=new Set(ids)
  let selfUs=0,inclusiveUs=0
  for(let i=0;i<data.samples.length;i++){
   const id=data.samples[i],dt=data.timeDeltas[i]||0
   if(self.has(id))selfUs+=dt
   if(ids.some(root=>belongs(id,root)))inclusiveUs+=dt
  }
  rows.push({fn:name,profileInstances:ids.length,selfSampledUsec:selfUs,inclusiveSampledUsec:inclusiveUs,inclusiveSampledUsecPerPausedRequest:inclusiveUs/requests})
 }
 return rows
}
async function sample(countSeats,size,workers,watch,name){
 const scenario=authored(countSeats,size,workers,watch?2:0)
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const profileName=name+'.cpuprofile'
 const child=spawn(process.execPath,['--cpu-prof','--cpu-prof-dir='+out,'--cpu-prof-name='+profileName,'--cpu-prof-interval=100','engine/bridge.mjs',String(server.address().port),'overview-fixture',out],{stdio:'inherit'})
 const done=once(child,'exit'),timer=setTimeout(()=>child.kill(),90000)
 let socket,first,pausedTick,stable=0
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  await read(p=>p.token==='overview-fixture')
  for(const op of ['changes','reuse-fog'])socket.write(JSON.stringify({op})+'\n')
  socket.write(JSON.stringify({op:'scenario_play',scenario,watch,seat:0,requestId:1})+'\n')
  const init=await read(p=>p.init),news=await read(p=>Array.isArray(p.units))
  assert.equal(init.players.length,countSeats)
  verifyRows(news);assert(news.fog&&news.shade)
  first={fog:news.fog,shade:news.shade,n:init.n,rows:news.units.length}
  if(watch)assert.equal(news.units.filter(u=>u[1]==='worker').length,workers)
  // Pause immediately after the actual minimal civilian scenario opening.
  // Repeated actual snapshot requests never advance the simulation.
  const ask=()=>socket.write(JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
  ask();const paused=await read(p=>Array.isArray(p.units)&&p.pause)
  pausedTick=paused.tick;verifyRows(paused)
  for(let k=0;k<count;k++){
   ask();const q=await read(p=>Array.isArray(p.units)&&p.pause)
   verifyRows(q);assert.equal(q.tick,pausedTick,'paused snapshot no simulation advance')
   if(!q.fog&&!q.shade)stable++
  }
  assert.equal(stable,count,'actual ordered unchanged-fog local omission')
  socket.end()
  const [code,signal]=await done
  assert.equal(code,0,'graceful profiled bridge exit');assert.equal(signal,null)
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill();if(socket&&!socket.destroyed)socket.destroy();server.close()}
 const samples=profileSummary(resolve(out,profileName),count)
 console.log(JSON.stringify({workload:'actual paused civilian bridge, CPU profiler sampling only',name,map:first.n,seats:countSeats,workers,initialRows:first.rows,snapshots:count,pausedTick,unchangedFogOmissions:stable,node:process.version,profileSamples:samples}))
 return first
}
function stats(a){const s=[...a].sort((x,y)=>x-y),n=s.length;return {p50:+((s[(n-1)/2|0]+s[n/2|0])/2).toFixed(4),p95:+s[Math.ceil(.95*n)-1].toFixed(4),max:+s.at(-1).toFixed(4)}}
function isolated(actual,name,reuse){
 const light=Buffer.from(actual.fog,'base64'),shade=Buffer.from(actual.shade,'base64')
 const raw=Uint8Array.from(light,v=>v===255?255:0),memory=Uint8Array.from(light,v=>v?108:0)
 assert(light.every(v=>v===0||v===108||v===255))
 assert.equal(raw.length,actual.n**2);assert.equal(shade.length,raw.length*2)
 const fn=exactFogState(reuse,memory,Buffer.from(light))
 const run=raw.slice(),check=fn(run,false)
 assert.deepEqual(Buffer.from(run),light)
 if(reuse){assert.equal(check.shade,null);assert.equal(check.b64(run),'')}
 else{assert.deepEqual(check.shade,shade);assert.equal(check.b64(run),actual.fog)}
 const samples=[],batch=20
 for(let k=0;k<58;k++){
  const masks=Array.from({length:batch},()=>raw.slice())
  const t=process.cpuUsage()
  for(const mask of masks)fn(mask,false)
  const d=process.cpuUsage(t)
  if(k>=10)samples.push((d.user+d.system)/1000/batch)
 }
 console.log(JSON.stringify({workload:'isolated exact current fogFrame source, actual observed civilian visibility mask',name,map:actual.n,bytes:raw.length,visible:raw.filter(v=>v===255).length,reuse,exactByteParity:true,warmupBatches:10,measuredBatches:48,snapshotsPerBatch:batch,cpuMs:stats(samples)}))
}
for(const [seats,size,workers,watch,name] of [[2,'small',30,false,'small-normal'],[12,'colossal',2000,false,'colossal-normal'],[12,'colossal',2000,true,'colossal-watch']]){
 const actual=await sample(seats,size,workers,watch,name)
 isolated(actual,name,true);isolated(actual,name,false)
}
console.log('PASS actual paused civilian snapshot profiling and exact current fog source byte checks; no proposed product optimization executed')
