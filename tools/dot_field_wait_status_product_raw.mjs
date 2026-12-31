import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {price} from '../engine/roster.mjs'
const home=mkdtempSync(join(tmpdir(),'field-wait-status-')),server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'field-wait-status',home],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timeout=setTimeout(()=>child.kill(),600000);let socket
try{
 [socket]=await once(server,'connection');const iter=createInterface({input:socket})[Symbol.asyncIterator]()
 const units=new Map();let last=null,trackedFarmer=null,farmerDelivered=0,farmerUnloads=0
 const read=async f=>{for(;;){const q=await iter.next();if(q.done)throw Error('bridge stopped');const p=JSON.parse(q.value);if(p.error)throw Error(p.error);if(p.units){for(const u of p.units){const prev=units.get(u[0]);if(u[0]===trackedFarmer&&prev?.[21]>0&&prev[22]===0&&u[21]===0){farmerDelivered+=prev[21];farmerUnloads++;}units.set(u[0],u);}for(const id of p.gone||[])units.delete(id);last=p}if(f(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 await read(p=>p.token==='field-wait-status')
 send({op:'solo',seed:301,count:2,civ:0,name:'Field wait status',map:0,size:0,mode:0,level:0,resources:0,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false,gatherPace:200,localPlaytestRules:{version:1,finiteFarms:true}})
 const init=await read(p=>p.init);assert.equal(init.finiteFarmRules,1);assert.equal(init.gatherPace,200)
 await read(p=>p.units&&[...units.values()].some(u=>u[1]==='field'&&u[2]===0))
 const f=[...units.values()].find(u=>u[1]==='field'&&u[2]===0),workers=[...units.values()].filter(u=>u[1]==='worker'&&u[2]===0).sort((a,b)=>Math.hypot(a[3]-f[3],a[4]-f[4])-Math.hypot(b[3]-f[3],b[4]-f[4]))
 const [farmer,builder]=workers,cost=price({civ:0,tech:{}},'field')[1];assert(farmer&&builder);assert.equal(f[34].field.remaining,300);trackedFarmer=farmer[0]
 send({op:'command',data:{kind:'go',what:'line',ids:[farmer[0]],target:f[0],x:Math.round(f[3]*100),y:Math.round(f[4]*100)}})
 await read(p=>p.units&&units.get(farmer[0])?.[15]==='gather')
 let request=0,paid=0;const wood=last.stock[1],food=last.stock[0]
 console.log('Opening actual farm',f[0],'worker',farmer[0],'wood',wood,'price',cost)
 const used=new Set()
 while(last.stock[1]>=cost){
   let site
   find:for(const radius of [4,6,8,10,12,14,16,18,20,22,24])for(let k=0;k<16;k++){
    let a=k*Math.PI/8,x=f[3]+Math.cos(a)*radius,y=f[4]+Math.sin(a)*radius
    send({op:'check',request:++request,k:'field',x,y})
    const r=await read(p=>p.check==='field'&&p.request===request)
    if(r.valid&&!r.uncertain&&!used.has(r.x+','+r.y)){site=r;break find}
   }
   assert(site,'valid paid field placement to spend real Timber')
   used.add(site.x+','+site.y);const before=last.stock[1]
   send({op:'command',data:{kind:'build',what:'field',ids:[builder[0]],queue:true,x:Math.round(site.x*100),y:Math.round(site.y*100)}})
   await read(p=>p.units&&p.stock[1]===before-cost&&[...units.values()].some(u=>u[1]==='field'&&u[2]===0&&u[3]===site.x&&u[4]===site.y))
   paid++;assert(paid<100)
 }
 send({op:'command',data:{kind:'stop',ids:[builder[0]]}})
 await read(p=>p.units&&units.get(builder[0])?.[15]==='idle')
 console.log('Actual paid field orders',paid,'wood',last.stock[1],'farmer',farmer[0],'tick',last.tick)
 const waiting=await read(p=>p.units&&units.get(farmer[0])?.[31]==='Waiting for field supplies')
 const own=units.get(farmer[0]),plot=units.get(f[0]);assert.equal(own[15],'blocked');assert.equal(own[21],0);assert.equal(plot[34].field.remaining,0);assert(plot[34].field.waiting);assert(waiting.stock[1]<cost)
 console.log('Raw waiting exact selected farmer delivery',farmerDelivered,'unloads',farmerUnloads,'total seat food increment',waiting.stock[0]-food,'rolling delivered',waiting.delivered[0]);assert.equal(farmerDelivered,300,'actual per-worker full crop unload sum');assert(waiting.stock[0]-food>=farmerDelivered,'seat may also earn other ordinary opening Food');assert(waiting.delivered[0]>0&&waiting.delivered[0]<=farmerDelivered,'rolling recent delivery window, not cumulative')
 const rival=[...units.values()].find(u=>u[1]==='worker'&&u[2]===1);assert(rival&&rival[31]!=='Waiting for field supplies')
 
 console.log('Actual raw bridge field wait',waiting.tick,own[0],own[15],own[31],'paid',paid,'stock',waiting.stock,'delivered',waiting.delivered)
 send({op:'command',data:{kind:'stop',ids:[farmer[0]]}})
 await read(p=>p.units&&units.get(farmer[0])?.[15]==='idle'&&units.get(farmer[0])?.[31]==='')
 assert(!units.get(f[0])[34].field.waiting);writeFileSync('field-wait-status.json',JSON.stringify({init,packet:waiting,farmer:own,field:plot,rival,afterStop:units.get(farmer[0]),route:JSON.parse(readFileSync(process.env.AON_FIELD_ROUTE_FIXTURE,'utf8')).route}));console.log('Actual Stop clears field supplies wait')
}finally{clearTimeout(timeout);socket?.destroy();child.kill();server.close();rmSync(home,{recursive:true,force:true})}
