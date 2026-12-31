// Run the actual bridge with a local lobby double. No remote calls.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {World,cell} from '../engine/sim.mjs'
import {TEAM_ISLANDS} from '../engine/islands.mjs'
import {encode,decode,parse} from '../engine/lobby.mjs'
import {LEAD_MS} from '../engine/timeline.mjs'
// Relayed orders take effect a short lead after the relay stamps them.
const LEAD=Math.ceil(LEAD_MS/100)

// Two crews outside the local base. Only the ally shares our sight.
const reference=new World({code:'teams',victory:'hill',map:TEAM_ISLANDS,size:2,seed:42,players:[0,1,2,3].map(civ=>({civ}))})
const crews=[1,2].map(seat=>{
 const {hq}=reference.players[seat]
 const ids=reference.army.filter(u=>u.i===seat&&u.k==='worker').map(u=>u.id)
 const berry=reference.objs.find(a=>a.r===0&&Math.hypot(a.x-hq.x,a.y-hq.y)<10)
 const order={kind:'go',ids,target:berry.id,x:berry.x*100,y:berry.y*100}
 reference.command(seat,order)
 return {seat,order}
})
const bushes=reference.objs.filter(a=>a.r===0)
// Workers gather at a quarter of the old pace: the crews need four times as long.
const late=5200
for(let i=0;i<late;i++)reference.step()
const depleted=bushes.filter(a=>!reference.ids[a.id])
const mock=`
let name,exits=0,crewed=0,leaves=0,serial=0,roomCode
globalThis.fetch=async(_,options)=>{
 let {op,title,code,q,after,map,cap}=JSON.parse(options.body)
 let data
 // Even a room with the running build's prefix must match its mode format.
 const old={name:name?.split(' ')[0]+' 00BZrd00000000 Old'}
 const legacy={name:'AoN44 '+name?.split(' ')[1]+' Legacy'}
 if(op==='create'){
  if(map>2||!(cap>=2&&cap<=12))throw Error('Invalid relay options')
  if(title.length>48||!title.isWellFormed())throw Error('Relay title limit exceeded')
  name=title.slice(0,title.endsWith(' Cut')?28:48);roomCode='CURRENT'+(++serial);data={room:{name,code:roomCode},seat:0}
 }
 else if(op==='list')data={rooms:[old,{name,code:roomCode},{name:'Another game'},{name:'AoN46 '+'X'.repeat(9)+' Game'}],fixtureLeaves:leaves}
 else if(op==='peek')data={room:{...(code==='old'?old:{name}),code}}
 else if(op==='join'&&code==='teams-'+roomCode)data={room:{name,code,start:1000,seed:42,map:0,
  players:[0,1,2,3].map(civ=>({name:'Seat '+civ,civ}))},seat:0}
 else if(op==='join'&&code==='match-'+roomCode)data={room:{name,code,start:1000,seed:42,map:0,players:[{name:'Same',civ:0},{name:'Same',civ:1}]},seat:0}
 else if(op==='sync'&&code==='teams-'+roomCode){
  // Lag reports only steer the order lead; this relay keeps it fixed.
  const picks=q.some(c=>c.kind==='pick'),setup=q.find(c=>c.kind==='setup')
  q=q.filter(c=>!['lag','pick','setup'].includes(c.kind))
  const orders=q.map((c,i)=>({seq:after+i+1,nonce:after+i+1,stamp:after?1100:1000,seat:0,data:JSON.stringify(c)}))
  if(q.some(c=>c.kind==='giveup')){
   orders[0].seat=exits===0?0:2
   orders[0].stamp=1000+100*(${late}+exits++)
  }else if(q.length)for(const {seat,order} of ${JSON.stringify(crews)}){
   // The crews start on the first real order and stop on the next.
   const data=JSON.stringify(crewed?{kind:'stop',ids:order.ids}:order)
   orders.push({seq:after+orders.length+1,nonce:after+1,stamp:crewed?1100:1000,seat,data})
  }
  if(q.length&&!q.some(c=>c.kind==='giveup'))crewed++
  // Every seat's opening nation pick, matching the room record.
  if(picks)for(const seat of [0,1,2,3])orders.unshift({seq:0,nonce:0,stamp:1000,seat,
   data:JSON.stringify({kind:'pick',what:String(seat),name:'Seat '+seat,ids:[]})})
  // The host's settings come with them.
  if(picks)orders.unshift({seq:0,nonce:'s',stamp:1000,seat:0,data:JSON.stringify(setup)})
  if(picks)orders.forEach((o,i)=>o.seq=after+i+1)
  data={orders,clock:after||q.length?1000+100*(${late}+exits):1000}
 }
 else if(op==='sync'){
  const orders=after?[]:[
   {seq:1,nonce:1,stamp:1000,seat:1,data:JSON.stringify({kind:'chat',what:'Ready',ids:[]})},
   {seq:2,nonce:2,stamp:1000,seat:1,data:JSON.stringify({kind:'chat',what:'god mode',ids:[]})},
   // The other person's nation and name, as every player sends at the start.
   {seq:3,nonce:3,stamp:1000,seat:1,data:JSON.stringify({kind:'pick',what:'1',name:'Same',ids:[]})},
   {seq:4,nonce:4,stamp:1000,seat:0,data:JSON.stringify({kind:'pick',what:'0',name:'Same',ids:[]})}]
  // This stand-in answers with a clock far ahead of the start, so it hands
  // over both picks at once, as the real relay would long before that clock.
  for(const c of q.filter(c=>c.kind!=='pick'&&c.kind!=='setup'))orders.push({seq:5,nonce:5,stamp:1100,seat:0,data:JSON.stringify(c)})
  // More than one 50-step slice must be replayed before the reply.
  data={orders,clock:q.length?13200:13000}
 }
 else if(op==='join')data={room:{...(code==='race'?legacy:{name}),code},seat:0}
  else if(op==='leave'){if(code!==roomCode)throw Error('Left the wrong fixture room');leaves++;data={}}
 else throw Error('Unexpected request')
 // Use otherwise valid rooms to exercise each compatibility check alone.
 if(op==='list'||op==='peek'||op==='join'){
  const [version,setup]=name.split(' ')
  const previous={name:version+' 0'+setup.slice(1)+' Previous'}
  const foreign={name:'AoN0 '+setup+' Foreign'}
  if(op==='list')data.rooms.push(previous,foreign)
  if(op==='peek'&&code==='previous')data.room={...previous,code}
  if(op==='peek'&&code==='foreign')data.room={...foreign,code}
  if(op==='join'&&code==='swapped')data.room={...previous,code}
  if(op==='join'&&(code==='previous'||code==='foreign'))throw Error('Joined incompatible room')
 }
 return {ok:true,json:async()=>data}
}
`
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(mock),
 'engine/bridge.mjs',server.address().port,'rooms'],{stdio:'inherit'})
