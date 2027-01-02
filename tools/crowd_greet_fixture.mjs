// Optional reproducible native CPU fixture: actual local bridge snapshots
// with the legal standard opening, existing leaders and authored workers.
// No public networking or match orders; only civilian/leader rows sampled.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
const out=resolve(process.argv[2]||'.crowd-greet-fixture')
mkdirSync(out,{recursive:true})
const count=12,workers=2000
const s={format:'age-of-nukes-scenario',version:2,name:'Civilian leader presentation benchmark',description:'Generated city overview fixture',tags:['qa'],
 template:{map:'heartland',size:'colossal',seed:42,kind:'generated',opening:'standard',fairStarts:false},
 rules:{level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),
 terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
const w=new World(scenarioRoom(s,{watch:true}))
const occupied=new Set([...w.wild,...w.owned.filter(o=>!o.b)].map(o=>Math.floor(o.x)+Math.floor(o.y)*w.n))
const target=i=>Math.floor(workers/count)+(i<workers%count?1:0)
const startingWorkers=i=>w.owned.filter(o=>o.i===i&&o.k==='worker').length
for(const [i,p] of w.players.entries()){
 const [bx,by]=w.bases[i],other=Math.max(0,p.used-startingWorkers(i))
 const homes=Math.max(0,Math.ceil((target(i)+other-p.cap)/8))
 let found=0
 for(let y=Math.floor(by)-32;y<=by+32&&found<homes;y+=2)for(let x=Math.floor(bx)-32;x<=bx+32&&found<homes;x+=2){
  if(x<2||y<2||x>=w.n-2||y>=w.n-2)continue
  const spot=w.snap('home',x+.5,y+.5)
  if(!w.site('home',spot,i))continue
  let touched=false;w.footprint(spot,j=>{if(occupied.has(j))touched=true})
  if(touched)continue
  w.add(i,'home',spot.x,spot.y,false,spot);s.sites.push([i,'home',x,y]);found++
 }
 assert.equal(found,homes,'legal homes for actual starting population')
}
w.recount()
for(const [i,p] of w.players.entries()){
 const [bx,by]=w.bases[i],need=target(i)-startingWorkers(i)
 let found=0
 for(let y=Math.floor(by)-32;y<=by+32&&found<need;y++)for(let x=Math.floor(bx)-32;x<=bx+32&&found<need;x++){
  const j=x+y*w.n
  if(x<2||y<2||x>=w.n-2||y>=w.n-2||occupied.has(j)||!w.walkable({k:'worker',i},j))continue
  occupied.add(j);s.units.push([i,'worker',x,y]);found++
 }
 assert.equal(found,need,'legal authored civilian workers')
}
const {canonical}=canonicalScenario(s),check=new World(scenarioRoom(s,{watch:true}))
assert.equal(check.owned.filter(x=>x.k==='worker').length,workers)
assert.equal(check.owned.filter(x=>x.k==='president').length,count)
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'greet-fixture',out],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timer=setTimeout(()=>child.kill(),180000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 async function read(pred){for(;;){const q=await it.next();assert(!q.done,'bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(pred(p))return p}}
 await read(p=>p.token==='greet-fixture')
 for(const op of ['changes','reuse-fog'])socket.write(JSON.stringify({op})+'\n')
 socket.write(JSON.stringify({op:'scenario_play',scenario:canonical,watch:true,seat:0,requestId:1})+'\n')
 const init=await read(p=>p.init),news=await read(p=>p.units)
 assert.equal(news.units.filter(u=>u[1]==='worker').length,workers)
 assert.equal(news.units.filter(u=>u[1]==='president').length,count)
 assert.equal(news.full,true)
 const deltas=[]
 while(deltas.length<32)deltas.push(await read(p=>Array.isArray(p.units)&&p.full===false))
 assert(deltas.some(p=>p.units.some(u=>u[1]==='worker'&&u[11]===1)),'real moving worker snapshot')
 const file=resolve(out,'colossal.json')
 writeFileSync(file,JSON.stringify({init,news,deltas}))
 console.log('Pass: actual standard opening, legal civilian workers/leaders and 32 incremental native presentation packets',init.n,count,workers,file)
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
