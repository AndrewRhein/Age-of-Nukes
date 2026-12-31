// Real independent desktop bridges: host authority, authenticated Ready,
// no premature terrain, four opt-out combinations, actual 12-seat rejoin.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {opened,cleanup,Client,last,until,wait,closeHarness} from './shared_rules_peer_test.mjs'
const seats=n=>Array.from({length:n},(_,i)=>({civ:i%9,color:i,team:0,bot:i>1}))
try{
 for(const [mask,n,map] of [[0,2,8],[16,4,12],[32,4,14],[48,12,8]]){
  const p=await opened(mask,map,'',mask===48?500:80,null,{seats:seats(n)})
  try{
   if(mask){
    p.relay.advance(10000);await wait(200)
    assert(!last(p.host,v=>v.init||v.units)&&!last(p.guest,v=>v.init||v.units),'no world before immutable agreement')
   }
   p.relay.advance(mask?15200:5000)
   const [h,g]=await Promise.all([p.host.find(v=>v.init,'host init'),p.guest.find(v=>v.init,'guest init')])
   assert.equal(h.players.length,n);assert.equal(g.players.length,n);assert.equal(h.terrain,g.terrain)
   const report=mask?{version:1,...mask&16?{disableMagic:true}:{},...mask&32?{disableWildlife:true}:{}}:undefined
   assert.deepEqual(h.matchOptions,report);assert.deepEqual(g.matchOptions,report)
   if(mask)assert.deepEqual(h.sharedRules,{version:3,mask})
   const snapshots=await Promise.all([p.host.find(v=>v.units&&v.hero,'host snapshot'),p.guest.find(v=>v.units&&v.hero,'guest snapshot')])
   for(const v of snapshots){
    assert.equal(!!v.battleBook,!(mask&16))
    assert.equal(v.wild.length===0,!!(mask&32))
    assert.equal(v.hero.status,'field')
   }
   if(mask!==48){
    const [a,b]=await Promise.all([p.host.find(v=>v.digest&&v.at===80,'host digest'),p.guest.find(v=>v.digest&&v.at===80,'guest digest')])
    assert.equal(a.digest,b.digest)
   }else{
    p.relay.advance(23000)
    await until(()=>existsSync(join(p.guest.home,'match.json')),'actual 12-seat stable marker',60000)
    const home=p.guest.home,meta=JSON.parse(readFileSync(join(home,'match.json'),'utf8'))
    assert.equal(meta.sharedRules,48);assert.equal(meta.sharedRulesVersion,3);assert.equal(meta.build,'AoN2026123190')
    await p.guest.stop();p.guest=await new Client(p.relay,'Same',1,home).launch(500)
    p.guest.send({op:'rejoin',name:'Same'})
    const resumed=await p.guest.find(v=>v.init,'12-seat guest verified rejoin',0,60000)
    assert.equal(resumed.from,meta.tick);assert.deepEqual(resumed.matchOptions,report);assert.deepEqual(resumed.sharedRules,h.sharedRules)
    p.relay.advance(27000)
    const [a,b]=await Promise.all([p.host.find(v=>v.digest&&v.at===500,'host digest500',0,60000),p.guest.find(v=>v.digest&&v.at===500,'guest digest500',0,60000)])
    assert.equal(a.digest,b.digest)
    // A forged local save cannot change an authenticated disabled option.
    await p.guest.stop()
    const stale=JSON.parse(readFileSync(join(home,'match.json'),'utf8'));stale.sharedRules=16
    writeFileSync(join(home,'match.json'),JSON.stringify(stale))
    p.guest=await new Client(p.relay,'Same',1,home).launch(500);p.guest.send({op:'rejoin',name:'Same'})
    const replay=await p.guest.find(v=>v.init,'rebuild from exact room',0,60000)
    assert(!replay.from);assert.deepEqual(replay.matchOptions,report)
    assert.equal((await p.guest.find(v=>v.digest&&v.at===500,'replayed digest500',0,60000)).digest,a.digest)
   }
   console.log('Pass: actual peer option mask',mask,'seats',n,'map',map)
  }finally{await cleanup(p)}
 }
 const fault=await opened(48,14,'wrong-mask')
 try{
  fault.relay.advance(16000)
  const denied=await Promise.all([fault.host.find(v=>v.sharedRoomError,'host refusal'),fault.guest.find(v=>v.sharedRoomError,'guest refusal')])
  assert(denied.every(v=>/confirm|conflict/.test(v.error)))
  assert(!last(fault.host,v=>v.init||v.units)&&!last(fault.guest,v=>v.init||v.units))
 }finally{await cleanup(fault)}
 console.log('Pass: actual 2/4/12-seat host and guest, exact opt-outs and digest, 12-seat saved rejoin and forged save replay, invalid agreement stops both')
}finally{await closeHarness()}
