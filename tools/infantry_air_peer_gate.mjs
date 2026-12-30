// Real scenario peer class gate using existing isolated loopback harness.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:'v4-infantry-air-classes'},stdio:'inherit',timeout:120000})
assert.equal(run.status,0,'actual V4 infantry plane-eligibility peer regression')
console.log('Pass: actual scenario peers and infantry airborne-plane class rules')
