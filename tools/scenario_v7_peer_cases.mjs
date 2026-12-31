// V7 future named flow QA, actual independent clients through explicit loopback only.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {resolve,join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {deserialize,serialize} from 'node:v8'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
const timer=ticks=>({kind:'timer',ticks}),toggle=(trigger,enabled)=>({kind:'setTriggerEnabled',trigger,enabled}),message=(title,audience='all')=>({kind:'message',title,text:'Civilian scenario update',audience})
const tr=(id,when,effects,initiallyEnabled=true,maxFires=1,cooldownTicks=0)=>({id,name:id,initiallyEnabled,maxFires,cooldownTicks,when,effects})
const flow=()=>({format:'age-of-nukes-scenario-triggers',version:4,regions:[],objectives:[{id:'arrival',title:'Private arrival',audience:0}],triggers:[
 tr('boot',[{kind:'start'}],[toggle('pulse',true)]),
 tr('pulse',[timer(5)],[message('Private pulse',0),{kind:'complete',objective:'arrival'}],false,3,120),
 tr('follow',[{kind:'objectiveComplete',objective:'arrival'}],[message('Next tick')]),
 tr('off',[timer(130)],[toggle('pulse',false)]),
 tr('on',[timer(180)],[toggle('pulse',true)]),
 tr('exhausted',[timer(250)],[toggle('pulse',true)])
]})
const fixture=(counters=false)=>{
 const d=flow()
 if(counters){d.counters=[{id:'chapter',name:'Chapter progress',initial:0}];d.triggers[0].effects.push({kind:'addCounter',counter:'chapter',delta:1});d.triggers[1].effects.push({kind:'addCounter',counter:'chapter',delta:1});d.triggers[2].when.push({kind:'counterCompare',counter:'chapter',operator:'gte',value:2})}
 return {...scenarioV5RegionFixture(),version:7,surfaces:[[25,25,4,'snow']],triggers:d}
}
export async function registerV7Cases(h){
 const {runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no}=h
 const stable=c=>{try{const a=readCheckpoint(c),b=readCheckpoint(c),w=deserialize(Buffer.from(a.bytes));return a.meta.tick===b.meta.tick&&a.bytes.equals(b.bytes)&&w.tick===a.meta.tick?a:null}catch{return null}}
 const both=(p,min)=>{const a=stable(p.host),b=stable(p.guest);return a&&b&&a.meta.tick===b.meta.tick&&a.meta.tick>=min?[a,b]:null}
 for(const counters of [false,true])await runCase(counters?'v7-counter-rejoin':'v7-flow-rejoin',async()=>{
  const p=await pair({digestAt:650})
  try{
   const s=fixture(counters),expected=canonicalScenario(s),preview=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'actual V7 preview')
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   const changed=structuredClone(s);if(counters)changed.triggers.counters[0].initial=1;else changed.triggers.triggers[1].cooldownTicks=121
   await importFile(p.guest,changed);const joins=p.relay.count('join')
   no(await p.guest.room('join',{code}),/import|identical/i,'changed flow hash must fail closed');assert.equal(p.relay.count('join'),joins)
   await importFile(p.guest,expected.canonical);await joinFile(p,code)
   no(await p.guest.room('chat',{args:{msg:'!scenario-v7 '+'a'.repeat(64)}}),/invalid scenario chat/i,'reserved future marker')
   await ready(p);const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,7),scenarioAnnouncement(expected.hash,7)])
   p.relay.advance(r,10)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion,7);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.terrain,preview.preview);assert.equal(init.surfaceMask,preview.surfaceMask)}
   p.relay.advance(r,320);await Promise.all([tickFor(p.host,310),tickFor(p.guest,310)])
   const [x,y]=await waitFor(()=>both(p,100),'actual mid-cooldown paired V7 checkpoint',30000)
   const left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash);assert(isDeepStrictEqual(left,right),'actual saved V7 graphs diverged')
   assert.equal(right.scenarioTriggers.flow[1].count,1);assert.equal(right.scenarioTriggers.flow[1].nextTick,125);assert.equal(right.scenarioTriggers.flow[1].enabled,true)
   if(counters)assert.deepEqual(right.scenarioTriggers.counters,[2])
   const resumed=await restart(p.guest,r.code);assert.equal(resumed.init.from,y.meta.tick);assert.equal(resumed.init.scenarioHash,expected.hash)
   // Corrupt only private progress; the exact document remains authentic.
   // Reject invalid checkpoint and recover by deterministic full replay.
   const bad=await restart(p.guest,r.code,{mutate:c=>{
    const w=deserialize(Buffer.from(y.bytes));if(counters)w.scenarioTriggers.counters[0]=777;else w.scenarioTriggers.flow[1].count=8
    writeFileSync(join(c.home,'match.bin'),serialize(w));writeFileSync(join(c.home,'match.json'),JSON.stringify(y.meta))
   }})
   assert(!bad.init.from);assert.equal(bad.init.scenarioHash,expected.hash)
   // The serialized checkpoint retains the length of a deleted index.
   // Both counter and no-counter flow cases must reject a sparse save too.
   const sparse=await restart(p.guest,r.code,{mutate:c=>{
    const w=deserialize(Buffer.from(y.bytes)),row=counters?w.scenarioTriggers.counters:w.scenarioTriggers.flow,n=row.length
    assert(Object.hasOwn(row,0));delete row[0];assert.equal(row.length,n);assert(!Object.hasOwn(row,0))
    const bytes=serialize(w),decoded=deserialize(bytes),again=counters?decoded.scenarioTriggers.counters:decoded.scenarioTriggers.flow
    assert.equal(again.length,n);assert(!Object.hasOwn(again,0),'serialized sparse checkpoint was unexpectedly densified')
    writeFileSync(join(c.home,'match.bin'),bytes);writeFileSync(join(c.home,'match.json'),JSON.stringify(y.meta))
   }})
   assert(!sparse.init.from,'sparse checkpoint improperly resumed instead of replaying');assert.equal(sparse.init.scenarioHash,expected.hash)
   console.log('Actual isolated V7 rejected sparse '+(counters?'counter':'flow')+' checkpoint and replayed the same canonical file')
   p.relay.advance(r,670)
   const [host,guest]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.tick>=300&&v.scenarioObjectives,'actual V7 later reports')))
   assert.deepEqual(host.scenarioObjectives.messages.filter(m=>m.title==='Private pulse').map(m=>m.tick),[5,125,245])
   assert.equal(host.scenarioObjectives.objectives.find(o=>o.id==='arrival').completedAt,5)
   assert(!guest.scenarioObjectives.objectives.some(o=>o.id==='arrival'));assert(!JSON.stringify(guest.scenarioObjectives).includes('Private pulse'))
   for(const packet of [host.scenarioObjectives,guest.scenarioObjectives])for(const k of ['flow','fired','regionHolds','initiallyEnabled','cooldownTicks','document','counters'])assert(!Object.hasOwn(packet,k),'private trigger flow state leaked')
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'host V7 digest'),first(p.guest,v=>v.digest&&v.at===650,'rejoined V7 digest')]);assert.equal(da.digest,db.digest)
   const [postA,postB]=await waitFor(()=>both(p,400),'actual post-rejoin paired V7 saves',30000)
   const pa=deserialize(Buffer.from(postA.bytes)),pb=deserialize(Buffer.from(postB.bytes));assert(isDeepStrictEqual(pa,pb),'post-rejoin flow graphs diverged')
   assert.equal(pb.scenarioTriggers.flow[1].count,3);assert.equal(pb.scenarioTriggers.fired.filter(f=>f.id==='pulse').length,3)
   if(counters){assert.deepEqual(pb.scenarioTriggers.counters,[4]);assert.equal(pb.scenarioTriggers.fired.find(f=>f.id==='follow').tick,6)}
   console.log('Pass actual V7 loopback 2 seats: same hash, mid-cooldown checkpoint',y.meta.tick,'safe corrupted-state replay, 3 bounded pulses, private reports, shared digest',da.digest)
  }finally{await dispose(p)}
 })
 for(const counters of [false,true])for(const count of [4,12])await runCase((counters?'v7-counter-':'v7-flow-')+count+'-seats',async()=>{
  const p=await pair({digestAt:180,maxCap:12})
  try{
   const s=fixture(counters);s.template.size=count===12?'colossal':'medium';s.template.opening='minimal';s.sites=[];s.units=[]
   s.seats.forEach(seat=>seat.start=null)
   for(let i=2;i<count;i++)s.seats.push({...s.seats[0],color:i,team:i%2+1,bot:true,start:null})
   s.seats.forEach((seat,i)=>seat.color=i)
   const expected=canonicalScenario(s),preview=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'actual V7 multi-seat preview')
   await prepareMatch(p,expected.canonical);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,195)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.players.length,count);assert.equal(init.scenarioVersion,7);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.surfaceMask,preview.surfaceMask)}
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===180,'host digest'),first(p.guest,v=>v.digest&&v.at===180,'guest digest')]);assert.equal(da.digest,db.digest)
   const [host,guest]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.tick>=170&&v.scenarioObjectives,'actual multi-seat flow')))
   assert.deepEqual(host.scenarioObjectives.messages.filter(m=>m.title==='Private pulse').map(m=>m.tick),[5,125])
   assert(!JSON.stringify(guest.scenarioObjectives).includes('Private pulse'));if(counters){assert(!Object.hasOwn(host.scenarioObjectives,'counters'));assert(!Object.hasOwn(guest.scenarioObjectives,'counters'));assert(host.scenarioObjectives.messages.some(m=>m.title==='Next tick'))}
   console.log('Pass V7 exact flow and deterministic digest, 2 independent peers /',count,'authored seats')
  }finally{await dispose(p)}
 })
 for(const counters of [false,true])await runCase(counters?'v7-counter-old-client':'v7-flow-old-client',async()=>{
  const old=process.env.AON_SCENARIO_V6_BACKEND;assert(old,'Exact prior V6 backend')
  const p=await pair({guestBackend:resolve(old)})
  try{
   const s=fixture(counters),opened=await hostFile(p,s),code=opened.lobby.room.code
   no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'old bridge refuses V7 document')
   assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
   no(await p.guest.room('join',{code}),/version|scenario/i,'old client refuses future V7 room')
   assert.equal(p.relay.scene().members.length,1)
   console.log('Pass exact previous V6 peer rejects unsupported V7 file/room without joining')
  }finally{await dispose(p)}
 })
}
