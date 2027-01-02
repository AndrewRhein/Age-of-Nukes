import assert from 'node:assert/strict'
import {createPopulationObservation} from './conquest_population_target_observer.mjs'
import {cpus,totalmem,availableParallelism,release,arch} from 'node:os'
import fs from 'node:fs'
import {resolve,relative,basename,dirname} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {deserialize} from 'node:v8'
import {registerHooks} from 'node:module'
import {performance} from 'node:perf_hooks'

const spec=JSON.parse(process.env.AON_TOURNAMENT_SPEC||'{}')
delete process.env.AON_TOURNAMENT_SPEC // labels belong only to the test dispatcher
assert.equal(process.version,'v22.17.0','Use pinned Node22.17.0')
assert.equal(process.env.CIVS,'none','Use frozen built-in roster unless separately validated')
const base=resolve(spec.base),cand=resolve(spec.candidate||base)
const sha=(buf,alg='sha256')=>createHash(alg).update(buf).digest('hex')
const blob=buf=>sha(Buffer.concat([Buffer.from('blob '+buf.length+'\0'),buf]),'sha1')
function scan(root) {
 const entries=fs.readdirSync(root,{withFileTypes:true})
 const files=new Map(),parts=[]
 for(const ent of entries.sort((a,b)=>Buffer.from(a.name).compare(Buffer.from(b.name)))) {
  assert(ent.isFile(),'Only flat regular engine files allowed: '+ent.name)
  const name=ent.name,path=resolve(root,name),buf=fs.readFileSync(path),mode=(fs.statSync(path).mode&0o111)?'100755':'100644',hash=blob(buf)
  files.set(name,{buf,hash,mode})
  parts.push(Buffer.from(mode+' '+name+'\0'),Buffer.from(hash,'hex'))
 }
 const tree=Buffer.concat(parts)
 return {files,tree:sha(Buffer.concat([Buffer.from('tree '+tree.length+'\0'),tree]),'sha1')}
}
const a=scan(base),b=scan(cand)
if(spec.baseTree)assert.equal(a.tree,spec.baseTree,'Frozen baseline tree mismatch')
if(spec.candidateTree)assert.equal(b.tree,spec.candidateTree,'Candidate tree mismatch')
const changed=[...new Set([...a.files.keys(),...b.files.keys()])].filter(k=>a.files.get(k)?.hash!==b.files.get(k)?.hash||a.files.get(k)?.mode!==b.files.get(k)?.mode).sort()
const allowed=new Set(spec.allowedPolicyFiles||['commander.mjs','city.mjs','forces.mjs','warfare.mjs','civilian_macro.mjs'])
const sharedRules=new Set(['sim.mjs','roster.mjs','maps.mjs','islands.mjs','geographic_maps.mjs','rules.mjs','save.mjs','clone.mjs','results.mjs','investment.mjs','economy.mjs','gathering.mjs','trade.mjs','bridge.mjs','civ_list.mjs','handicaps.mjs'])
assert([...allowed].every(x=>/^[A-Za-z0-9_]+\.mjs$/.test(x)&&!sharedRules.has(x)),'Allowlist cannot contain shared rule files')
assert(changed.every(k=>allowed.has(k)&&b.files.has(k)),'Candidate changes non-policy file or removes existing file: '+changed.join(','))
const difference=changed.map(k=>({file:k,before:a.files.get(k)?.hash??null,after:b.files.get(k).hash}))
const caseSpec=spec.case
assert(caseSpec&&Number.isInteger(caseSpec.seats)&&caseSpec.seats>=2&&caseSpec.seats<=12)
assert(Number.isInteger(caseSpec.map)&&caseSpec.map>=0&&caseSpec.map<18)
assert(Number.isInteger(caseSpec.size)&&caseSpec.size>=0&&caseSpec.size<6)
assert(Number.isSafeInteger(caseSpec.seed)&&caseSpec.seed>=0&&caseSpec.seed<=0xffffffff)
assert(Number.isInteger(caseSpec.ticks)&&caseSpec.ticks>0&&caseSpec.ticks<=180000)
const n=caseSpec.seats,labels=caseSpec.labels||Array(n).fill('frozen')
assert(labels.length===n&&labels.every(x=>x==='frozen'||x==='candidate'))
const teams=caseSpec.teams||Array(n).fill(0),civs=caseSpec.civs||Array.from({length:n},(_,i)=>i%9)
assert(teams.length===n&&civs.length===n&&teams.every(t=>Number.isInteger(t)&&t>=0&&t<=6)&&civs.every(c=>Number.isInteger(c)&&c>=0&&c<9))
const url=(root,k)=>pathToFileURL(resolve(root,k)).href
const baseCommander=url(base,'commander.mjs'),candCommander=url(cand,'commander.mjs')+'?aonTournamentCandidate=1'
assert(spec.direct===undefined||spec.direct==='frozen'||spec.direct==='candidate','Direct mode must select frozen or candidate')
if(spec.direct)assert(labels.every(x=>x===spec.direct),'Direct mode must label every seat as the direct policy')
const routeKey='__aonTournamentPolicy'
const textOf=(tree,file)=>tree.files.get(file).buf.toString('utf8')
function region(s,start,end) {
 const i=s.indexOf(start),j=s.indexOf(end,i+start.length)
 assert(i>=0&&j>i&&s.indexOf(start,i+start.length)<0,'Cannot isolate exact shared definition: '+start)
 return s.slice(i,j)
}
let candidateCommand=null,dispatchCounts=Array(n).fill(0)
if(!spec.direct) {
 // A changed policy module may depend on shared engine modules, but the
 // World, RNG, command path, save code, map, rules and roster stay baseline.
 const alias='?aonTournamentCandidate=1'
 let shareStyles=null
 if(changed.includes('forces.mjs')) {
  const x=region(textOf(a,'forces.mjs'),'export const styles=','export function raiseForces(')
  const y=region(textOf(b,'forces.mjs'),'export const styles=','export function raiseForces(')
  assert.equal(x,y,'Cannot mix changed style definitions: save identity would differ')
  shareStyles=y
 }
 const x=region(textOf(a,'commander.mjs'),'export function landTest(','export function commandBase(')
 const y=region(textOf(b,'commander.mjs'),'export function landTest(','export function commandBase(')
 assert.equal(x,y,'Cannot mix changed landTest closure: save restoration uses frozen definition')
 registerHooks({
  resolve(s,ctx,next) {
   const parent=ctx.parentURL
   if(parent?.endsWith(alias)&&s.startsWith('./')) {
    const name=basename(fileURLToPath(new URL(s,parent)))
    assert(!s.includes('..')&&/^\.\/[A-Za-z0-9_.-]+\.mjs$/.test(s),'Unsupported candidate relative import: '+s)
    if(name==='commander.mjs'||changed.includes(name))return {url:url(cand,name)+alias,shortCircuit:true}
    assert(a.files.has(name),'Candidate import is not a frozen engine module: '+name)
    return {url:url(base,name),shortCircuit:true}
   }
   if(parent?.endsWith(alias))assert(shareStyles&&s===url(base,'forces.mjs'),'Candidate policy imported non-engine dependency: '+s)
   return next(s,ctx)
  },
  load(u,ctx,next) {
   const r=next(u,ctx)
   if(u===baseCommander) {
    const src=String(r.source),needle='export function commandBase('
    assert(src.split(needle).length===2)
    const repl=src.replace(needle,'function frozenCommandBase(')
    return {...r,source:repl+'\nexport function commandBase(w,p){return globalThis.'+routeKey+'(frozenCommandBase,w,p)}\n'}
   }
   if(shareStyles&&u===url(cand,'forces.mjs')+alias) {
    const src=String(r.source)
    assert(src.split(shareStyles).length===2)
    return {...r,source:src.replace(shareStyles,'import {styles} from '+JSON.stringify(url(base,'forces.mjs'))+'\nexport {styles}\n')}
   }
   return r
  }
 })
 globalThis[routeKey]=(frozen,w,p)=>{
  assert(Number.isInteger(p.id)&&p.id>=0&&p.id<n)
  dispatchCounts[p.id]++
  if(labels[p.id]==='candidate'){assert(candidateCommand);return candidateCommand(w,p)}
  return frozen(w,p)
 }
}
const directRoot=spec.direct==='candidate'?cand:base
const engine=spec.direct?directRoot:base
const {World,maps,useSize}=await import(url(engine,'sim.mjs'))
const {types}=await import(url(engine,'roster.mjs'))
const {normalizedAiTargets}=await import(url(engine,'handicaps.mjs'))
const {Results}=await import(url(engine,'results.mjs'))
const {encode,decode}=await import(url(engine,'save.mjs'))
const {capacity}=await import(url(engine,'gathering.mjs'))
const {scores}=await import(url(engine,'investment.mjs'))
const {POPS,MINUTES}=await import(url(engine,'lobby.mjs'))
const publicScore=(w,p)=>scores(w,p.id).reduce((a,b)=>a+b,0)
if(!spec.direct)candidateCommand=(await import(candCommander)).commandBase
const victory=caseSpec.victory||'conquest',minutes=caseSpec.minutes??30
assert(['conquest','time'].includes(victory)&&MINUTES.includes(minutes),'Use ordinary lobby victory and time options')
assert(POPS.includes(caseSpec.pop??500),'Use ordinary lobby population option')
assert(Number.isInteger(caseSpec.resources??1)&&(caseSpec.resources??1)>=0&&(caseSpec.resources??1)<4)
assert(Number.isInteger(caseSpec.era??0)&&(caseSpec.era??0)>=0&&(caseSpec.era??0)<4)
assert(caseSpec.map<15||caseSpec.size===5,'Geographic maps must use the ordinary Colossal selection')
const room={mode:1,conquest:caseSpec.conquest!==false,watch:true,players:Array.from({length:n},(_,i)=>({name:'P'+i,civ:civs[i],color:i,bot:true,team:teams[i]})),map:caseSpec.map,size:caseSpec.size,seed:caseSpec.seed,hard:caseSpec.hard!==false,peace:!!caseSpec.peace,resources:caseSpec.resources??1,era:caseSpec.era??0,pop:caseSpec.pop??500,victory,minutes,reveal:0,speed:1,god:false}
if(caseSpec.conquest===false)room.mode=0
assert(spec.direct==='frozen'&&spec.observe===true&&changed.length===0&&room.watch&&room.mode===1&&room.conquest&&room.hard&&!room.peace&&room.pop===500&&n===8,'Only frozen ordinary local Watch fixture allowed')
assert(spec.planningTarget===null||spec.planningTarget===300,'Only approved AUTO or 300 native local option')
const target=spec.planningTarget??240
if(spec.planningTarget!==null){room.aiTargets=normalizedAiTargets(Array(n).fill(spec.planningTarget),room.players);assert.deepEqual(room.aiTargets,Array(n).fill(300))}
else assert(!Object.hasOwn(room,'aiTargets'))
const start=performance.now(),cpuStart=process.cpuUsage()
const w=new World(room);w.results=new Results(w)
if(caseSpec.teamHomogeneous)for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(w.alliance[i]===w.alliance[j])assert.equal(labels[i],labels[j],'Teams must have homogeneous policy')
const opening=w.players.map(p=>({id:p.id,alliance:w.alliance[p.id],civ:civs[p.id],stock:p.stock.slice(),used:p.used,pending:p.pending,cap:p.cap,carry:capacity(p),era:p.era,score:publicScore(w,p),workers:w.owned.filter(o=>o.i===p.id&&o.hp>0&&o.k==='worker').length}))
const rows=w.players.map(p=>({seat:p.id,liveTicks:0,shortage:[0,0,0],cashLowTicks:0,housingOnlyTicks:0,ceilingOnlyTicks:0,activeObjectiveTicks:0,objectiveStarts:0,objectiveEnds:0,objectiveStageTicks:{},objectiveStageTransitions:0,missionStarts:0,missionEnds:0,missionActiveTicks:0,missionCountTicks:0,peakMissions:0,seaStarts:0,primaryAndSeaSameTick:0,newSeaWhilePrimaryActive:0,primaryDueIdleTicks:0,secondaryDueIdleTicks:0,peakPopulation:p.used,macroPhaseTicks:{},macroFocusTicks:{},macroTransitions:0,carry:[capacity(p)],samples:[]}))
const prior=w.players.map(()=>({op:null,stage:null,missions:new Set(),sailFrom:null,macroPhase:null,macroFocus:null}))
const models=['hq','townCenter','farm','field','lumber','mine','market','port','oil','refinery','university']
const count=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n
function measure(w,takeSample=false) {
 for(const p of w.players) {
  const r=rows[p.id],v=prior[p.id],m=p.mind
  const op=!p.dead?m?.op:null,stage=op?String(op.stage??'unspecified'):null
  const missions=new Set(!p.dead&&Array.isArray(m?.missions)?m.missions:[])
  const newPrimary=!!op&&v.op!==op,sailFrom=!p.dead&&Number.isFinite(m?.sailFrom)?m.sailFrom:null,newSea=sailFrom!==null&&sailFrom!==v.sailFrom
  if(v.op!==op){if(v.op)r.objectiveEnds++;if(op)r.objectiveStarts++}
  if(newSea){r.seaStarts++;if(newPrimary)r.primaryAndSeaSameTick++;else if(op)r.newSeaWhilePrimaryActive++}
  v.sailFrom=sailFrom
  if(v.stage!==stage&&v.stage!==null&&stage!==null)r.objectiveStageTransitions++
  for(const x of missions)if(!v.missions.has(x))r.missionStarts++
  for(const x of v.missions)if(!missions.has(x))r.missionEnds++
  v.op=op||null;v.stage=stage;v.missions=missions
  if(!p.dead) {
   r.liveTicks++
   for(let i=0;i<3;i++)if(p.stock[i]<50)r.shortage[i]++
   if(p.stock[4]<600)r.cashLowTicks++
   const reserved=p.used+p.pending,roof=reserved>=p.cap,limit=reserved>=(m?.limit??room.pop)
   if(roof&&!limit)r.housingOnlyTicks++
   if(limit&&!roof)r.ceilingOnlyTicks++
   if(op){r.activeObjectiveTicks++;count(r.objectiveStageTicks,stage)}
   if(missions.size){r.missionActiveTicks++;r.missionCountTicks+=missions.size;r.peakMissions=Math.max(r.peakMissions,missions.size)}
   if(!op&&!missions.size){
    if(Number.isFinite(p.next)&&p.next<=w.tick)r.primaryDueIdleTicks++
    if(Number.isFinite(m?.raidAt)&&m.raidAt<=w.tick)r.secondaryDueIdleTicks++
   }
   const macro=m?.macro,validLabel=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)?x:null
   const phase=validLabel(macro?.phase),focus=validLabel(macro?.focus)
   if(phase)count(r.macroPhaseTicks,phase);if(focus)count(r.macroFocusTicks,focus)
   if(v.macroPhase!==null&&(v.macroPhase!==phase||v.macroFocus!==focus))r.macroTransitions++
   v.macroPhase=phase;v.macroFocus=focus
   r.peakPopulation=Math.max(r.peakPopulation,p.used)
   const c=capacity(p);assert(c===17.5||c===25,'Unexpected carry capacity');if(!r.carry.includes(c))r.carry.push(c)
  }
  if(takeSample) {
   const own=w.owned.filter(o=>o.i===p.id&&o.hp>0)
   const rr=w.results.rows[p.id]
   r.samples.push({tick:w.tick,dead:!!p.dead,liveScore:publicScore(w,p),rawInvestment:w.worth(p),exitScore:rr.total??null,exit:rr.end===undefined?null:{tick:rr.end,workers:rr.workers,pop:rr.pop,era:rr.era},workers:own.filter(o=>o.k==='worker').length,pop:p.used,pending:p.pending,cap:p.cap,era:p.era,studies:Object.values(p.tech).filter(Boolean).length,stock:p.stock.slice(),spend:p.record?.spent??null,income:rr.income.slice(),productive:models.map(k=>own.filter(o=>o.k===k&&!o.build&&!o.plan).length),active:!!op,missions:missions.size})
  }
 }
}
function digestGraph(b,normalizeTargetOpening=false) {
 const h=createHash('sha256'),seen=new WeakMap();let next=0
 const put=(tag,value='')=>{const x=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+x.length+':');h.update(x)}
 function walk(v) {
  if(v===null){put('null');return}
  const t=typeof v
  if(t==='undefined'){put('undef');return}
  if(t==='number'){const x=Buffer.allocUnsafe(8);x.writeDoubleLE(v);put('num',x);return}
  if(t==='boolean'||t==='string'||t==='bigint'){put(t,String(v));return}
  assert.equal(t,'object')
  if(seen.has(v)){put('ref',seen.get(v));return}
  seen.set(v,next);put('obj',next++)
  if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}
  if(v instanceof ArrayBuffer){put('buf',Buffer.from(v));return}
  if(v instanceof Map){put('map',v.size);for(const [k,x] of v){walk(k);walk(x)}return}
  if(v instanceof Set){put('set',v.size);for(const x of v)walk(x);return}
  if(v instanceof Date){put('date',v.getTime());return}
  put(Array.isArray(v)?'array':'proto',Array.isArray(v)?v.length:(Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object'))
  const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);walk(v[k])}
 }
 const root=deserialize(b);if(normalizeTargetOpening){assert(root.room&&Array.isArray(root.players));if(spec.planningTarget!==null){assert.deepEqual(root.room.aiTargets,Array(n).fill(300));delete root.room.aiTargets;for(const p of root.players)if(p.mind&&Number.isFinite(p.mind.limit)){assert.equal(p.mind.limit,300);p.mind.limit=240}}else assert(!Object.hasOwn(root.room,'aiTargets'))}walk(root);return {graph:h.digest('hex'),objects:next}
}
let normalizedOpening=null
function snapshot(w,label) {
 const p=Buffer.from(encode(w)),q=Buffer.from(encode(w)),g=digestGraph(p),h=digestGraph(q)
 assert.deepEqual(g,h,'Repeat save decoded graph at '+label)
 if(label==='opening')normalizedOpening=digestGraph(p,true)
 return {label,tick:w.tick,raw:sha(p),repeatRaw:sha(q),bytes:p.length,repeatBytes:q.length,rawRepeatEqual:p.equals(q),...g}
}
const census=createPopulationObservation(w,types,target)
const observed=spec.observe!==false
const checkpoints=observed?[snapshot(w,'opening')]:[]
assert.deepEqual(normalizedOpening,spec.expectedNormalizedOpening,'Initial full decoded public World differs beyond native planning target metadata')
assert.equal(sha(Buffer.from(JSON.stringify(opening))),spec.expectedOpeningSha,'Initial public economic accounting differs')
while(w.tick<caseSpec.ticks&&w.win===-1){
 w.step();w.results.record(w)
 if(observed)measure(w,w.tick%600===0||w.tick===caseSpec.ticks||w.win!==-1)
 census.observe(w,w.tick%600===0||w.tick===caseSpec.ticks||w.win!==-1)
 if(observed&&w.tick%1200===0)checkpoints.push(snapshot(w,'checkpoint'))
}
const endTick=w.tick,win=w.win
if(!observed)measure(w,true)
checkpoints.push(snapshot(w,'final'))
const finalRows=rows.map((r,i)=>({...(observed?r:{seat:r.seat}),label:labels[i],alliance:w.alliance[i],final:r.samples.at(-1),score:w.players[i].dead?(w.results.rows[i].total??publicScore(w,w.players[i])):publicScore(w,w.players[i]),ageTimes:{industrial:w.results.rows[i].industrial,modern:w.results.rows[i].modern}}))
assert(finalRows.every(r=>r.final?.tick===endTick),'Missing actual final metrics')
const actualDispatch=dispatchCounts.slice()
if(!spec.direct)assert(actualDispatch.every(x=>x>0),'No commander invoked')
const source=Buffer.from(encode(w)),restored=decode(source)
assert(endTick===7200&&win===-1,'Capture only the approved known live checkpoint')
assert(typeof spec.capturePath==='string'&&dirname(resolve(spec.capturePath))===resolve(process.env.RUNNER_TEMP,'aon-target-perf'),'Capture path must remain ephemeral')
fs.writeFileSync(spec.capturePath,source,{mode:0o600,flag:'wx'})
assert.equal(restored.tick,w.tick)
if(typeof useSize==='function')useSize(restored.n)
let continuation=null
if(w.win===-1){
 for(let i=0;i<60&&w.win===-1&&restored.win===-1;i++){
  w.step();w.results.record(w);restored.step();restored.results.record(restored)
 }
}else{
 // Existing terminal Rooms must be inert; no timing or result changes.
 w.step();restored.step();assert.equal(w.tick,endTick);assert.equal(restored.tick,endTick);assert.equal(w.win,win)
}
assert.equal(w.tick,restored.tick);assert.equal(w.win,restored.win)
const x=snapshot(w,'uninterrupted'),y=snapshot(restored,'restored')
assert.equal(x.graph,y.graph,'Saved continuation decoded state mismatch')
continuation={tick:w.tick,terminalInert:win!==-1,rawEqual:x.raw===y.raw||x.repeatRaw===y.repeatRaw,graph:x.graph,objects:x.objects}
delete globalThis[routeKey]
const outcome=win===-1?'horizon':win===-2?'draw':'terminal'
const result={version:1,node:process.version,baseTree:a.tree,candidateTree:b.tree,changed:difference,map:maps[room.map],case:caseSpec,mode:spec.direct||'mixed',observed,opening,productiveKeys:models,scoreUnits:'existing public scoreboard points (exit snapshot for defeated seats)',tick:endTick,win,outcome,winningAlliance:win>=0?w.alliance[win]:null,dispatchCounts:actualDispatch,rows:finalRows,checkpoints,continuation,ms:Math.round(performance.now()-start)}
const cpu=process.cpuUsage(cpuStart),hardware={cpuModel:cpus()[0]?.model??null,logicalCpus:cpus().length,availableParallelism:availableParallelism(),totalMemoryBytes:totalmem(),osRelease:release(),architecture:arch(),runnerOS:process.env.RUNNER_OS??null,runnerArch:process.env.RUNNER_ARCH??null,imageVersion:process.env.ImageVersion??null}
console.log(JSON.stringify({baseline:result,observation:census.output(),normalizedOpening,target,roomOption:room.aiTargets??null,performance:{cpuUserMicros:cpu.user,cpuSystemMicros:cpu.system,wallMs:result.ms,hardware}}))
