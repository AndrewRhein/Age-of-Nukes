import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'local-scenario'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 let nextId=0
 const request=async(op,s,extra={})=>{const id=++nextId;send({op,scenario:s,requestId:id,...extra});return read(p=>p.scenario_result&&p.requestId===id)}
 const raw={format:'age-of-nukes-scenario',version:1,name:'Local map',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:null,era:null},{civ:'builtin:united-states',team:0,color:1,bot:true,stock:[1,2,3,4,5],era:2}],terrain:[],resources:[]}
 await read(p=>p.token==='local-scenario')
 const p=await request('scenario_preview',raw);assert(p.ok,p.error);assert.equal(p.n,184)
 const j=Buffer.from(p.editMask,'base64').findIndex(Boolean),x=j%p.n,y=j/p.n|0;raw.terrain=[[x,y,1,'land']];raw.resources=[[x,y,'food',123]]
 const edited=await request('scenario_preview',raw);assert(edited.ok,edited.error);assert.equal(Buffer.from(edited.preview,'base64')[j],173)
 assert(edited.nodes.some(n=>n[0]===x&&n[1]===y&&n[2]===0&&n[3]===123))
 const imported=await request('scenario_import',edited.canonical);assert(imported.ok,imported.error);assert.equal(imported.hash,edited.hash)
 const bad=await request('scenario_validate',{...raw,unknown:1});assert(!bad.ok)
 send({op:'scenario_play',scenario:edited.canonical,watch:false,seat:1,name:'Local User',requestId:99})
 const init=await read(p=>p.init);assert.equal(init.scenarioHash,edited.hash);assert.equal(init.seat,1);assert.equal(init.seed,42);assert.equal(init.terrain,edited.preview)
 const snap=await read(p=>p.units);assert.deepEqual(snap.stock,[1,2,3,4,5]);assert.equal(snap.era,2)
 const result=await read(p=>p.scenario_result&&p.requestId===99);assert(result.ok,result.error)
 send({op:'reset'})
 send({op:'scenario_play',scenario:edited.canonical,watch:true,seat:0,requestId:100})
 const viewer=await read(p=>p.init);assert(viewer.watch);assert.equal(viewer.scenarioHash,edited.hash);assert.equal(viewer.terrain,edited.preview)
 console.log('Pass local scenario preview/import/selected seat/play/Watch, exact terrain and stock')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
