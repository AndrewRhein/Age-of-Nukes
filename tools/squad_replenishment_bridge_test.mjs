// Actual desktop connection: Second Wind uses the same battle-power command
// and snapshot as the shipped Windows client. No injected simulation state.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {SHIELD} from '../engine/unit_effect_feedback.mjs'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'squad-replenishment-bridge'],{stdio:'inherit'})
let stage='handshake'
const timer=setTimeout(()=>{child.kill();throw Error('Squad restoration bridge timed out: '+stage)},60000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const p=JSON.parse(m.value);assert(!p.error,p.error);if(check(p))return p}}
 const cmd=(kind,what,ids=[],x=0,y=0,queue=false)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),queue,target:0}})
 await read(p=>p.token==='squad-replenishment-bridge')
 send({op:'solo',count:2,civ:0,name:'Restoration bridge',map:0,seed:198,level:0,size:0,reveal:2,god:true})
 await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 let frame=await read(p=>p.pause&&p.units)
 const guard=frame.units.find(u=>u[2]===0&&u[1]==='rifle'&&u[36]),sq=guard[36]
 const group=f=>f.units.filter(u=>u[2]===0&&u[36]===sq)
 const old=group(frame),base=frame.used
 assert.equal(old.length,3);assert(frame.god);assert(frame.battleBook.powers.renew.description.includes('refill surviving squads'))
 stage='move away from busy HQ'
 cmd('up','passive',[-sq])
 const x=guard[3]+7,y=guard[4]+6
 cmd('go','unit@90',[-sq],x,y)
 send({op:'speed',speed:4,pause:false})
 frame=await read(f=>f.units&&group(f).length===3&&group(f).every(u=>Math.hypot(u[3]-x,u[4]-y)<2))
 send({op:'speed',speed:2,pause:true});frame=await read(p=>p.pause&&p.units)
 cmd('go','unit@90',[-sq],x+5,y+1);frame=await read(f=>f.units&&group(f).every(u=>u[15]==='move'))
 cmd('go','unit@180',[-sq],x+5,y+5,true);frame=await read(f=>f.squadRoutes?.[sq]?.turns.length===1)
 stage='casualty'
 send({op:'speed',speed:2,pause:false});await read(p=>p.units&&!p.pause)
 cmd('delete','',[guard[0]])
 frame=await read(f=>f.units&&group(f).length===2)
 assert.equal(frame.used,base)
 send({op:'speed',speed:2,pause:true});frame=await read(f=>f.pause&&f.units)
 const before=group(frame),stock=frame.stock
 stage='cast'
 cmd('up','pp!renew',[],before[0][3],before[0][4])
 frame=await read(f=>f.pause&&f.units&&group(f).length===3)
 const after=group(frame),fresh=after.find(u=>!old.some(v=>v[0]===u[0]))
 assert(fresh&&fresh[7]===fresh[8]&&!after.some(u=>u[0]===guard[0]))
 assert.equal(frame.used,base);assert.deepEqual(frame.stock,stock)
 assert(frame.unitEffects.some(r=>r[0]===fresh[0]&&r[1]===SHIELD&&r[2]===frame.tick))
 assert(after.every(u=>u[30].length===1))
 assert.equal(frame.squadRoutes[sq].turns.length,1)
 if(process.env.AON_SQUAD_REPLENISH_FIXTURE)writeFileSync(process.env.AON_SQUAD_REPLENISH_FIXTURE,JSON.stringify({before,after,effects:frame.unitEffects,sq,fresh:fresh[0],tick:frame.tick}))
 cmd('up','pp!renew',[],fresh[3],fresh[4]);frame=await read(f=>f.pause&&f.units)
 assert.equal(group(frame).length,3)
 stage='final casualty'
 send({op:'speed',speed:2,pause:false});await read(p=>p.units&&!p.pause)
 for(const u of after)cmd('delete','',[u[0]])
 frame=await read(f=>f.units&&group(f).length===0)
 assert(frame.used<base)
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass actual desktop Second Wind restores squad ID and capacity, retained queue, unchanged paid population and per-recipient new-unit feedback')
