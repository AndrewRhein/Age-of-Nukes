// Optional adapter for the shared actual two-desktop-bridge local relay QA
// harness. Call registerV5Cases from that harness, passing its existing
// fixtures/helpers. No public relay or external scenario data is used.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {resolve,join} from 'node:path'
import {existsSync,writeFileSync} from 'node:fs'
import {deserialize,serialize} from 'node:v8'
import {waitForCompletedCheckpoints} from './scenario_checkpoint_poll.mjs'
export function scenarioV5RegionFixture(){
 return {format:'age-of-nukes-scenario',version:5,name:'Civilian arrival QA',description:'Named region and continuous dwell objective',tags:['civic','qa'],template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
  seats:[{civ:'builtin:france',team:1,color:4,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:7,bot:false,stock:null,era:null,start:[140,140]}],
  terrain:[],resources:[],removals:[],sites:[[0,'home',34,36,0],[1,'home',134,136,0]],units:[[0,'worker',42,45,null],[1,'worker',142,145,null]],berths:[],
  triggers:{format:'age-of-nukes-scenario-triggers',version:3,regions:[{id:'yard',name:'Town yard',x:57,y:43,width:6,height:8}],
   objectives:[{id:'arrival',audience:0,title:'Private arrival'},{id:'dwell',audience:'all',title:'Public dwell phase'}],
   triggers:[
    {id:'arrival',name:'Workers reach the yard',when:[{kind:'civilianRegion',seat:0,region:'yard',unit:'worker',atLeast:1,holdTicks:180}],effects:[{kind:'complete',objective:'arrival'},{kind:'message',audience:0,title:'Private arrival',text:'The worker stayed in the yard.'}]},
    {id:'phase',name:'Civic phase',when:[{kind:'objectiveComplete',objective:'arrival'},{kind:'civilianRegion',seat:0,region:'yard',unit:'worker',atLeast:1,holdTicks:5}],effects:[{kind:'complete',objective:'dwell'},{kind:'message',audience:'all',title:'Public phase',text:'The civic phase is complete.'}]}
   ]}
 }
}
export async function registerV5Cases(h){
 const {runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no,legacyFixtures}=h
 await runCase('v5-region-rejoin',async()=>{
  const p=await pair({digestAt:650})
  try{
   const s=scenarioV5RegionFixture(),expected=canonicalScenario(s)
   const preview=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'actual V5 preview')
   assert.deepEqual(preview.authoredRegions,s.triggers.regions)
   const changed=structuredClone(s);changed.triggers.regions[0].width++
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   await importFile(p.guest,changed)
   const joins=p.relay.count('join')
   no(await p.guest.room('join',{code}),/import|identical/i,'changed region hash must fail closed')
   assert.equal(p.relay.count('join'),joins)
   await importFile(p.guest,expected.canonical);await joinFile(p,code)
   no(await p.guest.room('chat',{args:{msg:'!scenario-v5 '+'a'.repeat(64)}}),/invalid scenario chat/i,'V5 reserved declaration cannot be sent as ordinary chat')
   await ready(p)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,5),scenarioAnnouncement(expected.hash,5)])
   p.relay.advance(r,10)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion,5);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.terrain,preview.preview)}
   const opening=await first(p.host,v=>v.tick===0&&v.units?.length,'actual V5 civilian opening')
   const worker=opening.units.find(u=>u[1]==='worker'&&u[2]===0);assert(worker)
   // One actual ordinary civilian move, carried through the real bridge
   // timeline. No combat, strategic systems, targeting or weapon behavior.
   p.relay.inject(r,0,{kind:'go',what:'line',ids:[worker[0]],target:0,x:6000,y:4700},r.start+1000)
   // The bridge writes a stable tick-100 checkpoint at actual tick 300.
   p.relay.advance(r,320);await Promise.all([tickFor(p.host,310),tickFor(p.guest,310)])
   await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&existsSync(join(c.home,'match.bin'))),'actual V5 mid-hold saves',30000)
   const x=readCheckpoint(p.host),y=readCheckpoint(p.guest),left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash);assert.equal(x.meta.tick,y.meta.tick)
   assert(isDeepStrictEqual(left,right),'actual V5 saved World graphs diverged')
   const partial=right.scenarioTriggers.regionHolds[0][0]
   assert(partial>0&&partial<180,'checkpoint must be within actual civilian dwell')
   assert.equal(right.scenarioTriggers.regionHolds[1][1],0)
   const rejoined=await restart(p.guest,r.code);assert.equal(rejoined.init.from,y.meta.tick);assert.equal(rejoined.init.scenarioHash,expected.hash)
   // Invalid regional progress cannot be accepted from a corrupt private
   // checkpoint. Existing scenario identity remains intact; full replay
   // reconstructs the actual valid hold.
   const invalid=await restart(p.guest,r.code,{mutate:c=>{
    const world=deserialize(Buffer.from(y.bytes));world.scenarioTriggers.regionHolds[0][0]=999
    writeFileSync(join(c.home,'match.bin'),serialize(world));writeFileSync(join(c.home,'match.json'),JSON.stringify(y.meta))
   }})
   assert(!invalid.init.from);assert.equal(invalid.init.scenarioHash,expected.hash)
   p.relay.advance(r,670)
   const [host,guest]=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.scenarioObjectives?.objectives.some(o=>o.id==='dwell'&&o.completedAt!==null),'actual regional phase report')))
   const arrived=host.scenarioObjectives.objectives.find(o=>o.id==='arrival').completedAt,finished=host.scenarioObjectives.objectives.find(o=>o.id==='dwell').completedAt
   assert(arrived>y.meta.tick);assert.equal(finished,arrived+5)
   assert.equal(guest.scenarioObjectives.objectives.find(o=>o.id==='dwell').completedAt,finished)
   assert(!guest.scenarioObjectives.objectives.some(o=>o.id==='arrival'));assert(!JSON.stringify(guest.scenarioObjectives).includes('Private arrival'))
   for(const packet of [host.scenarioObjectives,guest.scenarioObjectives])for(const key of ['regionHolds','regions','counts','holdTicks'])assert(!Object.hasOwn(packet,key),'hidden region progress leaked')
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'V5 host digest'),first(p.guest,v=>v.digest&&v.at===650,'V5 rejoined digest')]);assert.equal(da.digest,db.digest)
   const [postA,postB]=await waitForCompletedCheckpoints([p.host,p.guest],[x.meta,y.meta],400,waitFor,'actual V5 post-rejoin saved Worlds',30000)
   assert.equal(postA.meta.tick,postB.meta.tick)
   const postLeft=deserialize(Buffer.from(postA.bytes)),postRight=deserialize(Buffer.from(postB.bytes))
   assert(isDeepStrictEqual(postLeft,postRight),'post-rejoin saved World graphs diverged')
   assert.equal(postRight.scenarioTriggers.regionHolds[0][0],180);assert.equal(postRight.scenarioTriggers.regionHolds[1][1],5)
   console.log('  V5 actual saved tick',x.meta.tick,'partial dwell',partial,'completion',arrived,'phase',finished,'post-save tick',postA.meta.tick,'matching peer digest650',da.digest)
  }finally{await dispose(p)}
 })
 await runCase('v5-version-mismatch',async()=>{
  for(const version of [1,2,3,4]){
   const oldPath=process.env['AON_SCENARIO_V'+version+'_BACKEND'];assert(oldPath,'Set actual frozen V'+version+' backend')
   const p=await pair({guestBackend:resolve(oldPath)})
   try{
    const s=scenarioV5RegionFixture(),opened=await hostFile(p,s),code=opened.lobby.room.code
    no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'old actual bridge rejects V5 file')
    assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
    no(await p.guest.room('join',{code}),/version|scenario/i,'old actual bridge rejects V5 room')
    assert.equal(p.relay.scene().members.length,1)
   }finally{await dispose(p)}
  }
  const p=await pair()
  try{
   await prepareMatch(p,scenarioV5RegionFixture());p.relay.mode('wrongV5Version')
   const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,170)
   for(const c of [p.host,p.guest]){
    await first(c,v=>v.error&&/different|confirm|scenario/i.test(v.error),'wrong V5 version confirmation')
    assert(!c.messages.some(v=>v.init||v.tick!==undefined),'wrong version published battlefield')
   }
  }finally{await dispose(p)}
 })
 for(const [version,make] of legacyFixtures)await runCase('v5-legacy-v'+version+'-peer',async()=>{
  const oldPath=process.env['AON_SCENARIO_V'+version+'_BACKEND'];assert(oldPath,'Set actual frozen V'+version+' backend')
  const p=await pair({digestAt:80,guestBackend:resolve(oldPath)})
  try{
   const expected=canonicalScenario(make());await prepareMatch(p,expected.canonical)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,version),scenarioAnnouncement(expected.hash,version)])
   p.relay.advance(r,95);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion??1,version);assert.equal(init.scenarioHash,expected.hash)}
   assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'V5 upgraded legacy digest'),first(p.guest,v=>v.digest&&v.at===80,'frozen old digest')]);assert.equal(da.digest,db.digest)
   console.log('  V5 + frozen V'+version+' actual legacy peer digest80',da.digest)
  }finally{await dispose(p)}
 })
}
