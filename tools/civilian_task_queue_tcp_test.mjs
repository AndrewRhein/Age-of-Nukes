import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const token='civilian-long-queue',child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),token],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
let socket
try{
 ;[socket]=await once(server,'connection');const it=createInterface({input:socket})[Symbol.asyncIterator](),rows=new Map()
 const read=async check=>{for(;;){const r=await it.next();assert(!r.done,'Native bridge closed');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(Array.isArray(p.units)){if(p.full)rows.clear();for(const id of p.gone||[])rows.delete(id);for(const u of p.units)rows.set(u[0],u)}if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian long task queue',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[],units:[[0,'worker',80,80]],triggers:null}
 await read(p=>p.token===token);send({op:'changes'});send({op:'reuse-fog'});send({op:'scenario_play',scenario:s,watch:false,seat:0,requestId:1})
 await read(p=>p.init);await read(p=>p.units)
 send({op:'speed',speed:1,pause:true});await read(p=>p.pause&&p.units)
 const worker=[...rows.values()].find(u=>u[1]==='worker'&&u[2]===0),id=worker[0]
 const move=(j,queue)=>({ids:[id],kind:'go',what:'line',x:(90+j%5)*100,y:(92+j%7)*100,target:0,queue})
 for(let j=0;j<120;j++){
  send({op:'command',data:move(j,j>0),mark:j+1})
  const mark=await read(p=>p.mark===j+1);assert(mark.slots.length===1);assert(mark.entities[0].token===id)
  await read(p=>p.pause&&Array.isArray(p.units));assert.equal(rows.get(id)[30].length,j)
 }
 send({op:'command',data:{ids:[id],kind:'stop',what:'',x:0,y:0,target:0}})
 await read(p=>p.pause&&Array.isArray(p.units));assert.equal(rows.get(id)[30].length,0)
 console.log('Pass: actual local desktop TCP receives 120 Worker move markers and exact ordered 119 queued destinations, then Stop clears them')
}finally{clearTimeout(timer);socket?.destroy();child.kill();server.close()}
