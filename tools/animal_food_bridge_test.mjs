// Actual local TCP discovery fixture with already-dead staged neutral
// rows. The bridge fixture is opt-in and local only. No attack commands.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const options={op:'solo',seed:301,count:2,civ:0,name:'Neutral Food QA',map:0,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,speed:1,watch:false}
async function run(fixture,reveal,expectedHidden=null){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const home=mkdtempSync(join(tmpdir(),'animal-food-bridge-')),env={...process.env,CIVS:'none'}
 if(fixture)env.AON_QA_ANIMAL_FOOD='fixture';else delete env.AON_QA_ANIMAL_FOOD
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'animal-food-qa',home],{env,stdio:'inherit'})
 const timer=setTimeout(()=>child.kill(),60000)
 let socket
 try{
  ;[socket]=await once(server,'connection');const it=createInterface({input:socket})[Symbol.asyncIterator]()
  const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Neutral Food bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  const send=p=>socket.write(JSON.stringify(p)+'\n')
  await read(p=>p.token==='animal-food-qa')
  send({...options,reveal})
  const init=await read(p=>p.init)
  assert(init.nodes.length>0);assert(init.nodes.every(r=>r.length===6),'dynamic remains must not leak in init/reconnect inventory')
  if(!fixture){
   const p=await read(p=>Number.isFinite(p.tick));assert(!p.animalFoodAdded&&!p.animalFoodForgotten)
   return {legacy:init.nodes[0],n:init.n}
  }
  const first=await read(p=>p.animalFoodAdded?.length)
  const added=first.animalFoodAdded
  assert.equal(added.length,reveal===2?2:1,'only actually visible staged remains are discovered')
  assert(added.every(r=>!init.nodes.some(n=>n[0]===r[0])),'no hidden/staged dynamic ID in initial inventory')
  const cow=added.find(r=>r[7]?.animal==='cow');assert(cow)
  const horse=added.find(r=>r[7]?.animal==='horse')
  if(reveal===2)assert(horse);else assert(!horse)
  send({op:'inspect',id:cow[0]})
  const visible=await read(p=>p.inspection?.[0]===cow[0])
  assert.equal(visible.inspection[1],0);assert.equal(visible.inspection[2],120);assert.equal(visible.inspection[3],120);assert.equal(visible.inspection[6],'cow')
  assert(visible.surveyPatch.animalSources>=1)
  if(expectedHidden!==null){
   assert(!init.nodes.some(n=>n[0]===expectedHidden))
   send({op:'inspect',id:expectedHidden})
   const hidden=await read(p=>Number.isFinite(p.tick)&&p.tick>visible.tick&&!p.inspection?.length)
   assert(!hidden.animalFoodAdded?.some(r=>r[0]===expectedHidden),'guessed hidden resource ID still must not be discovered')
  }
  return {cow,horse,info:visible.inspection,patch:visible.surveyPatch,n:init.n}
 }finally{clearTimeout(timer);if(socket)socket.destroy();child.kill();server.close();rmSync(home,{recursive:true,force:true})}
}
const legacy=await run(false,2),full=await run(true,2),limited=await run(true,0,full.horse[0])
assert.equal(full.cow[0],limited.cow[0],'same deterministic staged visible resource ID')
if(process.env.AON_ANIMAL_FOOD_NATIVE_FIXTURE)writeFileSync(process.env.AON_ANIMAL_FOOD_NATIVE_FIXTURE,JSON.stringify({legacy:legacy.legacy,n:limited.n,visible:limited.cow,hidden:full.horse,info:limited.info,patch:limited.patch}))
console.log('Pass: actual local TCP default unchanged, visible-only dynamic remains, initial/reconnect inventory omission, exact Food inspection, hidden ID inspection isolation')
