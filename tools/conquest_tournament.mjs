import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {performance} from 'node:perf_hooks'

const args=process.argv.slice(2)
function arg(key,fallback){const i=args.indexOf('--'+key);return i<0?fallback:args[i+1]}
function present(key){return args.includes('--'+key)}
if(present('help')||!args.length){
 console.log('Usage: CIVS=none node tools/conquest_tournament.mjs --base ENGINE --base-tree TREE --candidate ENGINE --candidate-tree TREE --suite fairness|screen|heldout|controls|custom [--ticks N] [--max-ms N] [--case-file JSON] [--detail]')
 process.exit(0)
}
const suite=arg('suite','fairness'),base=resolve(arg('base')),baseTree=arg('base-tree')
assert(/^[0-9a-f]{40}$/.test(baseTree),'Exact baseline tree required')
const candidate=resolve( suite==='fairness'?base:arg('candidate')),candidateTree=suite==='fairness'?baseTree:arg('candidate-tree')
assert(/^[0-9a-f]{40}$/.test(candidateTree),'Exact candidate tree required')
assert.equal(process.version,'v22.17.0')
assert.equal(process.env.CIVS,'none')
const maxMs=Number(arg('max-ms',600000)),tickOverride=arg('ticks',null),detail=present('detail')
const policyFiles=arg('policy-files',null)?.split(','),repeatMixed=present('repeat-mixed'),mixedOnly=present('mixed-only')
assert(Number.isInteger(maxMs)&&maxMs>=1000&&maxMs<=3600000)
if(tickOverride!==null)assert(Number.isInteger(Number(tickOverride))&&Number(tickOverride)>0)
const simple=(id,map,size,seats,seed,ticks,team=false,civs=null)=>({id,map,size,seats,seed,ticks,
 teams:Array.from({length:seats},(_,i)=>team?i%2+1:0),
 civs:civs||Array.from({length:seats},(_,i)=>team?Math.floor(i/2)%9:i%9),
 teamHomogeneous:team})
// Screen cases fixed before policy revisions. Held-out cases use distinct
// public maps/seeds; do not inspect their results to tune the screened policy.
const SCREEN=[
 simple('screen-coast',0,3,2,41,7200),
 simple('screen-islands',6,1,2,654,7200),
 simple('screen-caribbean',15,5,8,731,3600),
 simple('screen-gaul',17,5,12,321,3600)]
const HOLDOUT=[
 simple('heldout-river',12,2,2,82493,7200,false,[0,0]),
 simple('heldout-desert',5,2,2,92741,7200,false,[3,5]),
 simple('heldout-team',7,3,8,49201,3600,true),
 simple('heldout-west-asia',16,5,8,95247,3600),
 simple('heldout-heartland',11,5,12,61983,3600),
 {...simple('heldout-timed-pine',1,2,2,37613,9000,false,[0,0]),victory:'time',minutes:15}]
// Separate from held-out match fixtures: fairness controls must not leak
// scored held-out outcomes before the candidate is frozen.
const FAIR=[
 simple('fair-river',12,1,2,29341,3600,false,[0,0]),
 simple('fair-team',7,2,4,38101,1800,true),
 simple('fair-geographic',16,5,8,51947,600),
 simple('fair-heartland',11,5,12,19983,600)]
