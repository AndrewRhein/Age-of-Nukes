// Test-only local bridge scenario. All actions stay inside the fictional game's normal command protocol.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [mode,folder]=process.argv.slice(2)
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'carrier-qa'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),100000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const order=(id,what,kind='train',target=0)=>send({op:'command',data:{kind,ids:[id],what,x:0,y:0,target,queue:false,attack:false}})
 const s={format:'age-of-nukes-scenario',version:4,name:'Carrier queue QA',description:'Ordinary in-game naval yard and queue',tags:['test'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:[9000,9000,9000,9000,9000],era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:Array.from({length:30},(_,i)=>[76,75+i,20,'deep-water']),resources:[],removals:[],sites:[[0,'airport',60,46,1],[0,'home',32,35,0],[0,'port',76,80,0],[0,'shipyard',76,92,0]],units:[],triggers:null,berths:[]}
 await read(p=>p.token==='carrier-qa')
 send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Carrier QA',requestId:1})
 const ready=await Promise.race([read(p=>p.init||p.scenario_result),new Promise((_,reject)=>setTimeout(()=>reject(Error('Scenario opening timeout')),15000))])
 assert(ready.init,ready.error)
 const find=(p,k)=>p.units?.find(u=>u[1]===k&&u[2]===0)
 let snap=await read(p=>p.units),yard=find(snap,'shipyard')
 assert(yard&&yard[17].includes('carrier'),'Missing ordinary game carrier creation at yard')
 order(yard[0],'carrier')
 const first=await read(p=>find(p,'shipyard')?.[18]?.some(x=>x[0]==='carrier'))
 assert.equal(find(first,'shipyard')[18].length,1)
 snap=await read(p=>find(p,'carrier'))
 const carrier=find(snap,'carrier'),id=carrier[0]
 send({op:'speed',pause:true,speed:2})
 const paused=await read(p=>p.pause===true&&find(p,'carrier'))
 const row=find(paused,'carrier')
 assert.deepEqual(row[17],['fighter']);assert.equal(row[34].limit,3);assert.deepEqual(row[18],[])
 if(mode==='prepare'){
  // Generate exactly the row and stock that the ordinary bridge showed.
  writeFileSync(join(folder,'rows.json'),JSON.stringify({row,state:paused,session:ready}))
 }else{
  assert.equal(mode,'verify')
  const packets=JSON.parse(readFileSync(join(folder,'packets.json'),'utf8'))
  assert.equal(packets.length,3)
  for(const packet of packets){
   assert.equal(packet.op,'command');assert.equal(packet.data.kind,'train');assert.equal(packet.data.what,'fighter');assert.deepEqual(packet.data.ids,[id])
   send(packet)
  }
  const queued=await read(p=>find(p,'carrier')?.[18]?.length===3),q=find(queued,'carrier')
  assert.equal(q[34].reserved,3)
  assert(q[18].every(x=>x[0]==='fighter'));assert(queued.pending>paused.pending)
  order(id,'bomber');order(id,'fighter')
  const still=await read(p=>find(p,'carrier')?.[18]?.length===3);assert.equal(find(still,'carrier')[34].reserved,3)
  order(id,'','cancel',q[18][1][2])
  const after=await read(p=>find(p,'carrier')?.[18]?.length===2);assert.equal(find(after,'carrier')[34].reserved,2)
  assert(after.pending<queued.pending)
 }
 console.log('Pass: actual local scenario native bridge carrier queue '+mode)
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
