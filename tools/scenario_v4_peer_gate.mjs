// Permanent actual V4 owned facility and saved-rejoin verification with
// isolated local relay only. Frozen older builds tested separately.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:'v4-facility-rejoin'},stdio:'inherit',timeout:180000})
assert.equal(run.status,0,'V4 actual facility peer/rejoin regression')
console.log('Pass: actual V4 facility peer and saved rejoin')
