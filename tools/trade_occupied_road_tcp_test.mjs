// Actual local desktop TCP authored civilian trade: paid truck orders,
// occupied road loss, real blocked report, paid repair and delivery.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
for(const phase of ['out','back']){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const token='occupied-road-'+phase,child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),token],{stdio:'inherit'})
 const timer=setTimeout(()=>child.kill(),120000)
 try{
  const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
  const rows=new Map()
  const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out: '+phase);const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(Array.isArray(p.units)){rows.clear();for(const u of p.units)rows.set(u[0],u)}if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  const order=(kind,what,ids,target=0,x=0,y=0)=>send({op:'command',data:{kind,what,ids,target,x:x*100,y:y*100}})
  const s={format:'age-of-nukes-scenario',version:2,name:'Civilian occupied road '+phase,description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'market',78,87],[0,'market',114,87],...Array.from({length:16},(_,i)=>[0,'road',80+i*2,86])],units:[[0,'worker',93,91]],triggers:null}
  await read(p=>p.token===token);send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Author',requestId:1})
  const init=await read(p=>p.init);assert.equal(init.scenarioVersion,2);assert.equal(init.n,184)
  const before=await read(p=>p.stock&&Array.from(rows.values()).filter(u=>u[1]==='market'&&u[2]===0).length===2)
  const [a,b]=Array.from(rows.values()).filter(u=>u[1]==='market'&&u[2]===0).sort((a,b)=>a[3]-b[3])
  const roads=()=>Array.from(rows.values()).filter(u=>u[1]==='road'&&u[2]===0&&u[7]>0)
  const worker=Array.from(rows.values()).find(u=>u[1]==='worker'&&u[2]===0&&u[3]>90&&u[3]<97)
  assert(worker&&roads().length===16)
  order('go','',[a[0]],b[0],b[3],b[4]);order('train','trade',[a[0]])
  const truck=()=>Array.from(rows.values()).find(u=>u[1]==='trade'&&u[2]===0)
  const trained=await read(p=>p.stock&&truck()?.[15]==='trade')
  const trainedStock=trained.stock[2],id=truck()[0];assert(trainedStock<before.stock[2],'actual paid truck training')
  let cut
  const travelling=await read(p=>{
   const u=truck()
   if(!p.stock||!u?.[34]||u[34].phase!==phase||u[3]<91||u[3]>100)return false
   cut=roads().find(r=>Math.abs(r[3]-u[3])<.55&&Math.abs(r[4]-u[4])<.9);return !!cut
  })
  const u=truck(),load=u[34].load,value=u[34].value
  assert.equal(travelling.stock[2],trainedStock);assert.equal(u[34].partner.id,b[0])
  assert(phase==='back'?load===value&&load>0:load===0)
  send({op:'speed',speed:1,pause:true});order('delete','',[cut[0]]);send({op:'speed',speed:1,pause:false})
  const blocked=await read(p=>p.stock&&roads().length===15&&truck()?.[31]==='Route blocked')
  const still=truck(),pos=[still[3],still[4]]
  assert.equal(blocked.stock[2],trainedStock);assert.equal(still[34].phase,phase);assert.equal(still[34].load,load);assert.equal(still[34].partner.id,b[0])
  assert(!roads().some(r=>Math.abs(r[3]-still[3])<1&&Math.abs(r[4]-still[4])<1))
  await read(p=>{if(p.stock&&p.tick>=blocked.tick){assert.equal(p.stock[2],trainedStock);assert.deepEqual([truck()[3],truck()[4]],pos);assert.equal(truck()[34].load,load);assert.equal(truck()[34].phase,phase)}return p.tick>=blocked.tick+30})
  const x=cut[3]-1,y=cut[4]-1
  order('build','road',[worker[0]],x+y*init.n,x+.5,y+.5)
  const repairPaid=await read(p=>p.stock&&p.stock[2]<trainedStock)
  const repairCost=trainedStock-repairPaid.stock[2];assert(repairCost>0)
  const delivery=await read(p=>p.stock&&p.stock[2]>repairPaid.stock[2]&&roads().length===16&&roads().every(r=>!r[9]))
  assert.equal(delivery.stock[2],trainedStock-repairCost+value);assert.equal(truck()[34].load,0)
  order('stop','',[id])
  await read(p=>truck()?.[15]==='idle'&&truck()[34]===null)
  if(phase==='back'){
   order('go','',[id],0,86.5,94.5)
   await read(p=>truck()&&Math.hypot(truck()[3]-86.5,truck()[4]-94.5)<1)
   order('go','',[id],b[0],b[3],b[4])
   const initial=await read(p=>truck()?.[34]?.phase==='home'&&!roads().some(r=>Math.abs(r[3]-truck()[3])<1&&Math.abs(r[4]-truck()[4])<1))
   assert.equal(initial.stock[2],delivery.stock[2])
   await read(p=>truck()?.[34]?.load>0)
   order('stop','',[id]);await read(p=>truck()?.[15]==='idle'&&truck()[34]===null)
  }
  send({op:'speed',speed:1,pause:true});order('giveup','',[]);send({op:'speed',speed:1,pause:false})
  const end=await read(p=>p.results&&p.win!==-1)
  assert.equal(end.results.rows[0].freightDelivered.truckTrips,1);assert.equal(end.results.rows[0].freightDelivered.truckSteel,value);assert.equal(end.stock[2],delivery.stock[2])
  console.log('Pass: actual desktop TCP paid '+phase+' occupied road removal: live Route blocked/cargo '+load+', same position/phase and no credit, repair cost '+repairCost+' Steel, one exact '+value+' Steel delivery'+(phase==='back'?'; manual offroad reassignment and Stop cargo cancellation unchanged':''))
  socket.end()
 }finally{clearTimeout(timer);child.kill();server.close()}
}
