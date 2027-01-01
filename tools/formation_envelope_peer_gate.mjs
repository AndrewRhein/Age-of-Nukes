// Targeted existing local peer harness, no real network/production relay.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
for(const name of ['v3-formation-envelope','ordinary-formation-envelope']){
 const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:name},stdio:'inherit',timeout:120000})
 assert.equal(run.error,undefined,name)
 assert.equal(run.status,0,name)
}
console.log('Pass: actual local independent game formation envelope peers and saved rejoin')
