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
 const s={format:'age-of-nukes-scenario',version:3,name:'Movement gesture QA',description:'Fictional formation geometry only',tags:['test'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'home',32,35],[0,'home',35,35],[0,'home',32,38],[0,'home',35,38]],units:[...Array.from({length:15},(_,i)=>[0,'rifle',50+i%5,50+(i/5|0),4]),...Array.from({length:15},(_,i)=>[0,'rifle',58+i%5,50+(i/5|0),5]),[0,'worker',66,50,null]],triggers:null}
 await read(p=>p.token==='formation-gesture-qa')
 send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Formation QA',requestId:1})
 const init=await read(p=>p.init||p.scenario_result);assert(init.init,init.error)
 send({op:'speed',speed:1,pause:true})
 const snap=await read(p=>p.pause===true&&p.units)
 const units=snap.units.filter(u=>u[2]===0&&(u[1]==='rifle'||u[1]==='worker'))
 const groups=[...new Set(units.filter(u=>u[36]>0).map(u=>u[36]))].sort((a,b)=>a-b)
 assert.equal(groups.length,2);assert(groups.every(id=>units.filter(u=>u[36]===id).length===15))
 if(mode==='prepare'){
  writeFileSync(join(folder,'rows.json'),JSON.stringify({session:init,state:snap,units,groups}))
 }else if(mode==='verify-baseline'){
  const p=JSON.parse(readFileSync(join(folder,'baseline.json'),'utf8'))
  assert.equal(p.singlePreview.op,'squadPreview');assert.deepEqual(p.singlePreview.data.ids,[-groups[0]])
  send(p.singlePreview)
  const preview=await read(x=>x.squadPreview===p.singlePreview.request)
  assert.equal(preview.squads.length,1);assert.equal(preview.squads[0].length,15)
  assert.equal(p.singleOrder.op,'command');for(const k of ['kind','what','ids','x','y','queue'])assert.deepEqual(p.singleOrder.data[k],p.singlePreview.data[k])
  send(p.singleOrder)
  const firstMark=await read(x=>x.mark===p.singleOrder.mark)
  assert.deepEqual(firstMark.squads,preview.squads)
  await read(x=>x.units?.filter(u=>u[36]===groups[0]).every(u=>u[15]==='move'))
  assert.deepEqual(p.mixedOrder.data.ids.slice().sort((a,b)=>a-b),groups.map(x=>-x).sort((a,b)=>a-b));assert(!p.mixedOrder.data.what.includes('@'))
  send(p.mixedOrder)
  const multi=await read(x=>x.mark===p.mixedOrder.mark)
  assert.equal(multi.squads.length,2);assert(multi.squads.every(x=>x.length===15))
  console.log('Baseline actual bridge: single native facing preview equals dispatch; mixed native gesture only issued ordinary two-squad automatic layout')
 }else throw Error('Invalid test mode')
 console.log('Pass: actual local bridge formation fixture '+mode)
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
