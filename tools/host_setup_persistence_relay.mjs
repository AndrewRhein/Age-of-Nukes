// Development-only loopback relay for native lobby integration, never public.
import {createServer} from 'node:http'
import {writeFileSync,renameSync,existsSync,rmSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rooms=new Map();let serial=0,reverse=false
const view=r=>({name:r.title,code:r.code,cap:r.cap,map:0,players:r.members.map((m,i)=>({name:m.name,civ:m.civ,ready:i===0||m.ready===true})),chat:r.chat.slice(-30),...r.start?{start:r.start,seed:999999}:{}})
function reply(b){
 // Scenario content and local filesystem paths must never travel to relay.
 assert(!Object.hasOwn(b,'scenario')&&!Object.hasOwn(b,'canonical')&&!Object.hasOwn(b,'path')&&!JSON.stringify(b).includes('age-of-nukes-scenario'),'Private scenario payload reached relay')
 if(b.op==='list'){
  const list=[...rooms.values()].filter(r=>!r.start).map(view);reverse=!reverse;if(reverse)list.reverse();return {rooms:list}
 }
 if(b.op==='create'){
  const code='QA'+String(++serial).padStart(4,'0'),r={code,title:b.title,cap:b.cap,members:[{name:b.name,key:b.key,civ:b.civ,ready:true}],chat:[],start:0,orders:[],batches:new Set()}
  rooms.set(code,r);return {room:view(r),seat:0}
 }
 const r=rooms.get(b.code);if(!r)return {error:'Room unavailable.'}
 let seat=r.members.findIndex(m=>m.key===b.key)
 if(b.op==='peek')return {room:view(r)}
 if(b.op==='join'){
  if(seat>=0)return {room:view(r),seat}
  if(r.start||r.members.length>=r.cap)return {error:'Room is full or started.'}
  seat=r.members.length;r.members.push({name:b.name,key:b.key,civ:b.civ,ready:false});return {room:view(r),seat}
 }
 if(b.op==='leave'){
  if(seat>=0&&!r.start){if(seat===0)rooms.delete(r.code);else r.members.splice(seat,1)}
  return {ok:true}
 }
 if(seat<0)return {error:'Not in this room.'}
 if(b.op==='poll')return {room:view(r),seat}
 if(b.op==='chat'){r.chat.push(r.members[seat].name+': '+String(b.msg).slice(0,90));return {room:view(r),seat}}
 if(b.op==='ready'){r.members[seat].ready=b.ready===true;return {room:view(r),seat}}
 if(b.op==='start'){
  if(seat!==0||r.members.length<2||!r.members.every((m,i)=>!i||m.ready))return {error:'Not everyone is ready.'}
  r.start=Date.now()+1500;return {room:view(r),seat}
 }
 if(b.op==='sync'){
  const batch=b.key+'/'+b.batch
  if(b.q?.length&&!r.batches.has(batch)){
   r.batches.add(batch)
   for(const c of b.q){const n=r.orders.length+1;r.orders.push({seq:n,nonce:n,stamp:Date.now(),seat,data:JSON.stringify(c)})}
  }
  return {orders:r.orders.slice(+b.after||0,(+b.after||0)+256),clock:Date.now()}
 }
 return {error:'Unexpected relay request'}
}
const server=createServer(async(req,res)=>{
 let input='';for await(const text of req)input+=text
 let result,b;try{
  b=JSON.parse(input)
  const offline=process.argv[2]+'.offline'
  if(existsSync(offline)&&String(b.name)===readFileSync(offline,'utf8')){res.writeHead(503);res.end('Room unavailable.');return}
  const unknown=process.argv[2]+'.unknown'
  if(b.op==='poll'&&existsSync(unknown)&&String(b.name)===readFileSync(unknown,'utf8')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Please try again later.'}));return}
  const hold=process.argv[2]+'.hold',waiting=process.argv[2]+'.waiting',release=process.argv[2]+'.release'
  // Test-only delay before the read, not a fabricated response: the
  // other authenticated client can mutate the real room while this
  // guest's poll request waits for its actual current canonical setup.
  if(b.op==='poll'&&existsSync(hold)&&String(b.name).startsWith(readFileSync(hold,'utf8'))){
   rmSync(hold,{force:true});writeFileSync(waiting,'waiting')
   const end=Date.now()+10000
   while(!existsSync(release)&&Date.now()<end)await new Promise(r=>setTimeout(r,20))
   if(!existsSync(release))throw Error('Held poll test release timed out')
   rmSync(release,{force:true})
  }
  if(b.op==='peek'&&String(b.name).startsWith('Peek ')){
   writeFileSync(process.argv[2]+'.peek',String(b.code));await new Promise(r=>setTimeout(r,3500))
  }
  result=reply(b)
  const holdSetup=process.argv[2]+'.hold_setup',heldSetup=process.argv[2]+'.held_setup',releaseSetup=process.argv[2]+'.release_setup'
  if(b.op==='poll'&&result.room&&existsSync(holdSetup)&&String(b.name)===readFileSync(holdSetup,'utf8')){
   rmSync(holdSetup,{force:true});writeFileSync(heldSetup,JSON.stringify({code:b.code,room:result.room}))
   const end=Date.now()+7000;while(!existsSync(releaseSetup)&&Date.now()<end)await new Promise(r=>setTimeout(r,20))
   if(!existsSync(releaseSetup))throw Error('Held accepted setup test release timed out')
   rmSync(releaseSetup,{force:true})
  }
  const holdTerminal=process.argv[2]+'.hold_terminal',terminal=process.argv[2]+'.terminal',releaseTerminal=process.argv[2]+'.release_terminal'
  if(b.op==='poll'&&result.error==='Room unavailable.'&&existsSync(holdTerminal)&&String(b.name)===readFileSync(holdTerminal,'utf8')){
   rmSync(holdTerminal,{force:true});writeFileSync(terminal,JSON.stringify({code:b.code,error:result.error}))
   const end=Date.now()+7000;while(!existsSync(releaseTerminal)&&Date.now()<end)await new Promise(r=>setTimeout(r,20))
   if(!existsSync(releaseTerminal))throw Error('Held terminal test release timed out')
   rmSync(releaseTerminal,{force:true})
  }
 }catch(e){result={error:'Local QA relay assertion: '+e.message}}
 // Explicit test-only delay: relay mutation happens now, but the bridge
 // response is held so native cancellation exercises stale generation.
 if(['create','join'].includes(b?.op)&&/^(Timeout |Slow )/.test(String(b.name))){
  const marker=process.argv[2]+'.mutation'
  writeFileSync(marker+'.tmp',JSON.stringify({op:b.op,name:b.name,code:result.room?.code,seat:result.seat}));renameSync(marker+'.tmp',marker)
  await new Promise(r=>setTimeout(r,String(b.name).startsWith('Slow ')?10000:5000))
 }
 res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(result))
})
server.listen(0,'127.0.0.1',()=>writeFileSync(process.argv[2],String(server.address().port)))
