// Actual local desktop bridge: build and train two Prophets, then the
// spellbook command/status/event path, including same-tick repeated clicks.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'prophet-bridge'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Prophet bridge timed out')},45000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(check(v))return v}}
 const cmd=(kind,what,id,x=0,y=0)=>send({op:'command',data:{kind,what,ids:[id],x:Math.round(x*100),y:Math.round(y*100),target:0,queue:false}})
 await read(p=>p.token==='prophet-bridge')
 send({op:'solo',count:2,civ:0,name:'Prophet bridge',map:0,seed:198,level:0,size:0,reveal:2,god:true})
 const init=await read(p=>p.init);assert(init.invoker)
 send({op:'speed',speed:2,pause:true})
 let frame=await read(p=>p.pause&&p.units)
 assert(frame.god)
 const own=k=>frame.units.filter(u=>u[2]===0&&u[1]===k)
 const hq=own('hq')[0],worker=own('worker')[0];assert(hq&&worker)
 let site
 outer:for(let r=6;r<=18;r+=2)for(let dx=-r;dx<=r;dx+=2)for(const dy of [-r,r]){
  const x=hq[3]+dx,y=hq[4]+dy
  send({op:'check',k:'townCenter',x,y})
  const check=await read(p=>p.check==='townCenter')
  if(check.valid){site={x,y};break outer}
 }
 assert(site,'No valid Town Center site')
 cmd('build','townCenter',worker[0],site.x,site.y)
 send({op:'speed',speed:2,pause:false})
 frame=await read(p=>p.units?.some(u=>u[2]===0&&u[1]==='townCenter'&&!u[9]))
 const tc=own('townCenter')[0];assert(tc[17].includes('prophet'))
 cmd('train','prophet',tc[0]);cmd('train','prophet',tc[0])
 frame=await read(p=>p.units?.filter(u=>u[2]===0&&u[1]==='prophet').length===2)
 send({op:'speed',speed:2,pause:true});frame=await read(p=>p.pause&&p.units)
 const [a,b]=own('prophet');assert(a&&b&&a[34].surge.ready&&b[34].surge.ready)
 send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:0,y:0,target:0}})
 frame=await read(p=>p.pause&&!p.god&&p.units)
 cmd('up','testVfx_fireball',a[0],a[3]+1,a[4])
 frame=await read(p=>p.prophetEvents?.length===1)
 assert.equal(frame.prophetEvents[0].kind,'fireball')
 assert.equal(own('prophet').find(u=>u[0]===a[0])[34].surge.cooldown,150)
 assert(own('prophet').find(u=>u[0]===b[0])[34].surge.ready)
 cmd('up','testVfx_dawnWave',a[0],a[3]+1,a[4])
 frame=await read(p=>p.pause&&p.units)
 assert.equal(frame.prophetEvents.length,1)
 cmd('up','testVfx_dawnWave',b[0],b[3]+1,b[4])
 frame=await read(p=>p.prophetEvents?.length===2)
 assert.equal(new Set(frame.prophetEvents.map(e=>e.id)).size,2)
 send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:0,y:0,target:0}})
 frame=await read(p=>p.pause&&p.god&&p.units)
 assert(own('prophet').every(u=>u[34].surge.ready&&u[34].surge.cooldown===0))
 cmd('up','testVfx_dawnWave',a[0],a[3]+1,a[4])
 frame=await read(p=>p.prophetEvents?.length===3)
 assert.equal(new Set(frame.prophetEvents.map(e=>e.id)).size,3)
 socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: real desktop bridge builds Town Center, trains multiple Prophets, enforces independent shared cooldowns, confirms spell events and God bypass')
