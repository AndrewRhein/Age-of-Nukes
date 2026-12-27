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
