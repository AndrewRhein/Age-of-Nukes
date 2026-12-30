// Actual native bridge operations on a seeded Standard match; no engine
// test-only commands or injected resource stock. The test user has full
// map visibility only in the second match.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'wild-food'],{stdio:'inherit'})
let phase='startup'
const timer=setTimeout(()=>{child.kill();throw Error('Wildlife bridge timed out during '+phase)},105000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done,phase);const v=JSON.parse(m.value);assert(!v.error,v.error);if(check(v))return v}}
 const command=(kind,what,ids,x,y,target=0)=>send({op:'command',data:{kind,what,ids,x:Math.round(x*100),y:Math.round(y*100),target,queue:false,attack:false}})
 const setup={op:'solo',name:'Wildlife Food',civ:3,level:0,map:2,seed:194,size:0,count:2,gatherPace:200,speed:2}
 await read(p=>p.token==='wild-food')
 phase='limited vision'
 send({...setup,reveal:0});await read(p=>p.init)
 let frame=await read(p=>p.units&&Array.isArray(p.wild))
 assert.equal(frame.wild.length,0,'Wildlife outside current opening sight disclosed')
 send({op:'reset'})
 phase='full map opening'
 send({...setup,reveal:2});await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 frame=await read(p=>p.pause&&p.units&&p.wild.length)
 const rifle=frame.units.find(u=>u[2]===0&&u[1]==='rifle'&&u[36])
 assert(rifle)
 const nearest=(u,v)=>Math.hypot(u[3]-v.x,u[4]-v.y)
 const wolf=frame.wild.filter(v=>v.k==='wolf').sort((a,b)=>nearest(rifle,a)-nearest(rifle,b))[0]
 const worker=frame.units.filter(u=>u[2]===0&&u[1]==='worker').sort((a,b)=>nearest(a,wolf)-nearest(b,wolf))[0]
 assert(wolf&&worker)
 const marker=-rifle[36]
 const initialStock=frame.stock[0]
 command('go','unit ',[marker],wolf.x,wolf.y)
 send({op:'speed',speed:2,pause:false})
 phase='moving live squad to wildlife'
 frame=await read(p=>p.units&&p.wild&&(
  p.wild.some(v=>v.k==='wolf'&&v.food>0)||
  p.wild.some(v=>v.id===wolf.id&&v.hp>0&&p.units.some(u=>u[2]===0&&u[36]===-marker&&nearest(u,v)<=u[27]-1))))
 let body=frame.wild.find(v=>v.k==='wolf'&&v.food>0)
 if(!body){
  const live=frame.wild.find(v=>v.id===wolf.id)
  command('up','hunt',[marker],live.x,live.y,live.id)
  phase='waiting for actual kill'
  frame=await read(p=>p.units&&p.wild?.some(v=>v.k==='wolf'&&v.food>0))
  body=frame.wild.find(v=>v.k==='wolf'&&v.food>0)
 }
 assert.equal(body.hp,0);assert.equal(body.food,45)
 assert.equal(frame.stock[0],initialStock,'Killing the animal granted instant Food')
 phase='real villager collection and deposit'
 command('up','harvestWild',[worker[0]],body.x,body.y,body.id)
 frame=await read(p=>p.units?.some(u=>u[0]===worker[0]&&u[15]==='gather'&&u[26]===0))
 assert.equal(frame.stock[0],initialStock)
 frame=await read(p=>p.units?.some(u=>u[0]===worker[0]&&u[15]==='return'&&u[21]>0))
 const loaded=frame.units.find(u=>u[0]===worker[0])
 assert.equal(loaded[22],0,'Collected carcass was not Food')
 assert.equal(frame.wild.find(v=>v.id===body.id).food,45-loaded[21])
 assert.equal(frame.stock[0],initialStock,'Collection credited stock instead of actual delivery')
 frame=await read(p=>p.units?.some(u=>u[0]===worker[0]&&u[21]===0)&&p.stock[0]>=initialStock+Math.floor(loaded[21]))
 assert(frame.units.some(u=>u[0]===worker[0]&&u[15]==='gather'))
 socket.destroy()
 console.log('Pass: real TCP fog-safe wildlife, genuine hunt kill, no instant credit, worker food load and normal completed depot delivery')
}finally{clearTimeout(timer);child.kill();server.close()}
