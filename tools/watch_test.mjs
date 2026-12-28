// Matches between computer players with someone watching, over the real bridge.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {World,types,N,nations} from '../engine/sim.mjs'
import {scores} from '../engine/results.mjs'
import {front} from '../engine/conquest.mjs'

const server=createServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[]
let wake=null
createInterface({input:socket}).on('line',l=>{inbox.push(JSON.parse(l));wake?.()})
const send=d=>socket.write(JSON.stringify(d)+'\n')
async function until(test,ms=20000){
 const end=Date.now()+ms
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out waiting for '+test)
  await new Promise(ok=>{wake=ok;setTimeout(ok,200)})
 }
}
const shown=p=>p.tick!==undefined
const all=s=>Buffer.from(s,'base64').every(v=>v===255)
try{
 await until(p=>p.token==='token')
 // National restrictions must follow a spectator even if the match is
 // paused. Attack submarines have no tier or prerequisite to trigger a lock.
 const roster=['Iran','Germany','United Kingdom'].map(name=>({civ:nations.findIndex(n=>n[0]===name)}))
 send({op:'solo',watch:true,map:0,size:0,count:3,seats:roster,era:3,level:1})
 await until(p=>p.init)
 send({op:'speed',speed:1,pause:true})
 await until(p=>shown(p)&&p.pause)
 for(const seat of [0,1,2,0]){
  send({op:'follow',seat})
  const {locks}=await until(shown)
  for(const k of ['sub','missileSub'])assert.equal(locks[k]==='Unavailable to this nation',seat===0,k)
  for(const k of ['silo','mortarTier2','bomberTier3'])assert.equal(locks[k]==='Unavailable to this nation',seat===1,k)
 }
 // The starting preset is separate from the victory rule.
 for(const watch of [false,true]){
  send({op:'solo',watch,name:'Test',civ:0,map:0,size:0,count:2,mode:6,victory:'hq'})
  const match=await until(p=>p.init)
  assert(match.deathMatch&&match.conquest)
  assert.equal(match.victory,'hq')
 }
 // Four computer players, two of them the same nation. God mode and the city
 // start belong to someone who plays, so neither reaches a watched match.
 const seats=[1,2,2,4].map((civ,i)=>({civ,color:i,team:0}))
 const options={op:'solo',watch:true,name:'Viewer',civ:1,map:0,size:2,count:4,seats,level:2,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1}
 send({...options,god:true,city:true})
 const init=await until(p=>p.init)
 assert.equal(init.watch,true)
 assert.equal(init.deathMatch,false)
 assert.deepEqual(init.players.map(p=>p.name).slice(1,3),[init.players[1].name.replace(/ 1$/,'')+' 1',init.players[1].name.replace(/ 1$/,'')+' 2'])
 assert(!init.players.some(p=>p.name==='Viewer'),'no seat belongs to the viewer')
 const first=await until(shown)
 assert.deepEqual(first.board[0].slice(9),first.scores)
 assert.deepEqual(first.playerScores,first.board.map(row=>row.slice(9)))
 assert(all(first.fog),'the whole map is visible')
 assert(!Buffer.from(first.shade,'base64').some(v=>v),'nothing is shaded')
 assert.equal(first.god,false)
 assert.deepEqual(first.board.map(r=>r[0]),[0,1,2,3])
 for(const i of [0,1,2,3]){
  assert(first.units.some(u=>u[2]===i&&u[1]==='hq'),'headquarters of seat '+i)
  assert.equal(first.board[i][5],first.units.filter(u=>u[2]===i&&u[1]==='worker').length)
 }
 // Every seat plays by itself, the first one included.
 send({op:'speed',speed:8,pause:false})
 const later=await until(p=>shown(p)&&p.tick>=600&&p.board.every(r=>r[5]>9))
 assert(later.speed===8&&later.rate>0&&later.rate<=8)
 // Following a player changes whose supplies and queues are reported.
 send({op:'speed',speed:1,pause:true})
 await until(p=>shown(p)&&p.pause)
 const queues=[]
 for(const seat of [0,3]){
  send({op:'follow',seat})
  const p=await until(p=>shown(p)&&p.units.some(u=>u[2]===seat&&u[17]!==undefined&&(u[18].length||u[30].length||u[25])))
  assert(p.units.every(u=>u[2]===seat||!u[18].length&&!u[30].length),'only the followed player is reported in detail')
  assert(all(p.fog))
  assert.equal(p.used,p.board[seat][3])
  queues.push(p.stock)
 }
 assert.notDeepEqual(queues[0],queues[1])
 // Orders, chat and god mode have no one to come from.
 send({op:'follow',seat:0})
 const before=await until(shown)
 const hq=before.units.find(u=>u[2]===0&&u[1]==='hq'),crew=before.units.filter(u=>u[2]===0&&u[1]==='worker').map(u=>u[0])
 send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:0,y:0,target:0}})
 send({op:'command',data:{kind:'delete',what:'',ids:[hq[0]],x:0,y:0,target:0}})
 send({op:'command',data:{kind:'stop',what:'',ids:crew,x:0,y:0,target:0}})
 send({op:'follow',seat:99})
 send({op:'follow',seat:0})
 const after=await until(shown)
 assert.equal(after.god,false)
 assert.deepEqual(after.units,before.units)
 assert.deepEqual(after.chat,[])
 // Someone who plays still cannot follow anyone else.
 send({...options,watch:false})
 assert.equal((await until(p=>p.init)).watch,false)
 const own=await until(shown)
 assert(!own.board&&!all(own.fog))
 assert.equal(own.playerScores.length,options.count)
 assert.deepEqual(own.scores,own.playerScores[0])
 for(const pair of own.playerScores){
  assert.equal(pair.length,2)
  assert(pair.every(value=>Number.isInteger(value)&&value>=0))
 }
 assert(own.statusRows.slice(1).every(row=>row.length===1))
 send({op:'follow',seat:1})
 send({op:'inspect',id:0});send({op:'speed',speed:8,pause:false})
 const mine=await until(p=>shown(p)&&p.tick>3)
 assert.equal(mine.speed,1);assert(!all(mine.fog))
 assert.deepEqual(mine.playerScores[0],mine.scores)
 assert(!mine.board)

 // Watching changes nothing about the match: the same battle without a
 // viewer reaches exactly the same field, while the viewer looks around.
 const duel=[1,4]
 send({op:'solo',watch:true,front:true,name:'Viewer',civ:1,count:2,level:2,seats:duel.map((civ,i)=>({civ,color:i}))})
 await until(p=>p.init&&p.front)
 const opening=await until(shown)
 send({op:'speed',speed:8,pause:false})
 let seat=0
 const seen=await until(p=>{
  if(shown(p)&&p.tick%7===0)send({op:'follow',seat:seat^=1})
  return shown(p)&&p.tick>=900
 },60000)
 const w=new World({front:true,seed:24129,map:0,conquest:true,hard:true,peace:false,players:duel.map((civ,i)=>({name:'P'+i,civ,color:i,team:0,bot:true}))},true)
 front(w)
 for(const p of w.players)assert.deepEqual(opening.board[p.id].slice(9),scores(w,p.id))
 let fallen=[0,0]
 while(w.tick<seen.tick){w.step();for(const f of w.fx)if(f.boom&&f.t===w.tick&&!f.b&&f.seat>=0&&!types[f.k].transient)fallen[f.seat]++}
 const brief=list=>list.map(u=>u.join()).sort()
 assert.deepEqual(brief(seen.units.map(u=>[u[0],u[1],u[2],u[3],u[4],u[7]])),
  brief(w.active.filter(u=>!u.plan||u.i===seen.units.find(a=>a[0]===u.id)?.[2]).map(u=>[u.id,u.k,u.i,Math.round(u.x*1000)/1000,Math.round(u.y*1000)/1000,Math.ceil(u.hp)])))
 assert.deepEqual(seen.board.map(r=>r[8]).map((n,i)=>n<=fallen[i]),[true,true])
 assert(fallen[0]+fallen[1]>20,'the armies fought: '+fallen)
 console.log('Pass: watched matches show everything, follow any player, take no orders and play out the same as unwatched ones ('+fallen+' lost in '+seen.tick/10+' s)')
}finally{
 child.kill();server.close();socket.destroy()
}
