// Actual local desktop socket, not a UI-only mock: each option combination
// reaches the ordinary new match, and disabled raw commands cannot spend.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'match-options'],{stdio:'inherit',env:{...process.env,CIVS:'none'}})
const timer=setTimeout(()=>child.kill(),100000)
const base={op:'solo',seed:301,count:2,civ:0,name:'Rules QA',map:8,size:0,mode:0,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,watch:false,god:true,localPlaytestRules:{version:1,heroChoice:true}}
let socket
try{
 ;[socket]=await once(server,'connection')
 const it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Actual local TCP timed out');const p=JSON.parse(r.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 await read(p=>p.token==='match-options')
 for(const mask of [0,16,32,48]){
  const selected={...mask&16?{disableMagic:true}:{},...mask&32?{disableWildlife:true}:{}}
  send({op:'reset'});send({...base,matchOptions:{version:1,...selected}})
  const init=await read(p=>p.init)
  assert.deepEqual(init.matchOptions,mask?{version:1,...selected}:undefined)
  assert.equal(!!init.invoker,!(mask&16));assert(init.housingPlanner&&init.heroChoice)
  send({op:'speed',speed:2,pause:true})
  const snapshot=await read(p=>p.pause&&p.units)
  assert.equal(!!snapshot.battleBook,!(mask&16));assert.equal(!!snapshot.powerbook,!(mask&16))
  assert.equal(snapshot.wild.length===0,!!(mask&32));assert.equal(snapshot.hero.status,'field')
  const hq=snapshot.units.find(u=>u[1]==='hq'&&u[2]===0)
  assert(hq)
  assert.equal(hq[17].includes('prophet'),!(mask&16))
  if(mask&16){
   for(const [kind,what,ids] of [['up','pp+heal',[]],['up','pp!heal',[]],['powerbook','unlock:harvest',[]],['train','prophet',[hq[0]]]]){
    send({op:'command',data:{kind,what,ids,x:Math.round(hq[3]*100),y:Math.round(hq[4]*100),target:0}})
   }
   send({op:'speed',speed:2,pause:true})
   const after=await read(p=>p.pause&&p.units)
   assert(!after.battleBook&&!after.powerbook)
   assert.deepEqual(after.units.find(u=>u[0]===hq[0])[18],hq[18])
   assert.deepEqual(after.stock,snapshot.stock);assert.equal(after.pending,snapshot.pending)
   assert.equal(after.hero.status,'field')
  }
 }
 // Invalid/raw markers cannot silently disable features; the explicit
 // match-option version is the only path for local ordinary setup.
 send({op:'reset'});send({...base,disableMagic:true,disableWildlife:true,matchOptions:{version:2,disableMagic:true,disableWildlife:true}})
 assert(!(await read(p=>p.init)).matchOptions)
 send({op:'speed',speed:2,pause:true});const legacy=await read(p=>p.pause&&p.units)
 assert(legacy.battleBook&&legacy.wild.length)
}finally{clearTimeout(timer);if(socket)socket.destroy();child.kill();server.close()}
console.log('Pass: actual solo TCP all four options and invalid marker protection; God mode raw non-hero orders/production rejected with no debit, hero intact')
