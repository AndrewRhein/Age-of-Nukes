// Independently authenticated real ordinary bridges, isolated loopback only.
// No new game actions. Exact opt-in setup/Ready/Start and save/rejoin guards.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {serialize,deserialize} from 'node:v8'
import {encode,parse,change} from '../engine/lobby.mjs'
import {makeRelay,options,Client,cleanup,last,until,wait,closeHarness} from './shared_rules_peer_test.mjs'
const seats=n=>Array.from({length:n},(_,i)=>({civ:i%9,color:i,team:0,bot:i>1}))
const setup=(n=8,target=300,pop=500,mask=0,level=2)=>({...options(mask,0),mode:1,level,pop,seats:seats(n),...target?{aiGrowthTarget:target}:{}})
async function lobby(n=8,target=300,pop=500,mask=0,mode='',digest=80,level=2){
 const relay=makeRelay();await once(relay.server,'listening');relay.mode=mode
 const host=await new Client(relay,'Host',0).launch(digest),guest=await new Client(relay,'Guest',1).launch(digest)
 const made=await host.room('create',setup(n,target,pop,mask,level));assert(made.lobby&&!made.error,made.error)
 const code=made.lobby.room.code,j=await guest.room('join',{code});assert(j.lobby&&!j.error,j.error)
 for(const r of [made.lobby.room,j.lobby.room]){
  assert.equal(r.options.aiGrowthTarget||0,target)
  assert.equal(r.aiGrowthTarget||0,target)
  assert(!Object.hasOwn(r,'aiTargets'),'untrusted local per-seat relay extras must not become online settings')
  if(target){assert.equal(r.aiGrowthVersion,1);assert.equal(r.wireTitle,relay.scene.title)}
  else assert(!Object.hasOwn(r,'aiGrowthVersion'))
 }
 return {relay,host,guest,code,setup:made.lobby.room.setup,opts:made.lobby.room.options,n,target,pop,mask,digest}
}
const picks=p=>p.relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='pick').map(o=>({seat:o.seat,...JSON.parse(o.data)}))
async function setMap(p,map){const base=(await p.host.room('poll')).lobby.room.options;const v=await p.host.room('set',{base,options:{...base,map}});assert.equal(v.lobby.room.options.map,map);return v.lobby.room.setup}
async function ready(p){const v=await p.guest.room('ready',{ready:true});assert(v.lobby.room.players[1].ready);return v}
async function start(p,ms=16000){
 assert((await p.host.room('start')).starting)
 assert((await p.guest.room('poll')).starting)
 await until(()=>picks(p).length>=2,'actual opening picks')
 p.relay.advance(ms)
}
const initPair=p=>Promise.all([p.host.find(v=>v.init,'host init'),p.guest.find(v=>v.init,'guest init')])
async function failClosed(p,label){
 const [a,b]=await Promise.all([p.host.find(v=>v.sharedRoomError,'host refused '+label),p.guest.find(v=>v.sharedRoomError,'guest refused '+label)])
 assert(a.error&&b.error);assert(!last(p.host,v=>v.init||v.units||v.digest)&&!last(p.guest,v=>v.init||v.units||v.digest),label+' allowed World output')
 console.log('Pass: '+label+' both refused before World output')
}
async function checkPositive(p){
 await ready(p);await start(p)
 const [h,g]=await initPair(p)
 for(const x of [h,g]){assert.equal(x.aiGrowthTarget,300);assert.equal(x.players.length,p.n);assert.deepEqual(x.aiGrowthCeilings,x.players.map((v,i)=>i>=2?Math.min(p.pop,300):0))}
 assert.deepEqual(h.terrain,g.terrain)
 assert(picks(p).every(v=>v.readySetup===p.setup&&Number(v.what)===v.readyCiv))
 if(p.digest===80){const [a,b]=await Promise.all([p.host.find(v=>v.digest&&v.at===80,'host digest'),p.guest.find(v=>v.digest&&v.at===80,'guest digest')]);assert.equal(a.digest,b.digest)}
 console.log('Pass: actual '+p.n+' participating seats, target300 capped by '+p.pop+', authenticated opening exact')
}
try{
 // Actual target-only and combined opt-out agreements, including relay
 // extras with invalid target/marker and per-seat local data.
 for(const [n,pop,mask,mode] of [[2,500,0,''],[4,200,48,''],[8,500,0,'growth-extras']]){
  const p=await lobby(n,300,pop,mask,mode,n===8?500:80)
  try{
   const startCount=p.relay.log.filter(x=>x.op==='start').length
   assert.match((await p.guest.room('start')).error,/host/i)
   assert.equal(p.relay.log.filter(x=>x.op==='start').length,startCount)
   const base=p.opts
   assert.match((await p.guest.room('set',{base,options:{...base,aiGrowthTarget:0}})).error,/fixed/i)
   assert.match((await p.guest.room('set',{base,options:{...base,aiGrowthTarget:500}})).error,/Automatic or 300/i)
   assert.match((await p.guest.room('set',{base,options:{...base,level:1}})).error,/Hardest Conquest/i)
   const bad=encode({...base,aiGrowthTarget:0,map:14})
   const forged=await p.guest.room('chat',{msg:'sync '+bad+' '+bad})
   assert.equal(forged.lobby.room.options.aiGrowthTarget,300);assert.equal(forged.lobby.room.options.map,base.map)
   assert.equal((await p.host.room('poll')).lobby.room.setup,p.setup)
   await checkPositive(p)
   if(n!==8)continue
   p.relay.advance(23000)
   await until(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&existsSync(join(c.home,'match.bin'))),'actual both stable saves',60000)
   const home=p.guest.home,meta=JSON.parse(readFileSync(join(home,'match.json'),'utf8')),raw=readFileSync(join(home,'match.bin'))
   const hm=JSON.parse(readFileSync(join(p.host.home,'match.json'),'utf8'))
   assert.equal(meta.tick,hm.tick);assert.equal(meta.aiGrowthTarget,300);assert.equal(meta.aiGrowthVersion,1);assert.equal(meta.setup,p.setup);assert.equal(meta.build,'AoN2027010260');assert.equal(meta.wireTitle,p.relay.scene.title)
   const saved=deserialize(raw),hostSaved=deserialize(readFileSync(join(p.host.home,'match.bin')))
   assert.deepEqual(saved,hostSaved,'actual complete independent saved World graphs')
   assert.equal(saved.room.aiGrowthTarget,300);assert.equal(saved.room.aiGrowthVersion,1)
   assert(saved.players.filter(v=>v.bot).every(v=>v.mind?.limit===300))
   const session=JSON.parse(readFileSync(join(home,'session.json'),'utf8'));assert.equal(session.setup,p.setup);assert.equal(session.aiGrowthTarget,300);assert.equal(session.build,'AoN2027010260')
   async function reopen(mutator=null){
    await p.guest.stop();if(mutator)mutator()
    p.guest=await new Client(p.relay,'Guest',1,home).launch(500);p.guest.send({op:'rejoin',name:'Guest'})
    const x=await p.guest.find(v=>v.init,'authenticated growth rejoin',0,60000)
    assert.equal(x.aiGrowthTarget,300);return x
   }
   const resumed=await reopen();assert.equal(resumed.from,meta.tick)
   p.relay.advance(27000)
   const hostDigest=await p.host.find(v=>v.digest&&v.at===500,'host digest',0,60000)
   assert.equal((await p.guest.find(v=>v.digest&&v.at===500,'rejoined digest',0,60000)).digest,hostDigest.digest)
   const badMeta=await reopen(()=>{writeFileSync(join(home,'match.json'),JSON.stringify({...meta,aiGrowthTarget:0}));writeFileSync(join(home,'match.bin'),raw)})
   assert(!badMeta.from,'mismatched target metadata must discard saved binary')
   assert.equal((await p.guest.find(v=>v.digest&&v.at===500,'metadata replay digest',0,60000)).digest,hostDigest.digest)
   const badMind=await reopen(()=>{const forged=deserialize(raw);forged.players.find(x=>x.bot).mind.limit=299;writeFileSync(join(home,'match.bin'),serialize(forged));writeFileSync(join(home,'match.json'),JSON.stringify(meta))})
   assert(!badMind.from,'mismatched stored planning limit must discard saved binary')
   assert.equal((await p.guest.find(v=>v.digest&&v.at===500,'binary replay digest',0,60000)).digest,hostDigest.digest)
   await p.guest.stop();writeFileSync(join(home,'session.json'),JSON.stringify({...session,build:'AoN2027010250'}))
   const before=p.relay.joins;p.guest=await new Client(p.relay,'Guest',1,home).launch();p.guest.send({op:'rejoin',name:'Guest'})
   const error=await p.guest.find(v=>v.error,'stale growth session refusal')
   assert.match(error.error,/different setup or game version/i);assert.equal(p.relay.joins,before);assert(!last(p.guest,v=>v.init||v.units))
   console.log('Pass: actual 8-seat complete paid World graphs, 300 mind limits, valid stable rejoin, forged target metadata and binary limit exact replay, stale session rejected before relay, digest500',hostDigest.digest)
  }finally{await cleanup(p)}
 }
 for(const n of [10,12]){
  const p=await lobby(n)
  try{await ready(p);const count=p.relay.log.filter(x=>x.op==='start').length;const denied=await p.host.room('start');assert.match(denied.error,/at most 8 participating players/i);assert.equal(p.relay.log.filter(x=>x.op==='start').length,count);assert(!p.relay.scene.start);assert(!last(p.host,v=>v.init||v.units)&&!last(p.guest,v=>v.init||v.units));console.log('Pass: actual '+n+' participant Start explicitly refused without dropping seats or relay Start')}
  finally{await cleanup(p)}
 }
 // A target-room Ready must be bound to the displayed exact setup.
 const stale=await lobby(4)
 try{const prior=stale.setup,next=await setMap(stale,14);assert.notEqual(next,prior);const v=await stale.guest.room('ready',{ready:true});assert.equal(v.lobby.room.options.map,14);assert(!v.lobby.room.players[1].ready);assert.match(v.readyInvalidated,/Ready again/);console.log('Pass: stale Ready response never blesses changed target room setup')}
 finally{await cleanup(stale)}
 const inflight=await lobby(4)
 try{
  const gate=inflight.relay.defer('ready'),pending=inflight.guest.room('ready',{ready:true})
  try{await until(()=>gate.seen,'held authenticated Ready response');await setMap(inflight,14)}finally{gate.release()}
  await pending
  const observed=await inflight.guest.room('poll')
  assert.equal(observed.lobby.room.options.map,14);assert(!observed.lobby.room.players[1].ready);assert.match(observed.readyInvalidated,/Ready again/)
  console.log('Pass: in-flight Ready response and later edit require a new authenticated Ready')
 }finally{await cleanup(inflight)}
 const race=await lobby(4)
 try{await ready(race);const prior=race.setup;await setMap(race,14);await start(race);assert.equal(picks(race).find(x=>x.seat===1).readySetup,prior);await failClosed(race,'host-start before guest observes changed target room')}
 finally{await cleanup(race)}
 for(const mode of ['growth-bad-setup','growth-bad-ready','ready-missing']){
  const p=await lobby(4,300,500,0,mode)
  try{await ready(p);await start(p);await failClosed(p,mode)}finally{await cleanup(p)}
 }
 // Existing all-zero ordinary lower difficulty does not get target proof
 // or state even if the relay supplies unsupported extras.
 const auto=await lobby(4,0,500,0,'growth-extras',80,1)
 try{
  await ready(auto);await setMap(auto,14)
  const polled=await auto.guest.room('poll');assert(polled.lobby.room.players[1].ready);assert(!polled.readyInvalidated)
  await start(auto,5000);const [h,g]=await initPair(auto)
  for(const x of [h,g])assert(!Object.hasOwn(x,'aiGrowthTarget')&&!Object.hasOwn(x,'aiGrowthCeilings'))
  assert(picks(auto).every(v=>!Object.hasOwn(v,'readySetup')&&!Object.hasOwn(v,'readyCiv')))
  console.log('Pass: Automatic lower ordinary room retains legacy Ready/setup and no target metadata')
 }finally{await cleanup(auto)}
 console.log('Pass: actual immune opt-in title, relay/chat forgery, authenticated 2/4/8 starts, 10/12 refusal, stale Ready/Start, exact save/rejoin and Automatic control.')
}finally{await closeHarness()}
