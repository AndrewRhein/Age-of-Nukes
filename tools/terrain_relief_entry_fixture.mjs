import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync} from 'node:fs'
const file=process.argv[2]
assert(file)
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'terrain-entry-fixture'],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timer=setTimeout(()=>child.kill(),90000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async pred=>{for(;;){const r=await it.next();assert(!r.done,'bridge closed');const p=JSON.parse(r.value);assert(!p.error,p.error);if(pred(p))return p}}
 await read(p=>p.token==='terrain-entry-fixture')
 const opts={op:'solo',name:'Terrain entry native QA',civ:0,count:8,map:11,size:5,level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1,seed:42,mode:0}
 const cases={}
 for(const [name,map,size,count] of [
  ['small-heartland',11,0,2],['large-heartland',11,5,8],['large-desert',3,5,8],['large-islands',6,5,8],['team-islands',7,5,8],
  ['alpine',13,5,8],['caribbean',15,5,8],['west-asia',16,5,8],['gaul',17,5,8]]){
  socket.write(JSON.stringify({...opts,map,size,count})+'\n')
  const init=await read(p=>p.init);await read(p=>p.units)
  const raw=Buffer.from(init.terrain,'base64')
  assert.equal(raw.length,init.n*init.n)
  assert.equal(init.players.length,count)
  console.log(name,init.n,'raw land',raw.filter(v=>v>150).length,'nodes',init.nodes.length)
  cases[name]=init
 }
 writeFileSync(file,JSON.stringify(cases))
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
