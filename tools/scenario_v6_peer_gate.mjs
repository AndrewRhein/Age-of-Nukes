// Actual production room tokens via two independently launched desktop peers and the fail-closed loopback fake.
import {spawnSync} from 'node:child_process'
for(const c of ['v6-surface-rejoin','v6-surface-4-seats','v6-surface-12-seats','v6-teams-heartland','v6-teams-team-islands']){
 const r=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_V6_QA:'0',AON_SCENARIO_V7_QA:'0',AON_SCENARIO_CASE:c},stdio:'inherit',timeout:240000})
 if(r.status!==0)process.exit(r.status??1)
}
console.log('Pass: V6 exact appearance same-file peer/rejoin on isolated relay, 2/4/12 authored seats.')
