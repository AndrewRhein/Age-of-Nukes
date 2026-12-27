// Multiplayer harness: a local stand-in for the lobby relay, many real bridge
// processes, and a scripted player on each one. Each bridge's requests pass
// through a shim that adds latency, jitter, loss and outages. No remote calls.
//
//   node tools/netplay.mjs [players] [seconds] [profile]
//
// Profiles: clean, wan, rough, outage, crash. Prints one JSON line of results.
import {createServer as http} from 'node:http'
import {createServer as tcp} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

export const PROFILES={
 // One-way latency in ms, jitter in ms, loss probability, outages per client.
 clean:{lat:10,jitter:5,loss:0},
 wan:{lat:60,jitter:40,loss:.01},
 rough:{lat:120,jitter:120,loss:.05},
 outage:{lat:60,jitter:40,loss:.01,outage:[[25,37]]},
 crash:{lat:60,jitter:40,loss:.01,crash:[25,31]},
 // Later in the match, after the game has saved it to disk a few times.
 crashlate:{lat:60,jitter:40,loss:.01,crash:[65,68]},
 // The same, with a save on disk that does not match the relay's orders.
 badsave:{lat:60,jitter:40,loss:.01,crash:[65,68],spoil:true},
 // A lobby service that keeps no one's nation or name: the match still
 // gives every person the nation and name they chose.
 forgetful:{lat:60,jitter:40,loss:.01,forgetful:true},
 // One player demolishes a building and a unit: every PC must see both go.
 demolish:{lat:60,jitter:40,loss:.01,demolish:true},
 // A relay whose stamps run out of order, as several relay servers would.
 skew:{lat:60,jitter:40,loss:.01,skew:900},
}

// ----------------------------------------------------------------- relay double
// The real service's behaviour as the bridge relies on it: rooms keyed by a
// code, members by their key, orders numbered in the order they arrive and
// stamped with the relay's clock, at most 256 orders per reply.
export function relay(skew=0,forgetful=false){
 const rooms=new Map(),log={requests:0,orders:0}
 const code=()=>Math.random().toString(36).slice(2,8).toUpperCase()
 const view=r=>({name:r.name,code:r.code,cap:r.cap,map:r.map,players:r.members.map(m=>({name:m.name,civ:m.civ})),
  ...r.start?{start:r.start,seed:r.seed}:{}})
 const server=http(async(req,res)=>{
  let body='';for await(const c of req)body+=c
  log.requests++
  const b=JSON.parse(body),reply=v=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(v))}
  const r=rooms.get(b.code),seat=r?r.members.findIndex(m=>m.key===b.key):-1
  if(b.op==='list')return reply({rooms:[...rooms.values()].filter(r=>!r.start).map(view)})
  if(b.op==='create'){
   const r={name:b.title,code:code(),cap:b.cap,map:b.map,members:[{key:b.key,name:forgetful?'Commander':b.name,civ:forgetful?1:b.civ}],orders:[],batches:new Set()}
   rooms.set(r.code,r);return reply({room:view(r),seat:0})
  }
  if(!r)return reply({error:'Room unavailable.'})
  if(b.op==='peek')return reply({room:view(r)})
  if(b.op==='join'||b.op==='poll'){
   if(seat>=0)return reply({room:view(r),seat})
   if(b.op==='poll')return reply({error:'Not in this room.'})
   if(r.start)return reply({error:'The match has already started.'})
   if(r.members.length>=r.cap)return reply({error:'Room is full.'})
   r.members.push({key:b.key,name:forgetful?'Commander':b.name,civ:forgetful?1:b.civ})
   if(r.members.length===r.cap){r.start=Date.now()+1500;r.seed=Math.floor(Math.random()*0x7fffffff)}
   return reply({room:view(r),seat:r.members.length-1})
  }
  if(b.op==='leave')return reply({ok:true})
  if(b.op==='sync'){
   if(seat<0)return reply({error:'Not in this room.'})
   const id=b.key+'/'+b.batch
   if(b.q?.length&&!r.batches.has(id)){
    r.batches.add(id)
    for(const c of b.q){const n=r.orders.length+1;r.orders.push({seq:n,nonce:n,stamp:Date.now()-(Math.random()<.3?Math.round(Math.random()*skew):0),seat,data:JSON.stringify(c)});log.orders++}
   }
   const after=+b.after||0
   return reply({orders:r.orders.slice(after,after+256),clock:Date.now()})
  }
  reply({error:'Unexpected request'})
 }).listen(0,'127.0.0.1')
 return {server,log,rooms}
}

