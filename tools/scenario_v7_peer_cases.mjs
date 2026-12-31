// V7 future named flow QA, actual independent clients through explicit loopback only.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {resolve,join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {deserialize,serialize} from 'node:v8'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
import {roomToken} from '../engine/lobby.mjs'
import {mark as civMark} from '../engine/civs.mjs'
const production=p=>assert(p.relay.scene().title.startsWith(roomToken('AoN2027010138',civMark)+' '),'actual production V7 room token')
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
   production(p)
   const changed=structuredClone(s);if(counters)changed.triggers.counters[0].initial=1;else changed.triggers.triggers[1].cooldownTicks=121
   await importFile(p.guest,changed);const joins=p.relay.count('join')
   no(await p.guest.room('join',{code}),/import|identical/i,'changed flow hash must fail closed');assert.equal(p.relay.count('join'),joins)
   await importFile(p.guest,expected.canonical);await joinFile(p,code)
   no(await p.guest.room('chat',{args:{msg:'!scenario-v7 '+'a'.repeat(64)}}),/invalid scenario chat/i,'reserved future marker')
   await ready(p);const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,7),scenarioAnnouncement(expected.hash,7)])
   p.relay.advance(r,10)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion,7);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.terrain,preview.preview);assert.equal(init.surfaceMask,preview.surfaceMask);assert(!Object.hasOwn(init,'scenarioCueResume'))}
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
   await prepareMatch(p,expected.canonical);production(p);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,195)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.players.length,count);assert.equal(init.scenarioVersion,7);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.surfaceMask,preview.surfaceMask);assert(!Object.hasOwn(init,'scenarioCueResume'))}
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
   production(p)
   no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'old bridge refuses V7 document')
   assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
   no(await p.guest.room('join',{code}),/version|scenario/i,'old client refuses future V7 room')
   assert.equal(p.relay.scene().members.length,1)
   console.log('Pass exact previous V6 peer rejects unsupported V7 file/room without joining')
  }finally{await dispose(p)}
 })
 const cue=(title,audience,region)=>({kind:'showCue',audience,title,text:'Civilian tutorial',durationTicks:50,region})
 const cueFixture=()=>{const s=fixture();s.rules.reveal=0;s.triggers.regions=[{id:'home',name:'Home region',x:40,y:40,width:1,height:1}];s.triggers.triggers[0].effects.push(cue('Public tutorial','all','home'),cue('Private tutorial',0,'home'));s.triggers.triggers[1].effects.push(cue('Private reminder',0,null));return s}
 await runCase('v7-cue-rejoin',async()=>{
  const p=await pair({digestAt:650})
  try{
   const s=cueFixture(),expected=canonicalScenario(s),opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   production(p)
   const changed=structuredClone(s);changed.triggers.triggers[0].effects[1].durationTicks=51
   await importFile(p.guest,changed);const joins=p.relay.count('join')
   no(await p.guest.room('join',{code}),/import|identical/i,'changed cue hash must fail closed');assert.equal(p.relay.count('join'),joins)
   await importFile(p.guest,expected.canonical);await joinFile(p,code);await ready(p);const r=await launchMatch(p);await awaitConfirmations(r)
   p.relay.advance(r,20)
   const initial=await Promise.all([initFor(p.host),initFor(p.guest)]);for(const init of initial)assert.equal(init.scenarioCueResume,false)
   const [a,b]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.tick>=5&&v.scenarioObjectives?.cues,'actual V7 cue reports')))
   const publicA=a.scenarioObjectives.cues.find(e=>e.title==='Public tutorial'),publicB=b.scenarioObjectives.cues.find(e=>e.title==='Public tutorial')
   assert(publicA&&publicB);assert.equal(publicA.id,publicB.id);assert.deepEqual(publicA.target,[40.5,40.5]);assert.equal(publicB.target,null)
   assert(a.scenarioObjectives.cues.some(e=>e.title==='Private tutorial'));assert(!JSON.stringify(b.scenarioObjectives).includes('Private tutorial'))
   assert(!JSON.stringify(b.scenarioObjectives).includes('Private reminder'))
   const actualFog=(client,packet)=>{const i=client.messages.indexOf(packet),f=client.messages.slice(0,i+1).findLast(v=>typeof v.fog==='string'&&v.fog.length);assert(f,'ordered retained fog frame');const bytes=Buffer.from(f.fog,'base64');assert.equal(bytes.length,184*184);return bytes}
   assert.equal(actualFog(p.host,a)[40+40*184],255);assert.notEqual(actualFog(p.guest,b)[40+40*184],255)
   p.relay.advance(r,320);await Promise.all([tickFor(p.host,310),tickFor(p.guest,310)])
   const [x,y]=await waitFor(()=>both(p,100),'actual cue checkpoint',30000),left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   assert(isDeepStrictEqual(left,right));assert(!Object.hasOwn(right.scenarioTriggers,'cues'))
   const resumed=await restart(p.guest,r.code);assert.equal(resumed.init.from,y.meta.tick);assert.equal(resumed.init.scenarioHash,expected.hash);assert.equal(resumed.init.scenarioCueResume,true)
   const full=await restart(p.guest,r.code,{mutate:c=>{const w=deserialize(Buffer.from(y.bytes));w.scenarioTriggers.flow[0].count=9;writeFileSync(join(c.home,'match.bin'),serialize(w));writeFileSync(join(c.home,'match.json'),JSON.stringify(y.meta))}})
   assert(!full.init.from);assert.equal(full.init.scenarioCueResume,true);assert.equal(full.init.scenarioHash,expected.hash)
   p.relay.advance(r,670)
   const [h,g]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.tick>=300&&v.scenarioObjectives?.cues,'actual later cue report')))
   assert.equal(h.scenarioObjectives.cues.find(e=>e.title==='Public tutorial').id,publicA.id)
   assert.equal(g.scenarioObjectives.cues.find(e=>e.title==='Public tutorial').id,publicB.id)
   assert.equal(g.scenarioObjectives.cues.find(e=>e.title==='Public tutorial').target,null)
   assert.deepEqual(h.scenarioObjectives.cues.filter(e=>e.title==='Private reminder').map(e=>e.tick),[5,125,245])
   assert(!JSON.stringify(g.scenarioObjectives).includes('Private reminder'))
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'host cue digest'),first(p.guest,v=>v.digest&&v.at===650,'rejoined cue digest')]);assert.equal(da.digest,db.digest)
   console.log('Pass actual V7 cue 2 seats: current fog visibility exact, private audience, stable occurrence IDs after saved rejoin, no new saved log, shared digest',da.digest)
  }finally{await dispose(p)}
 })
 for(const count of [4,12])await runCase('v7-cue-'+count+'-seats',async()=>{
  const p=await pair({digestAt:180,maxCap:12})
  try{
   const s=cueFixture();s.template.size=count===12?'colossal':'medium';s.template.opening='minimal';s.sites=[];s.units=[];s.seats.forEach(seat=>seat.start=null)
   for(let i=2;i<count;i++)s.seats.push({...s.seats[0],color:i,team:i%2+1,bot:true,start:null})
   s.seats.forEach((seat,i)=>seat.color=i)
   const expected=canonicalScenario(s);await prepareMatch(p,expected.canonical);production(p);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,195)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.players.length,count);assert.equal(init.scenarioVersion,7);assert.equal(init.scenarioHash,expected.hash)}
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===180,'host cue digest'),first(p.guest,v=>v.digest&&v.at===180,'guest cue digest')]);assert.equal(da.digest,db.digest)
   const [h,g]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.tick>=170&&v.scenarioObjectives?.cues,'actual multi-seat cues')))
   assert.equal(h.scenarioObjectives.cues.find(e=>e.title==='Public tutorial').id,g.scenarioObjectives.cues.find(e=>e.title==='Public tutorial').id)
   assert(h.scenarioObjectives.cues.some(e=>e.title==='Private tutorial'));assert(!JSON.stringify(g.scenarioObjectives).includes('Private tutorial'))
   console.log('Pass actual V7 tutor cue scoped deterministic peers /',count,'authored seats')
  }finally{await dispose(p)}
 })
 await runCase('v7-cue-old-client',async()=>{
  const old=process.env.AON_SCENARIO_V6_BACKEND;assert(old,'Exact prior V6 backend')
  const p=await pair({guestBackend:resolve(old)})
  try{
   const s=cueFixture(),opened=await hostFile(p,s),code=opened.lobby.room.code
   production(p)
   no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'old bridge refuses V7 cue document')
   assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
   no(await p.guest.room('join',{code}),/version|scenario/i,'old client refuses future V7 cue room')
   assert.equal(p.relay.scene().members.length,1)
  }finally{await dispose(p)}
 })

 const facingFixture=(count=2)=>{
  const s=fixture();s.rules.reveal=2;s.units.find(r=>r[0]===0&&r[1]==='worker').push(0);s.units.find(r=>r[0]===1&&r[1]==='worker').push(3)
  if(count>2){
   s.template.size=count===12?'colossal':'medium'
   const starts=count===4?[[40,140],[140,40]]:[[240,40],[340,40],[40,140],[240,140],[340,140],[40,240],[140,240],[240,240],[340,240],[40,340]]
   for(let j=2;j<count;j++)s.seats.push({...s.seats[0],color:j,team:j%2+1,bot:true,start:starts[j-2]})
   s.seats.forEach((seat,j)=>seat.color=j)
  }
  return s
 }
 const checkOpening=async(client,s)=>{
  const packet=await first(client,v=>v.tick===0&&v.units?.length,'actual initial authored worker pose')
  for(const r of s.units.filter(r=>r.length===6)){
   const u=packet.units.find(x=>x[1]==='worker'&&x[2]===r[0]&&x[3]===r[2]+.5&&x[4]===r[3]+.5)
   assert(u,'native authored worker missing from actual opening');assert(Math.abs(u[5]-r[5]*Math.PI/2)<.0011)
  }
 }
 await runCase('v7-facing-rejoin',async()=>{
  const p=await pair({digestAt:650})
  try{
   const s=facingFixture(),expected=canonicalScenario(s),preview=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'actual worker facing preview')
   for(const r of s.units.filter(r=>r.length===6)){const a=preview.authoredUnits.find(x=>x[0]===r[0]&&x[2]===r[2]&&x[3]===r[3]);assert(a);assert.equal(a[7],r[5])}
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code,changed=structuredClone(s);changed.units[0][5]=1
   production(p)
   await importFile(p.guest,changed);const joins=p.relay.count('join')
   no(await p.guest.room('join',{code}),/import|identical/i,'different exact opening heading hash');assert.equal(p.relay.count('join'),joins)
   await importFile(p.guest,expected.canonical);await joinFile(p,code);await ready(p);const r=await launchMatch(p);await awaitConfirmations(r)
   p.relay.advance(r,20);await Promise.all([checkOpening(p.host,s),checkOpening(p.guest,s)])
   p.relay.advance(r,320);await Promise.all([tickFor(p.host,310),tickFor(p.guest,310)])
   const [x,y]=await waitFor(()=>both(p,100),'actual headed worker checkpoint',30000),left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   assert(isDeepStrictEqual(left,right))
   for(const row of s.units.filter(r=>r.length===6)){
    const u=right.owned.find(o=>o.i===row[0]&&o.k==='worker'&&o.x===row[2]+.5&&o.y===row[3]+.5)
    assert(u);assert.equal(u.angle,row[5]*Math.PI/2)
   }
   const resumed=await restart(p.guest,r.code);assert.equal(resumed.init.from,y.meta.tick);assert.equal(resumed.init.scenarioHash,expected.hash)
   p.relay.advance(r,670)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'host headed worker digest'),first(p.guest,v=>v.digest&&v.at===650,'rejoined headed worker digest')]);assert.equal(da.digest,db.digest)
   const [postA,postB]=await waitFor(()=>both(p,400),'actual post-rejoin headed worker saves',30000)
   assert(isDeepStrictEqual(deserialize(Buffer.from(postA.bytes)),deserialize(Buffer.from(postB.bytes))))
   console.log('Pass: actual V7 neutral opening worker exact 0/3 heading both peers, saved rejoin and shared digest',da.digest)
  }finally{await dispose(p)}
 })
 for(const count of [4,12])await runCase('v7-facing-'+count+'-seats',async()=>{
  const p=await pair({digestAt:180,maxCap:12})
  try{
   const s=facingFixture(count),expected=canonicalScenario(s);await prepareMatch(p,expected.canonical);production(p);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,195)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.players.length,count);assert.equal(init.scenarioHash,expected.hash)}
   await Promise.all([checkOpening(p.host,s),checkOpening(p.guest,s)])
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===180,'host heading digest'),first(p.guest,v=>v.digest&&v.at===180,'guest heading digest')]);assert.equal(da.digest,db.digest)
   console.log('Pass V7 exact civilian heading and deterministic peers /',count,'authored seats')
  }finally{await dispose(p)}
 })
 await runCase('v7-facing-old-client',async()=>{
  const old=process.env.AON_SCENARIO_V6_BACKEND;assert(old,'Exact prior V6 backend')
  const p=await pair({guestBackend:resolve(old)})
  try{
   const s=facingFixture(),opened=await hostFile(p,s),code=opened.lobby.room.code
   production(p)
   no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'old bridge refuses V7 headed worker document')
   assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
   no(await p.guest.room('join',{code}),/version|scenario/i,'old client refuses future V7 headed worker room')
   assert.equal(p.relay.scene().members.length,1)
  }finally{await dispose(p)}
 })

}
