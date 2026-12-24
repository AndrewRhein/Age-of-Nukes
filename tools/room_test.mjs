// Run the actual bridge with a local lobby double. No remote calls.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const mock=`
let name
globalThis.fetch=async(_,options)=>{
 const {op,title,code,q,after,map,cap}=JSON.parse(options.body)
 let data
 const old={name:'AoN23 C Old'}
 if(op==='create'){
  if(map>2||title.includes('CT ')&&cap!==4)throw Error('Invalid relay options')
  name=title;data={room:{name},seat:0}
 }
 else if(op==='list')data={rooms:[old,{name},{name:'Another game'},{name:name.split(' ')[0]+' X Game'}]}
 else if(op==='peek')data={room:code==='old'?old:{name}}
 else if(op==='join'&&code==='match')data={room:{name,code,start:1000,seed:42,map:0,players:[{name:'Same',civ:0},{name:'Same',civ:1}]},seat:0}
 else if(op==='sync'){
  const orders=after?[]:[
   {seq:1,nonce:1,stamp:1000,seat:1,data:JSON.stringify({kind:'chat',what:'Ready',ids:[]})},
   {seq:2,nonce:2,stamp:1000,seat:1,data:JSON.stringify({kind:'chat',what:'god mode',ids:[]})}]
  for(const c of q)orders.push({seq:3,nonce:3,stamp:1100,seat:0,data:JSON.stringify(c)})
  data={orders,clock:q.length?1300:1200}
 }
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
 for(const map of [3,4,5,6,7]){
  const room={name:'Harbor',conquest:true,map}
  const created=await request('create',{title:'Harbor',map,conquest:true,cap:2})
  assert.deepEqual(created.lobby.room,room)
  assert.deepEqual((await request('list')).lobby.rooms,[room])
  assert.deepEqual((await request('join',{code:'current'})).lobby.room,room)
  if(map===7)assert.match((await request('join',{code:'match'})).error,/four players/)
 }
 await request('create',{title:'Game',conquest:false})
 console.log('Pass: current PC rooms, older versions and a room change between peek and join')
 const match=await request('join',{code:'match'})
 assert(match.online&&match.init)
 const initial=await read()
 assert.equal(initial.god,false)
 const until=async test=>{
  for(;;){
   const state=await read()
   assert(!state.error,state.error)
   if(state.init)continue
   assert(!state.god&&state.stock.every(n=>n<999999))
   assert(Buffer.from(state.fog,'base64').includes(0))
   if(test(state))return state
  }
 }
 const remote=await until(s=>s.chat.length===1)
 assert.deepEqual(remote.chat,[[1,'Ready',0]])
 socket.write(JSON.stringify({op:'command',data:{kind:'chat',what:'Reply',ids:[]}})+'\n')
 const replay=await until(s=>s.chat.length===2)
 assert.deepEqual(replay.chat,[[1,'Ready',0],[0,'Reply',1]])
 console.log('Pass: chat relay, duplicate names, late-order replay and multiplayer god mode rejection')
 socket.end()
}finally{
 clearTimeout(timer);child.kill();server.close()
}
