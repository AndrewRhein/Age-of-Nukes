// Online play under a home connection and a crash: every client stays in
// sync, nobody freezes for long, and a player whose game closes gets back in.
import assert from 'node:assert/strict'
import {run} from './netplay.mjs'

const wan=await run(4,25,'wan')
assert(wan.synced,'Clients disagree about the match')
for(const c of wan.clients){
 assert(c.longestStall<3000,`Client ${c.n} froze for ${c.longestStall} ms`)
 assert.equal(c.missed,0,`Client ${c.n} never saw a message`)
}
console.log(`Pass: 4 players with 120 ms round trips and 1% loss stay in sync, longest hold ${Math.max(...wan.clients.map(c=>c.longestStall))} ms`)
const crash=await run(3,45,'crash')
assert(crash.synced,'The returning player is out of sync')
assert(crash.crash&&crash.crash.tickOnReturn>=crash.crash.othersTick-3,'The returning player did not catch up')
console.log(`Pass: a player whose game closed rejoined in ${crash.crash.rejoinMs} ms and matches everyone`)
// Later in the match the game has saved it to disk: a rejoin starts there.
const late=await run(3,80,'crashlate')
assert(late.synced,'The player who rejoined from the save is out of sync')
assert(late.crash.savedTick>0,'The rejoin replayed the match instead of reading the save')
assert(late.crash.tickOnReturn>=late.crash.othersTick-3,'The player who rejoined from the save did not catch up')
console.log(`Pass: a rejoin read the match saved at tick ${late.crash.savedTick} and matches everyone`)
// A save that does not hold the relay's orders is dropped for a full replay.
const bad=await run(3,80,'badsave')
assert(bad.synced&&bad.crash.savedTick===0,'A save that did not match was used')
assert(bad.crash.tickOnReturn>=bad.crash.othersTick-3,'The full replay did not catch up')
console.log('Pass: a save that does not match the relay is dropped and the match replays in full')
// A lobby service that keeps nobody's nation or name: each person still plays
// the nation and name they chose, and every PC agrees.
const picks=await run(3,20,'forgetful')
assert(picks.synced,'Clients disagree after the nation picks')
for(const r of picks.rosters)assert.equal(r,picks.chosen,'A PC shows the wrong nations or names')
console.log('Pass: every player plays their chosen nation and name, even when the lobby service forgets them')
// The room's settings, changed by three people at once, reach every PC, and
// so does god mode where the room allows cheats, also after a rejoin.
const settled=r=>{
 assert(r.settings.agreed,'People in the room see different settings')
 const o=r.settings.options
 assert.deepEqual([o.map,o.size,o.speed,o.pop,o.reveal,o.seats[2].team,o.seats[11].bot],[4,1,2,300,1,2,true],'A change of settings was lost')
 assert(r.synced,'Clients disagree about the match')
 for(const i of r.inits)assert.deepEqual(i,{...r.inits[0],map:4,popLimit:300,seats:r.players+1},'A PC started with other settings')
}
const [cheats,back,fair]=await Promise.all([run(3,30,'cheats'),run(3,55,'cheatslate'),run(3,15,'fair')])
for(const r of [cheats,back]){
 settled(r)
 assert.deepEqual(r.god,[false,true,false],'God mode is for whoever asked for it')
 assert(r.stock[1]>=999999&&r.stock[0]<999999)
 assert(r.crash.tickOnReturn>=r.crash.othersTick-6,'The player with god mode did not catch up')
}
assert(back.crash.savedTick>0,'The rejoin with cheats on did not use the save')
settled(fair)
assert(fair.inits.every(i=>!i.cheats));assert.deepEqual(fair.god,[false,false,false],'God mode without Allow Cheats')
console.log('Pass: settings changed by several people at once start the same match everywhere, god mode only with Allow Cheats, also after a rejoin')
// Demolishing online: the building and the unit go on every PC.
const gone=await run(3,15,'demolish')
assert(gone.synced&&gone.demolished?.ids.length===2,'Demolish online left the PCs apart')
assert(gone.demolished.seenGone[1],'The player who demolished still sees the building or unit')
console.log('Pass: a building and a unit demolished online are gone on every PC')
