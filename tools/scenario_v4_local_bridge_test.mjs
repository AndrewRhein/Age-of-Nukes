// Actual map editor local bridge: rotated facility, owner berth palette,
// authored deep-water placement and ordinary ready inside state.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'v4-scenario'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n');let next=0
 const request=async(op,data)=>{const requestId=++next;send({op,requestId,...data});return read(p=>p.scenario_result&&p.requestId===requestId)}
 const s={format:'age-of-nukes-scenario',version:4,name:'Owner terminal',description:'Actual V4 owned ready berth check',tags:['terminal'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:1,color:0,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:Array.from({length:20},(_,i)=>[75,75+i,20,'deep-water']),resources:[],removals:[],sites:[[0,'airport',60,46,1],[0,'heliport',60,60,0],[0,'home',32,35,0]],units:[[0,'landing',80,80,null]],triggers:null,berths:[[0,'airlift',60,46],[0,'lift',60,60]]}
 await read(p=>p.token==='v4-scenario')
 const palette=await request('scenario_palette',{version:4,civ:'builtin:france',era:2});assert(palette.ok,palette.error)
 assert.equal(palette.sites.length,35);assert.equal(palette.units.length,36);assert.equal(palette.berths.length,6)
 assert(palette.sites.find(o=>o.id==='airport').turnAllowed);assert.equal(palette.berths.find(o=>o.id==='airlift').capacity,12)
 const old=await request('scenario_palette',{version:3,civ:'builtin:france',era:2});assert(old.ok&&!Object.hasOwn(old,'berths'))
 const wrong=structuredClone(s);wrong.berths[0][0]=1
 const rejected=await request('scenario_preview',{scenario:wrong});assert(!rejected.ok&&/owned/.test(rejected.error))
 const p=await request('scenario_preview',{scenario:s});assert(p.ok,p.error)
 assert.equal(p.authoredSites.find(r=>r[1]==='airport')[6],1)
 assert.equal(p.authoredBerths.length,2);assert(p.authoredBerths.some(r=>r[1]==='airlift'&&r[7]==='inside-ready'))
 const imported=await request('scenario_import',{scenario:p.canonical});assert(imported.ok&&imported.hash===p.hash)
 send({op:'scenario_play',scenario:imported.canonical,watch:false,seat:0,name:'Author',requestId:99})
 const init=await read(p=>p.init);assert.equal(init.scenarioVersion,4);assert.equal(init.scenarioHash,imported.hash);assert.equal(init.terrain,p.preview)
 const first=await read(p=>p.units),airport=first.units.find(u=>u[1]==='airport'&&u[2]===0)
 const report=airport.find(v=>v&&typeof v==='object'&&Array.isArray(v.planes))
 assert.equal(report.limit,12);assert.deepEqual(report.planes.map(v=>v.slice(0,2)),[['airlift','ready']])
 assert(first.units.some(u=>u[1]==='landing'&&u[2]===0));assert(first.units.some(u=>u[1]==='lift'&&u[2]===0))
 const result=await read(p=>p.scenario_result&&p.requestId===99);assert(result.ok)
 send({op:'reset'})
 send({op:'scenario_play',scenario:imported.canonical,watch:true,seat:0,requestId:100})
 const watch=await read(p=>p.init);assert(watch.watch&&watch.scenarioVersion===4&&watch.terrain===p.preview)
 const watched=await read(p=>p.units),field=watched.units.find(u=>u[1]==='airport'&&u[2]===0)
 assert.deepEqual(field.find(v=>v&&typeof v==='object'&&Array.isArray(v.planes)).planes.map(v=>v.slice(0,2)),[['airlift','ready']])
 console.log('Pass actual V4 palette/owned berth validation, rotated preview/import, selected-seat and Watch ready transport inside existing airport')
 socket.end()
}finally{clearTimeout(timer);child.kill();server.close()}
