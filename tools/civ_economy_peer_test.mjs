// Real same-build desktop bridges, using the installed custom-civ JSON when
// provided. No external relay. Independently check actual matched tax rates
// and deterministic stock/tick digests across 2/4/12-seat rooms.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {nations} from '../engine/sim.mjs'
import {income} from '../engine/rules.mjs'
import {mark} from '../engine/civs.mjs'
import {Client,makeRelay,options,until,closeHarness,cleanup} from './shared_rules_peer_test.mjs'
const byName=(s,fallback)=>{let i=nations.findIndex(n=>n[0]===s);return i<0?fallback:i}
try{
 for(const [n,map,a,b] of [[2,0,'United States','United Kingdom'],[4,6,'China','Japan'],[12,11,'Cordero Cartel','Poland']]){
  const civs=[byName(a,1),byName(b,3)],relay=makeRelay()
  await once(relay.server,'listening')
  const host=await new Client(relay,'Host',civs[0]).launch(160),guest=await new Client(relay,'Guest',civs[1]).launch(160)
  try{
   const seats=Array.from({length:n},(_,i)=>({civ:i<2?civs[i]:(i+18)%nations.length,color:i,team:0,bot:i>=2}))
   const made=await host.room('create',{...options(0,map),map,size:n===12?2:0,seats})
   assert(made.lobby&&!made.error,made.error)
   const joined=await guest.room('join',{code:made.lobby.room.code})
   assert(joined.lobby&&!joined.error,joined.error)
   assert((await guest.room('ready',{ready:true})).lobby)
   assert((await host.room('start')).starting);assert((await guest.room('poll')).starting)
   await until(()=>relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='pick').length>=2,'both opening picks')
   relay.advance(10000)
   const [hi,gi]=await Promise.all([host.find(v=>v.init,'host init'),guest.find(v=>v.init,'guest init')])
   assert.equal(hi.players.length,n);assert.deepEqual(hi.players,gi.players);assert.equal(hi.terrain,gi.terrain)
   for(const [seat,c] of [host,guest].entries()){
    assert.equal(hi.players[seat].civ,civs[seat])
    const v=await c.find(v=>v.units&&v.finances,'seat finances')
    assert.equal(v.finances.rate,income({civ:civs[seat],sites:{hq:1,home:1,camp:1,farm:1,field:1}}))
   }
   const [h,g]=await Promise.all([host.find(v=>v.digest&&v.at===160,'host digest'),guest.find(v=>v.digest&&v.at===160,'guest digest')])
   assert.equal(h.digest,g.digest)
   console.log('Pass: live two peer match',n,'seats',nations[civs[0]][0],nations[civs[1]][0],mark,h.digest)
  }finally{await cleanup({host,guest,relay})}
 }
}finally{await closeHarness()}
