// Permanent actual scoped-group peer/rejoin test. Cross-version frozen builds
// are supplied and tested separately; this gate uses only loopback peers.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const c='v3-grouped-rejoin'
const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:c},stdio:'inherit',timeout:180000})
assert.equal(run.status,0,'V3 exact grouped peer/rejoin regression')
console.log('Pass: actual V3 grouped peer and saved rejoin')
