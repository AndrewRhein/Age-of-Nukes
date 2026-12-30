// The actual two-peer same-build ordinary map-switch regression is wired
// into the desktop gate. Frozen-main compatibility is run separately.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:'ordinary-willow-marsh'},stdio:'inherit',timeout:180000})
assert.equal(run.status,0,'Actual ordinary Willow Marsh peer gate failed')
console.log('Pass: actual new ordinary Willow Marsh peers, live map switch and deterministic match')
