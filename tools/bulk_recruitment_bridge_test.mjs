// Native command-card packets are replayed against the actual paused desktop
// TCP bridge, with independently paid orders and server-side population/queue checks.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {price,types,QUEUE_LIMIT} from '../engine/roster.mjs'
const [phase,folder]=process.argv.slice(2)
const own=(p,k)=>p.units.filter(u=>u[2]===0&&u[1]===k&&u[7]>0&&!u[9])
const qcount=(p,id)=>p.units.find(u=>u[0]===id)?.[18]?.length||0
const rows=(p,k)=>own(p,k).map(u=>u[0])
const command=(kind,what,id,target=0)=>({op:'command',data:{kind,what,ids:[id],x:0,y:0,target,queue:false,attack:false}})
async function fixture(resources,fn){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'bulk-recruitment'],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
 const timeout=setTimeout(()=>child.kill(),35000);let socket
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async check=>{for(;;){const r=await it.next();assert(!r.done,'Bulk TCP closed');const p=JSON.parse(r.value);assert(!p.error,p.error);if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  await read(p=>p.token==='bulk-recruitment')
  send({op:'solo',seed:301,count:2,civ:0,name:'Bulk recruitment',map:0,size:0,level:0,city:true,resources,pop:500,reveal:2})
  const init=await read(p=>p.init)
  const pause=()=>{send({op:'speed',speed:2,pause:true});return read(p=>p.pause&&p.units)}
  const frame=await pause()
  assert.equal(rows(frame,'camp').length,2);assert(rows(frame,'hq').length)
  await fn({init,frame,read,send,pause})
 }finally{clearTimeout(timeout);socket?.destroy();child.kill();server.close()}
}
const snapshot=(init,frame)=>{
 const selected=frame.units.filter(u=>u[2]===0&&['camp','hq'].includes(u[1]))
 const state={...frame};delete state.units
 return {state,rows:selected,players:init.players,popLimit:init.popLimit}
}
if(phase==='prepare'){
 const fixtures={}
 await fixture(3,async({init,frame})=>{fixtures.high=snapshot(init,frame)})
 await fixture(0,async({init,frame})=>{fixtures.low=snapshot(init,frame)})
 writeFileSync(join(folder,'rows.json'),JSON.stringify(fixtures))
 console.log('Pass: actual high/low paid desktop fixtures prepared')
}else if(phase==='verify'){
 const records=JSON.parse(readFileSync(join(folder,'packets.json'),'utf8'))
 assert.equal(records.length,9)
 for(const record of records){
  await fixture(record.which==='low'?0:3,async({frame,read,send,pause})=>{
   const k=record.k,quote=price({civ:0},k),population=types[k].pop||1
   const ids=record.packets.map(p=>p.data.ids[0])
   const limitByStock=Math.min(...quote.flatMap((v,r)=>v?[Math.floor(frame.stock[r]/v)]:[]))
   const limitByPop=Math.floor((frame.cap-frame.used-frame.pending)/population)
   const eligible=rows(frame,k==='worker'?'hq':'camp')
   const count=Math.min(25,limitByStock,limitByPop,eligible.length*QUEUE_LIMIT)
   assert.equal(ids.length,count);assert(count>0)
   assert(ids.every(id=>eligible.includes(id)))
   if(eligible.length===2)assert(Math.abs(ids.filter(id=>id===eligible[0]).length-ids.filter(id=>id===eligible[1]).length)<=1)
   for(const packet of record.packets){assert.equal(packet.data.kind,'train');assert.equal(packet.data.what,k);send(packet)}
   const expected=frame.stock.map((v,r)=>v-count*(quote[r]||0))
   const queued=await read(p=>p.pause&&p.units&&eligible.reduce((sum,id)=>sum+qcount(p,id),0)===count)
   assert.deepEqual(queued.stock,expected);assert.equal(queued.pending,frame.pending+count*population)
   assert.equal(queued.used,frame.used)
   // One more order is legitimately constrained by queue/pop/stock. The
   // same authoritative bridge guard rejects it, even if a stale packet arrives.
   send(command('train',k,eligible[0]));let blocked=await pause()
   assert.deepEqual(blocked.stock,expected);assert.equal(blocked.pending,queued.pending)
   const id=ids.at(-1),serial=queued.units.find(u=>u[0]===id)[18].at(-1)[2]
   send(command('cancel','',id,serial));const refunded=await read(p=>p.pause&&p.units&&p.pending===queued.pending-population)
   assert.deepEqual(refunded.stock,expected.map((v,r)=>v+(quote[r]||0)))
   send(command('cancel','',id,serial));send(command('train',k,-999999));blocked=await pause()
   assert.deepEqual(blocked.stock,refunded.stock);assert.equal(blocked.pending,refunded.pending)
  })
 }
 console.log('Pass: all nine actual native bulk packet sets paid by desktop TCP, capacity/stock/queue rejection, balanced producers, exact refund and stale rejection')
}else throw Error('Use prepare or verify')
