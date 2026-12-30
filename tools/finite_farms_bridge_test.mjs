// Actual local TCP opt-in/compatibility and owner-only field state. The
// isolated wait fixture stages a nearly empty field before the first tick;
// real labor, ordinary food delivery and return-to-plot produce the wait.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const local={op:'solo',seed:301,count:2,civ:0,name:'Field QA',map:0,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false}
const ownedField=(p,owner=0)=>p.units?.find(u=>u[1]==='field'&&u[2]===owner)
const legacyScenario={format:'age-of-nukes-scenario',version:1,name:'Old field rules',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:null,era:null},{civ:'builtin:united-states',team:0,color:1,bot:true,stock:null,era:null}],terrain:[],resources:[]}
async function run(qa){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const home=mkdtempSync(join(tmpdir(),'finite-field-tcp-'))
 const env={...process.env,CIVS:'none'}
 if(qa)env.AON_QA_FINITE_FARMS=qa;else delete env.AON_QA_FINITE_FARMS
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'farm-qa',home],{stdio:'inherit',env})
 const timer=setTimeout(()=>child.kill(),60000)
 let socket
 try{
  ;[socket]=await once(server,'connection');const it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Field bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  await read(p=>p.token==='farm-qa')
  send(local);await read(p=>p.init)
  const first=await read(p=>ownedField(p)&&ownedField(p,1))
  const f=ownedField(first),other=ownedField(first,1)
  assert.equal(other[34],null,'no private enemy field remaining yield')
  if(!qa){assert.equal(f[34],null,'legacy default must not expose finite fields');return {legacy:f,enemy:other}}
  assert.equal(f[34].field.capacity,300);if(qa==='1'){assert.equal(f[34].field.remaining,300);return {planted:f}}
  assert([0,2.5].includes(f[34].field.remaining))
  const food=first.stock[0],wood=first.stock[1],delivered=first.delivered[0]
  let latest=f
  const wait=await read(p=>{const row=p.units?.find(u=>u[0]===f[0]);if(row)latest=row;return p.units?.some(u=>u[1]==='worker'&&u[2]===0&&u[31]==='Waiting for field supplies')})
  const owner=wait.units.find(u=>u[1]==='worker'&&u[2]===0&&u[31]==='Waiting for field supplies')
  assert.equal(owner[15],'blocked');assert.equal(owner[21],0);assert.equal(owner[25],f[0])
  assert.equal(wait.stock[0],Math.floor(food+2.5));assert.equal(wait.delivered[0]-delivered,2.5);assert.equal(wait.stock[1],wood)
  // Full snapshot after the wait retained the actual bare, live field. A
  // delta may omit unchanged field rows, so retain the staged ID and check
  // actual visible skin/health/stock whenever a row is present.
  assert.equal(latest[34].field.remaining,0);assert.equal(latest[9],0);assert(latest[7]>0)
  send({op:'reset'});send({op:'scenario_play',scenario:legacyScenario,watch:false,seat:0,requestId:101})
  const init=await read(p=>p.init&&p.scenarioHash);assert(init)
  const scene=await read(p=>ownedField(p));assert.equal(ownedField(scene)[34],null,'immutable scenario must ignore QA opt-in')
  return {depleted:latest,waiting:owner,scenario:ownedField(scene)}
 }finally{clearTimeout(timer);if(socket)socket.destroy();child.kill();server.close();rmSync(home,{recursive:true,force:true})}
}
const legacy=await run(null),planted=await run('1'),waiting=await run('wait')
if(process.env.AON_FINITE_FARM_NATIVE_FIXTURE)writeFileSync(process.env.AON_FINITE_FARM_NATIVE_FIXTURE,JSON.stringify({...legacy,...planted,...waiting}))
console.log('Pass: actual TCP legacy default, opt-in finite owner field report, final food delivery and waiting status, enemy privacy and immutable scenario isolation')