// A fetch for one bridge: aimed at the relay double, with this client's
// network conditions. Outages and crashes are seconds after the match starts.
const shim=(port,net)=>`
const real=globalThis.fetch,net=${JSON.stringify(net)},born=Date.now()
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const leg=()=>Math.max(0,net.lat+(Math.random()*2-1)*net.jitter)
let start=0
globalThis.fetch=async(_,options)=>{
 if(!start&&options.body.includes('"op":"sync"'))start=Date.now()
 const down=()=>start&&(net.outage||[]).some(([a,b])=>Date.now()>=start+a*1000&&Date.now()<start+b*1000)
 const signal=options.signal
 const gone=()=>{if(signal?.aborted)throw Error('timed out')}
 await wait(leg());gone()
 if(down()||Math.random()<net.loss){
  // A lost packet: TCP retries for a while, or the request never returns.
  if(down()||Math.random()<.3){while(!signal?.aborted)await wait(50);gone()}
  await wait(300+Math.random()*900);gone()
 }
 const r=await real('http://127.0.0.1:${port}/',{...options,signal:undefined})
 const text=await r.text()
 await wait(leg());gone()
 if(down())throw Error('offline')
 return {ok:r.ok,json:async()=>JSON.parse(text)}
}
`

// ----------------------------------------------------------------- one player
class Player{
 constructor(n,port,net,env){
  this.n=n;this.port=port;this.net=net;this.env=env
  this.home=mkdtempSync(join(tmpdir(),'aon-net-'))
  this.frames=[];this.seen=new Map();this.mine=new Set();this.corrections=0;this.digest=null;this.errors=[];this.lobby=null
 }
 async launch(){
  const server=tcp().listen(0,'127.0.0.1');await once(server,'listening')
  this.child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(shim(this.port,this.net)),
   'engine/bridge.mjs',server.address().port,'t'+this.n,this.home],{stdio:['ignore','ignore','pipe'],env:{...process.env,...this.env.vars}})
  this.child.stderr.on('data',d=>this.errors.push(String(d)))
  this.exited=once(this.child,'exit')
  const [socket]=await once(server,'connection');server.close()
  this.socket=socket
  const lines=createInterface({input:socket})
  lines.on('line',line=>this.packet(JSON.parse(line)))
  socket.on('error',()=>{})
  this.waiters=[]
 }
 send(v){if(!this.socket.destroyed)this.socket.write(JSON.stringify(v)+'\n')}
 packet(p){
  if(p.token){this.send({op:'changes'});return}
  if(p.catchup){this.catchup=p.catchup;return}
  if(p.resume){this.resume=p.resume;for(const f of this.waiters.splice(0))f(p);return}
  if(p.error&&this.init)this.errors.push('E:'+p.error)
  if(p.lobby||p.error||p.starting){this.lobby=p;for(const f of this.waiters.splice(0))f(p);return}
  if(p.digest){this.digest=p;this.digests=(this.digests||0)+1;return}
  if(p.init){this.init=p;for(const f of this.waiters.splice(0))f(p);return}
  if(p.tick===undefined)return
  const now=performance.now()
  this.frames.push([now,p.tick,!!p.reconnecting])
  if(p.correction)this.corrections++
  this.catchup=0
  for(const u of p.units||[])if(u[2]===this.init?.seat&&!['hq'].includes(u[1])){this.mine.add(u[0]);(this.kinds??=new Map()).set(u[0],u[1])}
  for(const id of p.gone||[]){this.mine.delete(id);(this.removed??=new Set()).add(id)}
  for(const [,text] of p.chat||[])if(!this.seen.has(text))this.seen.set(text,now)
 }
 next(){return new Promise(r=>this.waiters.push(r))}
 get civ(){return this.net.forgetful?(this.n+2)%7:this.n%4}
 room(action,args){this.send({op:'room',name:'P'+this.n,civ:this.civ,action,args});return this.next()}
}

