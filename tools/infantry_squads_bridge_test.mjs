// Actual desktop connection: whole-order pricing, compact deployed squad,
// exact right-drag-facing preview, common route and final casualty population.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {price,types} from '../engine/roster.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'infantry-squads-bridge'],{stdio:'inherit'})
let stage='handshake',latest
const timer=setTimeout(()=>{child.kill();throw Error('Infantry squad bridge timed out during '+stage+': '+JSON.stringify(latest))},45000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const p=JSON.parse(m.value);assert(!p.error,p.error);latest={tick:p.tick,pending:p.pending,used:p.used,pause:p.pause,note:p.note,queue:p.units?.find(u=>u[2]===0&&u[1]==='camp')?.[18],flamers:p.units?.filter(u=>u[2]===0&&u[1]==='flamer').length,preview:p.squadPreview};if(check(p))return p}}
 const cmd=(kind,what,ids,x=0,y=0,queue=false,target=0)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),queue,target}})
 await read(p=>p.token==='infantry-squads-bridge')
 send({op:'solo',count:2,civ:0,name:'Squad bridge',map:0,level:0,size:0,city:true,reveal:2,resources:2})
 stage='initialize';await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 stage='initial pause';let frame=await read(p=>p.pause&&p.units),own=k=>frame.units.filter(u=>u[2]===0&&u[1]===k)
 const camp=own('camp').find(u=>u[17].includes('flamer')),base=frame.used,stock=frame.stock.slice(),pending=frame.pending
 assert(camp,'prepared camp supports flamethrower squad')
 cmd('train','flamer',[camp[0]])
 stage='paid queue';frame=await read(p=>p.units?.find(u=>u[0]===camp[0])?.[18]?.length)
 const order=frame.units.find(u=>u[0]===camp[0])[18][0]
 assert.equal(order[0],'flamer');assert.equal(order[3],types.flamer.time*10);assert.equal(order[4],6)
 assert.equal(frame.pending,pending+6);assert.equal(frame.used,base)
 assert.deepEqual(frame.stock,stock.map((v,r)=>v-(price({civ:0},'flamer')[r]||0)))
 cmd('cancel','',[camp[0]],0,0,false,order[2]);frame=await read(p=>p.units?.find(u=>u[0]===camp[0])?.[18]?.length===0)
 assert.deepEqual(frame.stock,stock);assert.equal(frame.pending,pending)
 cmd('train','flamer',[camp[0]])
 stage='second queue';frame=await read(p=>p.pending===pending+6)
 send({op:'speed',speed:8,pause:false})
 stage='deployment';frame=await read(p=>p.units?.filter(u=>u[2]===0&&u[1]==='flamer').length===6)
 send({op:'speed',speed:2,pause:true});frame=await read(p=>p.pause&&p.units)
 const m=own('flamer'),sq=m[0][36]
 assert(sq&&m.length===6&&m.every(u=>u[36]===sq))
 assert.equal(frame.used,base+6);assert.equal(frame.pending,pending)
 const x=m.reduce((s,u)=>s+u[3],0)/6+6,y=m.reduce((s,u)=>s+u[4],0)/6
 const data={kind:'go',what:'unit@90',ids:[-sq],x:Math.round(x*100),y:Math.round(y*100),queue:false,target:0}
 send({op:'squadPreview',request:25,data})
 stage='facing preview';const preview=await read(p=>p.squadPreview===25)
 assert.equal(preview.squads.length,1);assert.equal(preview.squads[0].length,6)
 cmd('go','unit@90',[-sq],x,y)
 frame=await read(p=>p.pause&&p.units)
 assert(own('flamer').every(u=>u[15]==='move'))
 cmd('go','unit',[-sq],x+2,y+4,true)
 stage='queued waypoint';frame=await read(p=>p.pause&&p.squadRoutes?.[sq])
 assert.equal(frame.squadRoutes[sq].turns.length,1)
 assert(own('flamer').every(u=>u[30].length===1))
 // The game resolves casualties and recounts population at the next tick.
 send({op:'speed',speed:2,pause:false});frame=await read(p=>p.units&&!p.pause)
 cmd('delete','',[m[0][0]])
 stage='first casualty';frame=await read(p=>p.units?.filter(u=>u[2]===0&&u[1]==='flamer').length===5)
 assert.equal(frame.used,base+6)
 for(const u of own('flamer')){
  const expected=own('flamer').length-1
  cmd('delete','',[u[0]])
  stage='other casualties';frame=await read(p=>p.units?.filter(u=>u[2]===0&&u[1]==='flamer').length===expected)
 }
 assert.equal(frame.used,base)
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass actual desktop specialist order quotes and refund, six-member spawn, right-drag preview, squad-token movement, shared waypoint and final-casualty population')
