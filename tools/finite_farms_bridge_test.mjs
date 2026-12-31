// Actual Standard Solo TCP option and ordinary paid field placement, without
// any environment-controlled production behavior or private bridge fixture.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {World} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {fieldOwner} from '../engine/economy.mjs'
import {FARM_SUPPLIES_WAIT} from '../engine/finite_farms.mjs'
const local={op:'solo',seed:301,count:2,civ:0,name:'Field playtest',map:0,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false}
const rules={version:1,finiteFarms:true}
const ownedField=(p,owner=0)=>p.units?.find(u=>u[1]==='field'&&u[2]===owner)
const legacyScenario={format:'age-of-nukes-scenario',version:1,name:'Old field rules',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:null,era:null},{civ:'builtin:united-states',team:0,color:1,bot:true,stock:null,era:null}],terrain:[],resources:[]}
async function run(options,enabled=false,full=false){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const home=mkdtempSync(join(tmpdir(),'finite-field-tcp-'))
 const env={...process.env,CIVS:'none'}
 delete env.AON_QA_FINITE_FARMS
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'farm-native-setup',home],{stdio:'inherit',env})
 const timer=setTimeout(()=>child.kill(),60000)
 let socket
 try{
  ;[socket]=await once(server,'connection');const it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Field bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  await read(p=>p.token==='farm-native-setup')
  send({...local,...options});const init=await read(p=>p.init)
  if(options.localPlaytestRules?.heroChoice===true){
   assert.deepEqual(init.localPlaytestRules,{version:1,heroChoice:true,finiteFarms:true,unifiedRoads:true})
   assert.equal(init.players[0].heroModel,options.localPlaytestRules.startingHero)
   assert.equal(init.unifiedRoads,true);assert(!Object.hasOwn(init,'civilianPlanner')&&!Object.hasOwn(init,'governmentCenters'))
  }
  const first=await read(p=>ownedField(p)&&ownedField(p,1))
  const f=ownedField(first),other=ownedField(first,1)
  assert.equal(other[34],null,'no private enemy field remaining yield')
  if(!enabled){assert.equal(f[34],null,'legacy/default/non-Standard rule must not expose finite fields');return {legacy:f,enemy:other,legacyInit:init,legacyWorker:first.units.find(u=>u[1]==='worker'&&u[2]===0),legacyState:first}}
  assert.deepEqual(f[34].field,{remaining:300,capacity:300,assigned:false,waiting:false})
  if(!full)return {planted:f}
  const worker=first.units.filter(u=>u[1]==='worker'&&u[2]===0).sort((a,b)=>((a[3]-f[3])**2+(a[4]-f[4])**2)-((b[3]-f[3])**2+(b[4]-f[4])**2))[0]
  assert(worker,'ordinary opening worker exists')
  // Only use a real legal snapped lot from the native placement service.
  let request=0,site
  find:for(const radius of [4,6,8,10,12])for(let direction=0;direction<8;direction++){
   const a=direction*Math.PI/4
   send({op:'check',request:++request,k:'field',x:f[3]+Math.cos(a)*radius,y:f[4]+Math.sin(a)*radius})
   const reply=await read(p=>p.check==='field'&&p.request===request)
   if(reply.valid&&!reply.uncertain){site=reply;break find}
  }
  assert(site,'real reachable visible new field lot')
  const cost=price({civ:0,tech:{}},'field'),wood=first.stock[1]
  send({op:'command',data:{ids:[worker[0]],kind:'build',what:'field',x:Math.round(site.x*100),y:Math.round(site.y*100)}})
  const newRow=p=>p.units?.find(u=>u[1]==='field'&&u[2]===0&&u[0]!==f[0]&&u[3]===site.x&&u[4]===site.y)
  const started=await read(p=>newRow(p)?.[9]>0),planting=newRow(started)
  assert.equal(planting[34].field.remaining,0);assert.equal(planting[34].field.capacity,0)
  assert.equal(started.stock[1],wood-cost[1],'ordinary field price charged, exactly once')
  const complete=await read(p=>newRow(p)?.[9]===0&&newRow(p)[34]?.field.capacity===300),newlyBuilt=newRow(complete)
  assert.equal(newlyBuilt[34].field.remaining,300)
  assert.equal(complete.stock[1],wood-cost[1],'no free extra planting or second charge')
  send({op:'reset'});send(local);await read(p=>p.init)
  const next=await read(p=>ownedField(p));assert.equal(ownedField(next)[34],null,'new legacy Solo does not inherit prior opt-in')
  send({op:'reset'});send({op:'scenario_play',scenario:legacyScenario,watch:false,seat:0,requestId:101,localPlaytestRules:rules})
  const scenarioInit=await read(p=>p.init&&p.scenarioHash)
  const scene=await read(p=>ownedField(p));assert.equal(ownedField(scene)[34],null,'immutable scenario must ignore new Solo rules')
  return {planted:f,planting,newlyBuilt,scenario:ownedField(scene),scenarioInit,scenarioWorker:scene.units.find(u=>u[1]==='worker'&&u[2]===0),scenarioState:scene,finiteInit:init,finiteWorker:worker,finiteState:first}
 }finally{clearTimeout(timer);if(socket)socket.destroy();child.kill();server.close();rmSync(home,{recursive:true,force:true})}
}
// A full ordinary crop requires several minutes of real-time TCP. Exact
// World labor/deposit/Stop is tested separately; this short direct World
// fixture stages only the last partial crop to provide native formatting
// rows from actual waiting/abandoned state. It is NOT a TCP row claim.
function directLifecycle(){
 const w=new World({players:[{civ:0},{civ:1}],seed:301,map:0,size:0,mode:0,peace:true,era:0,localPlaytestRulesVersion:1,finiteFarmRules:1})
 const p=w.players[0],f=w.owned.find(o=>o.i===0&&o.k==='field'),u=w.owned.find(o=>o.i===0&&o.k==='worker')
 f.stock=2.5;f.crop=124;f.labor=15.9;p.stock[1]=price(p,'field')[1]-1
 u.x=f.x-.75;u.y=f.y+.5;w.order(u,f.x,f.y,f);w.recount()
 const row=()=>{const a=Array(35).fill(null),worker=fieldOwner(w,f);a[1]='field';a[9]=f.build;a[31]='';a[34]={field:{remaining:f.stock,capacity:f.fieldCapacity,assigned:!!worker,waiting:!!worker?.fieldReplantWait}};return a}
 let depleted
 for(let i=0;i<3000&&!u.fieldReplantWait;i++){w.step();if(f.stock===0&&u.cargo&&!depleted)depleted=row()}
 assert(depleted&&u.fieldReplantWait&&f.stock===0&&u.cargo===0&&u.task.field===f.id)
 const waitingField=row(),waiting=Array(35).fill(null);waiting[1]='worker';waiting[31]=FARM_SUPPLIES_WAIT
 w.command(0,{ids:[u.id],kind:'stop'});assert(!fieldOwner(w,f));const abandoned=row()
 return {depleted,waitingField,waiting,abandoned}
}
const legacy=await run({}),active=await run({localPlaytestRules:rules},true,true)
// Same vector actually issued by the native Standard Start chooser. A
// focused run may consume its captured launch packet; map/seat/resources
// stay the known legal field fixture rather than changing gameplay setup.
const defaults={version:1,heroChoice:true,finiteFarms:true,unifiedRoads:true,startingHero:225}
const captured=process.env.AON_LOCAL_DEFAULT_PACKET
const launch=captured?JSON.parse(readFileSync(captured,'utf8')).localPlaytestRules:defaults
assert.deepEqual(launch,defaults)
const actualDefaults=await run({localPlaytestRules:launch},true,true)
for(const opts of [{localPlaytestRules:{version:2,finiteFarms:true}},{finiteFarmRules:1},{localPlaytestRules:{version:1,finiteFarms:'true'}},{watch:true,localPlaytestRules:rules}])await run(opts)
const direct=directLifecycle()
if(process.env.AON_FINITE_FARM_NATIVE_FIXTURE)writeFileSync(process.env.AON_FINITE_FARM_NATIVE_FIXTURE,JSON.stringify({...legacy,...active,...direct,defaultInit:actualDefaults.finiteInit,defaultWorker:actualDefaults.finiteWorker,defaultState:actualDefaults.finiteState}))
console.log('Pass: real Standard Solo TCP opt-in and three-rule defaults with chosen hero, paid legal field construction/completion, owner/enemy/default/Watch/unversioned/scenario isolation; direct actual partial crop deposit, waiting and abandoned plot UI state')