const CONTROL=simple('frozen-modes',12,1,2,29341,1800,false,[0,0])
let cases
if(suite==='fairness')cases=FAIR
else if(suite==='screen')cases=SCREEN
else if(suite==='heldout')cases=HOLDOUT
else if(suite==='controls')cases=[CONTROL]
else if(suite==='custom'){const f=arg('case-file');assert(f);cases=JSON.parse(fs.readFileSync(f,'utf8'));assert(Array.isArray(cases)&&cases.length)}
else throw Error('Unknown suite')
const only=arg('only',null);if(only)cases=cases.filter(c=>only.split(',').includes(c.id));assert(cases.length,'No selected cases')
const ids=new Set()
for(const c of cases){
 assert(typeof c.id==='string'&&!ids.has(c.id),'Unique case id');ids.add(c.id)
 assert(Number.isInteger(c.seats)&&c.seats>=2&&c.seats<=12)
 if(tickOverride!==null)c.ticks=Number(tickOverride)
 assert(Number.isInteger(c.ticks)&&c.ticks>0&&c.ticks<=180000)
 if(!c.teams)c.teams=Array(c.seats).fill(0)
 if(!c.civs)c.civs=Array.from({length:c.seats},(_,i)=>i%9)
 if(!c.participants)c.participants=Array.from({length:c.seats},(_,i)=>i)
 assert(c.participants.length>=2&&new Set(c.participants).size===c.participants.length)
 assert(c.participants.every(i=>Number.isInteger(i)&&i>=0&&i<c.seats))
}
// Every game is an independent Node process. No state from a previous World
// or policy module can leak across matches. No seat labels in the real Room.
const self=fileURLToPath(new URL('./conquest_tournament_case.mjs',import.meta.url))
const start=performance.now(),runs=[]
function run(c,labels,direct=null,description='',observe=true) {
 const test={base,baseTree,candidate,candidateTree,case:{...c,labels},observe,...(policyFiles?{allowedPolicyFiles:policyFiles}:{}),...(direct?{direct}:{})}
 const env={...process.env,CIVS:'none',AON_TOURNAMENT_SPEC:JSON.stringify(test)};delete env.MACRO_SEAT
 const result=spawnSync(process.execPath,[self],{env,encoding:'utf8',maxBuffer:64*1024*1024,timeout:maxMs})
 if(result.error)throw result.error
 assert.equal(result.status,0,'Child failed '+c.id+'/'+description+': '+(result.stderr||'').slice(-2500))
 const lines=result.stdout.trim().split('\n')
 const r=JSON.parse(lines.at(-1))
 assert.equal(r.baseTree,baseTree);assert.equal(r.candidateTree,candidateTree);assert.equal(r.case.id,c.id)
 runs.push({case:c.id,description,tick:r.tick,wallMs:r.ms,outcome:r.outcome})
 console.error(JSON.stringify(runs.at(-1)))
 return r
}
const labelsAll=(c,p)=>Array(c.seats).fill(p)
function assignment(c,second=false) {
 const participant=new Set(c.participants)
 const side=new Map()
 if(c.teamHomogeneous){
  // Team Islands uses public alternating alliance keys regardless of lobby.
  const key=i=>c.map===7?(i%2)+1:c.teams[i]
  const available=[...new Set(c.participants.map(key))]
  assert(available.length===2,'Masked team games must use exactly two complete alliance sides')
  for(let i=0;i<c.seats;i++)if(available.includes(key(i)))assert(participant.has(i),'Incomplete participating team')
  for(const i of c.participants)side.set(i,key(i)===available[0])
 }else{
  if(c.candidateSeatsA){
   const first=new Set(c.candidateSeatsA);assert(first.size>0&&first.size<c.participants.length&&[...first].every(i=>participant.has(i)),'Invalid predeclared candidate cohort')
   for(const i of c.participants)side.set(i,first.has(i))
  }else for(let j=0;j<c.participants.length;j++)side.set(c.participants[j],j%2===0)
 }
 return Array.from({length:c.seats},(_,i)=>participant.has(i)&&side.get(i)!==second?'candidate':'frozen')
}
function exact(x,y,why) {
 assert.deepEqual(x.opening,y.opening,why+' opening')
 assert.equal(x.tick,y.tick,why+' horizon')
 assert.equal(x.win,y.win,why+' result')
 assert.deepEqual(x.checkpoints.map(z=>[z.label,z.tick,z.graph,z.objects]),y.checkpoints.map(z=>[z.label,z.tick,z.graph,z.objects]),why+' complete decoded states')
 assert.deepEqual(x.continuation&&[x.continuation.tick,x.continuation.graph,x.continuation.objects],y.continuation&&[y.continuation.tick,y.continuation.graph,y.continuation.objects],why+' saved continuation')
 const clean=r=>r.rows.map(({label,...z})=>z)
 assert.deepEqual(clean(x),clean(y),why+' aggregate seat telemetry')
 return {reason:why,decodedGraphEqual:true,rawEqual:x.checkpoints.every((z,i)=>z.raw===y.checkpoints[i].raw||z.repeatRaw===y.checkpoints[i].repeatRaw),graph:x.checkpoints.at(-1).graph,continuation:x.continuation?.graph??null}
}
function sameFinal(x,y,why){
 assert.deepEqual(x.opening,y.opening,why+' opening')
 assert.equal(x.tick,y.tick);assert.equal(x.win,y.win)
 const a=x.checkpoints.at(-1),b=y.checkpoints.at(-1)
 assert.equal(a.graph,b.graph,why+' final full decoded state')
 assert.equal(x.continuation.graph,y.continuation.graph,why+' saved continuation')
 return {reason:why,decodedGraphEqual:true,rawEqual:a.raw===b.raw||a.repeatRaw===b.repeatRaw,graph:a.graph,continuation:x.continuation.graph}
}
function sum(xs,f){return xs.reduce((s,x)=>s+f(x),0)}
function summarizeGroup(rows){
 const live=sum(rows,r=>r.liveTicks),safe=f=>sum(rows,f)
 return {n:rows.length,score:safe(r=>r.score),workers:safe(r=>r.final.workers),pop:safe(r=>r.final.pop),studies:safe(r=>r.final.studies),
  income:[0,1,2,3,4].map(k=>safe(r=>r.final.income[k])),era2:rows.filter(r=>r.final.era>=2).length,
  dead:rows.filter(r=>r.final.dead).length,liveTicks:live,rawShortagePct:[0,1,2].map(k=>live?100*safe(r=>r.shortage[k])/live:null),
  cashLowPct:live?100*safe(r=>r.cashLowTicks)/live:null,housingOnlyPct:live?100*safe(r=>r.housingOnlyTicks)/live:null,ceilingOnlyPct:live?100*safe(r=>r.ceilingOnlyTicks)/live:null,
  objectiveActiveTicks:safe(r=>r.activeObjectiveTicks),objectiveStarts:safe(r=>r.objectiveStarts),objectiveEnds:safe(r=>r.objectiveEnds),
  missionActiveTicks:safe(r=>r.missionActiveTicks),missionStarts:safe(r=>r.missionStarts),missionEnds:safe(r=>r.missionEnds),seaStarts:safe(r=>r.seaStarts),primaryAndSeaSameTick:safe(r=>r.primaryAndSeaSameTick),newSeaWhilePrimaryActive:safe(r=>r.newSeaWhilePrimaryActive),
  primaryDueIdleTicks:safe(r=>r.primaryDueIdleTicks),secondaryDueIdleTicks:safe(r=>r.secondaryDueIdleTicks)}
}
function pairGame(r,c){
 const participants=new Set(c.participants)
 const group=p=>summarizeGroup(r.rows.filter(x=>participants.has(x.seat)&&x.label===p))
 let winner=null
 if(r.win>=0){
  const row=r.rows.find(p=>p.seat===r.win)
  if(row&&participants.has(row.seat))winner=row.label
  else winner='outside-mask'
 }
 return {candidate:group('candidate'),frozen:group('frozen'),winner,outcome:r.outcome,tick:r.tick,finalGraph:r.checkpoints.at(-1).graph,saveGraph:r.continuation?.graph??null,ms:r.ms,
  seatScores:r.rows.map(x=>x.score),seatLabels:r.rows.map(x=>x.label),...(detail?{report:r}:{})}
}
function ratio(a,b){return b>0?a/b:null}
function logRatio(a,b){return a>0&&b>0?Math.log(a/b):null}
function median(xs){const a=xs.filter(x=>x!==null).sort((x,y)=>x-y);if(!a.length)return null;return (a[(a.length-1)>>1]+a[a.length>>1])/2}
function mirror(c,a,b){
 assert.deepEqual(a.opening,b.opening,'Mirror changes only policy labels, not public opening')
 for(const i of c.participants)assert.notEqual(a.rows[i].label,b.rows[i].label)
 const x=pairGame(a,c),y=pairGame(b,c),l=[logRatio(x.candidate.score/x.candidate.n,x.frozen.score/x.frozen.n),logRatio(y.candidate.score/y.candidate.n,y.frozen.score/y.frozen.n)]
 const slots=c.participants.map(i=>{
  const z=a.rows[i].label==='candidate'?a.rows[i]:b.rows[i],old=a.rows[i].label==='frozen'?a.rows[i]:b.rows[i]
  return {seat:i,candidate:z.score,frozen:old.score,ratio:ratio(z.score,old.score),dead:[z.final.dead,old.final.dead],pop:[z.final.pop,old.final.pop],workers:[z.final.workers,old.final.workers]}
 })
 return {games:[x,y],pairedLogScoreRatio:l.every(v=>v!==null)?(l[0]+l[1])/2:null,pairedGeometricScoreRatio:l.every(v=>v!==null)?Math.exp((l[0]+l[1])/2):null,seatCrossoverMedianRatio:median(slots.map(x=>x.ratio)),slots}
}
const report=[]
for(const c of cases){
 if(suite==='fairness'){
  const a=run(c,assignment(c),'','same-source mirror A'),b=run(c,assignment(c,true),'','same-source mirror B'),plain=run(c,labelsAll(c,'frozen'),'frozen','direct untouched engine')
  const m=mirror(c,a,b);assert(m.pairedGeometricScoreRatio===null||Math.abs(m.pairedGeometricScoreRatio-1)<1e-12,'Identical policy pair ratio must be 1')
  const checks=[exact(a,b,'Same-source mirror labels'),exact(a,plain,'Mixed dispatcher vs direct source')]
  if(c.seats===4||c.seats===8){const pristine=run(c,labelsAll(c,'frozen'),'frozen','direct no-observer control',false);checks.push(sameFinal(plain,pristine,'Observer vs pristine final state'))}
  report.push({case:c,checks,mirror:m})
 }else if(suite==='controls'){
  const modeTests=[{id:'normal',hard:false,conquest:true,peace:false},{id:'standard',hard:true,conquest:false,peace:false},{id:'peace',hard:true,conquest:true,peace:true}]
  for(const m of modeTests){
   const q={...c,...m,id:c.id+'-'+m.id},a=run(q,labelsAll(q,'frozen'),'frozen','frozen mode direct'),b=run(q,labelsAll(q,'candidate'),'candidate','candidate mode direct')
   report.push({case:q,checks:[exact(a,b,'Unaffected mode exact')]})
  }
  const q={...c,id:c.id+'-candidate-shim'},a=run(q,labelsAll(q,'candidate'),'candidate','direct candidate'),b=run(q,labelsAll(q,'candidate'),'','mixed candidate in each seat')
  report.push({case:q,checks:[exact(a,b,'All-candidate policy adapter vs real uninstrumented engine')]})
 }else{
  const a=run(c,assignment(c),'','mirror A'),b=run(c,assignment(c,true),'','mirror B')
  const checks=[]
  if(repeatMixed){const ar=run(c,assignment(c),'','mirror A repeat'),br=run(c,assignment(c,true),'','mirror B repeat');checks.push(exact(a,ar,'Repeated mixed A'),exact(b,br,'Repeated mixed B'))}
  const result={case:c,mirror:mirror(c,a,b),checks}
  if(!mixedOnly){
   const allFrozen=run(c,labelsAll(c,'frozen'),'frozen','all frozen'),allCandidate=run(c,labelsAll(c,'candidate'),'candidate','all candidate')
   assert.deepEqual(allFrozen.opening,allCandidate.opening,'Policy-independent all-match opening')
   Object.assign(result,{allFrozen:summarizeGroup(allFrozen.rows),allCandidate:summarizeGroup(allCandidate.rows),allScoreRatio:ratio(summarizeGroup(allCandidate.rows).score,summarizeGroup(allFrozen.rows).score),allOutcomes:[allFrozen.outcome,allCandidate.outcome],allFinalGraphs:[allFrozen.checkpoints.at(-1).graph,allCandidate.checkpoints.at(-1).graph],...(detail?{allReports:[allFrozen,allCandidate]}:{})})
  }
  report.push(result)
 }
}
const byRule={}
for(const rule of ['conquest','time']){
 const block=report.filter(r=>(r.case.victory||'conquest')===rule&&r.mirror).map(r=>r.mirror),games=block.flatMap(r=>r.games)
 if(!block.length)continue
 byRule[rule]={independentBlocks:block.length,medianPairedScoreRatio:median(block.map(x=>x.pairedGeometricScoreRatio)),terminal:{candidate:games.filter(g=>g.winner==='candidate').length,frozen:games.filter(g=>g.winner==='frozen').length,outsideMask:games.filter(g=>g.winner==='outside-mask').length,draw:games.filter(g=>g.outcome==='draw').length,horizonCensored:games.filter(g=>g.outcome==='horizon').length}}
}
console.log(JSON.stringify({version:1,node:process.version,suite,baseTree,candidateTree,tickOverride,repeatMixed,mixedOnly,wallMs:Math.round(performance.now()-start),byRule,runs,report},null,2))
