// Actual named civilian-region dwell, checkpoint and rejoin through two
// local desktop bridge clients. No public relay or combat behavior.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:'v5-region-rejoin'},stdio:'inherit',timeout:240000})
assert.equal(run.status,0,'V5 actual named-region peer/rejoin regression')
console.log('Pass: actual V5 civilian dwell and saved peer rejoin')
