import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {price} from '../engine/roster.mjs'

const work=mkdtempSync(join(tmpdir(),'aon-worker-guide-locate-'))
const fixture=join(work,'snapshot.json')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'worker-guide-locate-diagnostic'],{stdio:'inherit'})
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
 await read(p=>p.token==='worker-guide-locate-diagnostic')
 const scenario={
  format:'age-of-nukes-scenario',version:2,name:'Civilian producer locate diagnostic',description:'',tags:[],
  template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[
   {civ:'builtin:france',team:0,color:0,bot:false,stock:[1000,1000,1000,1000,1000],era:0,start:[40,40]},
   {civ:'builtin:united-states',team:0,color:1,bot:true,stock:[5000,5000,5000,5000,5000],era:0,start:[140,140]}
  ],
  terrain:[],resources:[],removals:[],sites:[[0,'townCenter',82,82],[0,'townCenter',100,82]],units:[],triggers:null
 }
 send({op:'scenario_preview',scenario,requestId:1})
 const validated=await read(p=>p.scenario_result&&p.requestId===1)
 assert(validated.ok,validated.error)
 send({op:'scenario_play',scenario:validated.canonical,watch:false,seat:0,name:'Civilian QA',requestId:2})
 const init=await read(p=>p.init)
 const row=(p,k)=>p.units?.find(u=>u[1]===k&&u[2]===0)
 await read(p=>row(p,'hq')&&row(p,'townCenter'))
 send({op:'speed',speed:1,pause:true})
 const before=await read(p=>p.pause&&row(p,'hq')&&row(p,'townCenter'))
 const hq=row(before,'hq'),towns=before.units.filter(u=>u[1]==='townCenter'&&u[2]===0).sort((a,b)=>a[0]-b[0]),[town,town2]=towns,quote=price({civ:0,tech:{}},'worker')
 assert.equal(towns.length,2);assert(town[0]<town2[0]&&town2[17].includes('worker'));assert(hq[17].includes('worker')&&town[17].includes('worker')&&!hq[18].length&&!town[18].length)
 const train=id=>({op:'command',data:{kind:'train',what:'worker',ids:[id],x:0,y:0,target:0}})
 send(train(hq[0]))
 const hqQueued=await read(p=>row(p,'hq')?.[18]?.some(q=>q[0]==='worker'))
 const hqReceipt=row(hqQueued,'hq')[18][0]
 assert.equal(row(hqQueued,'townCenter')[18].length,0)
 assert.deepEqual(hqQueued.stock,before.stock.map((v,i)=>v-(quote[i]||0)))
 assert.equal(hqQueued.pending,before.pending+1)
 send({op:'command',data:{kind:'cancel',what:'',ids:[hq[0]],x:0,y:0,target:hqReceipt[2]}})
 const empty=await read(p=>row(p,'hq')&&row(p,'hq')[18].length===0&&row(p,'townCenter'))
 assert.deepEqual(empty.stock,before.stock);assert.equal(empty.pending,before.pending)
 send(train(town[0]))
 const townQueued=await read(p=>row(p,'townCenter')?.[18]?.some(q=>q[0]==='worker'))
 assert.equal(row(townQueued,'hq')[18].length,0)
 assert.deepEqual(townQueued.stock,empty.stock.map((v,i)=>v-(quote[i]||0)))
 assert.equal(townQueued.pending,empty.pending+1)
 assert.equal(hqQueued.tick,empty.tick);assert.equal(empty.tick,townQueued.tick)
 const by=(p,id)=>p.units?.find(u=>u[0]===id)
 send(train(town2[0]))
 const multiQueued=await read(p=>by(p,town2[0])?.[18]?.some(q=>q[0]==='worker'))
 assert.deepEqual(multiQueued.stock,townQueued.stock.map((v,i)=>v-(quote[i]||0)))
 send(train(hq[0]))
 const bothQueued=await read(p=>by(p,hq[0])?.[18]?.some(q=>q[0]==='worker'))
 assert.deepEqual(bothQueued.stock,multiQueued.stock.map((v,i)=>v-(quote[i]||0)))
 send({op:'command',data:{kind:'cancel',what:'',ids:[town[0]],x:0,y:0,target:by(bothQueued,town[0])[18][0][2]}})
 const highQueued=await read(p=>by(p,town[0])?.[18]?.length===0&&by(p,town2[0])?.[18]?.length===1)
 assert.deepEqual(highQueued.stock,multiQueued.stock);assert.equal(highQueued.pending,multiQueued.pending)
 assert.equal(highQueued.tick,bothQueued.tick)
 writeFileSync(process.env.AON_WORKER_LOCATE_FIXTURE||fixture,JSON.stringify({init,before,hqQueued,empty,townQueued,multiQueued,bothQueued,highQueued,town2:town2[0],hq:hq[0],town:town[0],quote,hqReceipt,townReceipt:row(townQueued,'townCenter')[18][0]}))
 console.log('Pass: actual three completed worker producer sites, HQ paid worker',quote,'serial',hqReceipt[2],'exact cancellation refund then Town center paid worker',row(townQueued,'townCenter')[18][0][2],'same tick',townQueued.tick,'both own/live; unrelated queue unchanged')
 socket.end()
 clearTimeout(kill)
 child.kill()
 for(const size of [0,1,2]){
  const native=spawnSync('godot',['--headless','--audio-driver','Dummy','--script','tools/worker_guide_facility_locate_test.gd'],{
   stdio:'inherit',timeout:60000,env:{...process.env,AON_WORKER_LOCATE_FIXTURE:process.env.AON_WORKER_LOCATE_FIXTURE||fixture,AON_WORKER_LOCATE_SIZE:String(size)}
  })
  assert.equal(native.error,undefined);assert.equal(native.status,0)
 }
 console.log('Pass: actual paid queue receipts and native facility-scoped Worker Locate all three sizes')
}finally{
 clearTimeout(kill)
 child.kill()
 server.close()
 rmSync(work,{recursive:true,force:true})
}
