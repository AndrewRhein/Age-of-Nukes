// Actual independent authenticated ordinary bridge peers, loopback relay.
// Bind Ready to the canonical setup and own opening choice; no new gameplay.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {makeRelay,options,Client,opened,cleanup,last,until,wait,closeHarness} from './shared_rules_peer_test.mjs'
async function lobby(mask=7,map=0,digest=0){
 const relay=makeRelay();await once(relay.server,'listening')
 const host=await new Client(relay,'Host',0).launch(digest),guest=await new Client(relay,'Guest',1).launch(digest)
 const made=await host.room('create',options(mask,map));assert(made.lobby&&!made.error,made.error)
 const code=made.lobby.room.code;assert((await guest.room('join',{code})).lobby)
 return {relay,host,guest,code,setup:made.lobby.room.setup,opts:made.lobby.room.options}
}
const readyRequests=p=>p.relay.log.filter(b=>b.op==='ready'&&b.name==='Guest')
async function changeMap(p,map){const base=(await p.host.room('poll')).lobby.room.options;const result=await p.host.room('set',{base,options:{...base,map}});assert.equal(result.lobby.room.options.map,map);return result.lobby.room.setup}
async function start(p,ms=16000){
 assert((await p.host.room('start')).starting)
 assert((await p.guest.room('poll')).starting)
 await until(()=>p.relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='pick').length>=2,'actual opening picks')
 p.relay.advance(ms)
}
const proofRecords=p=>p.relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='pick').map(o=>({seat:o.seat,...JSON.parse(o.data)}))
async function choose(client,code,seat,id){const from=client.messages.length;client.send({op:'shared_hero_choice',roomCode:code,seat,heroModel:id});return client.find(v=>v.sharedHeroDraft,'own draft',from)}
async function failClosed(p,label){
 const [h,g]=await Promise.all([p.host.find(v=>v.sharedRoomError,'host refused '+label),p.guest.find(v=>v.sharedRoomError,'guest refused '+label)])
 assert.match(h.error,/Ready again|conflicting/);assert.match(g.error,/Ready again|conflicting/)
 assert(!last(p.host,v=>v.init||v.units||v.digest)&&!last(p.guest,v=>v.init||v.units||v.digest),label+' allowed a world')
 console.log('Pass: '+label+' refused before any world output on either peer')
}
try{
 // Actual map edit after guest Ready: guest poll auto-clears relay Ready;
 // host observes false, explicit new Ready sends a fresh canonical proof.
 const p=await lobby(15,0,500)
 try{
  assert((await choose(p.host,p.code,0,189)).ok);assert((await choose(p.guest,p.code,1,190)).ok)
  const first=await p.guest.room('ready',{ready:true});assert(first.lobby.room.players[1].ready)
  const prior=first.lobby.room.setup,next=await changeMap(p,14);assert.notEqual(next,prior)
  const observed=await p.guest.room('poll');assert.equal(observed.lobby.room.options.map,14);assert(!observed.lobby.room.players[1].ready);assert.match(observed.readyInvalidated,/Ready again/)
  assert.deepEqual(readyRequests(p).map(b=>b.ready),[true,false]);assert(!(await p.host.room('poll')).lobby.room.players[1].ready)
  assert.match((await p.host.room('start')).error,/ready/i)
  // Ordinary chat while Ready does not invalidate the exact setup.
  const confirmed=await p.guest.room('ready',{ready:true});assert(confirmed.lobby.room.players[1].ready);assert.equal(confirmed.lobby.room.setup,next)
  const chatted=await p.guest.room('chat',{msg:'hello room'});assert(chatted.lobby.room.players[1].ready);assert.equal(readyRequests(p).length,3)
  await start(p)
  const [h,g]=await Promise.all([p.host.find(v=>v.init,'host init after renewed Ready'),p.guest.find(v=>v.init,'guest init after renewed Ready')]);assert.equal(h.map,14);assert.equal(g.map,14)
  assert.deepEqual(h.players.map(v=>v.heroModel),g.players.map(v=>v.heroModel));assert.equal(h.heroOpeningOutcome.assigned,189);assert.equal(g.heroOpeningOutcome.assigned,190)
  const proofs=proofRecords(p);assert.equal(proofs.length,2)
  assert(proofs.every(x=>x.readySetup===next&&x.readyCiv===Number(x.what)&&x.readyHero===x.heroModel))
  assert(!h.readySetup&&!g.readySetup&&!h.readyHero&&!g.readyHero,'No internal proof exposed to native packet')
  p.relay.advance(23000);await until(()=>existsSync(join(p.guest.home,'match.json')),'shared match saved')
  const home=p.guest.home;await p.guest.stop();p.guest=await new Client(p.relay,'Guest',1,home).launch(500);p.guest.send({op:'rejoin',name:'Guest'})
  const resumed=await p.guest.find(v=>v.init,'historical authenticated Ready proof replay',0,35000);assert(resumed.from>0);assert.equal(resumed.map,14);assert.deepEqual(resumed.heroOpeningOutcome,g.heroOpeningOutcome)
  p.relay.advance(27000);const [dh,dg]=await Promise.all([p.host.find(v=>v.digest&&v.at===500,'host digest'),p.guest.find(v=>v.digest&&v.at===500,'guest digest')]);assert.equal(dh.digest,dg.digest)
  console.log('Pass: actual observed map change auto-unready via authenticated relay, explicit new Ready, ordinary chat stability, exact opening civ/hero proof, save/rejoin and tick500 parity',dh.digest)
 }finally{await cleanup(p)}
 // Host changes before guest submits Ready, using guest's stale displayed
 // setup. Ready response already contains a different canonical room.
 const stale=await lobby(7,0)
 try{
  await changeMap(stale,14)
  const result=await stale.guest.room('ready',{ready:true});assert.equal(result.lobby.room.options.map,14);assert(!result.lobby.room.players[1].ready);assert.match(result.readyInvalidated,/Ready again/)
  assert.deepEqual(readyRequests(stale).map(b=>b.ready),[true,false]);console.log('Pass: Ready response for changed setup never silently blesses the new map')
 }finally{await cleanup(stale)}
 // Host starts before guest can poll the edit. Relay Ready is still true,
 // but authenticated opening proof is the old exact setup and no match runs.
 const race=await lobby(7,0)
 try{
  assert((await race.guest.room('ready',{ready:true})).lobby.room.players[1].ready)
  const prior=race.setup,next=await changeMap(race,14);assert.notEqual(prior,next)
  assert((await race.host.room('poll')).lobby.room.players[1].ready)
  await start(race);assert.equal(proofRecords(race).find(x=>x.seat===1).readySetup,prior)
  await failClosed(race,'host-start-before-guest-poll stale canonical Ready')
 }finally{await cleanup(race)}
 // Own nation choice is independent from the room's public options code.
 // Changing it in a ready guest's ordinary announcement clears Ready.
 const own=await lobby(8,14)
 try{
  assert((await choose(own.guest,own.code,1,189)).ok)
  assert((await own.guest.room('ready',{ready:true})).lobby.room.players[1].ready)
  own.guest.civ=2
  const changed=await own.guest.room('chat',{msg:'picks another nation'});assert.equal(changed.lobby.room.setup,own.setup);assert(!changed.lobby.room.players[1].ready);assert.match(changed.readyInvalidated,/Ready again/)
  assert.deepEqual(readyRequests(own).map(b=>b.ready),[true,false])
  // A reconnect before match creation must not preserve an unbound relay
  // Ready flag; a local restart has no earlier in-memory acknowledgement.
  assert((await own.guest.room('ready',{ready:true})).lobby.room.players[1].ready)
  const home=own.guest.home;await own.guest.stop();own.guest=await new Client(own.relay,'Guest',2,home).launch()
  const returned=await own.guest.room('join',{code:own.code});assert(!returned.lobby.room.players[1].ready);assert.match(returned.readyInvalidated,/Ready again/)
  assert.deepEqual(readyRequests(own).map(b=>b.ready),[true,false,true,false]);console.log('Pass: own nation change and pre-start rejoin auto-unready; no stale local commitment')
 }finally{await cleanup(own)}
 for(const fault of ['ready-missing','ready-forged','ready-civ','ready-hero','ready-conflict']){
  const p=await opened(8,0,fault,0,[189,190]);try{p.relay.advance(16000);await failClosed(p,fault)}finally{await cleanup(p)}
 }
 const duplicate=await opened(8,14,'ready-duplicate',80,[189,190])
 try{
  duplicate.relay.advance(16000)
  const [h,g]=await Promise.all([duplicate.host.find(v=>v.init,'host duplicate proof accepted'),duplicate.guest.find(v=>v.init,'guest duplicate proof accepted')]);assert.equal(h.map,14);assert.equal(g.map,14)
  assert.equal(proofRecords(duplicate).filter(v=>v.seat===1).length,2)
  const [dh,dg]=await Promise.all([duplicate.host.find(v=>v.digest&&v.at===80,'host digest'),duplicate.guest.find(v=>v.digest&&v.at===80,'guest digest')]);assert.equal(dh.digest,dg.digest);console.log('Pass: repeated identical authenticated Ready proof is idempotent, conflicting duplicate refused')
 }finally{await cleanup(duplicate)}
 // Legacy all-zero shared marker absent: existing Ready behavior retained,
 // no proof fields or automatic unready on ordinary setting change.
 const legacy=await lobby(0,0)
 try{
  assert((await legacy.guest.room('ready',{ready:true})).lobby.room.players[1].ready);await changeMap(legacy,14)
  const observed=await legacy.guest.room('poll');assert(observed.lobby.room.players[1].ready);assert(!observed.readyInvalidated);assert.deepEqual(readyRequests(legacy).map(b=>b.ready),[true])
  await start(legacy,5000);const [h,g]=await Promise.all([legacy.host.find(v=>v.init,'legacy host'),legacy.guest.find(v=>v.init,'legacy guest')]);assert.equal(h.map,14);assert.equal(g.map,14);assert(!h.sharedRules&&!g.sharedRules);assert(proofRecords(legacy).every(v=>!Object.hasOwn(v,'readySetup')&&!Object.hasOwn(v,'readyCiv')&&!Object.hasOwn(v,'readyHero')))
  console.log('Pass: ordinary all-zero legacy Ready and opening packet unchanged')
 }finally{await cleanup(legacy)}
 console.log('Pass: actual shared Ready binding, authenticated automatic re-ready, no-poll host-start race, explicit own choices, duplicate and historical save/rejoin, strict legacy scope')
}finally{await closeHarness()}
