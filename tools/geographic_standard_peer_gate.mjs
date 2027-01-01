import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
for(const map of [15,16,17])for(const n of [2,4,8,12,'8-deathmatch']){
 const run=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_CASE:'ordinary-geographic-'+map+'-'+n},stdio:'inherit',timeout:90000})
 assert.equal(run.status,0,'Actual ordinary geographic peers '+map+'/'+n)
}
console.log('Pass: all three geographic ordinary map selections, 2/4/8/12 seats and disk rejoin')
