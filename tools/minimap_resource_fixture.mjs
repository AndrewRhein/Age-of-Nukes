// Real local bridge snapshot, generated terrain/neutral deposits and
// civilian-only authored workers. No public networking or combat orders.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdirSync} from 'node:fs'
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
async function sample(count,size,workers,watch=true,name=size){
 const scenario=authored(count,size,workers,watch?2:0)
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'overview-fixture',out],{stdio:'inherit'})
 const timer=setTimeout(()=>child.kill(),60000)
 try{
  const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  await read(p=>p.token==='overview-fixture')
  const delta=watch&&process.env.AON_QA_DELTA_FIXTURE==='1'
  if(delta)for(const op of ['changes','reuse-fog'])socket.write(JSON.stringify({op})+'\n')
  socket.write(JSON.stringify({op:'scenario_play',scenario,watch,seat:0,requestId:1})+'\n')
  const init=await read(p=>p.init),news=await read(p=>p.units)
  assert.equal(init.players.length,count)
  if(watch)assert.equal(news.units.filter(u=>u[1]==='worker').length,workers)
  else{
   // The actual normal, fogged client receives only public score pairs;
   // no observer board or invented scores from visible worker counts.
   assert.equal(init.watch,false)
   assert(!news.board&&!Buffer.from(news.fog,'base64').every(v=>v===255))
   assert.equal(news.playerScores.length,count)
   assert.deepEqual(news.scores,news.playerScores[0])
   for(const pair of news.playerScores){assert.equal(pair.length,2);assert(pair.every(Number.isFinite))}
  }
  const file=resolve(out,name+'.json')
  const deltas=[]
  if(delta){
   assert.equal(news.full,true,'ordinary delta stream begins with complete rows')
   while(deltas.length<8){
    const next=await read(p=>Array.isArray(p.units)&&p.full===false)
    deltas.push(next)
   }
   assert(deltas.some(p=>Array.isArray(p.gone)&&!p.gone.length),'actual delta packet with no disappeared rows')
   console.log(size,'actual deltas',deltas.map(p=>[p.tick,p.units.length,p.gone.length]))
  }
  writeFileSync(file,JSON.stringify({init,news,deltas}))
  console.log(size,init.n,count,workers,'nodes',init.nodes.length,'non-trees',init.nodes.filter(n=>n[5]!==1).length,'snapshot rows',news.units.length,file)
  socket.end()
 }finally{clearTimeout(timer);child.kill();server.close()}
}
await sample(2,'small',30)
if(process.env.AON_QA_HUD_SUMMARY==='1')await sample(4,'medium',32)
await sample(12,'colossal',2000)

if(process.env.AON_QA_SCORE_PRIVACY==='1')await sample(12,'small',12,false,'score-privacy')
