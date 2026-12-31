import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
for(const k of ['trade','cargo']){
 const land=k==='trade',server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const token='same-route-'+k,child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),token],{stdio:'inherit'})
 const timer=setTimeout(()=>child.kill(),150000)
 try{
  const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
  const rows=new Map()
  const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out: '+k);const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(Array.isArray(p.units)){rows.clear();for(const u of p.units)rows.set(u[0],u)}if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  const order=(kind,what,ids,target=0,x=0,y=0)=>send({op:'command',data:{kind,what,ids,target,x:x*100,y:y*100}})
  const kind=land?'market':'port'
  const sites=land?[[0,'market',78,87],[0,'market',114,87],[0,'market',114,123],...Array.from({length:16},(_,i)=>[0,'road',80+i*2,86]),...Array.from({length:17},(_,i)=>[0,'road',110,88+i*2])]:[[0,'port',78,99],[0,'port',94,99],[0,'port',112,99]]
  const s={format:'age-of-nukes-scenario',version:2,name:'Civilian repeat route '+k,description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:land?[]:Array.from({length:17},(_,i)=>[70,100+i,52,'deep-water']),resources:[],removals:[],sites,units:land?[[0,'worker',93,91]]:[],triggers:null}
  await read(p=>p.token===token);send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Author',requestId:1})
  const init=await read(p=>p.init||p.scenario_result&&p.ok===false);assert(init.init,'actual authored match '+JSON.stringify(init))
  const terminals=()=>Array.from(rows.values()).filter(u=>u[1]===kind&&u[2]===0).sort((a,b)=>a[3]-b[3]||a[4]-b[4])
  const before=await read(p=>p.stock&&terminals().length===3)
  const [a,b,c]=terminals();assert(a&&b&&c)
  order('go','',[a[0]],b[0],b[3],b[4]);order('train',k,[a[0]])
  const vehicle=()=>Array.from(rows.values()).find(u=>u[1]===k&&u[2]===0)
  const trained=await read(p=>p.stock&&vehicle()?.[15]==='trade')
  const stock=trained.stock[2],id=vehicle()[0];assert(stock<before.stock[2],'actual paid vehicle')
  const loaded=await read(p=>p.stock&&vehicle()?.[34]?.phase==='back'&&vehicle()[34].load>0)
  const old=vehicle()[34];assert.equal(loaded.stock[2],stock);assert.equal(old.home,a[0]);assert.equal(old.partner.id,b[0])
  order('go','',[id],b[0],b[3],b[4])
  const repeat=await read(p=>{if(p.stock&&p.tick>loaded.tick){assert.equal(p.stock[2],stock);assert.deepEqual(vehicle()[34],old,'Actual same partner loaded report retained through command processing')}return p.tick>=loaded.tick+10&&p.stock})
  assert.equal(repeat.stock[2],stock);assert.deepEqual(vehicle()[34],old)
  let repairCost=0
  if(land){
   const roads=()=>Array.from(rows.values()).filter(r=>r[1]==='road'&&r[2]===0&&r[7]>0)
   const worker=Array.from(rows.values()).find(u=>u[1]==='worker'&&u[2]===0&&u[3]>90&&u[3]<97);assert(worker)
   let cut
   await read(p=>{const u=vehicle();if(!p.stock||!u?.[34]||u[34].phase!=='back'||u[3]<91||u[3]>100)return false;cut=roads().find(r=>Math.abs(r[3]-u[3])<.55&&Math.abs(r[4]-u[4])<.9);return !!cut})
   const roadCount=roads().length
   send({op:'speed',speed:2,pause:true});order('delete','',[cut[0]]);send({op:'speed',speed:2,pause:false})
   const blocked=await read(p=>p.stock&&roads().length===roadCount-1&&vehicle()?.[31]==='Route blocked')
   const waiting=vehicle(),pos=[waiting[3],waiting[4]],report=waiting[34]
   assert.equal(blocked.stock[2],stock);assert.deepEqual(report,old)
   order('go','',[id],b[0],b[3],b[4])
   await read(p=>{if(p.stock&&p.tick>=blocked.tick){assert.equal(p.stock[2],stock);assert.deepEqual([vehicle()[3],vehicle()[4]],pos);assert.deepEqual(vehicle()[34],report)}return p.tick>=blocked.tick+30&&vehicle()?.[31]==='Route blocked'})
   assert.equal(roads().length,roadCount-1)
   const x=cut[3]-1,y=cut[4]-1
   order('build','road',[worker[0]],x+y*init.n,x+.5,y+.5)
   const repaired=await read(p=>p.stock&&p.stock[2]<stock)
   repairCost=stock-repaired.stock[2];assert(repairCost>0)
  }
  const paid=await read(p=>p.stock&&p.stock[2]>stock-repairCost&&vehicle()?.[34]?.load===0)
  assert.equal(paid.stock[2],stock-repairCost+old.load)
  await read(p=>p.stock&&vehicle()?.[34]?.phase==='back'&&vehicle()[34].load>0)
  order('go','',[id],c[0],c[3],c[4])
  const retargeted=await read(p=>p.stock&&vehicle()?.[34]?.partner?.id===c[0]&&vehicle()[34].phase==='home'&&vehicle()[34].load===0)
  assert.equal(retargeted.stock[2],paid.stock[2])
  order('stop','',[id]);const stopped=await read(p=>p.stock&&vehicle()?.[15]==='idle'&&vehicle()[34]===null)
  assert.equal(stopped.stock[2],paid.stock[2])
  send({op:'speed',speed:2,pause:true});order('giveup','',[]);send({op:'speed',speed:2,pause:false})
  const end=await read(p=>p.results&&p.win!==-1)
  const expected={truckTrips:land?1:0,truckSteel:land?old.load:0,shipTrips:land?0:1,shipSteel:land?0:old.load}
  assert.deepEqual(end.results.rows[0].freightDelivered,expected);assert.equal(end.stock[2],paid.stock[2])
  console.log('Pass: actual desktop paid '+k+' identical partner retains loaded route'+(land?' and blocked occupied-road retry/paid repair '+repairCost+' Steel':'')+', exact one '+old.load+' Steel receipt; genuine different terminal/Stop cancels next cargo without credit.')
  socket.end()
 }finally{clearTimeout(timer);child.kill();server.close()}
}
