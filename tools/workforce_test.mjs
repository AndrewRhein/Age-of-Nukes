// Optional starting civilian workforce, through the actual World and local bridge.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {normalizedWorkers} from '../engine/handicaps.mjs'
import {report as prosperityReport} from '../engine/prosperity.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const players=Array.from({length:12},(_,i)=>({name:'P'+i,civ:i%4,color:i,bot:false,team:0}))
const room={players,map:11,size:1,seed:19,resources:2}
const targets=[3,5,0,12,16,20,3,5,0,12,16,20]
const count=(w,i)=>w.owned.filter(o=>o.i===i&&o.k==='worker').length
const counts=w=>w.players.map(p=>count(w,p.id))
const stock=w=>w.players.map(p=>p.stock)
const digest=w=>({terrain:w.terrain,tick:w.tick,random:w.random.state,stock:stock(w),units:w.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.job]),records:w.players.map(p=>p.record)})
const baseline=new World(room),changed=new World({...room,seatWorkers:targets})
assert.deepEqual(counts(baseline),Array(12).fill(8))
assert.deepEqual(counts(changed),[3,5,8,12,15,15,3,5,8,12,15,15])
assert.deepEqual(stock(changed),stock(baseline))
assert.deepEqual(changed.terrain,baseline.terrain)
assert.equal(changed.random.state,baseline.random.state)
assert.deepEqual(changed.objs.filter(o=>o.k!=='worker'),baseline.objs.filter(o=>o.k!=='worker'))
for(const p of changed.players){
 const prior=baseline.players[p.id]
 assert.equal(p.cap,prior.cap);assert(p.used<=p.cap)
 assert.equal(p.record.peak,p.used)
 assert.deepEqual({...p.record,peak:0},{...prior.record,peak:0})
 assert.equal(p.used-prior.used,count(changed,p.id)-8)
}
for(const u of changed.owned.filter(o=>o.k==='worker'&&!baseline.ids[o.id])){
 const j=cell(u.x,u.y)
 assert(changed.land[j]&&!changed.block[j]&&!changed.fields[j]&&!changed.oilLand[j])
 assert(changed.owned.every(o=>o===u||o.b||Math.hypot(o.x-u.x,o.y-u.y)>=.85))
 assert.equal(u.job,'idle')
}
assert.deepEqual(digest(new World({...room,seatWorkers:Array(12).fill(0)})),digest(baseline))
assert.deepEqual(digest(new World({...room,seatWorkers:[8,1,21,'3',3.5,null,NaN,Infinity,[],{},-1,true]})),digest(baseline))
assert.deepEqual(normalizedWorkers([3,'5',12,20],3),[3,0,12])
assert.deepEqual(normalizedWorkers([0,{},8],3),[])
const two={...room,players:players.slice(0,2),size:0}
for(const flags of [{code:'online',seats:players.slice(0,2)},{city:true},{front:true},{stress:true},{deathMatch:true}]){
 assert.deepEqual(digest(new World({...two,...flags,seatWorkers:[3,20]})),digest(new World({...two,...flags})))
}
const conquest=new World({...two,conquest:true,seatWorkers:[20,16]})
assert.deepEqual(counts(conquest),[20,16])
const small=new World({...two,conquest:true,pop:25,seatWorkers:[20,3]})
assert.deepEqual(counts(small),[8,3]);assert(small.players[1].used<=25)
const cheat=new World({...two,god:true,seatWorkers:[20,3]},true)
assert.deepEqual(counts(cheat),[15,3]);assert(cheat.players[0].god)
const race=new World({...room,seatWorkers:targets,handicaps:[25,400],aiTargets:[0,100],victory:'prosperity',minutes:90})
assert.deepEqual(counts(race),counts(changed))
assert.deepEqual(prosperityReport(race).earned,Array(12).fill(0))
assert.deepEqual(race.players[0].stock,baseline.players[0].stock.map(v=>Math.round(v*.25)))
// Block real HQ exits: the civilian opening spawn cannot invent a spot.
const blocked=new World(two),hq=blocked.players[0].hq
for(let y=Math.floor(hq.y)-12;y<=Math.floor(hq.y)+12;y++)for(let x=Math.floor(hq.x)-12;x<=Math.floor(hq.x)+12;x++)blocked.block[cell(x,y)]=-1
assert.equal(blocked.spawn(hq,'worker',false,true),null)
const copied=clone(changed),saved=decode(encode(changed)),fresh=new World({...room,seatWorkers:targets})
assert.deepEqual(saved.room.seatWorkers,targets)
for(let i=0;i<20;i++)for(const w of [changed,copied,saved,fresh])w.step()
for(const w of [copied,saved,fresh])assert.deepEqual(digest(w),digest(changed))
console.log('Pass: twelve-seat starting civilian workforce, ordinary cap and exits, unchanged default and other opening data, scripted/online isolation, prosperity and save/clone determinism')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[];let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
async function until(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const options={op:'solo',map:11,size:1,count:12,civ:0,name:'Workforce',seed:19,resources:2,level:1,era:0,seats:players}
async function open(extras){
 socket.write(JSON.stringify({...options,...extras})+'\n'+JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
 const init=await until(p=>p.init)
 const state=await until(p=>p.stock&&p.pause)
 assert.equal(state.tick,0);assert.equal(init.seed,19)
 return {init,state}
}
try{
 await until(p=>p.token==='token')
 const solo=await open({seatWorkers:targets})
 assert.equal(solo.state.used,10)
 assert.deepEqual(solo.state.stock,baseline.players[0].stock)
 const watch=await open({watch:true,seatWorkers:targets,handicaps:[25,400],aiTargets:[100,200]})
 assert(watch.init.watch);assert.deepEqual(watch.state.board.map(r=>r[5]),[3,5,8,12,15,15,3,5,8,12,15,15])
 const legacy=await open({watch:true})
 assert.deepEqual(legacy.state.board.map(r=>r[5]),Array(12).fill(8))
 const invalid=await open({seatWorkers:['3',8,0,21]})
 assert.equal(invalid.state.used,15)
 const prosperity=await open({watch:true,seatWorkers:targets,victory:'prosperity',minutes:90})
 assert.equal(prosperity.state.prosperity.leaderPercent,0)
 assert.equal(prosperity.state.board[0][5],3)
 const fixed=await open({watch:true,mode:6,seatWorkers:targets})
 assert.deepEqual(fixed.state.board.map(r=>r[5]),Array(12).fill(8))
 console.log('Pass: real local Solo and Watch bridge, exact seed, roster, invalid/default and Death Match isolation')
}finally{socket.destroy();child.kill();server.close();await once(child,'exit')}
