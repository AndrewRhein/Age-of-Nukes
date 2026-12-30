// Online play under a home connection and a crash: every client stays in
// sync, nobody freezes for long, and a player whose game closes gets back in.
//
//   node tools/netplay_test.mjs            every case, a few at a time
//   node tools/netplay_test.mjs crash      one case
//
// Each case plays in real time and mostly waits, so running them side by side
// in processes of their own saves minutes without crowding the machine.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {run} from './netplay.mjs'

// The room's settings, changed by three people at once, reach every PC, and
// so does god mode where the room allows cheats, also after a rejoin.
const settled=r=>{
 assert(r.settings.agreed,'People in the room see different settings')
 const o=r.settings.options
 assert.deepEqual([o.map,o.size,o.speed,o.pop,o.reveal,o.seats[2].team,o.seats[11].bot],[4,1,2,300,1,2,true],'A change of settings was lost')
 assert(r.synced,'Clients disagree about the match')
 for(const i of r.inits)assert.deepEqual(i,{...r.inits[0],map:4,popLimit:300,seats:r.players+1},'A PC started with other settings')
}
const god=r=>{
 settled(r)
 assert.deepEqual(r.god,[false,true,false],'God mode is for whoever asked for it')
 assert(r.stock[1]>=999999&&r.stock[0]<999999)
 assert(r.crash.tickOnReturn>=r.crash.othersTick-6,'The player with god mode did not catch up')
}
const cases={
 squad:async()=>{
  const r=await run(3,18,'squad')
  assert(r.synced,'Squad-token commands diverged between network clients')
  assert(r.squad.every(q=>q.facing&&q.oneMarker&&q.queuedMarker&&q.anchorGone&&q.survivors===2&&q.moved),'Squad command or formation marker was lost: '+JSON.stringify(r.squad))
  console.log('Pass: compact squad orders, facing preview and destination footprint, casualty, queued move and identical three-client WAN replay')
 },
 replenish:async()=>{
  const r=await run(3,32,'replenish')
  assert(r.synced,'Restored squad diverged between network clients')
  assert(r.squad.every(q=>q.anchorGone&&q.survivors===2&&q.restored.length===1&&q.restoredCue&&q.populationPreserved&&q.moved),JSON.stringify(r.squad))
  console.log('Pass: actual three-client WAN Second Wind restoration, recipient cue, unchanged population and identical match digest')
 },
 wan:async()=>{
  const wan=await run(4,25,'wan')
  assert(wan.synced,'Clients disagree about the match')
  for(const c of wan.clients){
   assert(c.longestStall<3000,`Client ${c.n} froze for ${c.longestStall} ms`)
   assert.equal(c.missed,0,`Client ${c.n} never saw a message`)
  }
  console.log(`Pass: 4 players with 120 ms round trips and 1% loss stay in sync, longest hold ${Math.max(...wan.clients.map(c=>c.longestStall))} ms`)
 },
 crash:async()=>{
  const crash=await run(3,45,'crash')
  assert(crash.synced,'The returning player is out of sync')
  assert(crash.crash&&crash.crash.tickOnReturn>=crash.crash.othersTick-3,'The returning player did not catch up')
  console.log(`Pass: a player whose game closed rejoined in ${crash.crash.rejoinMs} ms and matches everyone`)
 },
 // Later in the match the game has saved it to disk: a rejoin starts there.
 crashlate:async()=>{
  const late=await run(3,80,'crashlate')
  assert(late.synced,'The player who rejoined from the save is out of sync')
  assert(late.crash.savedTick>0,'The rejoin replayed the match instead of reading the save')
  assert(late.crash.tickOnReturn>=late.crash.othersTick-3,'The player who rejoined from the save did not catch up')
  console.log(`Pass: a rejoin read the match saved at tick ${late.crash.savedTick} and matches everyone`)
 },
 // A save that does not hold the relay's orders is dropped for a full replay.
 badsave:async()=>{
  const bad=await run(3,80,'badsave')
  assert(bad.synced&&bad.crash.savedTick===0,'A save that did not match was used')
  assert(bad.crash.tickOnReturn>=bad.crash.othersTick-3,'The full replay did not catch up')
  console.log('Pass: a save that does not match the relay is dropped and the match replays in full')
 },
 // A lobby service that keeps nobody's nation or name: each person still plays
 // the nation and name they chose, and every PC agrees.
 forgetful:async()=>{
  const picks=await run(3,20,'forgetful')
  assert(picks.synced,'Clients disagree after the nation picks')
  for(const r of picks.rosters)assert.equal(r,picks.chosen,'A PC shows the wrong nations or names')
  console.log('Pass: every player plays their chosen nation and name, even when the lobby service forgets them')
 },
 cheats:async()=>{
  god(await run(3,26,'cheats'))
  console.log('Pass: settings changed by several people at once start the same match everywhere, god mode for whoever asked, also after a rejoin')
 },
 cheatslate:async()=>{
  const back=await run(3,48,'cheatslate')
  god(back)
  assert(back.crash.savedTick>0,'The rejoin with cheats on did not use the save')
  console.log('Pass: a rejoin with cheats on reads the saved match')
 },
 fair:async()=>{
  const fair=await run(3,15,'fair')
  settled(fair)
  assert(fair.inits.every(i=>!i.cheats));assert.deepEqual(fair.god,[false,false,false],'God mode without Allow Cheats')
  console.log('Pass: god mode only with Allow Cheats')
 },
 // Demolishing online: the building and the unit go on every PC.
 demolish:async()=>{
  const gone=await run(3,15,'demolish')
  assert(gone.synced&&gone.demolished?.ids.length===2,'Demolish online left the PCs apart')
  assert(gone.demolished.seenGone[1],'The player who demolished still sees the building or unit')
  console.log('Pass: a building and a unit demolished online are gone on every PC')
 },
}
const name=process.argv[2]
if(name){
 assert(cases[name],'Unknown case '+name)
 await cases[name]()
}else{
 // Two at a time, in an order that keeps the rejoins apart: catching up is the
 // one moment a case needs the processor. Every case runs even when one fails.
 const queue=['badsave','crash','crashlate','cheats','cheatslate','wan','forgetful','fair','demolish','squad','replenish'],failed=[]
 assert.deepEqual(queue.slice().sort(),Object.keys(cases).sort(),'A case is missing from the queue')
 const one=name=>new Promise(done=>{
  let text=''
  const child=spawn(process.execPath,[fileURLToPath(import.meta.url),name])
  for(const out of [child.stdout,child.stderr])out.on('data',d=>text+=d)
  child.on('close',code=>{process.stdout.write(text);if(code){failed.push(name);console.log('Failed: '+name)}done()})
 })
 await Promise.all([1,2].map(async()=>{while(queue.length)await one(queue.shift())}))
 if(failed.length){console.error('Online cases that failed: '+failed.join(', '));process.exit(1)}
}
