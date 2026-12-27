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
