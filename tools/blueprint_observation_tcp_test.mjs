// Controlled real local bridge observer regression. Optional AON_BLUEPRINT_FIXTURE
// is the absolute output path for tools/blueprint_native_test.gd.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
const scenario={format:'age-of-nukes-scenario',version:2,name:'Civilian blueprint observer QA',description:'',tags:[],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:[10000,10000,10000,10000,10000],era:2,start:[40,40]},{civ:'builtin:united-states',team:1,color:1,bot:false,stock:null,era:2,start:[90,140]},{civ:'builtin:germany',team:2,color:2,bot:false,stock:null,era:2,start:[140,40]}],terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
for(const [seat,watch,reveal] of [[0,false,2],[1,false,2],[2,false,2],[2,true,2],[2,false,0]]){
 scenario.rules.reveal=reveal
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['--import','./tools/blueprint_observation_fixture.mjs','engine/bridge.mjs',String(server.address().port),'blueprint-privacy'],{stdio:'inherit'})
 const timeout=setTimeout(()=>child.kill(),25000);let socket
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async check=>{for(;;){const r=await it.next();assert(!r.done,'TCP closed');const p=JSON.parse(r.value);assert(!p.error||p.scenario_result,p.error);if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  await read(p=>p.token==='blueprint-privacy')
  send({op:'scenario_preview',scenario,requestId:1});const valid=await read(p=>p.scenario_result&&p.requestId===1);assert(valid.ok,valid.error)
  send({op:'scenario_play',scenario:valid.canonical,watch,seat,name:'Civilian QA',requestId:2})
  const init=await read(p=>p.init)
  const zero=await read(p=>p.units&&p.tick>=4&&p.tick<25)
  const early=zero.units.find(u=>u[1]==='market'&&u[2]===0)
  const positive=await read(p=>p.units&&p.tick>=35&&p.units.some(u=>u[1]==='market'&&u[2]===0))
  const later=positive.units.find(u=>u[1]==='market'&&u[2]===0)
  console.log(JSON.stringify({seat,watch,reveal,early:early?[early[0],early[9]]:null,later:[later[0],later[9]],tick:zero.tick}))
  if(seat===2&&!watch)assert(!early,'Enemy saw zero work reservation')
  else assert.equal(early?.[9],480,'Owner/ally/observer must retain exact begun-zero row')
  assert(later&&later[9]>0&&later[9]<480,'Positive construction should appear after actual labor')
  if(seat===2&&!watch&&reveal===0){
   const hidden=await read(p=>p.units&&p.tick>=60&&!p.units.some(u=>u[0]===later[0]))
   const removed=await read(p=>p.units&&p.tick>=90&&!p.units.some(u=>u[0]===later[0]))
   const n=init.n,at=Math.floor(later[3])+Math.floor(later[4])*n
   assert.equal(Buffer.from(positive.fog,'base64')[at],255)
   assert.notEqual(Buffer.from(hidden.fog,'base64')[at],255)
   assert.equal(Buffer.from(removed.fog,'base64')[at],255)
   if(process.env.AON_BLUEPRINT_FIXTURE)writeFileSync(process.env.AON_BLUEPRINT_FIXTURE,JSON.stringify({init,zero,positive,hidden,removed,id:later[0]}))
   console.log('Actual fog loss and center rescout after remove',hidden.tick,removed.tick)
  }
 }finally{clearTimeout(timeout);socket?.destroy();child.kill();server.close()}
}
