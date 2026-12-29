// Read-only fictional RTS AI economy benchmark. Uses the same normal World
// and result recorder as local Solo/Watch; never issues a gameplay command.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {FREIGHT_STUDIES} from '../engine/freight_research.mjs'
import {MUNICIPAL} from '../engine/municipal.mjs'
import {World,T,maps} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {sizes} from '../engine/maps.mjs'
import {aiTarget,workerTarget} from '../engine/handicaps.mjs'
import {economicChoice} from '../engine/economic_personality.mjs'

export const resources=['Food','Timber','Steel','Oil','Money']
const techs=['agricultureII','agricultureIII','forestryII','forestryIII','miningII','miningIII','tools',...MUNICIPAL,...FREIGHT_STUDIES]
// Only noncombat city/economy construction; do not infer purpose from asset cost.
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','oil','refinery','market','university','townCenter','road','pipe'])
const jobs=['idle','blocked','gather','return','build']
const sum=a=>a.reduce((x,y)=>x+y,0)
const round=v=>Math.round(v*10000)/10000
const vector=(n)=>Array(n).fill(0)
const integer=(name,value,min,max)=>{if(!Number.isInteger(value)||value<min||value>max)throw Error(`${name} must be an integer ${min}–${max}`);return value}
export function caseConfig(raw={}){
 const c={seats:2,map:0,seed:41,size:0,ticks:3000,sample:100,level:0,era:0,resources:1,pop:200,aiTarget:0,workers:0,solo:false,...raw}
 for(const [k,lo,hi] of [['seats',2,12],['map',0,maps.length-1],['seed',0,0x7ffffffe],['size',0,sizes.length-1],['ticks',1,36000],['sample',1,36000],['level',0,2],['era',0,3],['resources',0,3],['pop',25,2000]])integer(k,c[k],lo,hi)
 if(c.aiTarget!==0&&!aiTarget(c.aiTarget))throw Error('ai-target must be 0/50/100/200/300/400/500')
 if(c.workers!==0&&!workerTarget(c.workers))throw Error('workers must be 0/3/5/12/16/20')
 if(typeof c.solo!=='boolean')throw Error('solo must be boolean')
 if(c.economy!=null&&(!Array.isArray(c.economy)||c.economy.length!==c.seats||c.economy.some(v=>v!==0&&!economicChoice(v))))throw Error('economy must be one choice 0–3 per seat')
 return c
}
export const suite=[
 {seats:2,map:0,seed:41,size:0},
 {seats:4,map:12,seed:123,size:1},
 {seats:4,map:6,seed:77,size:1},
 {seats:12,map:13,seed:321,size:2,aiTarget:50}
]
function roomFor(c){
 const players=Array.from({length:c.seats},(_,i)=>({name:`Seat ${i+1}`,civ:i%4,color:i,bot:!c.solo||i>0,team:0}))
 return {mode:0,watch:!c.solo,players,map:c.map,size:c.size,seed:c.seed,peace:c.level===0,hard:c.level===2,resources:c.resources,era:c.era,pop:c.pop,victory:'conquest',
  ...c.economy?.some(Boolean)?{aiEconomy:players.map((p,i)=>p.bot?economicChoice(c.economy[i]):0)}:{},...c.aiTarget?{aiTargets:players.map(p=>p.bot?c.aiTarget:0)}:{},...c.workers?{seatWorkers:players.map(()=>c.workers)}:{}}
}
function tracker(p){return {seat:p.id,bot:p.bot,liveTicks:0,housingFullTicks:0,below50Ticks:vector(5),grossWorkerDeliveries:vector(3),workerComparisons:0,jobChanges:0,resourceComparisons:0,resourceChanges:0,observedQueueEntries:new Set(),initialTech:[],studyActiveSamples:0,studyChanges:0,samples:[],previous:new Map(),studyPrevious:null}}
function actualTick(w,t,aliveBefore){
 for(const p of w.players){const a=t[p.id];if(!p.dead){
   a.liveTicks++
   if(p.used+p.pending>=p.cap)a.housingFullTicks++
   p.stock.forEach((v,i)=>{if(v<50)a.below50Ticks[i]++})
  }
  // expireLoads clears exactly this ring slot before each live tick; only
  // worker unloads increment it. Thus this is cumulative actual deliveries,
  // not the rolling p.delivered display or all credited income.
  if(aliveBefore[p.id]&&p.loads){const offset=w.tick%(60*T)*3;for(let r=0;r<3;r++)a.grossWorkerDeliveries[r]+=p.loads[offset+r]||0}
 }
}
function sample(w,t){
 const chunks=w.players.map(()=>[])
 for(const o of w.owned)if(o.hp>0)chunks[o.i]?.push(o)
 for(const p of w.players){
  const a=t[p.id],counts=Object.fromEntries([...jobs,'other'].map(k=>[k,0])),gather=vector(3),blocked=vector(3),current=new Map(),sites={completed:0,planned:0,constructing:0},facilities={ready:0,idle:0,workerQueued:0},queued={}
  for(const o of chunks[p.id]){
   if(o.k==='worker'){
    counts[jobs.includes(o.job)?o.job:'other']++
    const r=['gather','return','blocked'].includes(o.job)&&[0,1,2].includes(o.resource)?o.resource:null
    if(r!==null){if(o.job==='blocked')blocked[r]++;else gather[r]++}
    const previous=a.previous.get(o.id)
    if(previous){a.workerComparisons++;if(previous.job!==o.job)a.jobChanges++
     if(r!==null&&previous.resource!==null){a.resourceComparisons++;if(r!==previous.resource)a.resourceChanges++}}
    current.set(o.id,{job:o.job,resource:r})
   }
   if(civilian.has(o.k)&&o.b){if(o.build){if(o.plan)sites.planned++;else sites.constructing++}else sites.completed++}
   if((o.k==='hq'||o.k==='townCenter')&&!o.build){facilities.ready++;if(!o.q.length)facilities.idle++;facilities.workerQueued+=o.q.filter(q=>q.k==='worker').length}
   for(const q of o.q||[])if(techs.includes(q.k)){queued[q.k]=(queued[q.k]||0)+1;a.observedQueueEntries.add(`${o.id}:${q.serial??'legacy'}:${q.k}`)}
  }
  a.previous=current
  const known=techs.filter(k=>p.tech[k]),study=typeof p.mind?.studyGoal==='string'?p.mind.studyGoal:typeof p.mind?.studyPlan?.key==='string'?p.mind.studyPlan.key:null
  if(study!==null)a.studyActiveSamples++
  if(a.samples.length&&study!==a.studyPrevious)a.studyChanges++
  a.studyPrevious=study
  if(!a.samples.length)a.initialTech=known
  a.samples.push({tick:w.tick,dead:!!p.dead,workers:sum(Object.values(counts)),jobs:counts,gather,blocked,sites,facilities,
   population:{used:p.used,pending:p.pending,cap:p.cap,planningLimit:p.mind?.limit??null},stock:p.stock.map(round),grossLastMinute:(p.delivered||vector(3)).map(round),
   creditedIncome:w.results.rows[p.id].income.map(round),netRecordedSpent:round(p.record.spent),era:p.era,knownTech:known,queuedTech:queued,studyGoal:study})
 }
}
function summarize(a,includeSamples){
 const live=a.samples.filter(s=>!s.dead),samples=live.length,workerRows=sum(live.map(s=>s.workers)),facilityRows=sum(live.map(s=>s.facilities.ready)),end=a.samples.at(-1)
 const summary={seat:a.seat,bot:a.bot,liveTicks:a.liveTicks,housingFullTicks:a.housingFullTicks,below50Ticks:a.below50Ticks,
  grossWorkerDeliveries:a.grossWorkerDeliveries.map(round),liveSamples:samples,workerObservations:workerRows,
  observedIdleShare:workerRows?round(sum(live.map(s=>s.jobs.idle))/workerRows):null,observedBlockedShare:workerRows?round(sum(live.map(s=>s.jobs.blocked))/workerRows):null,
  observedJobChanges:a.jobChanges,jobComparisons:a.workerComparisons,observedResourceChanges:a.resourceChanges,resourceComparisons:a.resourceComparisons,
  producerObservations:facilityRows,observedIdleProducerShare:facilityRows?round(sum(live.map(s=>s.facilities.idle))/facilityRows):null,
  observedWorkerQueued:sum(live.map(s=>s.facilities.workerQueued)),observedNewTechQueueEntries:a.observedQueueEntries.size,duplicateTechSamples:sum(live.map(s=>Object.values(s.queuedTech).filter(n=>n>1).length)),
  studyActiveSamples:a.studyActiveSamples,studyChanges:a.studyChanges,newKnownTech:end.knownTech.filter(k=>!a.initialTech.includes(k)),end}
 if(includeSamples)summary.samples=a.samples
 return summary
}
export function runCase(raw={},includeSamples=true,inspectEconomy=false){
 const c=caseConfig(raw),w=new World(roomFor(c));w.results=new Results(w)
 const t=w.players.map(tracker)
 sample(w,t)
 while(w.tick<c.ticks&&w.win===-1){const alive=w.players.map(p=>!p.dead);w.step();w.results.record(w);actualTick(w,t,alive);if(w.tick%c.sample===0||w.tick===c.ticks||w.win!==-1)sample(w,t)}
 return {schema:1,config:c,mapName:maps[c.map],sizeName:sizes[c.size],difficulty:['Peaceful','Normal','Hard'][c.level],tickRate:T,actualTicks:w.tick,ended:w.win!==-1,seats:t.map(a=>summarize(a,includeSamples)),
  ...inspectEconomy?{economy:{marketBought:w.market.bought.slice(),marketSold:w.market.sold.slice(),seats:w.players.map(p=>{
   const own=w.owned.filter(u=>u.i===p.id&&u.hp>0)
   return {seat:p.id,profile:p.mind?.economy??0,completed:Object.fromEntries(['home','flats','office','market','university','townCenter','road','port'].map(k=>[k,own.filter(u=>u.k===k&&!u.build&&!u.plan).length])),civilianFreight:own.filter(u=>['trade','cargo'].includes(u.k)).length,assignedFreight:own.filter(u=>['trade','cargo'].includes(u.k)&&u.job==='trade'&&u.trade).length}
  })}}:{}}
}
const help=`Usage: node tools/ai_quality_benchmark.mjs [--seats N --map ID --seed N --size ID --ticks N --sample N --level 0|1|2 --era N --resources N --pop N --ai-target N --workers N --solo] [--json] [--repeat] [--timing]\nNo case flags runs 4 seeded Peaceful Watch cases. --ticks/--sample alone override all suite cases; any other case flag selects one case. --json includes every sample. --repeat asserts identical reports from two independently generated Worlds. --timing shows CPU/wall time separately (not FPS).`;
export function parseArgs(args){
 const config={},keys={seats:'seats',map:'map',seed:'seed',size:'size',ticks:'ticks',sample:'sample',level:'level',era:'era',resources:'resources',pop:'pop','ai-target':'aiTarget',workers:'workers'}
 let json=false,repeat=false,timing=false,one=false
 for(let i=0;i<args.length;i++){
  const flag=args[i];if(flag==='--help')return {help:true}
  if(flag==='--json'){json=true;continue}if(flag==='--repeat'){repeat=true;continue}if(flag==='--timing'){timing=true;continue}
  if(flag==='--solo'){config.solo=true;one=true;continue}
  const key=keys[flag.slice(2)],value=args[++i]
  if(!flag.startsWith('--')||!key||typeof value!=='string'||!/^\d+$/.test(value))throw Error(`Invalid argument ${flag}; see --help`)
  config[key]=Number(value);if(key!=='ticks'&&key!=='sample')one=true
 }
 return {cases:(one?[config]:suite.map(c=>({...c,...config}))).map(caseConfig),json,repeat,timing}
}
function main(){
 const opts=parseArgs(process.argv.slice(2));if(opts.help)return console.log(help)
 const reports=[]
 for(const c of opts.cases){const wall=performance.now(),cpu=process.cpuUsage(),r=runCase(c,opts.json||opts.repeat);if(opts.repeat)assert.deepEqual(runCase(c,true),r,'Independent seeded Worlds differed');reports.push(r)
  if(opts.timing){const {user,system}=process.cpuUsage(cpu);console.error(`${r.mapName}/${c.seats}: CPU ${((user+system)/1000).toFixed(1)} ms; wall ${(performance.now()-wall).toFixed(1)} ms${opts.repeat?' (two runs)':''}`)}
 }
 if(opts.json)return console.log(JSON.stringify(reports,null,2))
 for(const r of reports){console.log(`\n${r.mapName} / ${r.sizeName}, seed ${r.config.seed}, ${r.difficulty}, ${r.actualTicks} ticks (${r.actualTicks/T}s)${r.ended?' (match ended)':''}`)
  console.table(r.seats.map(s=>({seat:s.seat+1,bot:s.bot,workers:s.end.workers,idleShare:s.observedIdleShare,blockedShare:s.observedBlockedShare,housingFullTicks:s.housingFullTicks,delivered:s.grossWorkerDeliveries.join('/'),stock:s.end.stock.join('/'),idleProducerShare:s.observedIdleProducerShare,civilianSites:s.end.sites.completed,newTech:s.newKnownTech.join(',')})))
 }
 console.log('\nRatios are sampled observations, not exact action counts. Delivery and pressure ticks are actual. Peaceful cases measure economic play, not combat quality. No overall AI score or FPS estimate.')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main()
