import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'occupied-road-qa'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),120000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const rows=new Map()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(p.full)rows.clear();for(const u of p.units||[])rows.set(u[0],u);for(const id of p.gone||[])rows.delete(id);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const order=(kind,what,ids,target=0,x=0,y=0)=>send({op:'command',data:{kind,what,ids,target,x:x*100,y:y*100}})
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian occupied road proof',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'market',78,87],[0,'market',114,87],...Array.from({length:16},(_,i)=>[0,'road',80+i*2,86])],units:[],triggers:null}
 await read(p=>p.token==='occupied-road-qa')
 send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Author',requestId:1})
 const init=await read(p=>p.init);assert.equal(init.scenarioVersion,2)
 const before=await read(p=>p.stock&&Array.from(rows.values()).filter(u=>u[1]==='market'&&u[2]===0).length===2)
 const [a,b]=Array.from(rows.values()).filter(u=>u[1]==='market'&&u[2]===0).sort((a,b)=>a[3]-b[3])
 const road=Array.from(rows.values()).filter(u=>u[1]==='road'&&u[2]===0)
 assert.equal(road.length,16)
 order('go','',[a[0]],b[0],b[3],b[4]);order('train','trade',[a[0]])
 const truck=()=>Array.from(rows.values()).find(u=>u[1]==='trade'&&u[2]===0&&u[34]?.home===a[0])
 const trained=await read(p=>p.stock&&truck()?.[15]==='trade')
 const trainedStock=trained.stock[2]
 assert(trainedStock<before.stock[2],'actual paid truck training')
 let occupied
 const loaded=await read(p=>{
  const u=truck()
  if(!p.stock||!u?.[34]?.load||u[34].phase!=='back'||u[3]<91||u[3]>100)return false
  occupied=road.find(r=>Math.abs(r[3]-u[3])<.55&&Math.abs(r[4]-u[4])<.9)
  return !!occupied
 })
 const u=truck(),load=u[34].load
 assert.equal(loaded.stock[2],trainedStock);assert.equal(u[34].partner.id,b[0])
 const cut=occupied
 send({op:'speed',speed:1,pause:true});order('delete','',[cut[0]]);send({op:'speed',speed:1,pause:false})
 let observed=false,offRoadReport
 const delivery=await read(p=>{
  const q=truck(),remaining=Array.from(rows.values()).filter(r=>r[1]==='road'&&r[2]===0&&r[7]>0)
  if(!q||!p.stock)return false
  if(remaining.length===15&&q[34]?.load===load&&!remaining.some(r=>Math.abs(r[3]-q[3])<1&&Math.abs(r[4]-q[4])<1)){
   observed=true;offRoadReport={x:q[3],y:q[4],status:q[31],phase:q[34].phase,load:q[34].load}
  }
  return p.stock[2]>trainedStock&&remaining.length===15
 })
 assert(observed,'actual bridge must expose loaded truck on missing pavement')
 assert.equal(delivery.stock[2],trainedStock+load)
 assert(!rows.has(cut[0])||rows.get(cut[0])[7]<=0)
 send({op:'speed',speed:1,pause:true});order('giveup','',[]);send({op:'speed',speed:1,pause:false})
 const end=await read(p=>p.results&&p.win!==-1)
 assert.equal(end.results.rows[0].freightDelivered.truckTrips,1);assert.equal(end.results.rows[0].freightDelivered.truckSteel,load)
 console.log('Pass: actual desktop TCP authored civilian markets and paid truck, deleted occupied road plate '+cut[0]+' at '+cut[3]+','+cut[4]+', disconnected loaded offroad report '+JSON.stringify(offRoadReport)+' then exact '+load+' Steel/one paid receipt without repaired road.')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
