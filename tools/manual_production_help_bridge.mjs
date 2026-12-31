import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {price} from '../engine/roster.mjs'
const [phase,folder]=process.argv.slice(2)
const own=(p,k)=>p.units.filter(u=>u[2]===0&&u[1]===k&&u[7]>0&&!u[9])
const command=(kind,what,id,target=0)=>({op:'command',data:{kind,what,ids:[id],x:0,y:0,target,queue:false,attack:false}})
async function fixture(fn){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'manual-production-help'],{stdio:'inherit'})
 const timeout=setTimeout(()=>child.kill(),35000);let socket
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async check=>{for(;;){const r=await it.next();assert(!r.done,'TCP closed');const p=JSON.parse(r.value);assert(!p.error||p.scenario_result,p.error);if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  await read(p=>p.token==='manual-production-help')
  const scenario={format:'age-of-nukes-scenario',version:2,name:'Civilian manual production',description:'',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[10000,10000,10000,10000,10000],era:2,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:true,stock:[5000,5000,5000,5000,5000],era:2,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'townCenter',82,82],[0,'farm',100,82],[0,'home',80,100],[0,'home',85,100],[0,'home',90,100],[0,'home',95,100]],units:[],triggers:null}
  send({op:'scenario_preview',scenario,requestId:1});const valid=await read(p=>p.scenario_result&&p.requestId===1);assert(valid.ok,valid.error)
  send({op:'scenario_play',scenario:valid.canonical,watch:false,seat:0,name:'Civilian QA',requestId:2})
  const init=await read(p=>p.init)
  await read(p=>p.units&&own(p,'townCenter').length&&own(p,'farm').length)
  const pause=()=>{send({op:'speed',speed:1,pause:true});return read(p=>p.pause&&p.units)}
  const frame=await pause();assert(frame.cap-frame.used-frame.pending>=25)
  await fn({init,frame,read,send,pause})
 }finally{clearTimeout(timeout);socket?.destroy();child.kill();server.close()}
}
if(phase==='prepare'){
 await fixture(async({init,frame})=>writeFileSync(join(folder,'rows.json'),JSON.stringify({init,frame})))
 console.log('Pass: actual completed HQ/Town/farm and paid-capable opening')
}else if(phase==='verify'){
 const records=JSON.parse(readFileSync(join(folder,'packets.json'),'utf8'));assert.equal(records.length,6)
 for(const record of records)await fixture(async({frame,read,send,pause})=>{
  const k=record.k,quote=price({civ:0,tech:{}},k),count=k==='worker'?25:1
  assert.equal(record.packets.length,count)
  const ids=record.packets.map(p=>p.data.ids[0])
  const eligible=k==='worker'?[...own(frame,'hq'),...own(frame,'townCenter')]:own(frame,'farm')
  assert(ids.every(id=>eligible.some(u=>u[0]===id)))
  if(k==='worker'){assert.equal(eligible.length,2);const a=ids.filter(id=>id===eligible[0][0]).length;assert(Math.abs(a-(count-a))<=1)}
  for(const packet of record.packets){assert.equal(packet.data.kind,'train');assert.equal(packet.data.what,k);send(packet)}
  const queued=await read(p=>p.pause&&p.units&&p.units.filter(u=>ids.includes(u[0])).reduce((sum,u)=>sum+u[18].filter(q=>q[0]===k).length,0)===count)
  assert.deepEqual(queued.stock,frame.stock.map((v,r)=>v-count*(quote[r]||0)))
  const id=ids.at(-1),q=queued.units.find(u=>u[0]===id)[18].at(-1)
  send(command('cancel','',id,q[2]))
  const refunded=await read(p=>p.units&&p.units.find(u=>u[0]===id)[18].every(row=>row[2]!==q[2]))
  assert.deepEqual(refunded.stock,queued.stock.map((v,r)=>v+(quote[r]||0)))
  console.log('Pass: actual native',k,count,'paid orders, exact quote',quote,'distribution',Object.fromEntries(eligible.map(u=>[u[0],ids.filter(id=>id===u[0]).length])),'and single receipt cancellation refund')
 })
}else throw Error('Use prepare or verify')
