// Optional local AI planning population targets, through the actual World
// and desktop bridge. No changes to stock, visibility, or human game cap.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {ceiling} from '../engine/commander.mjs'
import {normalizedAiTargets} from '../engine/handicaps.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const players=Array.from({length:3},(_,i)=>({name:'Seat '+i,civ:i,color:i,bot:i>0,team:0}))
const room={players,map:0,size:0,seed:151,pop:75,resources:1,peace:true}
const stock=w=>w.players.map(p=>p.stock)
const opening=w=>({stock:stock(w),terrain:w.terrain,players:w.players.map(p=>[p.cap,p.used,p.pending,p.record,p.heroModel]),nodes:w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y])})
const base=new World(room),custom=new World({...room,aiTargets:[50,500,50]})
assert.deepEqual(opening(custom),opening(base),'targets must not alter opening or human cap')
assert.deepEqual(custom.players.map(p=>ceiling(custom,p)),[75,75,50])
assert.deepEqual(base.players.map(p=>ceiling(base,p)),[75,75,75])
assert.deepEqual(normalizedAiTargets([50,500,50],players),[0,500,50])
for(const bad of [undefined,[],[500,'50',501],[0,50.5,-1],{1:50}])assert.deepEqual(normalizedAiTargets(bad,players),[])
assert.deepEqual(opening(new World({...room,aiTargets:['50',999,0]})),opening(base))
// Each active AI mind is initialized with its own effective growth ceiling.
for(const p of custom.players.slice(1))custom.ai(p)
assert(!custom.players[0].mind)
assert.equal(custom.players[1].mind.limit,75)
assert.equal(custom.players[2].mind.limit,50)
const saved=decode(encode(custom)),copied=clone(custom)
assert.deepEqual(saved.room.aiTargets,[50,500,50])
assert.equal(saved.players[2].mind.limit,50)
const digest=w=>({tick:w.tick,stock:stock(w),limits:w.players.map(p=>p.mind?.limit),units:w.owned.map(o=>[o.id,o.k,o.i,o.x,o.y,o.job,o.hp]),queued:w.players.map(p=>[p.used,p.pending,p.cap])})
for(let i=0;i<80;i++)for(const w of [custom,saved,copied])w.step()
for(const w of [saved,copied])assert.deepEqual(digest(w),digest(custom))
assert(custom.players[2].used+custom.players[2].pending<=50)
// Legacy automatic defaults still scale by the number of bots.
for(const [bots,max] of [[2,500],[4,400],[6,300],[8,240],[10,200],[12,170]]){
 const w={pop:2000,players:Array.from({length:bots},(_,id)=>({id,bot:true})),room:{}}
 assert.equal(ceiling(w,w.players[0]),max)
}
const everyone=Array.from({length:12},(_,id)=>({id,bot:true}))
const watch={pop:2000,players:everyone,room:{watch:true,aiTargets:[500,400,300,200,100,50,0,500,0,0,0,100]}}
assert.deepEqual(everyone.map(p=>ceiling(watch,p)),[500,400,300,200,100,50,170,500,170,170,170,100])
for(const flags of [{code:'online'},{city:true},{front:true},{stress:true},{deathMatch:true}]){
 const w={...watch,room:{...watch.room,...flags}}
 assert(everyone.every(p=>ceiling(w,p)===170))
}
const legacy=decode(encode(base))
 assert.deepEqual(legacy.players.map(p=>ceiling(legacy,p)),[75,75,75])
console.log('Pass: independent AI planning targets, original automatic scaling, human isolation, global cap, unchanged opening, legacy and deterministic save/clone')

const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const options={op:'solo',map:0,size:0,count:3,civ:0,name:'AI target',seed:151,resources:1,level:0,era:0,pop:75,seats:players}
async function open(extras){
 send({...options,...extras})
 return until(p=>p.init)
}
try{
 await until(p=>p.token==='token')
 const solo=await open({aiTargets:[500,500,50]})
 assert.deepEqual(solo.aiTargets,[0,75,50])
 assert.equal(solo.popLimit,75)
 const watching=await open({watch:true,count:12,pop:2000,aiTargets:watch.room.aiTargets})
 assert(watching.watch)
 assert.deepEqual(watching.aiTargets,[500,400,300,200,100,50,170,500,170,170,170,100])
 const old=await open({})
 assert(!('aiTargets' in old))
 const invalid=await open({aiTargets:[500,'50',501]})
 assert(!('aiTargets' in invalid))
 const fixed=await open({mode:6,aiTargets:[50,50,50]})
 assert(!('aiTargets' in fixed))
 const city=await open({city:true,aiTargets:[50,50,50]})
 assert(!('aiTargets' in city))
 console.log('Pass: actual local bridge Solo/Watch effective targets, twelve seats, cap and invalid/fixed/legacy isolation')
}finally{socket.destroy();server.close();child.kill()}
