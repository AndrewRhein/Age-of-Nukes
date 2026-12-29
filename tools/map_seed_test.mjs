// Real local bridge: the same seed drives both preview and initialized world.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const options={op:'solo',name:'Seed',civ:0,map:3,size:0,count:2,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1}
const seed=918273,preview=async n=>{
 send({op:'preview',map:3,size:0,count:2,teams:[0,0],seed:n})
 return until(p=>p.preview)
},match=async extras=>{
 send({...options,...extras})
 return until(p=>p.init)
}
const footprint=p=>({seed:p.seed,n:p.n,terrain:p.terrain,nodes:p.nodes,oilFields:p.oilFields,center:p.center,hero:p.players.map(x=>x.heroModel)})
try{
 await until(p=>p.token==='token')
 const a=await preview(seed),b=await match({seed})
 assert.equal(a.seed,seed);assert.equal(b.seed,seed)
 assert.equal(a.n,b.n);assert.equal(a.preview,b.terrain)
 const same=await match({seed})
 assert.deepEqual(footprint(same),footprint(b))
 const watch=await match({seed,watch:true})
 assert.equal(watch.watch,true)
 assert.deepEqual(footprint(watch),footprint(b))
 const different=await match({seed:seed+1})
 assert.notDeepEqual(different.nodes,b.nodes)
 for(const seed of [0,2147483646])assert.equal((await match({seed})).seed,seed)
 for(const invalid of [undefined,-1,2147483647,1.25,'42']){
  const m=await match({seed:invalid})
  assert(Number.isInteger(m.seed)&&m.seed>=0&&m.seed<2147483647)
  assert.notEqual(m.seed,invalid)
 }
 // Fixed scripted scenarios keep their existing seed even if one is supplied.
 const city=await match({seed,city:true})
 assert.equal(city.seed,24129)
 const unseededPreview=await preview(undefined)
 assert.equal(unseededPreview.seed,1)
 console.log('Pass: explicit local seed, preview/world identity, solo/watch, resource fingerprint, legacy random fallback, bounds and scripted seed')
}finally{socket.destroy();server.close();child.kill()}
