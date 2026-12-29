import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {caseConfig,parseArgs,runCase} from './ai_quality_benchmark.mjs'

for(const args of [{seats:1},{ticks:0},{map:14},{size:6},{seed:0x7fffffff},{aiTarget:49},{workers:30},{level:3}])assert.throws(()=>caseConfig(args))
for(const args of [['--ticks'],['--wrong','10'],['--seats','2.1']])assert.throws(()=>parseArgs(args))
assert.equal(parseArgs(['--ticks','120']).cases.length,4)
assert.equal(parseArgs(['--seats','4','--ticks','120']).cases.length,1)
assert.equal(parseArgs(['--help']).help,true)
const config={seats:2,map:0,seed:41,ticks:600,sample:100}
const baseline=runCase(config),repeat=runCase(config),coarse=runCase({...config,sample:200})
assert.deepEqual(baseline,repeat,'independent Worlds must have identical report')
assert.equal(baseline.actualTicks,600)
assert.equal(baseline.tickRate,10)
let delivered=0
for(const [i,a] of baseline.seats.entries()){
 const b=coarse.seats[i]
 for(const key of ['liveTicks','grossWorkerDeliveries','housingFullTicks','below50Ticks','end'])assert.deepEqual(a[key],b[key],key+' independent of sampling interval')
 assert.equal(a.liveTicks,baseline.actualTicks)
 assert.deepEqual(a.grossWorkerDeliveries,a.end.grossLastMinute,'opening minute: cumulative unloads equal rolling game-minute ring')
 delivered+=a.grossWorkerDeliveries.reduce((x,y)=>x+y,0)
 assert(a.grossWorkerDeliveries.every((v,r)=>v<=a.end.creditedIncome[r]+1e-4),'worker deliveries are subset of credited income')
 assert(a.below50Ticks.every(n=>n<=a.liveTicks))
 assert(a.end.sites.completed>=0&&a.end.workers>0)
 for(const s of a.samples){assert.equal(s.workers,Object.values(s.jobs).reduce((x,y)=>x+y,0));assert(s.facilities.idle<=s.facilities.ready)}
 assert.equal(a.samples[0].tick,0);assert.equal(a.samples.at(-1).tick,600)
}
assert(delivered>0,'test must exercise genuine worker cargo unloads')
const solo=runCase({seats:4,map:12,size:1,seed:123,ticks:100,sample:25,solo:true,workers:12,era:1})
assert.deepEqual(solo.seats.map(s=>s.bot),[false,true,true,true]);assert(solo.seats.every(s=>s.samples[0].workers===12))
const twelve=runCase({seats:12,map:13,size:2,seed:321,ticks:100,sample:25,aiTarget:50})
assert.equal(twelve.seats.length,12);assert(twelve.seats.every(a=>a.bot&&a.end.population.planningLimit===50))
for(const level of [1,2]){const report=runCase({seats:2,map:6,seed:77,ticks:50,level});assert.equal(report.config.level,level);assert.equal(report.actualTicks,50)}
const cli=spawnSync(process.execPath,['tools/ai_quality_benchmark.mjs','--seats','2','--ticks','50','--json','--repeat'],{encoding:'utf8'})
assert.equal(cli.status,0,cli.stderr);assert.deepEqual(JSON.parse(cli.stdout),[runCase({ticks:50})]);assert.equal(cli.stderr,'')
console.log('Pass: real 2/4/12-seat seeded Worlds; deterministic repeat; sample-independent exact pressure and cargo accounting; Solo, worker/era/AI target settings, difficulty presets and JSON CLI')
