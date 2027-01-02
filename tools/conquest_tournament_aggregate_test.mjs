import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {aggregate,extractLane} from './conquest_tournament_aggregate.mjs'
// These are deliberately synthetic JSON examples of the verified #721 schema.
// No engine, World, simulation or real strategy candidate is used by this test.
// The equal-source odd-cohort score arithmetic uses the prior verified score
// example (2119 vs1042, then1042 vs2119 across normalized cohorts), not invented
// match results or a claim that these synthetic hashes are game states.
const lanes=['mirror-a','mirror-b','mirror-a-repeat','mirror-b-repeat','adapter-direct','adapter-mixed']
const sha=c=>c.repeat(64),git=c=>c.repeat(40)
const caseBase={id:'synthetic-mirror',map:12,size:1,seed:29342,seats:4,ticks:100,teams:[0,0,0,0],civs:[0,1,2,3],participants:[0,1,2],candidateSeatsA:[0,2],hard:true,conquest:true,peace:false,victory:'conquest',minutes:30}
const manifest={version:1,node:'v22.17.0',baseTree:git('a'),candidateTree:git('b'),changed:[{file:'warfare.mjs',before:git('c'),after:git('d')}],case:caseBase,adapterCase:{...caseBase,id:'synthetic-adapter',ticks:60},lanes:Object.fromEntries(lanes.map(x=>[x,x+'.json'])),requireZeroSeaOverlap:true}
const opening=Array.from({length:4},(_,i)=>({id:i,alliance:i,civ:i,stock:[5500,3800,3800,2200,2600],used:28,pending:0,cap:102,carry:17.5,era:1,score:1000,workers:8}))
const cp=(label,tick,graph,raw)=>({label,tick,graph:sha(graph),raw:sha(raw),repeatRaw:sha(raw),bytes:600,repeatBytes:600,rawRepeatEqual:true,objects:20})
const labelsA=['candidate','frozen','candidate','frozen'],labelsB=['frozen','candidate','frozen','frozen'],labelsAll=Array(4).fill('candidate')
function row(i,label,score,tick,dead=false,sea=0){
 const exit=dead?{tick:tick-5,workers:8,pop:31,era:1}:null
 const final={tick,dead,liveScore:dead?0:score,rawInvestment:dead?0:score*10,exitScore:dead?score:null,exit,workers:dead?0:9,pop:dead?0:31,pending:0,cap:102,era:1,studies:11,stock:[100,100,100,800,700],spend:1000,income:[50,60,70,80,90],productive:[1,1,0],active:false,missions:0}
 return {seat:i,liveTicks:dead?tick-5:tick,shortage:[2,3,4],cashLowTicks:0,housingOnlyTicks:0,ceilingOnlyTicks:0,activeObjectiveTicks:0,objectiveStarts:0,objectiveEnds:0,objectiveStageTicks:{},objectiveStageTransitions:0,missionStarts:0,missionEnds:0,missionActiveTicks:0,missionCountTicks:0,peakMissions:0,seaStarts:sea,primaryAndSeaSameTick:0,newSeaWhilePrimaryActive:0,primaryDueIdleTicks:0,secondaryDueIdleTicks:0,peakPopulation:31,macroPhaseTicks:{},macroFocusTicks:{},macroTransitions:0,carry:[17.5],samples:[structuredClone(final)],label,alliance:i,final,score,ageTimes:{industrial:0,modern:-1}}
}
function result(m,c,mode,labels,scores,{win=-1,tick=c.ticks,tag='e',raw='a',dead=[],sea=[0,0,0,0]}={}){
 return {version:1,node:m.node,baseTree:m.baseTree,candidateTree:m.candidateTree,changed:structuredClone(m.changed),map:'River Valley',case:{...structuredClone(c),labels:labels.slice()},mode,observed:true,opening:structuredClone(opening),productiveKeys:['hq','townCenter','field'],scoreUnits:'existing public scoreboard points (exit snapshot for defeated seats)',tick,win,outcome:win===-1?'horizon':win===-2?'draw':'terminal',winningAlliance:win>=0?win:null,dispatchCounts:Array(4).fill(mode==='candidate'?0:5),rows:scores.map((s,i)=>row(i,labels[i],s,tick,dead.includes(i),sea[i])),checkpoints:[cp('opening',0,'0','1'),cp('final',tick,tag,raw)],continuation:{tick:win===-1?tick+60:tick,terminalInert:win!==-1,rawEqual:true,graph:sha(tag==='e'?'f':'e'),objects:20},ms:100}
}
function inputs(m=manifest,same=false){
 const scoresA=same?[1055,1042,1064,1090]:[120,100,180,999],scoresB=same?scoresA:[100,160,150,888]
 const a=result(m,m.case,'mixed',labelsA,scoresA,{tag:'e',sea:[1,0,0,0]})
 const b=result(m,m.case,'mixed',labelsB,scoresB,{tag:same?'e':'f',sea:[1,0,0,0]})
 const d=result(m,m.adapterCase,'candidate',labelsAll,[100,100,100,100],{tag:'2'})
 const s=structuredClone(d);s.mode='mixed';s.dispatchCounts=[3,3,3,3]
 return {'mirror-a':a,'mirror-b':b,'mirror-a-repeat':structuredClone(a),'mirror-b-repeat':structuredClone(b),'adapter-direct':d,'adapter-mixed':s}
}
const m=structuredClone(manifest),r=inputs(m)
const q=aggregate(m,r)
assert.equal(q.valid,true);assert.equal(q.independentBlocks,1)
assert.deepEqual(q.games.map(g=>[g.candidate.n,g.frozen.n]),[[2,1],[1,2]])
assert.deepEqual(q.games.map(g=>[g.candidate.score,g.frozen.score]),[[300,100],[160,250]])
assert.deepEqual(q.games.map(g=>g.outsideMask.score),[999,888])
assert.deepEqual([q.crossMatched.candidate.score,q.crossMatched.frozen.score],[460,350])
assert(Math.abs(q.pairedGeometricScoreRatio-Math.sqrt(1.5*1.28))<1e-12)
assert.equal(q.seatCrossoverMedianRatio,1.2)
assert.deepEqual(q.terminal,{candidate:0,frozen:0,outsideMask:0,draw:0,horizonCensored:2})
assert.equal(q.games[0].candidate.seaStarts,1)
assert.equal(q.games[1].frozen.seaStarts,1)
assert(q.parity.every(p=>p.orderedDecodedEqual&&p.seatReceiptsEqual&&p.restoredEqual&&p.rawEqual))
const same=structuredClone(m);same.candidateTree=same.baseTree;same.changed=[]
const fixture=aggregate(same,inputs(same,true))
assert.deepEqual(fixture.games.map(g=>[g.candidate.score,g.frozen.score]),[[2119,1042],[1042,2119]])
assert(Math.abs(fixture.pairedGeometricScoreRatio-1)<1e-12);assert.equal(fixture.seatCrossoverMedianRatio,1)
assert.equal(fixture.parity.length,4)
// Raw V8 representation may vary despite identical decoded graph.
const raw=inputs(m);raw['mirror-a-repeat'].checkpoints[1].raw=sha('9');raw['mirror-a-repeat'].checkpoints[1].repeatRaw=sha('9')
const diag=aggregate(m,raw);assert.equal(diag.parity[0].rawEqual,false);assert.equal(diag.parity[0].rawMismatches.length,1)
// Distinguish an actual terminal winner/exit score from a censored score lead.
const terminal=inputs(m)
terminal['mirror-b']=result(m,m.case,'mixed',labelsB,[100,160,150,888],{tag:'f',win:1,tick:90,dead:[0,2]})
terminal['mirror-b-repeat']=structuredClone(terminal['mirror-b'])
const t=aggregate(m,terminal);assert.deepEqual(t.terminal,{candidate:1,frozen:0,outsideMask:0,draw:0,horizonCensored:1});assert.equal(t.games[1].terminalLabel,'candidate');assert.equal(t.slots[0].frozen.score,100);assert.equal(t.slots[0].frozen.exitScore,100)
const outside=inputs(m);outside['mirror-b']=result(m,m.case,'mixed',labelsB,[100,160,150,888],{tag:'f',win:3,tick:90});outside['mirror-b-repeat']=structuredClone(outside['mirror-b'])
assert.equal(aggregate(m,outside).terminal.outsideMask,1)
const time=structuredClone(m);time.case.victory='time';time.case.minutes=15;time.adapterCase.victory='time';time.adapterCase.minutes=15
assert.equal(aggregate(time,inputs(time)).games[0].victoryRule,'time')
// Mixed log extraction: timestamped pretty JSON; no execution or scraping.
const prefix=s=>'2027-01-02T06:00:00.1234567Z '+s
const block=(lane,x)=>['AON_RESULT_START '+lane,...JSON.stringify(x,null,2).split('\n'),'AON_RESULT_END '+lane].map(prefix).join('\n')
const logs='setup complete\n'+block('mirror-b',r['mirror-b'])+'\n'+block('mirror-a',r['mirror-a'])+'\npost cleanup'
assert.deepEqual(extractLane(logs,'mirror-a'),r['mirror-a'])
assert.deepEqual(extractLane(JSON.stringify(r['mirror-b']),'mirror-b'),r['mirror-b'])
assert.throws(()=>extractLane(logs,'adapter-mixed'),/Missing result block/)
assert.throws(()=>extractLane(block('mirror-a',r['mirror-a'])+'\n'+block('mirror-a',r['mirror-a']),'mirror-a'),/Duplicate/)
assert.throws(()=>extractLane('AON_RESULT_START mirror-a\n{}','mirror-a'),/Unclosed/)
assert.throws(()=>extractLane('AON_RESULT_START mirror-a\n{}\nAON_RESULT_END mirror-b','mirror-a'),/Unmatched/)
assert.throws(()=>extractLane('AON_RESULT_START mirror-a\n{\nAON_RESULT_END mirror-a','mirror-a'),/Malformed/)
const invalid=(change,pattern)=>{const x=inputs(m);change(x);assert.throws(()=>aggregate(m,x),pattern)}
invalid(x=>delete x['mirror-b-repeat'],/Incomplete/)
invalid(x=>{x['mirror-a'].case.labels[3]='candidate'},/labels invalid/)
invalid(x=>{x['mirror-a'].candidateTree=git('9')},/candidate tree mismatch/)
invalid(x=>{x['mirror-b'].changed[0].after=git('9')},/changed-leaf provenance/)
invalid(x=>{x['mirror-a'].case.seed++},/case\/public setup mismatch/)
invalid(x=>{x['mirror-b'].opening[0].stock[0]++},/same public opening/)
invalid(x=>{x['mirror-a-repeat'].checkpoints.pop()},/incomplete full-state checkpoint/)
invalid(x=>{x['mirror-a-repeat'].checkpoints[1].graph=sha('9')},/complete ordered decoded/)
invalid(x=>{x['mirror-b-repeat'].rows[0].final.income[0]++;x['mirror-b-repeat'].rows[0].samples[0].income[0]++},/exact seat accounting/)
invalid(x=>{x['mirror-b-repeat'].rows[0].final.spend++;x['mirror-b-repeat'].rows[0].samples[0].spend++},/exact seat accounting/)
invalid(x=>{x['mirror-a-repeat'].dispatchCounts[0]++},/invocation counts/)
invalid(x=>{x['adapter-mixed'].continuation.graph=sha('9')},/restored full state/)
invalid(x=>{x['adapter-direct'].dispatchCounts[0]=1},/direct\/mixed dispatch/)
invalid(x=>{x['mirror-a'].outcome='terminal'},/inconsistent terminal/)
invalid(x=>{x['mirror-a'].tick=90},/inconsistent terminal/)
invalid(x=>{x['mirror-a'].rows[0].score=1},/score not actual/)
invalid(x=>{x['mirror-a'].rows[0].seaStarts=1;x['mirror-a'].rows[0].primaryAndSeaSameTick=1},/zero-sea-overlap/)
invalid(x=>{x['mirror-a'].rows[0].seaStarts=1;x['mirror-a'].rows[0].newSeaWhilePrimaryActive=2},/inconsistent sea/)
invalid(x=>{x['mirror-a'].rows[0].carry.push(99)},/worker carry/)
invalid(x=>{x['mirror-a'].continuation.terminalInert=true},/saved-continuation horizon/)
// Exercise the real CLI with local timestamped JSON logs and nonzero failure.
const tmp=fs.mkdtempSync(resolve(tmpdir(),'aon-aggregate-test-'))
try{
 const cli=fileURLToPath(new URL('./conquest_tournament_aggregate.mjs',import.meta.url)),manifestPath=resolve(tmp,'manifest.json')
 fs.writeFileSync(manifestPath,JSON.stringify(m))
 for(const lane of lanes)fs.writeFileSync(resolve(tmp,m.lanes[lane]),block(lane,r[lane]))
 const run=()=>spawnSync(process.execPath,[cli,'--manifest',manifestPath],{encoding:'utf8'})
 const pass=run();assert.equal(pass.status,0,pass.stderr);const output=JSON.parse(pass.stdout)
 assert.equal(output.valid,true);assert.equal(output.pairedGeometricScoreRatio,q.pairedGeometricScoreRatio)
 fs.writeFileSync(resolve(tmp,m.lanes['mirror-a-repeat']),block('mirror-a-repeat',r['mirror-a-repeat'])+'\n'+block('mirror-a-repeat',r['mirror-a-repeat']))
 const bad=run();assert.equal(bad.status,1);const error=JSON.parse(bad.stdout);assert.equal(error.valid,false);assert.match(error.error,/Duplicate result/);assert(!('pairedGeometricScoreRatio' in error))
 fs.unlinkSync(resolve(tmp,m.lanes['mirror-a-repeat']))
 const missing=run();assert.equal(missing.status,1);assert.equal(JSON.parse(missing.stdout).valid,false)
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log('PASS: actual local CLI parse/valid/invalid/missing evidence; synthetic distributed marker/schema, exact repeat/adapter and receipt guards, raw-context reporting, odd-cohort normalization against prior verified score arithmetic, terminal/exit/censored semantics. No game simulation was run.')
