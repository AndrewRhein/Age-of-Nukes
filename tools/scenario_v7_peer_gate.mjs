// Two real independent bridge processes, actual production identity on explicit loopback fake relay only.
import {spawnSync} from 'node:child_process'
for(const c of ['v7-flow-rejoin','v7-flow-4-seats','v7-flow-12-seats','v7-counter-rejoin','v7-counter-4-seats','v7-counter-12-seats','v7-cue-rejoin','v7-cue-4-seats','v7-cue-12-seats','v7-facing-rejoin','v7-facing-4-seats','v7-facing-12-seats',...process.env.AON_SCENARIO_V6_BACKEND?['v7-flow-old-client','v7-counter-old-client','v7-cue-old-client','v7-facing-old-client']:[]]){
 const r=spawnSync(process.execPath,['tools/scenario_multiplayer_qa.mjs'],{env:{...process.env,AON_SCENARIO_V6_QA:'0',AON_SCENARIO_V7_QA:'0',AON_SCENARIO_CASE:c},stdio:'inherit',timeout:240000})
 if(r.status!==0)process.exit(r.status??1)
}
console.log('Pass: V7 bounded flow, counters, cues and civilian worker facing exact same-file peer/rejoin on isolated relay, 2/4/12 authored seats.')
