// Actual desktop TCP: power UI commands, sparse recipient feedback and exact
// expiry in snapshot news. No synthetic snapshot or client-side area guess.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {LABOR} from '../engine/unit_effect_feedback.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'unit-effects-bridge'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Unit effects bridge timed out')},60000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(check(v))return v}}
 const pp=(key,x=0,y=0)=>send({op:'command',data:{kind:'up',what:'pp'+key,ids:[],x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false}})
 await read(v=>v.token==='unit-effects-bridge')
 send({op:'solo',count:2,civ:0,name:'Unit effects bridge',map:0,seed:198,level:0,size:0,reveal:2,god:true})
 await read(v=>v.init)
 send({op:'speed',speed:2,pause:true})
 let frame=await read(v=>v.pause&&v.units)
 assert(frame.god&&frame.battleBook)
 const ownWorkers=frame.units.filter(u=>u[2]===0&&u[1]==='worker')
 assert(ownWorkers.length>1)
 const [anchor]=ownWorkers
 const radius=frame.battleBook.powers.labor.radius
 const near=ownWorkers.filter(u=>Math.hypot(u[3]-anchor[3],u[4]-anchor[4])<=radius)
 assert(near.length>1)
 pp('+labor')
 await read(v=>v.battleBook?.ready&&Object.hasOwn(v.battleBook.ready,'labor'))
 pp('!labor',anchor[3],anchor[4])
 frame=await read(v=>v.unitEffects?.length)
 assert.deepEqual(frame.unitEffects.sort((a,b)=>a[0]-b[0]),near.map(u=>[u[0],LABOR]).sort((a,b)=>a[0]-b[0]))
 const start=frame.tick
 // Leave the paused mode and check the reported marker persists for the
 // authoritative duration, then disappears without client-side timers.
 send({op:'speed',speed:2,pause:false})
 frame=await read(v=>v.tick>=start+100&&v.unitEffects?.some(r=>r[0]===anchor[0]))
 assert(frame.unitEffects.every(r=>r[1]===LABOR))
 frame=await read(v=>v.tick>=start+350)
 assert(!frame.unitEffects?.some(r=>near.some(u=>u[0]===r[0])))
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: real desktop TCP reports precisely affected recipients, preserves timed status and removes it on expiry')
