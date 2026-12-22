// Run the actual bridge with a local lobby double. No remote calls.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const mock=`
let name
globalThis.fetch=async(_,options)=>{
 const {op,title,code}=JSON.parse(options.body)
 let data
 const old={name:'AoN22 C Old'}
 if(op==='create'){name=title;data={room:{name},seat:0}}
 else if(op==='list')data={rooms:[old,{name},{name:'Another game'},{name:name.slice(0,-6)+'X Game'}]}
 else if(op==='peek')data={room:code==='old'?old:{name}}
 else if(op==='join')data={room:code==='race'?old:{name},seat:0}
 else throw Error('Unexpected request')
 return {ok:true,json:async()=>data}
}
`
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(mock),
 'engine/bridge.mjs',server.address().port,'rooms'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Room test timed out')},8000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async()=>JSON.parse((await it.next()).value)
 const request=(action,args={})=>{
  socket.write(JSON.stringify({op:'room',name:'Test',action,args,civ:0})+'\n')
  return read()
 }
 assert.equal((await read()).token,'rooms')
 for(const conquest of [false,true]){
  const room={name:'Game',conquest}
  const created=await request('create',{title:'Game',conquest})
  assert.deepEqual(created.lobby.room,room)
  assert.deepEqual((await request('list')).lobby.rooms,[room])
  for(const code of ['old','race'])assert.match((await request('join',{code})).error,/version/)
  assert.deepEqual((await request('join',{code:'current'})).lobby.room,room)
 }
 console.log('Pass: current PC rooms, older versions and a room change between peek and join')
 socket.end()
}finally{
 clearTimeout(timer);child.kill();server.close()
}
