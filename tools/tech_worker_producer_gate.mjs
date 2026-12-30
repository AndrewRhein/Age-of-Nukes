import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const work=mkdtempSync(join(tmpdir(),'aon-worker-producer-'))
const fixture=join(work,'snapshot.json')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'tech-producer-diagnostic'],{stdio:'inherit'})
const kill=setTimeout(()=>child.kill(),45000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const read=async test=>{
  for(;;){
   const q=await it.next()
   if(q.done)throw Error('Bridge disconnected')
   const p=JSON.parse(q.value)
   if(p.error&&!p.scenario_result)throw Error(p.error)
   if(test(p))return p
  }
 }
 await read(p=>p.token==='tech-producer-diagnostic')
 const scenario={
  format:'age-of-nukes-scenario',version:2,name:'Civilian producer diagnostic',description:'',tags:[],
  template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[
   {civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:0,start:[40,40]},
   {civ:'builtin:united-states',team:0,color:1,bot:true,stock:[5000,5000,5000,5000,5000],era:0,start:[140,140]}
  ],
  terrain:[],resources:[],removals:[],sites:[[0,'townCenter',82,82]],units:[],triggers:null
 }
 send({op:'scenario_preview',scenario,requestId:1})
 const validated=await read(p=>p.scenario_result&&p.requestId===1)
 assert(validated.ok,validated.error)
 send({op:'scenario_play',scenario:validated.canonical,watch:false,seat:0,name:'Civilian QA',requestId:2})
 const init=await read(p=>p.init)
 const opening=await read(p=>p.units&&p.units.some(u=>u[1]==='townCenter'&&u[2]===0))
 const hq=opening.units.find(u=>u[1]==='hq'&&u[2]===0)
 const hall=opening.units.find(u=>u[1]==='townCenter'&&u[2]===0)
 assert(hq&&hall)
 assert(hall[17].includes('worker'),'Actual completed town center advertises worker production')
 send({op:'command',data:{kind:'delete',ids:[hq[0]],what:'',x:0,y:0,target:0}})
 const noHQ=await read(p=>p.units&&p.units.every(u=>u[0]!==hq[0]||u[7]<=0)&&p.units.some(u=>u[0]===hall[0]&&u[7]>0))
 send({op:'speed',speed:1,pause:false})
 await read(p=>p.units&&p.tick>noHQ.tick&&p.units.every(u=>u[0]!==hq[0])&&p.units.some(u=>u[0]===hall[0]&&u[7]>0))
 send({op:'speed',speed:1,pause:true})
 const paused=await read(p=>p.units&&p.pause)
 const city=paused.units.find(u=>u[0]===hall[0])
 assert(city&&city[17].includes('worker')&&city[9]===0)
 assert(!paused.units.some(u=>u[1]==='hq'&&u[2]===0&&u[7]>0))
 assert.equal(paused.win,-1)
 assert.equal(paused.dead,false)
 assert(!paused.locks.worker)
 writeFileSync(fixture,JSON.stringify({init,state:paused,hall:hall[0],hq}))
 const priceBefore=paused.stock[0]
 send({op:'command',data:{kind:'train',what:'worker',ids:[hall[0]],x:0,y:0,target:0}})
 const queued=await read(p=>p.units&&p.units.some(u=>u[0]===hall[0]&&u[18].some(q=>q[0]==='worker')))
 // Test the paid producer offer, not a UI-fabricated stock value.
 assert.equal(priceBefore-queued.stock[0],48)
 console.log('Actual TCP completed Town center only; worker accepted and queued, food debit',priceBefore-queued.stock[0])
 socket.end()
 clearTimeout(kill)
 child.kill()
 const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/tech_worker_producer_ui_test.gd'],{
  stdio:'inherit',timeout:60000,env:{...process.env,AON_WORKER_PRODUCER_FIXTURE:fixture}
 })
 assert.equal(native.error,undefined)
 assert.equal(native.status,0)
}finally{
 clearTimeout(kill)
 child.kill()
 server.close()
 rmSync(work,{recursive:true,force:true})
}
