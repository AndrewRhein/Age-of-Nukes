import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const token='blocked-camp-qa',child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),token],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),150000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator](),rows=new Map()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(Array.isArray(p.units)){rows.clear();for(const u of p.units)rows.set(u[0],u)}if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const order=(kind,what,ids,target=0,x=0,y=0,queue=false)=>send({op:'command',data:{kind,what,ids,target,x:x*100,y:y*100,queue}})
 const terrain=[]
 for(let y=84;y<=116;y++){if(y===84||y===116)terrain.push([94,y,33,'deep-water']);else terrain.push([94,y,1,'deep-water'],[126,y,1,'deep-water'])}
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian isolated worker paid camp',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[40,140]}],terrain,resources:[[113,100,'timber',300]],removals:[],sites:[],units:[[0,'worker',110,100]],triggers:null}
 await read(p=>p.token===token);send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Author',requestId:1})
 const init=await read(p=>p.init||p.scenario_result&&p.ok===false);assert(init.init,'Actual authored scenario invalid '+JSON.stringify(init))
 const node=init.nodes.find(n=>n[5]===1&&Math.abs(n[1]-113.5)<1&&Math.abs(n[2]-100.5)<1);assert(node,'actual authored resource')
 const worker=()=>Array.from(rows.values()).find(u=>u[1]==='worker'&&u[2]===0&&u[3]>94&&u[3]<126)
 const before=await read(p=>p.stock&&worker())
 const id=worker()[0],stock=before.stock[1]
 order('go','line',[id],node[0],node[1],node[2])
 const blocked=await read(p=>p.stock&&worker()?.[15]==='blocked'&&worker()[21]>0)
 const load=worker()[21];assert.equal(blocked.stock[1],stock)
 order('build','lumber',[id],0,113.5,106.5,true)
 order('build','home',[id],0,104.5,106.5,true)
 const plan=()=>Array.from(rows.values()).find(u=>u[1]==='lumber'&&u[2]===0&&u[7]>0)
 const tail=()=>Array.from(rows.values()).find(u=>u[1]==='home'&&u[2]===0&&u[7]>0&&u[3]>94&&u[3]<126)
 const paid=await read(p=>p.stock&&plan()?.[9]>0&&tail()?.[9]>0&&p.stock[1]<stock)
 const paidStock=paid.stock.slice(),pid=plan()[0],tailBuild=tail()[9]
 assert.equal(worker()[21],load)
 const started=await read(p=>p.stock&&worker()?.[15]==='build'&&worker()[25]===pid)
 assert.deepEqual(started.stock,paidStock);assert.equal(worker()[21],load);assert.equal(tail()[9],tailBuild)
 const delivered=await read(p=>{
  if(p.stock&&p.tick>=started.tick&&p.stock[1]===paidStock[1]){assert.equal(worker()[21],load);assert.equal(tail()[9],tailBuild)}
  return p.stock&&p.stock[1]>paidStock[1]&&plan()?.[9]===0
 })
 assert.equal(delivered.stock[1],Math.floor(paidStock[1]+load));assert.equal(tail()[9],tailBuild);assert.equal(worker()[21],0)
 await read(p=>p.stock&&tail()?.[9]===0)
 order('stop','',[id]);await read(p=>worker()?.[15]==='idle')
 send({op:'speed',speed:2,pause:true});order('giveup','',[]);send({op:'speed',speed:2,pause:false})
 const end=await read(p=>p.results&&p.win!==-1)
 assert.equal(end.results.rows[0].income[1],load);assert.equal(end.stock[1],Math.floor(paidStock[1]+load))
 console.log('Pass: actual desktop TCP loaded worker builds explicitly paid matching Shift camp, exact '+load+' Timber delivery before later paid house, no second debit; Stop remains explicit.')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
