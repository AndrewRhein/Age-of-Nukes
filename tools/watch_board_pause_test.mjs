// Regression: the spectator board is sampled every five game ticks while
// running, but must be exact when paused at any intermediate tick. This
// uses the actual desktop TCP bridge, not a mocked standings function.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'watch-board-pause'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test,ms=40000){
 const end=Date.now()+ms
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Actual Watch bridge timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const shown=p=>p.tick!==undefined
const options={op:'solo',name:'Board QA',civ:1,map:0,size:0,count:4,
 seats:[1,2,2,4].map((civ,color)=>({civ,color,team:0})),
 mode:0,level:2,resources:3,era:0,pop:200,victory:'conquest',minutes:30,
 reveal:0,speed:1,seed:711}
const verify=(p,seat)=>{
 assert(p.pause&&p.win===-1&&!p.results&&!p.report)
 assert.deepEqual(p.board.map(r=>r[0]),[0,1,2,3])
 assert.equal(p.used,p.board[seat][3],'paused population must match the sampled board')
 assert.equal(p.cap,p.board[seat][4])
 assert.equal(p.era,p.board[seat][2])
 assert.equal(p.dead,p.board[seat][1])
 assert.deepEqual(p.scores,p.board[seat].slice(9))
 assert.deepEqual(p.playerScores,p.board.map(row=>row.slice(9)))
 assert(p.units.every(u=>u[2]===seat||!u[18].length&&!u[30].length),'only the followed seat receives queue/route detail')
}
try{
 await until(p=>p.token==='watch-board-pause')
 send({...options,watch:true})
 assert((await until(p=>p.init)).watch)
 await until(shown)
 // Observe an actual change between the existing board refresh ticks.
 // If the clock advances in transit, retry instead of conflating samples.
 let witness,paused
 for(let attempt=0;attempt<6;attempt++){
  send({op:'speed',speed:attempt?1:8,pause:false})
  witness=await until(p=>shown(p)&&!p.pause&&p.win===-1&&p.tick%5!==0&&
   p.board?.length===4&&p.used!==p.board[0][3])
  send({op:'speed',speed:1,pause:true})
  paused=await until(p=>shown(p)&&p.pause)
  if(paused.tick===witness.tick)break
 }
 assert.equal(paused.tick,witness.tick,'could not pause on the observed off-cycle tick')
 assert.notEqual(witness.used,witness.board[0][3],'running cache must remain unchanged')
 assert.equal(paused.used,witness.used,'pause may not alter the simulated population')
 verify(paused,0)
 const recorded=paused.board
 for(const seat of [1,2,3,0]){
  send({op:'follow',seat})
  const p=await until(p=>shown(p)&&p.pause)
  assert.equal(p.tick,witness.tick)
  verify(p,seat)
  assert.deepEqual(p.board,recorded,'following a different commander must not change the frozen scoreboard')
 }
 // Ordinary players still receive their existing two rounded public
 // score totals, not whole-map detailed population and standings.
 send({...options,watch:false})
 assert(!(await until(p=>p.init)).watch)
 const own=await until(shown)
 const checkOwn=p=>{
  assert(!p.board&&!p.results&&!p.report)
  assert.equal(p.playerScores.length,4)
  assert.deepEqual(p.scores,p.playerScores[0])
  assert(p.statusRows.slice(1).every(row=>row.length===1))
  assert(!Buffer.from(p.fog,'base64').every(value=>value===255))
 }
 checkOwn(own)
 send({op:'follow',seat:1})
 checkOwn(await until(p=>shown(p)&&p.tick>=3&&p.fog))
 console.log('Pass: exact paused Watch board at tick '+witness.tick+' (running cache '+witness.board[0][3]+' / live '+witness.used+'), all four follows and ordinary-player privacy')
}finally{socket.destroy();server.close();child.kill()}
