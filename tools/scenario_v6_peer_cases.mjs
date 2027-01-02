// Isolated fake-relay V6 appearance QA using the exact production room identity.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {resolve,join} from 'node:path'
import {existsSync,writeFileSync} from 'node:fs'
import {deserialize,serialize} from 'node:v8'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
import {roomToken} from '../engine/lobby.mjs'
import {mark as civMark} from '../engine/civs.mjs'
const fixture=()=>({...scenarioV5RegionFixture(),version:6,surfaces:[[25,25,4,'grass'],[25,26,4,'dead_grass'],[25,27,4,'desert'],[25,28,4,'snow']]})
export async function registerV6Cases(h){
 const {runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no}=h
 // Read the two real checkpoint files only when the concurrent writer
 // has settled. A transient partial JSON read is not a game result.
 const stableCheckpoint=c=>{
  try{
   const a=readCheckpoint(c),b=readCheckpoint(c),world=deserialize(Buffer.from(a.bytes))
   return a.meta.tick===b.meta.tick&&a.bytes.equals(b.bytes)&&world.tick===a.meta.tick?a:null
  }catch{return null}
 }
 const bothAt=(p,min)=>{
  const a=stableCheckpoint(p.host),b=stableCheckpoint(p.guest)
  return a&&b&&a.meta.tick===b.meta.tick&&a.meta.tick>=min?[a,b]:null
 }
 await runCase('v6-surface-rejoin',async()=>{
  const p=await pair({digestAt:650})
  try{
   const s=fixture(),expected=canonicalScenario(s)
   const preview=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'actual V6 preview')
   assert.deepEqual(preview.authoredRegions,s.triggers.regions)
   const changed=structuredClone(s);changed.surfaces[0][3]='snow'
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   assert(p.relay.scene().title.startsWith(roomToken('AoN2027010266',civMark)+' '),'actual production V6 room token')
   await importFile(p.guest,changed)
   const joins=p.relay.count('join')
   no(await p.guest.room('join',{code}),/import|identical/i,'changed surface hash must fail closed')
   assert.equal(p.relay.count('join'),joins)
   await importFile(p.guest,expected.canonical);await joinFile(p,code)
   no(await p.guest.room('chat',{args:{msg:'!scenario-v6 '+'a'.repeat(64)}}),/invalid scenario chat/i,'V6 reserved declaration cannot be sent as ordinary chat')
   await ready(p)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,6),scenarioAnnouncement(expected.hash,6)])
   p.relay.advance(r,10)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion,6);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.terrain,preview.preview);assert.equal(init.surfaceMask,preview.surfaceMask)}
   const opening=await first(p.host,v=>v.tick===0&&v.units?.length,'actual V6 civilian opening')
   const worker=opening.units.find(u=>u[1]==='worker'&&u[2]===0);assert(worker)
   // One actual ordinary civilian move, carried through the real bridge
   // timeline. No combat, strategic systems, targeting or weapon behavior.
   p.relay.inject(r,0,{kind:'go',what:'line',ids:[worker[0]],target:0,x:6000,y:4700},r.start+1000)
   // The bridge writes a stable tick-100 checkpoint at actual tick 300.
   p.relay.advance(r,320);await Promise.all([tickFor(p.host,310),tickFor(p.guest,310)])
   const [x,y]=await waitFor(()=>bothAt(p,100),'actual V6 stable paired mid-hold saves',30000)
   const left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash);assert.equal(x.meta.tick,y.meta.tick)
   assert(isDeepStrictEqual(left,right),'actual V6 saved World graphs diverged')
   const partial=right.scenarioTriggers.regionHolds[0][0]
   assert(partial>0&&partial<180,'checkpoint must be within actual civilian dwell')
   assert.equal(right.scenarioTriggers.regionHolds[1][1],0)
   const rejoined=await restart(p.guest,r.code);assert.equal(rejoined.init.from,y.meta.tick);assert.equal(rejoined.init.scenarioHash,expected.hash);assert.equal(rejoined.init.surfaceMask,preview.surfaceMask)
   // Invalid regional progress cannot be accepted from a corrupt private
   // checkpoint. Existing scenario identity remains intact; full replay
   // reconstructs the actual valid hold.
   const invalid=await restart(p.guest,r.code,{mutate:c=>{
    const world=deserialize(Buffer.from(y.bytes));world.scenarioTriggers.regionHolds[0][0]=999
    writeFileSync(join(c.home,'match.bin'),serialize(world));writeFileSync(join(c.home,'match.json'),JSON.stringify(y.meta))
   }})
   assert(!invalid.init.from);assert.equal(invalid.init.scenarioHash,expected.hash);assert.equal(invalid.init.surfaceMask,preview.surfaceMask)
   p.relay.advance(r,670)
   const [host,guest]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.scenarioObjectives?.objectives.some(o=>o.id==='dwell'&&o.completedAt!==null),'actual regional phase report')))
   const arrived=host.scenarioObjectives.objectives.find(o=>o.id==='arrival').completedAt,finished=host.scenarioObjectives.objectives.find(o=>o.id==='dwell').completedAt
   assert(arrived>y.meta.tick);assert.equal(finished,arrived+5)
   assert.equal(guest.scenarioObjectives.objectives.find(o=>o.id==='dwell').completedAt,finished)
   assert(!guest.scenarioObjectives.objectives.some(o=>o.id==='arrival'));assert(!JSON.stringify(guest.scenarioObjectives).includes('Private arrival'))
   for(const packet of [host.scenarioObjectives,guest.scenarioObjectives])for(const key of ['regionHolds','regions','counts','holdTicks'])assert(!Object.hasOwn(packet,key),'hidden region progress leaked')
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'V6 host digest'),first(p.guest,v=>v.digest&&v.at===650,'V6 rejoined digest')]);assert.equal(da.digest,db.digest)
   const [postA,postB]=await waitFor(()=>bothAt(p,400),'actual V6 stable paired post-rejoin saved Worlds',30000)
   assert.equal(postA.meta.tick,postB.meta.tick)
   const postLeft=deserialize(Buffer.from(postA.bytes)),postRight=deserialize(Buffer.from(postB.bytes))
   assert(isDeepStrictEqual(postLeft,postRight),'post-rejoin saved World graphs diverged')
   assert.equal(postRight.scenarioTriggers.regionHolds[0][0],180);assert.equal(postRight.scenarioTriggers.regionHolds[1][1],5)
   console.log('  V6 actual saved tick',x.meta.tick,'partial dwell',partial,'completion',arrived,'phase',finished,'post-save tick',postA.meta.tick,'matching peer digest650',da.digest)
  }finally{await dispose(p)}
 })

 for(const count of [4,12])await runCase('v6-surface-'+count+'-seats',async()=>{
  const p=await pair({digestAt:80,maxCap:12})
  try{
   const s=fixture();s.template.size=count===12?'colossal':'medium';s.template.opening='minimal';s.sites=[];s.units=[];s.triggers=null
   s.seats.forEach(seat=>seat.start=null)
   for(let i=2;i<count;i++)s.seats.push({...s.seats[0],color:i+8<12?i+8:i-2,team:i%2+1,bot:true,start:null})
   s.seats.forEach((seat,i)=>seat.color=i)
   const expected=canonicalScenario(s),preview=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'actual V6 multi-seat preview')
   await prepareMatch(p,expected.canonical)
   assert(p.relay.scene().title.startsWith(roomToken('AoN2027010266',civMark)+' '),'actual production V6 room token')
   const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,100)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.players.length,count);assert.equal(init.scenarioVersion,6);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.surfaceMask,preview.surfaceMask);assert.equal(init.terrain,preview.preview)}
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'host digest'),first(p.guest,v=>v.digest&&v.at===80,'guest digest')]);assert.equal(da.digest,db.digest)
   console.log('V6 exact appearance and deterministic digest: two independent peers,',count,'total authored seats')
  }finally{await dispose(p)}
 })
 for(const map of ['heartland','team-islands'])await runCase('v6-teams-'+map,async()=>{
  const p=await pair({digestAt:80,maxCap:12})
  try{
   const s=fixture();s.template.map=map;s.template.size='colossal';s.template.kind='generated';s.template.opening='minimal';s.sites=[];s.units=[];s.triggers=null;s.surfaces=[]
   s.seats.forEach(seat=>seat.start=null)
   for(let i=2;i<12;i++)s.seats.push({...s.seats[0],bot:true,start:null})
   s.seats.forEach((seat,i)=>{seat.color=i;seat.team=[1,1,0,0,3,3,6,5,6,4,2,0][i]})
   const parsed=canonicalScenario(s);await prepareMatch(p,parsed.canonical)
   const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,100)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){
    assert.equal(init.scenarioHash,parsed.hash);assert.deepEqual(init.players.map(x=>x.team),s.seats.map(x=>x.team));assert.equal(init.allies.length,12)
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
     const ti=map==='team-islands'?i%2+1:s.seats[i].team,tj=map==='team-islands'?j%2+1:s.seats[j].team
     assert.equal(init.allies[i]===init.allies[j],i===j||ti>0&&ti===tj,'actual effective team relation '+i+':'+j)
    }
   }
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'host team digest'),first(p.guest,v=>v.digest&&v.at===80,'guest team digest')]);assert.equal(da.digest,db.digest)
   console.log('Actual fixed teams across two independent peers:',map,'12 total seats; saved stored assignments, effective alliances and peer digest80',da.digest)
  }finally{await dispose(p)}
 })
 await runCase('v6-surface-old-client',async()=>{
  const old=process.env.AON_SCENARIO_V5_BACKEND;assert(old,'Exact prior V5 backend')
  const p=await pair({guestBackend:resolve(old)})
  try{
   const s=fixture(),opened=await hostFile(p,s),code=opened.lobby.room.code
   assert(p.relay.scene().title.startsWith(roomToken('AoN2027010266',civMark)+' '),'actual production V6 room token')
   const joins=p.relay.count('join')
   no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'old bridge refuses V6')
   assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
   no(await p.guest.room('join',{code}),/version|scenario/i,'old bridge refuses V6 room')
   assert.equal(p.relay.count('join'),joins);assert.equal(p.relay.scene().members.length,1)
   assert(!p.guest.messages.some(v=>v.init||v.units),'old bridge must not receive a World')
   console.log('Pass: exact previous bridge rejects production V6 import/list/join before relay membership or World')
  }finally{await dispose(p)}
 })
}
