import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {startTrade,freightReport} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const w=new World({map:0,seed:41,players:Array.from({length:12},(_,i)=>({civ:i%7,color:i}))})
const a=w.add(0,'market',50,50),b=w.add(1,'market',80,50)
const u=w.add(0,'trade',55,50);u.home=a.id
assert(startTrade(w,u,b))
const expected={home:a.id,partner:{id:b.id,i:1}}
assert.deepEqual(freightReport(u,0),{load:0,value:u.trade.value,phase:'home',...expected})
assert.equal(freightReport(u,1),null)
assert.deepEqual(freightReport(u,0,true),{load:0,value:u.trade.value,phase:'home'})
// The current target changes on each leg; the endpoint pair does not.
for(const phase of ['out','back','recall']){
 u.trade.phase=phase;u.target=phase==='out'?b.id:a.id
 u.trade.load=phase==='back'?u.trade.value:0
 assert.deepEqual(freightReport(u,0),{load:u.trade.load,value:u.trade.value,phase,...expected})
}
// A foreign site changes/dies outside our vision. The view only has the
// cached order metadata; neither new position nor its live status leaks.
b.hp=0;b.x=133;b.i=2
assert.deepEqual(freightReport(u,0).partner,expected.partner)
for(const copied of [clone(w),decode(encode(w))]){
 assert.deepEqual(freightReport(copied.ids[u.id],0),freightReport(u,0))
}
const report=freightReport(u,0)
report.partner.i=8
assert.equal(u.trade.partner.i,1)
const p=w.add(0,'port',30,30),q=w.add(2,'port',50,30),v=w.add(0,'cargo',31,29)
v.home=p.id
assert(startTrade(w,v,q))
assert.deepEqual(freightReport(v,0).partner,{id:q.id,i:2})
w.idle(u)
assert.equal(freightReport(u,0),null)
console.log('Pass: actual truck/ship trade orders, stable endpoint metadata, own-only and observer filtering, no foreign live lookup, save/clone and cancellation')

// Exercise the actual desktop TCP snapshot in the existing deterministic city
// study. Train a vessel, assign another port, inspect its row, and cancel.
const {createServer}=await import('node:net')
const {spawn}=await import('node:child_process')
const {once}=await import('node:events')
const {createInterface}=await import('node:readline')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'freight'],{stdio:'inherit'})
const timeout=setTimeout(()=>{child.kill();throw Error('Freight bridge test timed out')},30000)
try{
 const [socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=data=>socket.write(JSON.stringify(data)+'\n')
 const read=async check=>{for(;;){const v=await it.next();if(v.done)throw Error('Freight bridge closed');const p=JSON.parse(v.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 const order=(kind,what,ids,target=0,x=0,y=0)=>send({op:'command',data:{kind,what,ids,target,x:x*100,y:y*100}})
 await read(p=>p.token==='freight')
 send({op:'solo',name:'Freight test',civ:3,level:0,map:0,size:0,count:2,god:true,city:true})
 await read(p=>p.init)
 const opening=await read(p=>p.units)
 const [home,partner]=opening.units.filter(u=>u[1]==='port'&&u[2]===0&&!u[9])
 assert(home&&partner&&opening.god)
 order('go','',[home[0]],partner[0],partner[3],partner[4])
 order('train','cargo',[home[0]])
 const vesselOf=p=>p.units?.find(u=>u[1]==='cargo'&&u[2]===0&&u[15]==='trade'&&u[34]?.home===home[0])
 const assigned=vesselOf(await read(p=>!!vesselOf(p)))
 assert.deepEqual(assigned[34].partner,{id:partner[0],i:0})
 assert(['home','out','back'].includes(assigned[34].phase))
 assert(assigned[34].value>0)
 assert(assigned[34].load>=0)
 // A delta stream uses the same row slot, and a stop removes the report.
 send({op:'changes'})
 await read(p=>p.full&&p.units?.some(u=>u[0]===assigned[0]&&u[34]?.home===home[0]))
 order('stop','',[assigned[0]])
 const stopped=await read(p=>p.units?.some(u=>u[0]===assigned[0]&&u[15]==='idle'))
 assert.equal(stopped.units.find(u=>u[0]===assigned[0])[34],null)
 console.log('Pass: real desktop TCP city, trained and rallied cargo, actual private freight report, delta packet and Stop cancellation')
 socket.end()
}finally{clearTimeout(timeout);child.kill();server.close()}
