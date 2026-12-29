import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'v2-local-scenario'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let id=0
 const request=async(op,data)=>{const requestId=++id;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 const trigger={format:'age-of-nukes-scenario-triggers',version:2,objectives:[{id:'arrival',audience:0,title:'Private starting task'}],triggers:[{id:'welcome',name:'Welcome',when:[{kind:'start'}],effects:[{kind:'grant',seat:0,resource:'food',amount:50},{kind:'complete',objective:'arrival'}]}]}
 const s={format:'age-of-nukes-scenario',version:2,name:'Blank city',description:'V2 local bridge',tags:['city'],template:{map:'sapphire-coast',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[100,200,300,400,500],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[[70,70,2,'water']],resources:[[48,48,'food',180]],removals:[],sites:[[0,'home',34,36]],units:[[0,'worker',42,45]],triggers:trigger}
 await read(p=>p.token==='v2-local-scenario')
 const tv=await request('scenario_triggers_validate',{document:JSON.stringify(trigger),seatCount:2});assert(tv.ok,tv.error);assert.equal(tv.document.objectives[0].description,'')
 const bad=await request('scenario_triggers_validate',{document:JSON.stringify(trigger).replace('"version":2','"version":2,"version":2'),seatCount:2});assert(!bad.ok)
 const p=await request('scenario_preview',{scenario:s});assert(p.ok,p.error);assert.deepEqual(p.bases,[[40,40],[140,140]]);assert.equal(p.authoredUnits.length,1);assert.equal(p.authoredSites.length,1);assert(p.fairness.warnings.length>0)
 assert.equal(Buffer.from(p.preview,'base64')[70+70*p.n],113)
 const imported=await request('scenario_import',{scenario:p.canonical});assert(imported.ok);assert.equal(imported.hash,p.hash)
 send({op:'scenario_play',scenario:imported.canonical,watch:false,seat:0,name:'Author',requestId:99})
 const init=await read(p=>p.init);assert.equal(init.scenarioVersion,2);assert.equal(init.scenarioHash,imported.hash);assert.equal(init.scenarioDescription,s.description);assert.deepEqual(init.scenarioTags,s.tags);assert.equal(init.terrain,p.preview)
 const before=await read(p=>p.units);assert.equal(before.stock[0],100);assert.equal(before.units.filter(u=>u[2]===0&&u[1]==='worker').length,1)
 const result=await read(p=>p.scenario_result&&p.requestId===99);assert(result.ok)
 const after=await read(p=>p.tick>=1&&p.scenarioObjectives?.authoredGrants?.[0]===50)
 assert.equal(after.scenarioObjectives.objectives[0].completedAt,1)
 const blocked=await request('scenario_preview',{scenario:s});assert(!blocked.ok,'preview cannot overwrite running game')
 send({op:'reset'})
 send({op:'scenario_play',scenario:imported.canonical,watch:true,seat:0,requestId:100})
 const watch=await read(p=>p.init);assert(watch.watch&&watch.scenarioVersion===2&&watch.terrain===p.preview)
 console.log('Pass actual V2 local bridge: trigger validation, preview/masks/fairness, import, authored selected-seat play and private objective, busy World guard, Watch')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
