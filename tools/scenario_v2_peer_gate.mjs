// Permanent V2 relay regression using only isolated loopback bridge peers.
// Cross-version checks additionally need the frozen V1 branch and are in
// tools/SCENARIO_NATIVE_QA.md; they are run separately before release.
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
for(const c of ['v2-blank-rejoin','v2-generated-removal','v2-freight-rejoin','v2-market-rejoin']){
 const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:c},stdio:'inherit',timeout:180000})
 assert.equal(run.status,0,`V2 actual peer gate failed: ${c}`)
}
console.log('Pass: actual V2 blank/rejoin, generated neutral removal freight receipt and market cash-flow rejoin peer gate')
