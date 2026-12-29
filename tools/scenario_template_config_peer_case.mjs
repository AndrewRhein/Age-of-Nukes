// Optional adapter for the shared actual desktop bridge / loopback relay
// QA harness. This specifically exercises configured portable output, not
// a native-editor file or a new network protocol.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function registerConfiguredTemplateCase(h){
 const {runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,launchMatch,awaitConfirmations,confirmations,initFor,first,ok,no}=h
 await runCase('configured-template-peers',async()=>{
  const oldPath=process.env.AON_SCENARIO_V3_BACKEND
  assert(oldPath,'Set actual frozen V3 backend')
  for(const guestBackend of [null,resolve(oldPath)]){
   const p=await pair({digestAt:80,...guestBackend?{guestBackend}:{}})
   try{
    const id='four-river-crossings',parameters={size:'medium',seatCount:12,humanCount:2,seed:0,resourceStock:'rich',startWorkers:12}
    const selected=ok(await p.host.scenario('template_configure',{id,parameters}),'actual host configured V3 template')
    const expected=canonicalScenario(selected.canonical)
    assert.equal(expected.hash,selected.hash);assert.equal(expected.scenario.version,3);assert.equal(expected.scenario.seats.length,12)
    assert.equal(selected.authoredUnits.length,144);assert.equal(selected.authoredSites.length,12);assert.equal(selected.fairness.warnings.length,0)
    if(!guestBackend){const other=ok(await p.guest.scenario('template_configure',{id,parameters:JSON.stringify(parameters)}),'independent guest configure');assert.equal(other.canonical,selected.canonical);assert.equal(other.hash,selected.hash)}
    const wrong=ok(await p.host.scenario('template_configure',{id,parameters:{...parameters,seed:1}}),'alternate explicit seed')
    assert.notEqual(wrong.hash,selected.hash)
    const opened=await hostFile(p,selected.canonical),code=opened.lobby.room.code
    await importFile(p.guest,wrong.canonical)
    const joins=p.relay.count('join')
    no(await p.guest.room('join',{code}),/import|identical/i,'different generated configuration must not join')
    assert.equal(p.relay.count('join'),joins)
    await importFile(p.guest,selected.canonical);await joinFile(p,code);await ready(p)
    const r=await launchMatch(p);await awaitConfirmations(r)
    assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(selected.hash,3),scenarioAnnouncement(selected.hash,3)])
    p.relay.advance(r,95);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
    for(const init of [a,b]){assert.equal(init.scenarioVersion,3);assert.equal(init.scenarioHash,selected.hash);assert.equal(init.players.length,12);assert.equal(init.terrain,selected.preview)}
    assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
    const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'configured host digest'),first(p.guest,v=>v.digest&&v.at===80,'configured guest digest')])
    assert.equal(da.digest,db.digest)
    console.log('  actual configured V3 12-seat file',guestBackend?'with frozen V3':'independent current templates','matching digest80',da.digest)
   }finally{await dispose(p)}
  }
 })
}