// This fixture performs a 5,200-tick replay and rewind; slower CI nodes
// need enough time to finish the full correctness checks.
const timer=setTimeout(()=>{child.kill();throw Error('Room test timed out')},45000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 // The notice that a match is gathering nations says nothing to check here.
 const read=async()=>{for(;;){const v=JSON.parse((await it.next()).value);if(!v.starting)return v}}
 const request=(action,args={})=>{
  socket.write(JSON.stringify({op:'room',name:'Test',action,args,civ:0})+'\n')
  return read()
 }
 assert.equal((await read()).token,'rooms')
 // What a room says about itself, whichever way it is read.
 const people=n=>Array.from({length:n},(_,i)=>({civ:0,team:0,color:i,bot:false}))
 let serial=0
 const nextCode=()=> 'CURRENT'+(++serial)
 const described=(name,o,code)=>({name,code,...decode(encode(o)),setup:encode(o),options:parse(encode(o))})
 // A fake external host continues advertising the observed title after we
 // leave our own real bridge membership. This is not a match giveup.
 const leaveLobby=async()=>{
  const before=await request('list');assert(!before.error,before.error)
  socket.write(JSON.stringify({op:'reset'})+'\n')
  const after=await request('list');assert(!after.error,after.error)
  assert.equal(after.lobby.fixtureLeaves,before.lobby.fixtureLeaves+1)
 }
 // The Host button always sends all twelve seats, including open ones.
 const full={seats:people(12).map((s,i)=>({...s,civ:i%9,color:11-i}))}
 assert.match((await request('create',{title:'Cut',...full})).error,/lobby service changed/)
 nextCode() // The deliberately truncated create still has its own relay identity.
 const opened=await request('create',{title:'Full',...full})
 assert.deepEqual(opened.lobby.room,described('Full',full,nextCode()))
 await leaveLobby()
 assert.deepEqual((await request('join',{code:opened.lobby.room.code})).lobby.room,opened.lobby.room)
 await leaveLobby()
 const unicode=await request('create',{title:'都市🚀王国abcdefghij',...full})
 assert.deepEqual(unicode.lobby.room,described('都市🚀王国abcde',full,nextCode()))
 await leaveLobby()
 assert.deepEqual((await request('join',{code:unicode.lobby.room.code})).lobby.room,unicode.lobby.room)
 await leaveLobby()

 for(const mode of [0,1,5,6,7,8,9]){
  const o={mode,seats:people(2)},room=described('Game',o,nextCode())
  const created=await request('create',{title:'Game',...o})
  assert.deepEqual(created.lobby.room,room)
  assert.deepEqual((await request('list')).lobby.rooms,[room])
  await leaveLobby()
  for(const code of ['old','race','previous','foreign','swapped'])assert.match((await request('join',{code})).error,/version/)
  assert.deepEqual((await request('join',{code:room.code})).lobby.room,room)
  await leaveLobby()
 }
 for(const map of [3,4,5,6,7]){
  const o={map,mode:1,size:map%4,seats:people(2)},room=described('Harbor',o,nextCode())
  const created=await request('create',{title:'Harbor',...o})
  assert.deepEqual(created.lobby.room,room)
  assert.deepEqual((await request('list')).lobby.rooms,[room])
  await leaveLobby()
  assert.deepEqual((await request('join',{code:room.code})).lobby.room,room)
  await leaveLobby()
 }
 // Launch each special mode through the same room path as a remote peer.
 for(const mode of [5,6,7,8,9]){
  let created=await request('create',{title:'Special',mode,victory:'time',minutes:15,seats:people(2)})
  while(!created.lobby){assert(!created.error,created.error);created=await read()}
  assert.equal(created.lobby.room.code,nextCode())
  await leaveLobby()
  const init=await request('join',{code:'match-'+created.lobby.room.code})
  assert(init.online&&init.init)
  assert.equal(init.victory,({5:'regicide',6:'time',7:'hill',8:'wonder',9:'defend'})[mode])
  assert.equal(init.limit,mode===6?9000:0)
  assert.equal(init.deathMatch,mode===6)
  const first=await read()
  assert(!first.god)
  if(mode===5){
   assert.deepEqual(first.commandTanks,[first.commandFocus])
   assert(first.units.some(u=>u[0]===first.commandFocus&&u[1]==='tank'&&u[2]===0))
  }else if(mode===8||mode===9){
   assert(!init.conquest)
   assert.deepEqual(first.wonder,{cost:[0,800,600,0,1000],duration:1800,hold:mode===8?0:3000,sites:[]})
  }else if(mode===7){
   assert(!init.conquest)
   assert.deepEqual(first.hill,{x:init.n/2,y:init.n/2,radius:9,side:-1,contested:false,held:0,goal:1800})
  }else{
   assert(init.conquest)
   assert.deepEqual(first.stock,Array(5).fill(50000))
   assert.equal(first.era,2)
   assert.equal(first.commandFocus,undefined)
  }
  socket.write(JSON.stringify({op:'reset'})+'\n')
 }
 let standard=await request('create',{title:'Game',seats:people(2)})
 while(!standard.lobby){assert(!standard.error,standard.error);standard=await read()}
 assert.equal(standard.lobby.room.code,nextCode())
 await leaveLobby()
 console.log('Pass: current PC rooms, older versions and a room change between peek and join')
 const match=await request('join',{code:'match-'+standard.lobby.room.code})
 assert(match.online&&match.init)
 const initial=await read()
 assert.equal(initial.god,false)
 let displayed=0
 const until=async test=>{
  for(;;){
   const state=await read()
   assert(!state.error,state.error)
   assert(!state.init,'A delayed order restarted the battlefield')
   assert(state.tick>=displayed,'An intermediate rewind frame reached the player')
   displayed=state.tick
   assert(!state.god&&state.stock.every(n=>n<999999))
   assert(!('results' in state),'Match results leaked before the last side won')
   assert(Buffer.from(state.fog,'base64').includes(0))
   if(test(state))return state
  }
 }
 const remote=await until(s=>s.chat.length===1&&s.tick>=120)
 assert.deepEqual(remote.chat,[[1,'Ready',LEAD]])
 socket.write(JSON.stringify({op:'command',data:{kind:'chat',what:'Reply',ids:[]}})+'\n')
 const replay=await until(s=>s.chat.length===2)
 assert.deepEqual(replay.chat,[[1,'Ready',LEAD],[0,'Reply',1+LEAD]])
 assert.deepEqual(replay.correction.restored,[])
 assert(!('stable' in replay.correction),'Chat cannot reassign unit IDs')
 assert.deepEqual(replay.units,remote.units)
 assert.equal(replay.fog,remote.fog)
 console.log('Pass: chat relay, duplicate names, late-order replay and multiplayer god mode rejection')

 // Teams ride in the versioned room title, with the nation and colour of every seat.
 socket.write(JSON.stringify({op:'reset'})+'\n')
 const o={mode:0,seats:people(4).map((v,n)=>({...v,team:n<2?1:2,color:11-n})).concat({civ:3,team:2,color:0,bot:true})}
 let squads=await request('create',{title:'Squads',...o})
 while(!squads.lobby){assert(!squads.error,squads.error);squads=await read()}
 assert.deepEqual(squads.lobby.room,described('Squads',o,nextCode()))
 await leaveLobby()
 const squad=await request('join',{code:'teams-'+squads.lobby.room.code})
 assert(squad.init&&squad.online&&squad.teams)
 assert.deepEqual(squad.allies,[101,101,102,102,102])
 assert.deepEqual(squad.players.map(p=>p.team),[1,1,2,2,2])
 assert.deepEqual(squad.players.map(p=>p.color),[11,10,9,8,0])
 console.log('Pass: hosted teams, colours and a computer player reach every seat')

 // Drain any final frames before the next lobby response.
 socket.write(JSON.stringify({op:'reset'})+'\n')
 let created=await request('create',{title:'Isles',mode:7,map:7,size:2,seats:people(4)})
 while(!created.lobby){assert(!created.error,created.error);created=await read()}
 assert.equal(created.lobby.room.code,nextCode())
 await leaveLobby()
 const team=await request('join',{code:'teams-'+created.lobby.room.code})
 assert(team.init&&team.online&&team.teams)
 displayed=0
 const opening=await until(()=>true)
 assert.deepEqual(opening.units.filter(u=>u[1]==='hq').map(u=>u[2]),[0,2])
 const ids=opening.units.filter(u=>u[1]==='worker'&&u[2]===0).map(u=>u[0])
 const berry=team.nodes.find(a=>a[5]===0&&Math.hypot(a[1]-team.center[0],a[2]-team.center[1])<10)
 const send=data=>socket.write(JSON.stringify({op:'command',data})+'\n')
 send({kind:'go',ids,target:berry[0],x:berry[1]*100,y:berry[2]*100})
 const removed=[],stages=[]
 const harvest=await until(s=>{removed.push(...s.lost);stages.push(...s.drain);return s.tick===late+LEAD})
 const fog=Buffer.from(harvest.fog,'base64')
 const visible=a=>fog[cell(a.x,a.y)]===255
 const hidden=depleted.filter(a=>!visible(a))
 assert(hidden.length&&depleted.some(visible),'Both remote crews must finish harvesting')
 assert(depleted.filter(visible).every(a=>removed.includes(a.id)),'Ally sight should update the map')
 for(const a of hidden){
  assert(!stages.some(([id])=>id===a.id),'Hidden harvest stage leaked')
  assert(!removed.includes(a.id),'Hidden resource removal leaked')
 }
 assert(removed.includes(berry[0]))
 assert(harvest.stock[0]>opening.stock[0])
 // A placement preview must not betray the harvest either. A single
 // road tile still encounters the bush this seat remembers.
 const road=async(x,y)=>{
  socket.write(JSON.stringify({op:'check',k:'road',x,y})+'\n')
  let reply=await read()
  while(!reply.check){assert(!reply.error,reply.error);reply=await read()}
  return reply
 }
 for(const a of hidden){
  const preview=await road(a.x,a.y)
  assert.equal(preview.valid,false,'Road preview leaked a hidden harvest')
  assert(preview.uncertain)
 }
 const cleared=await road(berry[1],berry[2])
 assert(cleared.valid&&!cleared.uncertain,'Visible harvest left a stale obstruction')
 // The relay now supplies a Stop stamped just after gathering began.
 // It must undo the harvest without a single intermediate snapshot.
 send({kind:'stop',ids})
 const corrected=await until(s=>s.correction)
 assert(corrected.tick>=late+LEAD)
 assert.equal(corrected.stock[0],opening.stock[0])
 assert.deepEqual(corrected.correction.restored.sort(),removed.sort())
 assert(hidden.every(a=>!corrected.correction.restored.includes(a.id)),'Hidden restoration leaked')
 assert(corrected.correction.stable>=Math.max(...ids))
 assert.deepEqual(corrected.units.filter(u=>u[1]==='hq').map(u=>u[2]),[0,2])
 assert(corrected.units.filter(u=>ids.includes(u[0])).every(u=>u[15]==='idle'))
 assert.equal((await road(berry[1],berry[2])).valid,false,'Replay left a cleared preview over a restored bush')
 console.log('Pass: delayed Team Islands Stop restores resources, keeps shared sight and hides rewind frames')
 // A local defeat must not reveal opponents, or the corrected deliveries.
 send({kind:'giveup',ids:[]})
 const out=await until(s=>s.dead)
 assert.equal(out.win,-1)
 assert.equal(team.victory,'hill')
 assert.deepEqual(out.hill,opening.hill)
 assert.equal(out.hill.goal,1800)
 assert.deepEqual(out.statusRows.map(row=>row[0]),[true,false,false,false])
 assert.deepEqual(out.statusRows.map(row=>row.length),[4,1,4,1])
 assert(!('report' in out || 'timeline' in out),'Early exit exposed live opponent records')
 send({kind:'giveup',ids:[]})
 let end
 do{end=await read();assert(!end.error,end.error)}while(end.win===-1)
 assert.equal(end.win,1)
 const {rows,history}=end.results
 assert.equal(rows.length,4)
 assert(rows.every(row=>row.income[0]===0),'Replayed deliveries counted twice')
 assert.equal(rows[0].end,late+LEAD+1)
 assert.equal(rows[2].end,late+LEAD+2)
 assert(rows[0].workers>0&&rows[0].economy>0)
 assert.equal(history[0][0],0)
 assert.equal(history.at(-1)[0],end.tick)
 assert(history.every(([t],i)=>!i||t>history[i-1][0]))
 console.log('Pass: final statistics survive rewind and stay private through a teammate defeat')
 socket.end()
}finally{
 clearTimeout(timer);child.kill();server.close()
}
