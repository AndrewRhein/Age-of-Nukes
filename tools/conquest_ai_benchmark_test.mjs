// Bounded independent functional checks. The larger baseline is opt-in.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {config,parseArgs,runCase,suite} from './conquest_ai_benchmark.mjs'
for(const bad of [{seats:1},{level:3},{ticks:0},{pop:201},{size:6},{sample:1},{ticks:12000,sample:10}])assert.throws(()=>config(bad))
for(const bad of [['--wrong','3'],['--ticks'],['--case','fake']])assert.throws(()=>parseArgs(bad))
assert.equal(parseArgs([]).cases.length,12)
assert.equal(parseArgs(['--case','islands']).cases.length,3)
assert.equal(parseArgs(['--case','coast','--level','2']).cases.length,1)
assert.equal(parseArgs(['--case','coast','--pop','2000','--seed','666']).cases[0].pop,2000)
assert.equal(parseArgs(['--case','coast','--pop','2000','--seed','666']).cases[0].seed,666)
assert.throws(()=>parseArgs(['--pop','201']))
const input={...suite[0],level:2,ticks:600,sample:100}
const a=runCase(input),repeat=runCase(input),control=runCase(input,{instrument:false}),saved=runCase(input,{reloadAt:300}),coarse=runCase({...input,sample:200})
assert.deepEqual(a,repeat,'independent observed game replay')
assert.equal(a.digest,control.digest,'normal game with no observation hooks')
assert.deepEqual(saved,a,'real saved continuation and economy observations')
assert.equal(coarse.digest,a.digest,'sample rate may not alter simulation')
assert.match(a.digest,/^[0-9a-f]{64}$/)
for(const [i,s] of a.seats.entries()){
 const p=coarse.seats[i]
 assert.equal(s.liveTicks,600)
 for(const k of ['end','workerDelivered','paidEvents','paidStock','failedPay','attempts','below50Ticks','holdActiveTicks','holdShortTicks','fullPopTicks'])assert.deepEqual(s[k],p[k],k+' must not depend on sample rate')
 assert.deepEqual(s.samples[0].stock,[5500,3800,3800,2200,2600],'normal paid Conquest opening, not a benchmark-generated economy')
 assert.equal(s.samples[0].workerCount,8)
 assert.equal(s.samples[0].era,1)
 for(const row of s.samples){assert.equal(row.workerCount,Object.values(row.jobs).reduce((n,v)=>n+v,0));assert(row.queues.idle<=row.queues.ready);assert(row.used<=row.cap)}
 assert(s.workerDelivered.every((v,r)=>v<=s.end.income[r]+1e-5))
 assert(s.paidEvents.workers>0&&s.paidStock.workers[0]>0,'benchmark must observe actual World worker purchase')
 assert(s.paidStock.construction.some(v=>v>0),'benchmark must observe actual paid construction')
 assert(s.paidStock.research.some(v=>v>0),'benchmark must observe actual paid research')
}
assert(a.seats.some(s=>s.workerDelivered.some(v=>v>0)),'actual civilian resource receipt')
for(const c of [suite[2],suite[3]]){
 const short={...c,ticks:120,sample:60}
 const hard=runCase({...short,level:2}),normal=runCase({...short,level:1}),easy=runCase({...short,level:0})
 assert.equal(hard.seats.length,c.seats)
 for(const [i,s] of hard.seats.entries())for(const other of [normal,easy]){
  const opening=other.seats[i].samples[0];assert.deepEqual(s.samples[0].stock,opening.stock);assert.equal(s.samples[0].workerCount,opening.workerCount);assert.equal(s.samples[0].cap,opening.cap);assert.deepEqual(s.samples[0].composition,opening.composition)
 }
 assert.equal(runCase({...short,level:2},{instrument:false}).digest,hard.digest)
 console.log('Pass: actual '+c.seats+'-seat '+hard.map+', matched normal/hard/peaceful legal opening and observer-free checksum')
}
const r=spawnSync(process.execPath,['tools/conquest_ai_benchmark.mjs','--case','coast','--level','2','--ticks','50','--sample','25','--repeat','--control'],{encoding:'utf8'})
assert.equal(r.status,0,r.stderr)
assert.deepEqual(JSON.parse(r.stdout),runCase({...suite[0],level:2,ticks:50,sample:25}))
console.log('Pass: legal seeded Conquest 2/4/12 economy, actual pay receipts, deterministic repeat/control/save, bounded CLI and sample-independent accounting.')
