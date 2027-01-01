// Actual local bridge opening with all existing neutral kinds. No orders or
// combat: compare only initial visible wildlife rows and the current sight.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {writeFileSync} from 'node:fs'
const file=process.argv[2]
assert(file)
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'neutral-select-opening'],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timer=setTimeout(()=>child.kill(),90000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async pred=>{for(;;){const r=await it.next();assert(!r.done,'bridge closed');const p=JSON.parse(r.value);assert(!p.error,p.error);if(pred(p))return p}}
 await read(p=>p.token==='neutral-select-opening')
 const opts={op:'solo',name:'Neutral inspection QA',civ:0,count:2,map:0,size:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,speed:1,seed:194,mode:0}
 async function opening(reveal){
  socket.write(JSON.stringify({...opts,reveal})+'\n')
  const init=await read(p=>p.init),news=await read(p=>p.units)
  const sight=Buffer.from(news.fog,'base64')
  for(const v of news.wild){
   assert(Number.isInteger(v.id)&&v.id>0&&v.hp>0&&v.max>=v.hp)
   assert.equal(sight[Math.floor(v.x)+Math.floor(v.y)*init.n],255)
  }
  return {init,news}
 }
 const full=await opening(2)
 const kinds=new Set(full.news.wild.map(v=>v.k))
 assert.deepEqual([...kinds].sort(),['cave','cow','horse','sheep','wolf'])
 const ids=new Set(full.news.units.map(u=>u[0]))
 assert(full.news.wild.some(v=>ids.has(v.id)),'actual independent wildlife/ordinary numeric ID overlap')
 const partial=await opening(0)
 assert(partial.news.wild.length<full.news.wild.length,'ordinary fog must suppress unseen wildlife')
 writeFileSync(file,JSON.stringify({full,partial}))
 console.log('Pass: real local bridge visible wildlife all five kinds, independent overlapping IDs, ordinary fog reduction',full.news.wild.length,partial.news.wild.length)
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}

