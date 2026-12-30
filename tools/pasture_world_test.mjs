import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {World} from '../engine/sim.mjs'
import {wildlife} from '../engine/frontier.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {FORMAT,BUILTIN_KEYS,scenarioRoom} from '../engine/scenario_data.mjs'

// Existing neutral herbivore behaviour is deliberately untouched by the
// new client models. This exercises the real generator and passive wildlife
// update only, independent of other neutral life or any combat logic.
const hoofed=w=>w.wild.filter(v=>v.k==='horse'||v.k==='cow')
const room=(seats,map,size,seed=194)=>({players:Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:1,bot:false})),map,size,seed,level:0})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const fixtures=[[2,0,0],[4,3,2],[12,12,5],[12,13,5],[4,6,3],[2,8,0]]
const results=[]
for(const [seats,map,size] of fixtures){
 const opts=room(seats,map,size),w=new World(opts,true),again=new World(opts,true)
 const opening=hoofed(w)
 assert.deepEqual(opening,hoofed(again),'Seeded herd changed')
 assert(opening.some(v=>v.k==='horse')&&opening.some(v=>v.k==='cow'),'Missing species')
 assert(opening.length<=3*Math.ceil(w.n/30),'Neutral life budget')
 assert.equal(new Set(opening.map(v=>v.id)).size,opening.length)
 for(const v of opening){
  assert(w.free(Math.floor(v.x),Math.floor(v.y)),'Opening wildlife on blocked tile')
  assert(w.bases.every(([x,y])=>Math.hypot(v.x-x,v.y-y)>25),'Herbivore inside starter town')
 }
 for(let i=0;i<opening.length;i+=3){
  const pack=opening.slice(i,i+3)
  assert(pack.length===3&&pack.every(v=>v.k===pack[0].k&&dist(v,pack[0])<=3),'Opening herd not grouped')
 }
 // Strip other neutral life from this isolated observation fixture so the
 // test invokes only passive horse/cow behaviour. Buildings, resource
 // placement, world seeds, and terrain are unchanged.
 w.wild=opening;again.wild=hoofed(again)
 const snapshot=structuredClone(opening)
 const block=w.block.slice(),stock=w.players.map(p=>p.stock.slice()),rng=w.random.state
 let moves=0,rests=0
 const advance=m=>{
  m.tick++
  const prior=new Map(m.wild.map(v=>[v.id,{x:v.x,y:v.y}]))
  wildlife(m)
  for(const v of m.wild){
   const p=prior.get(v.id)
   assert(p&&dist(v,p)<=.260001,'Wildlife jumped')
   assert(m.free(Math.floor(v.x),Math.floor(v.y)),'Moved into blocked or water tile')
   if(Math.floor(v.x)!==Math.floor(p.x)&&Math.floor(v.y)!==Math.floor(p.y)){
    assert(m.free(Math.floor(p.x),Math.floor(v.y))&&m.free(Math.floor(v.x),Math.floor(p.y)),'Cut a blocked diagonal')
   }
   if(v.move)moves++
   else rests++
  }
 }
 for(let i=0;i<120;i++){advance(w);advance(again)}
 assert.deepEqual(w.wild,again.wild,'Identical passive Worlds diverged')
 assert(w.wild.some((v,i)=>dist(v,snapshot[i])>.1),'Wildlife remained entirely static')
 assert(moves>0&&rests>0,'Missing walking or rest phase')
 assert.deepEqual(w.block,block,'Ambient animals changed blockers')
 assert.deepEqual(w.players.map(p=>p.stock),stock,'Ambient animals changed stockpiles')
 assert.equal(w.random.state,rng,'Ambient animals consumed game RNG')
 const resumed=decode(encode(w)),copied=clone(w)
 for(let i=0;i<80;i++){advance(w);advance(resumed);advance(copied)}
 assert.deepEqual(w.wild,resumed.wild,'Save/resume changed passive animals')
 assert.deepEqual(w.wild,copied.wild,'Clone changed passive animals')
 results.push({seats,map,size,edge:w.n,horses:opening.filter(v=>v.k==='horse').length,cows:opening.filter(v=>v.k==='cow').length})
}
console.log('Pass: deterministic seeded horse/cow packs, bounded count, real open land, 200 passive ticks, no diagonal clipping, rests/moves, no resource/RNG changes and cloned/saved behaviour',JSON.stringify(results))

// All existing authored blank/minimal versions intentionally have no
// generated wildlife. The client-only art must not alter that rule.
for(const version of [2,3,4,5]){
 const scenario={format:FORMAT,version,name:'Empty pasture',description:'',tags:[],template:{map:'sapphire-coast',size:'small',seed:194,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:Array.from({length:2},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i],team:0,color:i,bot:false,stock:null,era:null,start:null})),terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
 if(version>=4)scenario.berths=[]
 const w=new World(scenarioRoom(scenario,{watch:true}))
 assert.equal(hoofed(w).length,0,'Blank authored scenario unexpectedly populated')
}
console.log('Pass: V2–V5 blank authored opening stays free of generated wildlife')

// The same local bridge route the native launcher uses: actual full
// sight sends each visible animal once, and ordinary opening fog does not
// disclose remote herds.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'pasture-test'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 await read(p=>p.token==='pasture-test')
 const opts={op:'solo',name:'Pasture',count:2,civ:0,map:0,size:0,seed:194,level:0,speed:1}
 send({...opts,reveal:2});send({op:'speed',speed:1,pause:true})
 const init=await read(p=>p.init)
 const full=await read(p=>p.stock&&p.pause)
 const rows=full.wild.filter(v=>v.k==='horse'||v.k==='cow')
 assert.equal(init.n,184)
 assert.equal(rows.filter(v=>v.k==='horse').length,6)
 assert.equal(rows.filter(v=>v.k==='cow').length,6)
 assert.equal(new Set(rows.map(v=>v.id)).size,rows.length)
 assert(rows.every(v=>Number.isFinite(v.x+v.y+v.angle)&&typeof v.move==='boolean'),'Invalid native row')
 send({op:'reset'});send({...opts,reveal:0});send({op:'speed',speed:1,pause:true})
 await read(p=>p.init)
 const limited=await read(p=>p.stock&&p.pause)
 assert(limited.wild.filter(v=>v.k==='horse'||v.k==='cow').length<rows.length,'Opening fog exposed every remote herd')
 console.log('Pass actual local bridge: distinct full-sight horse/cow rows, stable IDs, no remote herd leak with opening fog')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
