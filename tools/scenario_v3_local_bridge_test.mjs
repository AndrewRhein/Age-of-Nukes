// Actual desktop bridge palette and grouped initial asset playtest.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'v3-scenario'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data)=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 const s={format:'age-of-nukes-scenario',version:3,name:'Grouped assets',description:'V3 authoring check',tags:['grouped'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:1,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'home',32,35],[0,'camp',36,50]],units:Array.from({length:15},(_,i)=>[0,'rifle',50+i%5,50+(i/5|0),4]),triggers:null}
 await read(p=>p.token==='v3-scenario')
 const palette=await request('scenario_palette',{version:3,civ:'builtin:france',era:1})
 assert(palette.ok,palette.error);assert.equal(palette.sites.length,34);assert.equal(palette.units.length,28)
 const rifle=palette.units.find(x=>x.id==='rifle');assert(rifle.requiresGroup&&rifle.squadSize===15&&rifle.pop===10)
 assert(!Object.hasOwn(rifle,'damage')&&!Object.hasOwn(rifle,'range'))
 const old=await request('scenario_palette',{version:2,civ:'builtin:france',era:1});assert(old.ok&&!old.units.some(x=>x.id==='rifle'))
 const denied=await request('scenario_palette',{version:3,civ:'builtin:france',era:0});assert(denied.ok&&!denied.units.find(x=>x.id==='medic').available)
 const invalid=await request('scenario_palette',{version:3,civ:'custom:missing',era:1});assert(!invalid.ok)
 const wrong=structuredClone(s);wrong.units[0][4]=null
 const rejected=await request('scenario_preview',{scenario:wrong});assert(!rejected.ok)
 const p=await request('scenario_preview',{scenario:s});assert(p.ok,p.error);assert.equal(p.authoredUnits.length,15);assert(p.authoredUnits.every(u=>u[6]===4))
 const imported=await request('scenario_import',{scenario:p.canonical});assert(imported.ok&&imported.hash===p.hash)
 send({op:'scenario_play',scenario:imported.canonical,watch:false,seat:0,name:'Author',requestId:99})
 const init=await read(p=>p.init);assert.equal(init.scenarioVersion,3);assert.equal(init.scenarioHash,imported.hash);assert.equal(init.terrain,p.preview)
 const before=await read(p=>p.units)
 const roster=before.units.filter(u=>u[2]===0&&u[1]==='rifle')
 assert.equal(roster.length,15);assert.equal(new Set(roster.map(u=>u.at(-1))).size,1);assert(roster[0].at(-1)>0);assert.equal(before.used,10)
 const result=await read(p=>p.scenario_result&&p.requestId===99);assert(result.ok)
 send({op:'reset'})
 send({op:'scenario_play',scenario:imported.canonical,watch:true,seat:0,requestId:100})
 const watch=await read(p=>p.init);assert(watch.watch&&watch.scenarioVersion===3&&watch.terrain===p.preview)
 console.log('Pass actual V3 palette, grouped preview/import and selected-seat/Watch opening identity')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
