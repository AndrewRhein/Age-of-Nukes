// Read-only aggregator for the distributed #721 fictional RTS tournament.
// No World imports, simulation, commands, networking, or policy changes.
import fs from 'node:fs'
import {dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'

const SCORE='existing public scoreboard points (exit snapshot for defeated seats)'
const LANES=['mirror-a','mirror-b','mirror-a-repeat','mirror-b-repeat','adapter-direct','adapter-mixed']
const HEX40=/^[0-9a-f]{40}$/,HEX64=/^[0-9a-f]{64}$/
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const integer=x=>Number.isSafeInteger(x)
const finite=x=>typeof x==='number'&&Number.isFinite(x)
const nonnegative=x=>finite(x)&&x>=0
const count=x=>integer(x)&&x>=0
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const eq=(a,b,msg)=>check(isDeepStrictEqual(a,b),msg)
const own=(o,k)=>Object.hasOwn(o,k)
const except=(o,...keys)=>Object.fromEntries(Object.entries(o).filter(([k])=>!keys.includes(k)))
const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0)
const vec=(x,n,p=finite)=>Array.isArray(x)&&x.length===n&&x.every(p)
const median=x=>{const a=x.filter(v=>v!==null).sort((p,q)=>p-q);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null}

function readText(path) {
 const s=fs.statSync(path)
 check(s.isFile()&&s.size<=64*1024*1024,'Expected local regular file <=64MiB: '+path)
 return fs.readFileSync(path,'utf8')
}
// The distributed wrapper emits exact pretty JSON between lane markers.
// Optional Github Actions ISO timestamps and SGR display colors are removed;
// arbitrary partial JSON, nested/unclosed/duplicate blocks are an error.
export function extractLane(text,lane) {
 check(typeof text==='string'&&LANES.includes(lane),'Unknown lane or input text')
 try {const j=JSON.parse(text);check(object(j),'Raw JSON must be one result object');return j}catch(e){
  if(e instanceof SyntaxError===false)throw e
 }
 let active=null,buffer=[],blocks=new Map()
 for(const raw of text.split(/\r?\n/)){
  const line=raw.replace(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z[ \t]?/,'').replace(/\x1b\[[0-9;]*m/g,'')
  const marker=line.trim(),start=/^AON_RESULT_START ([A-Za-z0-9-]+)$/.exec(marker),end=/^AON_RESULT_END ([A-Za-z0-9-]+)$/.exec(marker)
  if(start){check(!active,'Nested result block');check(LANES.includes(start[1]),'Unsupported result lane '+start[1]);check(!blocks.has(start[1]),'Duplicate result block '+start[1]);active=start[1];buffer=[];continue}
  if(end){check(active===end[1],'Unmatched result end '+end[1]);let data
   try{data=JSON.parse(buffer.join('\n'))}catch{throw Error('Malformed JSON result block '+active)}
   check(object(data),'Result block must be an object');blocks.set(active,data);active=null;buffer=[];continue}
  if(marker.startsWith('AON_RESULT_START')||marker.startsWith('AON_RESULT_END'))throw Error('Malformed result marker')
  if(active)buffer.push(line)
 }
 check(active===null,'Unclosed result block '+active)
 check(blocks.has(lane),'Missing result block '+lane)
 return blocks.get(lane)
}

function validateCase(c,where){
 check(object(c)&&!own(c,'labels')&&typeof c.id==='string'&&c.id.length>0,where+': expected case without labels')
 const n=c.seats
 check(integer(n)&&n>=2&&n<=12,where+': invalid seat count')
 check(integer(c.map)&&c.map>=0&&c.map<18&&integer(c.size)&&c.size>=0&&c.size<6,where+': invalid map/size')
 check(c.map<15||c.size===5,where+': geographic size must be Colossal')
 check(integer(c.seed)&&c.seed>=0&&c.seed<=0xffffffff&&integer(c.ticks)&&c.ticks>0,where+': invalid seed or horizon')
 check(vec(c.teams,n,x=>integer(x)&&x>=0&&x<=6)&&vec(c.civs,n,x=>integer(x)&&x>=0&&x<9),where+': invalid teams/civs')
 check(Array.isArray(c.participants)&&c.participants.length>=2&&new Set(c.participants).size===c.participants.length&&c.participants.every(i=>integer(i)&&i>=0&&i<n),where+': invalid participant mask')
 check(Array.isArray(c.candidateSeatsA)&&c.candidateSeatsA.length>0&&c.candidateSeatsA.length<c.participants.length&&new Set(c.candidateSeatsA).size===c.candidateSeatsA.length&&c.candidateSeatsA.every(i=>c.participants.includes(i)),where+': invalid candidate cohort A')
 check([undefined,'conquest','time'].includes(c.victory),where+': unsupported victory rule')
 return n
}
function validateManifest(m){
 check(object(m)&&m.version===1&&m.node==='v22.17.0','Manifest must require version1 and pinned Node22.17.0')
 check(HEX40.test(m.baseTree)&&HEX40.test(m.candidateTree),'Manifest missing exact engine tree hashes')
 check(Array.isArray(m.changed),'Manifest missing exact changed-leaf list')
 let prior=''
 for(const x of m.changed){
  check(object(x)&&typeof x.file==='string'&&/^[A-Za-z0-9_]+\.mjs$/.test(x.file)&&x.file>prior&&HEX40.test(x.after)&&(x.before===null||HEX40.test(x.before))&&x.before!==x.after,'Invalid or unordered changed-leaf entry')
  prior=x.file
 }
 check(m.baseTree===m.candidateTree?m.changed.length===0:m.changed.length>0,'Changed leaves inconsistent with engine trees')
 validateCase(m.case,'Mirror manifest');validateCase(m.adapterCase,'Adapter manifest')
 eq(except(m.case,'id','ticks'),except(m.adapterCase,'id','ticks'),'Adapter must use same public case except id/horizon')
 check(m.requireZeroSeaOverlap===undefined||typeof m.requireZeroSeaOverlap==='boolean','Invalid zero-sea-overlap requirement')
 check(object(m.lanes)&&LANES.every(k=>typeof m.lanes[k]==='string'&&m.lanes[k].length>0)&&Object.keys(m.lanes).length===LANES.length,'Manifest requires exactly six local lane paths')
}
function labels(c,lane){
 const participants=new Set(c.participants),a=new Set(c.candidateSeatsA),adapter=lane.startsWith('adapter-'),second=lane.startsWith('mirror-b')
 return Array.from({length:c.seats},(_,i)=>adapter||participants.has(i)&&a.has(i)!==second?'candidate':'frozen')
}
function sampleTimes(tick,interval){
 const a=[]
 for(let t=interval;t<=tick;t+=interval)a.push(t)
 if(a.at(-1)!==tick)a.push(tick)
 return a
}
function validateSample(s,keys,where){
 check(object(s)&&integer(s.tick)&&s.tick>=0&&typeof s.dead==='boolean'&&typeof s.active==='boolean',where+': missing real sample state')
 check(nonnegative(s.liveScore)&&nonnegative(s.rawInvestment)&&(s.exitScore===null||nonnegative(s.exitScore)),where+': invalid score/exit units')
 check([s.workers,s.pop,s.pending,s.cap,s.era,s.studies,s.missions].every(count),where+': invalid growth/pop/age fields')
 check(vec(s.stock,5)&&vec(s.income,5,nonnegative)&&finite(s.spend)&&vec(s.productive,keys,count),where+': missing actual income/spend/stock/production evidence')
 if(s.exit!==null){
  check(object(s.exit)&&integer(s.exit.tick)&&s.exit.tick>=0&&s.exit.tick<=s.tick&&[s.exit.workers,s.exit.pop,s.exit.era].every(count),where+': invalid exit snapshot')
 }
 if(s.dead)check(s.exit!==null&&s.exitScore!==null,where+': defeated seat missing exit score/snapshot')
}
function counterMap(x,max,where){
 check(object(x)&&Object.values(x).every(count)&&sum(Object.values(x))<=max,where+': invalid counter map')
 return sum(Object.values(x))
}
function validateRow(r,i,l,op,tick,keys,where){
 check(object(r)&&r.seat===i&&r.label===l&&r.alliance===op.alliance,where+': wrong seat identity/label/alliance')
 check(count(r.liveTicks)&&r.liveTicks<=tick&&vec(r.shortage,3,x=>count(x)&&x<=r.liveTicks),where+': invalid live-seat pressure')
 for(const k of ['cashLowTicks','housingOnlyTicks','ceilingOnlyTicks','activeObjectiveTicks','missionActiveTicks','primaryDueIdleTicks','secondaryDueIdleTicks'])check(count(r[k])&&r[k]<=r.liveTicks,where+': invalid '+k)
 check(r.housingOnlyTicks+r.ceilingOnlyTicks<=r.liveTicks,where+': overlapping exclusive capacity counters')
 check(r.primaryDueIdleTicks+r.activeObjectiveTicks<=r.liveTicks&&r.secondaryDueIdleTicks+r.activeObjectiveTicks<=r.liveTicks,where+': due-idle and active counters conflict')
 for(const k of ['objectiveStarts','objectiveEnds','objectiveStageTransitions','missionStarts','missionEnds','missionCountTicks','peakMissions','seaStarts','primaryAndSeaSameTick','newSeaWhilePrimaryActive','peakPopulation','macroTransitions'])check(count(r[k]),where+': missing lifecycle counter '+k)
 check(r.objectiveEnds<=r.objectiveStarts&&r.missionEnds<=r.missionStarts,where+': lifecycle ends exceed starts')
 check(r.missionCountTicks>=r.missionActiveTicks,where+': inconsistent mission counters')
 check(r.seaStarts<=tick&&r.primaryAndSeaSameTick+r.newSeaWhilePrimaryActive<=r.seaStarts,where+': inconsistent sea lifecycle')
 check(counterMap(r.objectiveStageTicks,r.liveTicks,where+' objective')===r.activeObjectiveTicks,where+': stage time does not equal active time')
 counterMap(r.macroPhaseTicks,r.liveTicks,where+' macro phase')
 counterMap(r.macroFocusTicks,r.liveTicks,where+' macro focus')
 check(Array.isArray(r.carry)&&r.carry.length>0&&r.carry.every(x=>x===17.5||x===25),where+': worker carry changed/missing')
 check(Array.isArray(r.samples),where+': missing sample list')
 eq(r.samples.map(s=>s.tick),sampleTimes(tick,600),where+': incomplete sample timeline')
 for(const s of r.samples)validateSample(s,keys,where+' sample '+s.tick)
 eq(r.final,r.samples.at(-1),where+': final sample mismatch')
 check(nonnegative(r.score)&&r.score===(r.final.dead?r.final.exitScore:r.final.liveScore),where+': score not actual live/exit leaderboard value')
 check(object(r.ageTimes)&&['industrial','modern'].every(k=>integer(r.ageTimes[k])&&r.ageTimes[k]>=-1&&r.ageTimes[k]<=tick),where+': invalid age timestamps')
}
function validateCheckpoint(x,label,tick,where){
 check(object(x)&&x.label===label&&x.tick===tick&&HEX64.test(x.raw)&&HEX64.test(x.repeatRaw)&&HEX64.test(x.graph)&&integer(x.bytes)&&x.bytes>0&&integer(x.repeatBytes)&&x.repeatBytes>0&&integer(x.objects)&&x.objects>0,where+': missing checkpoint hash/size/object evidence')
 check(typeof x.rawRepeatEqual==='boolean'&&x.rawRepeatEqual===(x.raw===x.repeatRaw&&x.bytes===x.repeatBytes),where+': inconsistent raw repeat evidence')
}
function validateResult(r,lane,m){
 check(object(r)&&r.version===1&&r.node===m.node&&r.observed===true,lane+': wrong result version/Node/observer scope')
 eq(r.baseTree,m.baseTree,lane+': baseline tree mismatch');eq(r.candidateTree,m.candidateTree,lane+': candidate tree mismatch');eq(r.changed,m.changed,lane+': exact changed-leaf provenance mismatch')
 check(r.scoreUnits===SCORE,lane+': score units missing/wrong')
 const adapter=lane.startsWith('adapter-'),c=adapter?m.adapterCase:m.case,n=c.seats,expected=labels(c,lane)
 eq(except(r.case,'labels'),c,lane+': case/public setup mismatch')
 eq(r.case.labels,expected,lane+': candidate/frozen labels invalid')
 check(r.mode===(lane==='adapter-direct'?'candidate':'mixed'),lane+': wrong direct/mixed lane')
 check(typeof r.map==='string'&&r.map.length>0&&(!m.mapName||r.map===m.mapName),lane+': map identity mismatch')
 check(integer(r.tick)&&r.tick>0&&r.tick<=c.ticks&&integer(r.win)&&r.win>=-2&&r.win<n,lane+': invalid tick/winner')
 const outcome=r.win===-1?'horizon':r.win===-2?'draw':'terminal'
 check(r.outcome===outcome&&(r.win!==-1||r.tick===c.ticks),lane+': inconsistent terminal/censored evidence')
 check(vec(r.dispatchCounts,n,count),lane+': missing policy dispatch evidence')
 check(r.dispatchCounts.every(x=>lane==='adapter-direct'?x===0:x>0),lane+': direct/mixed dispatch mismatch')
 check(Array.isArray(r.opening)&&r.opening.length===n,lane+': missing opening setup')
 for(let i=0;i<n;i++){
  const op=r.opening[i],alliance=c.map===7?101+i%2:c.teams[i]?100+c.teams[i]:i
  check(object(op)&&op.id===i&&op.alliance===alliance&&op.civ===c.civs[i]&&vec(op.stock,5)&&[op.used,op.pending,op.cap,op.era,op.workers].every(count)&&nonnegative(op.score)&&(op.carry===17.5||op.carry===25),lane+': invalid opening seat '+i)
 }
 check(r.winningAlliance===(r.win>=0?r.opening[r.win].alliance:null),lane+': winner/alliance mismatch')
 if(c.teamHomogeneous&&!adapter){
  const participants=new Set(c.participants)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(r.opening[i].alliance===r.opening[j].alliance&&(participants.has(i)||participants.has(j)))check(participants.has(i)&&participants.has(j)&&expected[i]===expected[j],lane+': incomplete/mixed participating alliance')
 }
 check(Array.isArray(r.productiveKeys)&&r.productiveKeys.length>0&&new Set(r.productiveKeys).size===r.productiveKeys.length&&r.productiveKeys.every(k=>typeof k==='string'),lane+': missing productive metric schema')
 check(Array.isArray(r.rows)&&r.rows.length===n,lane+': incomplete seat telemetry')
 for(let i=0;i<n;i++)validateRow(r.rows[i],i,expected[i],r.opening[i],r.tick,r.productiveKeys.length,lane+' seat '+i)
 if(m.requireZeroSeaOverlap)check(r.rows.every(p=>p.primaryAndSeaSameTick===0&&p.newSeaWhilePrimaryActive===0),lane+': declared zero-sea-overlap invariant failed')
 const expectedChecks=[['opening',0]]
 for(let t=1200;t<=r.tick;t+=1200)expectedChecks.push(['checkpoint',t])
 expectedChecks.push(['final',r.tick])
 check(Array.isArray(r.checkpoints)&&r.checkpoints.length===expectedChecks.length,lane+': incomplete full-state checkpoint evidence')
 for(let i=0;i<expectedChecks.length;i++)validateCheckpoint(r.checkpoints[i],...expectedChecks[i],lane+' checkpoint '+i)
 const s=r.continuation
 check(object(s)&&integer(s.objects)&&s.objects>0&&HEX64.test(s.graph)&&typeof s.rawEqual==='boolean'&&typeof s.terminalInert==='boolean'&&integer(s.tick),lane+': missing saved-continuation evidence')
 check(r.win===-1?!s.terminalInert&&s.tick>r.tick&&s.tick<=r.tick+60:s.terminalInert&&s.tick===r.tick,lane+': invalid saved-continuation horizon/terminal evidence')
 check(count(r.ms),lane+': invalid wall-time field')
}
function crossParity(a,b,reason,{ignoreLabels=false,ignoreDispatch=false}={}){
 if(!ignoreDispatch)eq(a.dispatchCounts,b.dispatchCounts,reason+': commander invocation counts')
 eq(a.tick,b.tick,reason+': reached horizon');eq(a.win,b.win,reason+': actual result');eq(a.outcome,b.outcome,reason+': terminal status')
 eq(a.opening,b.opening,reason+': public opening')
 const graph=r=>r.checkpoints.map(x=>({label:x.label,tick:x.tick,graph:x.graph,objects:x.objects}))
 eq(graph(a),graph(b),reason+': complete ordered decoded checkpoint graph')
 const restored=r=>except(r.continuation,'rawEqual')
 eq(restored(a),restored(b),reason+': restored full state')
 const receipts=r=>ignoreLabels?r.rows.map(x=>except(x,'label')):r.rows
 eq(receipts(a),receipts(b),reason+': exact seat accounting/lifecycle receipts')
 const rawMismatches=a.checkpoints.flatMap((x,i)=>{
  const y=b.checkpoints[i],match=[x.raw,x.repeatRaw].some(h=>h===y.raw||h===y.repeatRaw)
  return match?[]:[{label:x.label,tick:x.tick,a:[x.raw,x.repeatRaw],b:[y.raw,y.repeatRaw]}]
 })
 return {reason,orderedDecodedEqual:true,seatReceiptsEqual:true,restoredEqual:true,rawEqual:rawMismatches.length===0,rawMismatches,individualRestoreRawEqual:[a.continuation.rawEqual,b.continuation.rawEqual],finalGraph:a.checkpoints.at(-1).graph,restoredGraph:a.continuation.graph}
}
function aggregateCounter(rows,key){
 const out=Object.create(null)
 for(const r of rows)for(const [k,v] of Object.entries(r[key]))out[k]=(out[k]||0)+v
 return out
}
function group(rows){
 const n=rows.length,live=sum(rows,r=>r.liveTicks),total=f=>sum(rows,f),pct=f=>live?100*total(f)/live:null
 check(n>0,'Empty participating policy cohort')
 const score=total(r=>r.score),income=[0,1,2,3,4].map(k=>total(r=>r.final.income[k]))
 return {n,score,meanScore:score/n,workers:total(r=>r.final.workers),population:total(r=>r.final.pop),studies:total(r=>r.final.studies),era2:rows.filter(r=>r.final.era>=2).length,dead:rows.filter(r=>r.final.dead).length,
  liveTicks:live,actualIncome:income,actualSpent:total(r=>r.final.spend),lowStockPct:[0,1,2].map(k=>pct(r=>r.shortage[k])),cashLowPct:pct(r=>r.cashLowTicks),housingOnlyPct:pct(r=>r.housingOnlyTicks),ceilingOnlyPct:pct(r=>r.ceilingOnlyTicks),
  objectiveStarts:total(r=>r.objectiveStarts),objectiveEnds:total(r=>r.objectiveEnds),objectiveActiveTicks:total(r=>r.activeObjectiveTicks),objectiveStageTransitions:total(r=>r.objectiveStageTransitions),objectiveStageTicks:aggregateCounter(rows,'objectiveStageTicks'),
  missionStarts:total(r=>r.missionStarts),missionEnds:total(r=>r.missionEnds),missionActiveTicks:total(r=>r.missionActiveTicks),missionCountTicks:total(r=>r.missionCountTicks),
  seaStarts:total(r=>r.seaStarts),primaryAndSeaSameTick:total(r=>r.primaryAndSeaSameTick),newSeaWhilePrimaryActive:total(r=>r.newSeaWhilePrimaryActive),primaryDueIdleTicks:total(r=>r.primaryDueIdleTicks),secondaryDueIdleTicks:total(r=>r.secondaryDueIdleTicks),
  macroPhaseTicks:aggregateCounter(rows,'macroPhaseTicks'),macroFocusTicks:aggregateCounter(rows,'macroFocusTicks'),productiveSites:Array.from({length:rows[0].final.productive.length},(_,i)=>total(r=>r.final.productive[i]))}
}
function game(r,c){
 const included=new Set(c.participants),cohort=label=>group(r.rows.filter(p=>included.has(p.seat)&&p.label===label))
 const candidate=cohort('candidate'),frozen=cohort('frozen'),outsideRows=r.rows.filter(p=>!included.has(p.seat)),outsideMask=outsideRows.length?group(outsideRows):null
 const terminalLabel=r.win<0?null:included.has(r.win)?r.rows[r.win].label:'outside-mask'
 return {tick:r.tick,budget:c.ticks,victoryRule:c.victory||'conquest',outcome:r.outcome,horizonCensored:r.outcome==='horizon',winningSeat:r.win>=0?r.win:null,winningAlliance:r.winningAlliance,terminalLabel,
  candidate,frozen,outsideMask,meanScoreRatio:frozen.meanScore>0?candidate.meanScore/frozen.meanScore:null,finalGraph:r.checkpoints.at(-1).graph,restoredGraph:r.continuation.graph,wallMs:r.ms}
}
function crossover(r){return {score:r.score,dead:r.final.dead,exitScore:r.final.exitScore,exit:r.final.exit,workers:r.final.workers,population:r.final.pop,era:r.final.era,studies:r.final.studies,actualIncome:r.final.income,actualSpent:r.final.spend,liveTicks:r.liveTicks,lowStock:r.shortage,objectiveStarts:r.objectiveStarts,objectiveEnds:r.objectiveEnds,objectiveActiveTicks:r.activeObjectiveTicks,missionStarts:r.missionStarts,missionEnds:r.missionEnds,seaStarts:r.seaStarts,primaryAndSeaSameTick:r.primaryAndSeaSameTick,newSeaWhilePrimaryActive:r.newSeaWhilePrimaryActive}}
export function aggregate(m,reports){
 validateManifest(m)
 check(object(reports)&&LANES.every(k=>own(reports,k))&&Object.keys(reports).length===LANES.length,'Incomplete/extra matrix result lanes')
 for(const lane of LANES)validateResult(reports[lane],lane,m)
 const a=reports['mirror-a'],b=reports['mirror-b'],ar=reports['mirror-a-repeat'],br=reports['mirror-b-repeat'],direct=reports['adapter-direct'],mixed=reports['adapter-mixed']
 for(const lane of LANES){
  const x=reports[lane]
  eq(x.opening,a.opening,lane+': same public opening required')
  eq(x.map,a.map,lane+': same public map required')
  eq(x.productiveKeys,a.productiveKeys,lane+': same metric keys required')
  eq([x.checkpoints[0].graph,x.checkpoints[0].objects],[a.checkpoints[0].graph,a.checkpoints[0].objects],lane+': initial decoded World differs; policy labels must be external')
 }
 const parity=[crossParity(a,ar,'Repeated mixed A'),crossParity(b,br,'Repeated mixed B'),crossParity(direct,mixed,'All-candidate mixed adapter vs direct engine',{ignoreDispatch:true})]
 if(m.baseTree===m.candidateTree)parity.push(crossParity(a,b,'Same-source mirror labels',{ignoreLabels:true}))
 const x=game(a,m.case),y=game(b,m.case),ratios=[x.meanScoreRatio,y.meanScoreRatio]
 const pairedLog=ratios.every(r=>r!==null&&r>0)?(Math.log(ratios[0])+Math.log(ratios[1]))/2:null,pairedRatio=pairedLog===null?null:Math.exp(pairedLog)
 if(m.baseTree===m.candidateTree&&pairedRatio!==null)check(Math.abs(pairedRatio-1)<1e-12,'Same-source score ratio must be 1')
 const candidateRows=[],frozenRows=[]
 const slots=m.case.participants.map(i=>{
  const cand=a.rows[i].label==='candidate'?a.rows[i]:b.rows[i],old=a.rows[i].label==='frozen'?a.rows[i]:b.rows[i]
  candidateRows.push(cand);frozenRows.push(old)
  check(cand.label==='candidate'&&old.label==='frozen','Crossover did not invert policy at seat '+i)
  return {seat:i,alliance:cand.alliance,civ:a.opening[i].civ,candidate:crossover(cand),frozen:crossover(old),scoreRatio:old.score>0?cand.score/old.score:null}
 })
 const crossMatched={candidate:group(candidateRows),frozen:group(frozenRows)}
 const games=[x,y],terminal={candidate:games.filter(g=>g.terminalLabel==='candidate').length,frozen:games.filter(g=>g.terminalLabel==='frozen').length,outsideMask:games.filter(g=>g.terminalLabel==='outside-mask').length,draw:games.filter(g=>g.outcome==='draw').length,horizonCensored:games.filter(g=>g.horizonCensored).length}
 return {valid:true,version:1,node:m.node,baseTree:m.baseTree,candidateTree:m.candidateTree,changed:m.changed,case:m.case,adapterCase:m.adapterCase,scoreUnits:SCORE,parity,
  observedReceiptScope:'Existing per-seat credited income, spend, live economic pressures and aggregate scheduled game lifecycle; not individual command-payment receipts',
  independentBlocks:1,pairedLogScoreRatio:pairedLog,pairedGeometricScoreRatio:pairedRatio,seatCrossoverMedianRatio:median(slots.map(s=>s.scoreRatio)),terminal,
  conclusion:'One mirrored block only. Score leads at an unreached terminal result are censored comparisons, never wins. No automatic strength/release verdict.',
  games,slots,crossMatched,adapter: {tick:direct.tick,outcome:direct.outcome,finalGraph:direct.checkpoints.at(-1).graph,restoredGraph:direct.continuation.graph,wallMs:[direct.ms,mixed.ms]},provenance:m.provenance??null}
}
function main(){
 const args=process.argv.slice(2),p=args[0]==='--manifest'?args[1]:args[0]
 check(typeof p==='string'&&p.length>0,'Usage: node tools/conquest_tournament_aggregate.mjs --manifest MANIFEST.json')
 const path=resolve(p),m=JSON.parse(readText(path))
 validateManifest(m)
 const reports={}
 for(const lane of LANES)reports[lane]=extractLane(readText(resolve(dirname(path),m.lanes[lane])),lane)
 return aggregate(m,reports)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{console.log(JSON.stringify(main(),null,2))}
 catch(e){console.log(JSON.stringify({valid:false,error:String(e.message||e).slice(0,1200)},null,2));process.exitCode=1}
}
