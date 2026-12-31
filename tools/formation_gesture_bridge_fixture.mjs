// Actual local desktop bridge for fictional game formation movement only.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [mode,folder]=process.argv.slice(2)
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'formation-gesture-qa'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),50000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const s={format:'age-of-nukes-scenario',version:3,name:'Movement gesture QA',description:'Fictional formation geometry only',tags:['test'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'home',32,35],[0,'home',35,35],[0,'home',32,38],[0,'home',35,38]],units:[...Array.from({length:15},(_,i)=>[0,'rifle',50+i%5,50+(i/5|0),4]),...Array.from({length:6},(_,i)=>[0,'mg',58+i%3,50+(i/3|0),5]),...Array.from({length:2},(_,i)=>[0,'mortar',64+i,50,6]),[0,'arty',69,50,null],[0,'worker',72,70,null]],triggers:null}
 await read(p=>p.token==='formation-gesture-qa')
 send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Formation QA',requestId:1})
 const init=await read(p=>p.init||p.scenario_result);assert(init.init,init.error)
 send({op:'speed',speed:1,pause:true})
 const snap=await read(p=>p.pause===true&&p.units)
 const units=snap.units.filter(u=>u[2]===0&&['rifle','mg','mortar','arty','worker'].includes(u[1]))
 const groups=[...new Set(units.filter(u=>u[36]>0).map(u=>u[36]))].sort((a,b)=>a-b)
 assert.equal(groups.length,3);assert.deepEqual(groups.map(id=>units.filter(u=>u[36]===id).length),[15,6,2])
 if(mode==='prepare'){
  writeFileSync(join(folder,'rows.json'),JSON.stringify({session:init,state:snap,units,groups}))
 }else if(mode==='preview'){
  const packet=JSON.parse(readFileSync(join(folder,'request.json'),'utf8'))
  assert.equal(packet.op,'squadPreview');send(packet)
  const reply=await read(x=>x.squadPreview===packet.request)
  assert(Array.isArray(reply.entities)&&reply.entities.length>0)
  writeFileSync(join(folder,'reply.json'),JSON.stringify(reply))
 }else if(mode==='verify'){
  const pairs=JSON.parse(readFileSync(join(folder,'packets.json'),'utf8'))
  const matches=[]
  assert.equal(pairs.length,3)
  for(const pair of pairs){
   const {preview,reply,order}=pair
   assert.equal(preview.op,'squadPreview');assert.equal(order.op,'command')
   for(const k of ['kind','what','ids','x','y','queue'])assert.deepEqual(order.data[k],preview.data[k])
   assert.equal(order.data.target,0);assert(!order.data.attack&&!order.data.queue)
   send(preview)
   const fresh=await read(x=>x.squadPreview===preview.request)
   assert.deepEqual(fresh,reply,'Native received actual preview changed before dispatch')
   send(order)
   const mark=await read(x=>x.mark===order.mark)
   for(const k of ['slots','squads','entities'])assert.deepEqual(mark[k],fresh[k],'Actual game local dispatch mark differs from shown plan')
   const ids=order.data.ids
   assert.deepEqual(mark.entities.map(x=>x.token).sort((a,b)=>a-b),ids.slice().sort((a,b)=>a-b))
   for(const entity of mark.entities){
    const original=units.find(u=>entity.token<0?u[36]===-entity.token:u[0]===entity.token)
    assert(original&&original[1]===entity.kind,'Wrong game role emblem identity')
   }
   if(pair.columns===1&&ids.length>1){const front=mark.entities.map(x=>Math.round(x.point[1]*100));assert.equal(new Set(front).size,ids.length,'Inward held preview not multiple game rows')}
   if(pair.columns===ids.length&&ids.length>1){const front=mark.entities.map(x=>Math.round(x.point[1]*100));assert(Math.max(...front)-Math.min(...front)<=1,'Outward held preview not single row')}
   const frame=await read(x=>x.units)
   for(const id of ids.filter(x=>x<0))assert.equal(frame.units.filter(u=>u[36]===-id&&u[2]===0).length,units.filter(u=>u[36]===-id).length,'Squad identity changed')
   matches.push(mark)
  }
  writeFileSync(join(folder,'marks.json'),JSON.stringify(matches))
  console.log('Pass actual local TCP: selected-member turn, inward/outward native previews match actual dispatch and planned game role identities')
 }else throw Error('Invalid test mode')
 console.log('Pass: actual local bridge formation fixture '+mode)
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
