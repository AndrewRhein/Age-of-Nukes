// Real same-build desktop bridges, using the installed custom-civ JSON when
// provided. No external relay. Independently check actual matched tax rates
// and deterministic stock/tick digests across 2/4/12-seat rooms.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {cpSync,mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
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
 // When supplied, compare real before/after installed pack directories.
 // Keep both sets untouched; create temporary partial/missing profiles.
 const older=process.argv[2],current=process.env.AGE_OF_NUKES_CIVS
 if(older&&current){
  const tmp=mkdtempSync(join(tmpdir(),'civ-economy-mismatch-')),partial=join(tmp,'partial'),missing=join(tmp,'missing')
  try{
   cpSync(current,partial,{recursive:true});cpSync(current,missing,{recursive:true})
   const changed=readdirSync(current).filter(f=>f.endsWith('.json')&&readdirSync(older).includes(f)&&['cordero-cartel.json','poland.json'].includes(f))
   assert(changed.length===2,'expected both independently tested changed civs')
   cpSync(join(older,changed[0]),join(partial,changed[0]))
   rmSync(join(missing,'romans.json'))
   for(const [label,folder] of [['old',older],['partial',partial],['missing Romans',missing],['no packs','']]){
    const relay=makeRelay();await once(relay.server,'listening')
    process.env.AGE_OF_NUKES_CIVS=current
    const host=await new Client(relay,'Host',0).launch()
    process.env.AGE_OF_NUKES_CIVS=folder
    const guest=await new Client(relay,'Guest',1).launch()
    try{
     const made=await host.room('create',{...options(0,0),size:0,seats:[{civ:0,color:0,bot:false},{civ:1,color:1,bot:false}]})
     assert(made.lobby&&!made.error,made.error)
     const joined=await guest.room('join',{code:made.lobby.room.code})
     assert.match(joined.error,/Different PC game version/)
     assert.equal(relay.joins,0,'mismatched pack sent a join')
     assert(!guest.messages.some(v=>v.init||v.units),'mismatched pack got world output')
     console.log('Pass: actual room rejects',label,'pack set before join or world')
    }finally{await cleanup({host,guest,relay})}
   }
  }finally{process.env.AGE_OF_NUKES_CIVS=current;rmSync(tmp,{recursive:true,force:true})}
 }
}finally{await closeHarness()}
