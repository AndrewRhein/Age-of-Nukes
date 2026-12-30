// Actual identical generated local maps, normal fog and fully revealed
// Watch opening at each map edge. No orders or gameplay mechanics tested.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.argv[2]||'.minimap-prefilter-fixtures')
mkdirSync(out,{recursive:true})
async function opening(scenario,watch){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'minimap-six',out],{stdio:'inherit'})
 const timer=setTimeout(()=>child.kill(),60000)
 try{
  const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const r=await it.next();if(r.done)throw Error('Bridge closed');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  await read(p=>p.token==='minimap-six')
  socket.write(JSON.stringify({op:'scenario_play',scenario,watch,seat:0,requestId:1})+'\n')
  const init=await read(p=>p.init),news=await read(p=>p.units)
  socket.end()
  return {init,news}
 }finally{clearTimeout(timer);child.kill();server.close()}
}
for(const [size,n] of [['small',184],['medium',224],['large',264],['huge',312],['vast',376],['colossal',448]]){
 const scenario={format:'age-of-nukes-scenario',version:2,name:'Minimap terrain QA',description:'Static generated map',tags:['qa'],template:{map:'heartland',size,seed:42,kind:'generated',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:null},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:null}],terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
 const partial=await opening(scenario,false),full=await opening(scenario,true)
 assert.equal(partial.init.n,n);assert.equal(full.init.n,n)
 assert.equal(partial.init.terrain,full.init.terrain);assert.deepEqual(partial.init.nodes,full.init.nodes)
 assert(Buffer.from(partial.news.fog,'base64').some(x=>x!==255))
 assert(Buffer.from(full.news.fog,'base64').every(x=>x===255))
 writeFileSync(resolve(out,size+'.json'),JSON.stringify({full,partial}))
 console.log(size,n,full.init.nodes.length,'neutral cells; paired actual full and partial reveal')
}