export async function run(count=12,seconds=60,profile='wan'){
 const net=PROFILES[profile]
 const {server,log,rooms}=relay(net.skew||0,!!net.forgetful);await once(server,'listening')
 const port=server.address().port
 const env={vars:{AON_DIGEST_AT:String(Math.max(50,seconds*10-120))}}
 const players=Array.from({length:count},(_,n)=>new Player(n,port,{...net,...n%3===1?{}:{outage:[]}},env))
 await Promise.all(players.map(p=>p.launch()))
 const seats=Array.from({length:count},(_,i)=>({civ:i%4,team:0,color:i,bot:false}))
 let host=await players[0].room('create',{title:'Net',map:0,mode:0,size:3,seats})
 while(!host.lobby)host=await players[0].next()
 const code=host.lobby.room.code
 for(const p of players.slice(1)){let r=await p.room('join',{code});while(!r.lobby&&!r.init&&!r.starting)r=await p.next()}
 // The host polls until the room fills and the match starts.
 let started
 const begin=async p=>{while(!p.init){p.send({op:'room',name:'P'+p.n,civ:p.civ,action:'poll',args:{}});await p.next();if(!p.init)await new Promise(r=>setTimeout(r,300))}}
 await Promise.all(players.map(begin))
 started=[...rooms.values()][0]?.start||Date.now()
 let demolished=null
 if(net.demolish){
  await new Promise(r=>setTimeout(r,4000))
  const p=players[1],own=[...p.mine]
  const building=own.find(id=>['home','farm','camp','field','mill'].includes(p.kinds.get(id))),unit=own.find(id=>p.kinds.get(id)==='worker')
  demolished=[building,unit].filter(Boolean)
  for(const id of demolished)p.send({op:'command',data:{kind:'delete',what:'',ids:[id],x:0,y:0,target:0,queue:false,attack:false}})
 }
 // Scripted play: everyone moves units every second or two and chats now and then.
 const sent=[],end=Date.now()+seconds*1000
 const crash=net.crash&&players[1]
 let crashed=null
 const script=players.map(async p=>{
  let k=0
  while(Date.now()<end){
   await new Promise(r=>setTimeout(r,900+Math.random()*1200))
   if(p===crash&&!crashed&&Date.now()>started+net.crash[0]*1000){
    // The game closes without warning, and opens again a few seconds later.
    crashed={at:performance.now()}
    p.child.kill('SIGKILL');p.socket.destroy()
    await new Promise(r=>setTimeout(r,(net.crash[1]-net.crash[0])*1000))
    const frames=p.frames.length
    if(net.spoil){
     const f=join(p.home,'match.json'),meta=JSON.parse(readFileSync(f,'utf8'))
     writeFileSync(f,JSON.stringify({...meta,orders:'0:0'}))
    }
    p.init=null;p.resume=null
    await p.launch()
    while(!p.resume)await p.next()
    crashed.back=performance.now()
    p.send({op:'rejoin',name:'P'+p.n,civ:p.n%4})
    while(!p.init)await p.next()
    const limit=performance.now()+60000
    while((p.catchup!==0||p.frames.length===frames)&&performance.now()<limit)await new Promise(r=>setTimeout(r,20))
    crashed.live=performance.now();crashed.tick=p.frames.at(-1)[1];crashed.from=p.init.from||0
    crashed.others=Math.max(...players.filter(o=>o!==p).map(o=>o.frames.at(-1)?.[1]||0))
    continue
   }
   const ids=[...p.mine].slice(0,6)
   if(ids.length&&Math.random()<.8)p.send({op:'command',data:{kind:'go',ids,target:0,x:Math.round((p.init.center[0]+Math.random()*16-8)*100),y:Math.round((p.init.center[1]+Math.random()*16-8)*100),what:'line'}})
   else{const text='m'+p.n+'.'+k++;sent.push([text,performance.now(),p.n]);p.send({op:'command',data:{kind:'chat',what:text,ids:[]}})}
  }
 })
 await Promise.all(script)
 await new Promise(r=>setTimeout(r,4000))
 const result={players:count,seconds,profile,relayRequests:log.requests,orders:log.orders,clients:[],
  // What each PC shows as every seat's nation and name.
  demolished:demolished&&{ids:demolished,seenGone:players.map(p=>demolished.every(id=>p.removed?.has(id)))},
  rosters:players.map(p=>(p.init?.players||[]).map(q=>q.civ+' '+q.name).join(', ')),chosen:players.map(p=>p.civ+' P'+p.n).join(', ')}
 const digests=new Set()
 for(const p of players){
  const first=p.frames.findIndex(([,tick])=>tick>0)
  const f=first<0?[]:p.frames.slice(Math.max(0,first-1))
  let stall=0,stalls=0,jumps=0,last=f[0]
  const gaps=[]
  for(let i=1;i<f.length;i++){
   if(f[i][1]>f[i-1][1]){
    const gap=f[i][0]-last[0];gaps.push(gap)
    if(gap>300){stalls++;stall=Math.max(stall,gap)}
    if(f[i][1]-f[i-1][1]>2)jumps++
    last=f[i]
   }
  }
  const lat=(own)=>sent.filter(([,, n])=>own?n===p.n:n!==p.n).map(([text,t])=>p.seen.has(text)?p.seen.get(text)-t:Infinity)
  const pct=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s.length?Math.round(s[Math.min(s.length-1,Math.floor(q*s.length))]):null}
  const self=lat(true),others=lat(false)
  if(p.digest)digests.add(p.digest.digest)
  result.clients.push({n:p.n,tick:f.at(-1)?.[1],stalls,longestStall:Math.round(stall),jumps,gapP95:pct(gaps,.95),corrections:p.corrections,
   ownChatMs:pct(self,.5),ownChatP95:pct(self,.95),otherChatMs:pct(others,.5),otherChatP95:pct(others,.95),
   missed:others.filter(x=>x===Infinity).length,digest:p.digest?.digest||null,rewinds:p.digest?.rewinds,digestPasses:p.digests||0,stderr:p.errors.join('').slice(-1500)})
 }
 result.synced=digests.size===1&&result.clients.every(c=>c.digest)
 if(crashed)result.crash={offlineMs:Math.round(crashed.back-crashed.at),rejoinMs:Math.round(crashed.live-crashed.back),savedTick:crashed.from,tickOnReturn:crashed.tick,othersTick:crashed.others}
 for(const p of players)p.child.kill()
 server.close()
 return result
}

if(import.meta.url===`file://${process.argv[1]}`){
 const [count,seconds,profile]=[+process.argv[2]||12,+process.argv[3]||60,process.argv[4]||'wan']
 const r=await run(count,seconds,profile)
 console.log(JSON.stringify(r))
}
