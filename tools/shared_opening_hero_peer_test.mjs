// Actual separately authenticated ordinary bridges and loopback relay.
// Hero opening identity only; no gameplay orders, powers or replacement.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {dealHeroes} from '../engine/heroes.mjs'
import {rng} from '../engine/sim.mjs'
import {opened,cleanup,Client,last,until,wait,closeHarness} from './shared_rules_peer_test.mjs'
const seeded=Array.from({length:4},()=>({}));dealHeroes(seeded,301,rng,{code:'ROOM',mode:0,sharedRulesVersion:2,sharedRules:8})
const original=seeded.map(p=>p.heroModel),chosen=original[1],expected=[original[1],original[0],...original.slice(2)]
const identity=p=>p.players.map(v=>v.heroModel)
const privateVector=p=>Object.hasOwn(p,'openingHeroChoices')||Object.hasOwn(p,'heroRequests')||Object.hasOwn(p,'heroModelRequests')
try{
 const p=await opened(8,14,'',500,[chosen,chosen])
 try{
  p.relay.advance(10000);await wait(400)
  assert(!last(p.host,v=>v.init||v.units||v.digest)&&!last(p.guest,v=>v.init||v.units||v.digest),'No opening output before complete authenticated confirmation')
  p.relay.advance(15100)
  const [h,g]=await Promise.all([p.host.find(v=>v.init,'host confirmed hero'),p.guest.find(v=>v.init,'guest confirmed hero')])
  assert.deepEqual(h.sharedRules,{version:2,mask:8});assert.deepEqual(g.sharedRules,h.sharedRules)
  assert.deepEqual(identity(h),expected);assert.deepEqual(identity(g),expected)
  assert.deepEqual(h.heroOpeningOutcome,{requested:chosen,assigned:expected[0],reason:'chosen'})
  assert.deepEqual(g.heroOpeningOutcome,{requested:chosen,assigned:expected[1],reason:'duplicate'})
  for(const c of [p.host,p.guest]){
   assert(!c.messages.some(privateVector),'Private opening vector never exposed in native packets')
   assert(!c.messages.some(v=>v.lobby?.room&&privateVector(v.lobby.room)))
   assert(!c.messages.some(v=>v.heroChoice===true||v.heroChoiceModel!==undefined),'No multiplayer replacement marker')
  }
  p.relay.advance(23000)
  await until(()=>existsSync(join(p.guest.home,'match.json')),'stable ordinary hero save')
  const home=p.guest.home,meta=JSON.parse(readFileSync(join(home,'match.json'),'utf8')),session=JSON.parse(readFileSync(join(home,'session.json'),'utf8'))
  assert.deepEqual(meta.openingHeroChoices,[chosen,chosen,-1,-1]);assert.deepEqual(session.openingHeroChoices,meta.openingHeroChoices)
  await p.guest.stop();p.guest=await new Client(p.relay,'Same',1,home).launch(500);p.guest.send({op:'rejoin',name:'Same'})
  const resumed=await p.guest.find(v=>v.init,'exact shared opening saved rejoin',0,35000)
  assert.equal(resumed.from,meta.tick);assert.deepEqual(resumed.heroOpeningOutcome,g.heroOpeningOutcome);assert.deepEqual(identity(resumed),expected)
  p.relay.advance(27000)
  const [dh,dg]=await Promise.all([p.host.find(v=>v.digest&&v.at===500,'host digest'),p.guest.find(v=>v.digest&&v.at===500,'guest digest')]);assert.equal(dh.digest,dg.digest)
  await p.guest.stop();const stale=JSON.parse(readFileSync(join(home,'match.json'),'utf8'));stale.openingHeroChoices=[chosen,-1,-1,-1];writeFileSync(join(home,'match.json'),JSON.stringify(stale))
  p.guest=await new Client(p.relay,'Same',1,home).launch(500);p.guest.send({op:'rejoin',name:'Same'})
  const rebuilt=await p.guest.find(v=>v.init,'stale opening vector replay',0,35000);assert(!rebuilt.from);assert.deepEqual(identity(rebuilt),expected);assert.equal((await p.guest.find(v=>v.digest&&v.at===500,'replayed opening digest')).digest,dh.digest)
  await p.guest.stop();const wrongSession=JSON.parse(readFileSync(join(home,'session.json'),'utf8'));wrongSession.openingHeroChoices=[chosen,-1,-1,-1];writeFileSync(join(home,'session.json'),JSON.stringify(wrongSession))
  p.guest=await new Client(p.relay,'Same',1,home).launch();p.guest.send({op:'rejoin',name:'Same'})
  assert.match((await p.guest.find(v=>v.sharedRoomError,'historical vector mismatch refused')).error,/opening hero identities/);assert(!last(p.guest,v=>v.init||v.units))
  console.log('Pass: actual host/guest authenticated same-ID commitment, private own chosen/fallback, duplicate deterministic assignment, saved opening vector rejoin, stale cache exact replay, stale session rejected, tick500 parity',dh.digest)
 }finally{await cleanup(p)}
 for(const fault of ['hero-missing','hero-wrong','hero-forged','hero-conflict','hero-late']){
  const p=await opened(8,14,fault,0,[chosen,chosen])
  try{
   p.relay.advance(16500)
   const [h,g]=await Promise.all([p.host.find(v=>v.sharedRoomError,'host refused'),p.guest.find(v=>v.sharedRoomError,'guest refused')])
   assert.match(h.error,/identity|identities|confirm|conflicting|Ready again/);assert.match(g.error,/identity|identities|confirm|conflicting|Ready again/)
   assert(!last(p.host,v=>v.init||v.units||v.digest)&&!last(p.guest,v=>v.init||v.units||v.digest),fault+' allowed world output')
   console.log('Pass: rejected',fault,'without world output')
  }finally{await cleanup(p)}
 }
 const p2=await opened(8,14,'',80)
 try{
  p2.relay.advance(16000)
  const [h,g]=await Promise.all([p2.host.find(v=>v.init,'host random'),p2.guest.find(v=>v.init,'guest random')]);assert.deepEqual(identity(h),original);assert.deepEqual(identity(g),original)
  assert.deepEqual(h.heroOpeningOutcome,{requested:-1,assigned:original[0],reason:'random'});assert.deepEqual(g.heroOpeningOutcome,{requested:-1,assigned:original[1],reason:'random'})
  const [dh,dg]=await Promise.all([p2.host.find(v=>v.digest&&v.at===80,'host random digest'),p2.guest.find(v=>v.digest&&v.at===80,'guest random digest')]);assert.equal(dh.digest,dg.digest)
  console.log('Pass: actual two-peer default Random exact seeded deal, no preference required')
 }finally{await cleanup(p2)}
 console.log('Pass: actual shared opening identities, authentication, duplicate resolution, failure closed, replay/save privacy and exact Random parity')
}finally{await closeHarness()}
