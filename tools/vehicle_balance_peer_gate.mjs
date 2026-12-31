// Same-source actual desktop peers; isolated loopback, no production relay.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:'v4-vehicle-squad-reactions'},stdio:'inherit',timeout:120000})
assert.equal(run.status,0,'actual V4 vehicle squad reaction peer regression')
console.log('Pass: actual two scenario peers and ordinary visible unit reactions')
