import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {price} from '../engine/roster.mjs'
const home=mkdtempSync(join(tmpdir(),'worker-shortcut-')),server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'worker-shortcut',home],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timeout=setTimeout(()=>child.kill(),180000);let socket
try{
 [socket]=await once(server,'connection');const iter=createInterface({input:socket})[Symbol.asyncIterator]()
 let units=new Map(),last=null
 const read=async f=>{for(;;){const q=await iter.next();if(q.done)throw Error('bridge stopped');const p=JSON.parse(q.value);if(p.error)throw Error(p.error);if(p.units){units=new Map(p.units.map(u=>[u[0],u]));last=p}if(f(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 await read(p=>p.token==='worker-shortcut')
 send({op:'solo',seed:301,count:2,civ:0,name:'Worker shortcut',map:0,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false,gatherPace:200})
 const init=await read(p=>p.init)
 const initial=await read(p=>p.units&&p.units.filter(u=>u[1]==='worker'&&u[2]===0&&u[15]==='idle').length>=3)
 const idle=initial.units.filter(u=>u[1]==='worker'&&u[2]===0&&u[15]==='idle').sort((a,b)=>a[0]-b[0])
 const [a,b,c]=idle;assert(a[21]===0&&a[30].length===0&&b[21]===0&&b[30].length===0)
 const f=initial.units.find(u=>u[1]==='field'&&u[2]===0);assert(f)
 send({op:'command',data:{kind:'go',what:'line',ids:[a[0]],target:f[0],x:Math.round(f[3]*100),y:Math.round(f[4]*100)}})
 await read(p=>p.units&&units.get(a[0])?.[15]==='gather')
 const gathering=units.get(a[0]);assert(gathering[25]===f[0]&&gathering[30].length===0)
 let site,request=0
 find:for(const r of [4,6,8,10,12])for(let k=0;k<8;k++){
  const x=f[3]+Math.cos(k*Math.PI/4)*r,y=f[4]+Math.sin(k*Math.PI/4)*r
  send({op:'check',request:++request,k:'field',x,y});const q=await read(p=>p.check==='field'&&p.request===request)
  if(q.valid&&!q.uncertain){site=q;break find}
 }
 assert(site);const cost=price({civ:0,tech:{}},'field')[1],before=last.stock[1]
 send({op:'command',data:{kind:'build',what:'field',ids:[a[0]],queue:true,x:Math.round(site.x*100),y:Math.round(site.y*100)}})
 await read(p=>p.units&&units.get(a[0])?.[30].length>0&&p.stock[1]===before-cost)
 const queued=units.get(a[0]);assert.equal(queued[15],'gather')
 // Next raw snapshot is authoritative while an existing native deck cache
 // from the initial state can legitimately still await a coalesced rebuild.
 const latest=last;assert(units.get(b[0])[15]==='idle'&&units.get(c[0])[15]==='idle')
 send({op:'command',data:{kind:'stop',ids:[a[0]]}})
 await read(p=>p.units&&units.get(a[0])?.[15]==='idle'&&units.get(a[0])?.[30].length===0)
 send({op:'command',data:{kind:'go',what:'line',ids:[a[0]],target:f[0],x:Math.round(f[3]*100),y:Math.round(f[4]*100)}})
 await read(p=>p.units&&units.get(a[0])?.[21]>0&&units.get(a[0])?.[15]==='return')
 const loaded=units.get(a[0]);send({op:'command',data:{kind:'stop',ids:[a[0]]}})
 await read(p=>p.units&&units.get(a[0])?.[15]==='idle')
 const stopped=units.get(a[0]);assert.equal(stopped[21],loaded[21]);assert(stopped[21]>0&&stopped[25]===0&&stopped[30].length===0)
 const beforeDelete=last
 send({op:'command',data:{kind:'delete',ids:[b[0]]}})
 await read(p=>p.units&&!units.has(b[0]))
 const deleted=last
 writeFileSync(process.env.AON_WORKER_LOCATOR_FIXTURE||'worker-shortcut-live.json',JSON.stringify({init,initial,latest,beforeDelete,deleted,a:a[0],b:b[0],c:c[0],gathering,queued,stopped}))
 console.log('Actual accepted bridge worker rows',JSON.stringify({a:a[0],b:b[0],c:c[0],initial:a[15],now:gathering[15],queued:queued[30].length,paid:cost,stopped:stopped[15],cargo:stopped[21],deleted:!units.has(b[0])}))
}finally{clearTimeout(timeout);socket?.destroy();child.kill();server.close();rmSync(home,{recursive:true,force:true})}
