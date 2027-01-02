// QA-only active adapter witness. Verify exact approved tournament file,
// add only read-only assertions/aggregate own-flow samples to a disposable
// harness copy; candidate and frozen engines remain untouched.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const [base,candidate,tree,harness,caseName='river']=process.argv.slice(2)
assert.equal(process.version,'v22.17.0')
const original=readFileSync(resolve(harness))
const sha=createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex')
assert.equal(sha,'5ada8b323d61e98e7fd31b637d5df5d646af6098')
let code=original.toString('utf8')
function patch(from,to){assert.equal(code.split(from).length,2);code=code.replace(from,to)}
patch("  const r=rows[p.id],v=prior[p.id],m=p.mind","  const r=rows[p.id],v=prior[p.id],m=p.mind\n  const f=m?.flow\n  if(f){\n   assert.equal(f.version,2)\n   assert(Math.abs(f.base.reduce((n,v)=>n+v,0)-f.budget.reduce((n,v)=>n+v,0))<1e-6,'Original operating buffer sum')\n   for(let i=0;i<3;i++)if(f.budget[i]<f.base[i]-1e-6){\n    assert(f.valid[i]&&f.margin[i]>0&&f.gap[i]===0&&f.base[i]-f.budget[i]<=f.donor[i]+1e-6,'Unproven donor or bare quote gap')\n    assert(f.budget[i]>=f.floor[i]-1e-6,'Known live ordinary quote floor')\n   }\n   for(let i=0;i<3;i++)if(f.valid[i])assert(f.previous.raw[i]>0&&f.window.raw[i]>0&&f.previous.labor[i]>0&&f.window.labor[i]>0&&f.rate[i]>0,'Unsupported resource estimate')\n   if(f.need){\n    assert(Math.abs(f.need.reduce((n,v)=>n+v,0)-f.legacyNeed.reduce((n,v)=>n+v,0))<1e-6,'Original labor weight sum')\n    for(let i=0;i<3;i++)if(!f.valid[i])assert.equal(f.need[i],f.legacyNeed[i],'Unknown normalized share')\n   }\n   assert(new Set(f.activeTickets.map(t=>t.cat)).size===f.activeTickets.length&&f.activeTickets.every(t=>t.tick===f.lastLabor-20&&t.gap.some(v=>v>0)),'Stale or duplicated actual bare quote')\n   assert(new Set(f.unmet.map(t=>t.cat)).size===f.unmet.length&&f.unmet.every(t=>t.tick===f.lastLabor),'Stale newly observed quote')\n   assert.equal(new Set(f.pendingSites).size,f.pendingSites.length)\n   assert.equal(f.completedSites+f.lostSites+f.pendingSites.length,f.paidCount.sites,'Actual paid site identity')\n   assert(f.executedShifts<=f.shiftSlots,'No extra matched active transfers')\n  }")
patch("const finalRows=rows.map((r,i)=>({...(observed?r:{seat:r.seat}),label:labels[i]","function flowWitness(p){\n const f=p.mind?.flow\n if(!f)return null\n return {phase:f.phase,reviews:f.reviews,resets:f.resets,phases:f.phases,budgetChanges:f.budgetChanges,budgetMoved:f.budgetMoved,\n donorPulses:f.donorPulses,receiverPulses:f.receiverPulses,shiftPlans:f.shiftPlans,shiftSlots:f.shiftSlots,executedShifts:f.executedShifts,otherTransfers:f.otherTransfers,idleToFocused:f.idleToFocused,\n bareOffers:f.bareOffers,reserveOffers:f.reserveOffers,ticketUses:f.ticketUses,settledTickets:f.settledTickets,\n paidCount:f.paidCount,completedSites:f.completedSites,lostSites:f.lostSites,pendingSites:f.pendingSites.length,marketBuy:f.marketBuy,marketSell:f.marketSell,\n base:f.base,budget:f.budget,valid:f.valid,rate:f.rate,raw:f.window?.raw||null,demand:f.demand,margin:f.margin,pressure:f.pressure}\n}\nconst finalRows=rows.map((r,i)=>({...(observed?r:{seat:r.seat}),flowWitness:flowWitness(w.players[i]),label:labels[i]")
const cases={river:{id:'active-river-fairness',map:12,size:1,seats:2,seed:29341,ticks:3600},gaul:{id:'active-gaul-fixed',map:17,size:5,seats:12,seed:321,ticks:3600}}
const c=cases[caseName];assert(c)
const tmp=mkdtempSync(join(tmpdir(),'aon-flow-witness-')),file=join(tmp,'case.mjs')
writeFileSync(file,code)
const spec={base:resolve(base),baseTree:'a3b656a22af24c2e9fc5152cef9566632b75f9f0',candidate:resolve(candidate),candidateTree:tree,
 allowedPolicyFiles:['civilian_feasible_flow.mjs','city.mjs','forces.mjs','commander.mjs'],observe:true,
 case:{...c,labels:Array(c.seats).fill('candidate'),teams:Array(c.seats).fill(0),civs:Array.from({length:c.seats},(_,i)=>i%9),hard:true,conquest:true,peace:false,victory:'conquest',minutes:30}}
function run(mode){
 const opts={...spec,...(mode==='candidate'?{direct:'candidate'}:{})}
 const out=spawnSync(process.execPath,[file],{env:{...process.env,CIVS:'none',AON_TOURNAMENT_SPEC:JSON.stringify(opts)},encoding:'utf8',timeout:1200000,maxBuffer:64*1024*1024})
 if(out.stderr)process.stderr.write(out.stderr)
 if(out.error)throw out.error
 assert.equal(out.status,0)
 const r=JSON.parse(out.stdout.trim().split('\n').at(-1))
 assert.equal(r.candidateTree,tree)
 assert.equal(r.baseTree,spec.baseTree)
 assert.equal(r.tick,c.ticks)
 return r
}
try{
 const a=run('candidate'),b=run('mixed')
 assert.deepEqual(a.opening,b.opening,'Opening parity')
 assert.deepEqual(a.rows,b.rows,'Actual game and flow receipt parity')
 assert.deepEqual(a.checkpoints.map(x=>[x.tick,x.graph,x.objects]),b.checkpoints.map(x=>[x.tick,x.graph,x.objects]),'Ordered state graph parity')
 assert.equal(a.continuation.graph,b.continuation.graph,'Restored continuation graph parity')
 const active=a.rows.some(r=>r.flowWitness?.budgetChanges>0||r.flowWitness?.executedShifts>0||r.flowWitness?.idleToFocused>0)
 console.log('AON_FEASIBLE_ACTIVE_START '+caseName)
 console.log(JSON.stringify({caseName,tree,changed:a.changed,active,graphEqual:true,actualReceiptEqual:true,opening:a.opening,
 checkpoints:{direct:a.checkpoints,mixed:b.checkpoints},continuation:{direct:a.continuation,mixed:b.continuation},
 rows:a.rows.map(r=>({seat:r.seat,score:r.score,final:r.final,shortage:r.shortage,objectiveStarts:r.objectiveStarts,objectiveEnds:r.objectiveEnds,flowWitness:r.flowWitness}))}))
 console.log('AON_FEASIBLE_ACTIVE_END '+caseName)
}finally{rmSync(tmp,{recursive:true,force:true})}
