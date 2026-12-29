// Starting supplies only: use the actual simulation and local desktop bridge.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {normalizedHandicaps} from '../engine/handicaps.mjs'
import {report as prosperityReport} from '../engine/prosperity.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const players=Array.from({length:12},(_,i)=>({name:'P'+i,civ:i%4,color:i,bot:false,team:0}))
const room={players,map:11,size:1,seed:19,resources:2}
const stock=w=>w.players.map(p=>p.stock)
const rates=[25,50,100,125,150,200,250,300,350,399,400,101]
const scale=(values,pct)=>values.map(v=>Math.round(v*pct/100))
const baseline=new World(room),advanced=new World({...room,handicaps:rates})
assert.deepEqual(stock(advanced),stock(baseline).map((v,i)=>scale(v,rates[i])))
assert.deepEqual(advanced.terrain,baseline.terrain)
assert.deepEqual(advanced.objs.map(o=>[o.id,o.k,o.i,o.x,o.y]),baseline.objs.map(o=>[o.id,o.k,o.i,o.x,o.y]))
assert.deepEqual(advanced.players.map(p=>p.record),baseline.players.map(p=>p.record))
assert.deepEqual(stock(new World({...room,handicaps:Array(12).fill(100)})),stock(baseline))
assert.deepEqual(stock(new World({...room,handicaps:[12,'400',400.5,null,-1,401,{},[],Infinity,NaN,99.9]})),stock(baseline))
assert.deepEqual(normalizedHandicaps([25,'400',401,200,125],4),[25,100,100,200])
assert.deepEqual(normalizedHandicaps([100],2),[])
const two={...room,players:players.slice(0,2),size:0}
// Starting handicaps and local seed do not count as earned race income.
const race=new World({...room,victory:'prosperity',minutes:90,handicaps:rates,god:true},true)
assert.deepEqual(stock(race),stock(baseline).map((v,i)=>scale(v,rates[i])))
assert.equal(race.prosperity.goal,80000)
assert.deepEqual(prosperityReport(race).earned,Array(12).fill(0))
assert(!race.allowGod&&!race.players[0].god)
assert.deepEqual(race.terrain,baseline.terrain)
for(const flags of [{code:'online',seats:players.slice(0,2)},{city:true},{front:true},{stress:true},{deathMatch:true}]){
 const a=new World({...two,...flags}),b=new World({...two,...flags,handicaps:[25,400]})
 assert.deepEqual(stock(a),stock(b),'fixed or online start '+JSON.stringify(flags))
}
for(const flags of [{resources:0},{resources:3,conquest:true},{watch:true}]){
 const a=new World({...two,...flags}),b=new World({...two,...flags,handicaps:[25,400]})
 assert.deepEqual(stock(b),[scale(stock(a)[0],25),scale(stock(a)[1],400)])
}
const god=new World({...two,god:true,handicaps:[25,400]},true)
assert.equal(god.players[0].god,true)
god.godMode(god.players[0],false)
assert.deepEqual(stock(god),[scale(stock(baseline)[0],25),scale(stock(baseline)[1],400)])
const saved=decode(encode(advanced)),copied=clone(advanced),fresh=new World({...room,handicaps:rates})
assert.deepEqual(saved.room.handicaps,rates)
const digest=w=>({stock:stock(w),tick:w.tick,units:w.owned.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.job])})
for(let t=0;t<30;t++)for(const w of [advanced,saved,copied,fresh])w.step()
for(const w of [saved,copied,fresh])assert.deepEqual(digest(advanced),digest(w))
console.log('Pass: twelve-seat resource boundaries, unchanged default terrain and rules, deterministic save and replay, fixed/online isolation')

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
const options={op:'solo',map:11,size:1,count:12,civ:0,name:'Handicap',seed:19,resources:2,level:1,era:0,seats:players}
async function open(extras){
 // The bridge handles both messages in order: freeze immediately after opening.
 socket.write(JSON.stringify({...options,...extras})+'\n'+JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
 const init=await until(p=>p.init)
 const first=await until(p=>p.stock&&p.pause)
 assert.equal(first.tick,0)
 return {init,first}
}
try{
 await until(p=>p.token==='token')
 const solo=await open({handicaps:rates})
 assert.deepEqual(solo.first.stock,scale(stock(baseline)[0],25))
 const view=await open({watch:true,handicaps:rates})
 assert(view.init.watch)
 assert.deepEqual(view.first.stock,scale(stock(baseline)[0],25))
 for(const seat of [11,5,0]){
  send({op:'follow',seat})
  const p=await until(p=>p.stock&&p.pause)
  assert.equal(p.tick,0)
  assert.deepEqual(p.stock,scale(stock(baseline)[seat],rates[seat]))
 }
 const legacy=await open({})
 assert.deepEqual(legacy.first.stock,stock(baseline)[0])
 const invalid=await open({handicaps:[0,'300']})
 assert.deepEqual(invalid.first.stock,stock(baseline)[0])
 const localRace=await open({victory:'prosperity',minutes:90,handicaps:rates,god:true})
 assert.equal(localRace.init.seed,19);assert.equal(localRace.init.victory,'prosperity')
 assert.deepEqual(localRace.first.stock,scale(stock(baseline)[0],25))
 assert.equal(localRace.first.prosperity.goal,80000);assert.equal(localRace.first.prosperity.leaderPercent,0);assert(!localRace.first.god)
 const baseSpecial=await open({mode:5})
 const special=await open({mode:5,victory:'prosperity',handicaps:rates})
 assert.equal(special.init.victory,'regicide')
 assert.deepEqual(special.first.stock,scale(baseSpecial.first.stock,25))
 const death=await open({mode:6,victory:'prosperity',minutes:90,handicaps:rates,count:2,seats:players.slice(0,2)})
 assert.deepEqual(death.first.stock,Array(5).fill(50000))
 assert.equal(death.first.prosperity.leaderPercent,0)
 console.log('Pass: actual local Solo and Watch bridge, first and twelfth seats, legacy, invalid, Prosperity race earnings and seed, special override and fixed opening')
}finally{socket.destroy();server.close();child.kill()}
