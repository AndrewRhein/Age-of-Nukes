// Actual desktop bridge peers on loopback relay, queued hero ability and
// replay/rejoin during a pending approach. No external service.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {relay} from './netplay.mjs'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const until=async(f,label,ms=25000)=>{const end=Date.now()+ms;while(Date.now()<end){if(f())return;await sleep(30)}throw Error('Timed out: '+label)}
const {server}=relay(0,false);await once(server,'listening');const port=server.address().port
const shim=`const real=globalThis.fetch;globalThis.fetch=async(_,o)=>{await new Promise(r=>setTimeout(r,40));const v=await real('http://127.0.0.1:${port}/',o);await new Promise(r=>setTimeout(r,40));return v}`
const players=[]
class Peer{
 constructor(n){this.n=n;this.home=mkdtempSync(join(tmpdir(),'aon-ability-peer-'));this.pending=false;this.cast=false;this.leak=false;this.others=new Set();this.errors=[]}
 async launch(){this.lobbies=[];this.init=null;this.resume=null;this.hero=null;const tcp=createServer().listen(0,'127.0.0.1');await once(tcp,'listening');this.child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(shim),'engine/bridge.mjs',tcp.address().port,'ability-'+this.n,this.home],{stdio:['ignore','ignore','pipe'],env:{...process.env,CIVS:'none',AON_DIGEST_AT:'80'}});this.child.stderr.on('data',x=>this.errors.push(String(x)));const [socket]=await once(tcp,'connection');this.socket=socket;tcp.close();socket.on('error',()=>{});createInterface({input:socket}).on('line',line=>{const p=JSON.parse(line);if(p.init)this.init=p;if(p.resume)this.resume=p.resume;if(p.lobby||p.error||p.starting)this.lobbies.push(p);if(p.digest)this.digest=p.digest;if(p.units){this.tick=p.tick;const h=p.units.find(u=>u[2]===this.init?.seat&&u[1]==='president');if(h){this.hero=h;this.pending||=!!h[34]?.abilityOrder;this.cast||=h[23]>0}for(const u of p.units)if(u[2]!==this.init?.seat&&u[1]==='president'){this.others.add(u[0]);this.leak||=!!u[34]?.abilityOrder}}})}
 send(v){this.socket.write(JSON.stringify(v)+'\n')}
 async room(action,args={}){this.lobbies=[];this.send({op:'room',name:'Approacher '+this.n,civ:this.n,action,args});await until(()=>this.lobbies.length||this.init,'lobby '+action,10000);const p=this.lobbies.shift();if(p?.error)throw Error(p.error);return p}
 async close(){if(this.child&&!this.child.killed){const exited=once(this.child,'exit');this.child.kill('SIGKILL');this.socket?.destroy();await Promise.race([exited,sleep(2000)])}}
 command(kind,what,id,x,y,queue=false){this.send({op:'command',data:{kind,what,ids:[id],x:Math.round(x*100),y:Math.round(y*100),target:0,queue,attack:false}})}
}
try{
 for(let n=0;n<3;n++)players.push(new Peer(n));await Promise.all(players.map(p=>p.launch()))
 const seats=Array.from({length:12},(_,i)=>({civ:i%4,team:0,color:i,bot:false}))
 const first=await players[0].room('create',{title:'Ability QA',map:0,mode:0,size:0,seats,reveal:2});const code=first.lobby.room.code
 for(const p of players.slice(1)){await p.room('join',{code});await p.room('ready',{ready:true})}await players[0].room('start');await Promise.all(players.map(async p=>{while(!p.init){await p.room('poll');await sleep(100)}await until(()=>p.hero,'hero starting row')}))
 for(const p of players){const h=p.hero,land=Buffer.from(p.init.terrain,'base64'),n=p.init.n,ground=(x,y)=>x>=2&&y>=2&&x<n-2&&y<n-2&&land[Math.floor(x)+Math.floor(y)*n]>=128;let aim;for(let j=0;j<32&&!aim;j++){const a=j*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a),reach=h[27]+10;if(!ground(h[3]+dx*2,h[4]+dy*2)||!Array.from({length:11},(_,k)=>ground(h[3]+dx*k,h[4]+dy*k)).every(Boolean))continue;const x=h[3]+dx*reach,y=h[4]+dy*reach;if(x<2||y<2||x>=n-2||y>=n-2)continue;aim={x,y,moveX:h[3]+dx*2,moveY:h[4]+dy*2}}assert(aim,'No reachable direction on generated map');p.origin=[h[3],h[4]];p.command('go','line',h[0],aim.moveX,aim.moveY);p.command('up','airstrike',h[0],aim.x,aim.y,true);p.command('go','line',h[0],h[3],h[4],true)}
 const returning=players[1];await until(()=>returning.pending,'pending before rejoin');assert(!returning.cast);await returning.close();await sleep(600);await returning.launch();await until(()=>returning.resume,'returning account prompt');returning.send({op:'rejoin',name:'Approacher '+returning.n,civ:returning.n});await until(()=>returning.init&&returning.hero,'rejoined hero snapshot',40000)
 await until(()=>players.every(p=>p.pending&&p.cast&&p.hero&&!p.hero[34]?.abilityOrder&&Math.hypot(p.hero[3]-p.origin[0],p.hero[4]-p.origin[1])<1.2&&p.digest),'all peers release, resume queue and digest',35000)
 assert(players.every(p=>!p.leak&&p.others.size>0),'Foreign pending data leaked or privacy fixture saw no other heroes');assert(new Set(players.map(p=>p.digest)).size===1,'Simulation diverged');assert(players.every(p=>p.errors.length===0),JSON.stringify(players.map(p=>p.errors)))
 console.log(JSON.stringify({peers:3,digest:players[0].digest,rejoinFrom:returning.init.from||0,pending:players.map(p=>p.pending),cast:players.map(p=>p.cast),foreignHeroRows:players.map(p=>p.others.size)}));console.log('Pass: three desktop peers, 80ms round-trip delay, queued ability, rejoin replay, release, queued return and owner-only metadata')
}finally{for(const p of players){await p.close();rmSync(p.home,{recursive:true,force:true})}server.close()}
