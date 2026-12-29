import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
// Real desktop bridge. The optional --full pass watches a peaceful local
// two-seat game all the way to the earliest 15-minute secondary deadline
// at the ordinary 8x spectator speed, without changing any test hook.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection'),inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test,timeout=25000){
 const end=Date.now()+timeout
 for(;;){
  while(inbox.length){
   const p=inbox.shift()
   if(p.error)throw Error(p.error)
   if(test(p))return p
  }
  if(Date.now()>end)throw Error('Timed out waiting for actual bridge')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const options={op:'solo',name:'Clock',civ:3,map:0,size:0,count:2,mode:0,level:0,resources:1,era:0,pop:75,victory:'hq',minutes:90,reveal:0,speed:1,seed:711}
async function match(extra){
 send({...options,...extra})
 return until(p=>p.init)
}
try{
 await until(p=>p.token==='token')
 let init=await match({secondaryDeadline:15})
 assert.equal(init.secondaryLimit,9000);assert.equal(init.limit,0);assert.equal(init.victory,'hq')
 send({op:'command',data:{kind:'giveup',ids:[]}})
 const early=await until(p=>p.results&&p.win!==-1)
 assert.equal(early.win,1);assert(early.tick<9000)
 assert(early.results.rows.every(r=>!('timeValue' in r)))
 for(const extra of [{secondaryDeadline:0},{secondaryDeadline:'15'},{secondaryDeadline:19},
   {mode:5,secondaryDeadline:15},{mode:6,secondaryDeadline:15},{victory:'time',minutes:15,secondaryDeadline:90}]){
  init=await match(extra)
  assert(!('secondaryLimit' in init))
  if(extra.victory==='time')assert.equal(init.limit,9000)
 }
 init=await match({watch:true,map:12,victory:'prosperity',secondaryDeadline:45,gatherPace:150,seatWorkers:[3,5],handicaps:[25,400],aiTargets:[50,100]})
 assert.equal(init.watch,true);assert.equal(init.secondaryLimit,27000);assert.equal(init.limit,0)
 assert.equal(init.map,12);assert.equal(init.seed,711);assert.equal(init.gatherPace,150);assert.deepEqual(init.aiTargets,[50,75])
 console.log('Pass: real local desktop bridge setup, solo/watch clock, unsupported combinations, primary win before timeout, unchanged primary time')
 if(process.argv.includes('--full')){
  init=await match({watch:true,victory:'conquest',secondaryDeadline:15,seats:[{civ:3},{civ:3}]})
  assert.equal(init.secondaryLimit,9000)
  send({op:'speed',speed:8,pause:false})
  let progress=0
  const final=await until(p=>{
   if(p.tick>=progress+1000){progress=p.tick;console.log('Actual spectator clock:',p.tick,'/ 9000')}
   return p.results&&p.win!==-1
  },12*60*1000)
  assert.equal(final.tick,9000)
  assert(final.results.rows.every(r=>Number.isFinite(r.timeValue)))
  const values=final.results.rows.map(r=>r.timeValue)
  assert.equal(final.win,values[1]>values[0]?1:0)
  console.log('Pass: actual 15-minute local watch bridge timeout at tick',final.tick,'scored',values,'winner',final.win)
 }
}finally{socket.destroy();server.close();child.kill()}
