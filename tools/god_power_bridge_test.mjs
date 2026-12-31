// Actual desktop commands and snapshot state across God-mode switches.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'god-power-bridge'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('God power bridge timed out')},60000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(check(v))return v}}
 const cmd=(kind,what,id=null,x=0,y=0)=>send({op:'command',data:{kind,what,ids:id?[id]:[],x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false}})
 const god=()=>cmd('chat','/god')
 await read(v=>v.token==='god-power-bridge')
 send({op:'solo',count:2,civ:0,name:'God power bridge',map:0,seed:198,level:0,size:0,reveal:2,resources:2,era:1,expandedPowerbook:true})
 const init=await read(v=>v.init);assert(init.invoker&&!init.online)
 send({op:'speed',speed:2,pause:true})
 let frame=await read(v=>v.pause&&v.units)
 assert(!frame.god&&frame.powerbook.expanded)
 const own=k=>frame.units.filter(u=>u[2]===0&&u[1]===k)
 const hero=own('president')[0],hq=own('hq')[0],worker=own('worker')[0];assert(hero&&hq&&worker)
 assert.equal(frame.battleBook.points,0)
 cmd('up','pp+heal');frame=await read(v=>v.units&&v.pause&&v.note?.includes('power points and prerequisites'))
 assert.deepEqual(Object.keys(frame.battleBook.ready),[])
 cmd('up','airstrike',hero[0],hero[3]+1,hero[4])
 frame=await read(v=>v.hero?.cd>0&&v.units)
 assert(own('president')[0][23]>0)
 const initialPoints=frame.battleBook.points,initialInfluence=frame.powerbook.points
 god();frame=await read(v=>v.god&&v.units)
 assert(frame.battleBook.unlimited&&Object.keys(frame.battleBook.ready).length===21)
 assert(Object.values(frame.battleBook.ready).every(t=>t===0))
 assert(frame.powerbook.unlimited&&Object.keys(frame.powerbook.powers).length===5)
 assert(Object.values(frame.powerbook.powers).every(d=>d.unlocked&&d.remaining===0))
 assert.equal(frame.hero.cd,0);assert.equal(own('president')[0][23],0)
 cmd('up','pp!bolt',null,hq[3]+1,hq[4]);cmd('up','pp!bolt',null,hq[3]+1,hq[4])
 frame=await read(v=>v.battleEvents?.filter(e=>e.k==='bolt').length===2)
 assert.equal(new Set(frame.battleEvents.map(e=>e.id)).size,frame.battleEvents.length)
 cmd('powerbook','cast:harvest');frame=await read(v=>v.powerbook?.event?.key==='harvest')
 assert(frame.powerbook.powers.harvest.active>0&&frame.powerbook.powers.harvest.remaining===0)
 cmd('powerbook','cast:harvest');frame=await read(v=>v.powerbook?.event?.key==='harvest')
 cmd('up','airstrike',hero[0],hero[3]+1,hero[4])
 frame=await read(v=>v.god&&v.units&&v.units.filter(u=>u[2]===0&&u[1]==='heavyBomber').length===4)
 for(const plane of own('heavyBomber')){
  assert.equal(plane[37],frame.tick,'Both paused strikes start on the cast tick')
  assert.equal(plane[34].phase,'airborne','Arrival must preserve aircraft status')
 }
 assert.equal(frame.hero.cd,0)
 god();frame=await read(v=>!v.god&&v.units)
 assert(!frame.battleBook.unlimited&&!frame.powerbook.unlimited)
 assert.deepEqual(Object.keys(frame.battleBook.ready),[])
 assert.equal(frame.battleBook.points,initialPoints)
 assert.equal(frame.powerbook.points,initialInfluence)
 assert(Object.values(frame.powerbook.powers).every(d=>!d.unlocked))
 assert.equal(frame.powerbook.powers.harvest.active,0)
 assert(frame.hero.cd>0&&own('president')[0][23]>0)
 // Ordinary locked cast remains rejected, even at the same frozen tick.
 const eventCount=frame.battleEvents.length
 cmd('up','pp!tempest',null,hq[3]+1,hq[4])
 frame=await read(v=>v.pause&&v.units&&v.note?.includes('Power unavailable or recharging'))
 assert.equal(frame.battleEvents.length,eventCount)
 // Build an actual University, Charter and Invoker via the same bridge.
 god();frame=await read(v=>v.god&&v.units)
 async function build(k){
  for(let r=9;r<=18;r+=2)for(let dx=-r;dx<=r;dx+=2)for(const dy of [-r,r]){
   const x=hq[3]+dx,y=hq[4]+dy
   send({op:'check',k,x,y})
   if(!(await read(v=>v.check===k)).valid)continue
   cmd('build',k,worker[0],x,y)
   send({op:'speed',speed:2,pause:false})
   frame=await read(v=>v.units?.some(u=>u[2]===0&&u[1]===k&&!u[9]))
   return own(k)[0]
  }
  assert.fail('No legal site for '+k)
 }
 const university=await build('university')
 cmd('up','sanctuaryCharter',university[0])
 frame=await read(v=>v.units?.find(u=>u[0]===university[0])?.[34]?.sanctuary?.active)
 cmd('train','invoker',university[0])
 frame=await read(v=>v.units?.some(u=>u[2]===0&&u[1]==='invoker'))
 send({op:'speed',speed:2,pause:true});frame=await read(v=>v.pause&&v.units)
 let invoker=own('invoker')[0]
 assert(invoker[34].invocation.unlimited)
 assert(Object.values(invoker[34].invocation.options).every(d=>!d.blocked))
 god();frame=await read(v=>!v.god&&v.pause&&v.units)
 invoker=own('invoker')[0]
 assert(!invoker[34].invocation.unlimited)
 assert.equal(invoker[34].invocation.faith,40,'God did not award permanent Faith')
 assert(invoker[34].invocation.options.invokerStone.blocked)
 // Use a real instant production order. Arrival is a short-lived cue on
 // the existing unit, including when the client receives compressed rows.
 god();frame=await read(v=>v.god&&v.pause&&v.units)
 const mill=await build('mill')
 cmd('train','tank',mill[0])
 frame=await read(v=>v.units?.some(u=>u[2]===0&&u[1]==='tank'&&Number.isInteger(u[37])))
 const tank=own('tank').find(u=>Number.isInteger(u[37]))
 assert(frame.tick>=tank[37]&&frame.tick-tank[37]<24)
 frame=await read(v=>v.units&&v.tick>=tank[37]+24)
 assert.equal(frame.units.find(u=>u[0]===tank[0])[37],undefined,'Expired drop replayed')
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: desktop God overlay, restoration, repeated casts, Invoker, bomber call-ins and expiring instant tank drops')
