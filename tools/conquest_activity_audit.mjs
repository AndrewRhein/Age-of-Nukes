// Development-only observer for ordinary fictional RTS Conquest Watch games.
// Reports aggregate existing abstract activity clocks/states and own civilian
// economy only; no destinations, individuals, contact or weapon/target data,
// policy changes, extra resources, hidden information, or live game orders.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {World,types,price,nations,maps,T} from '../engine/sim.mjs'
import {requirement} from '../engine/rules.mjs'
import {Results} from '../engine/results.mjs'
import {sizes} from '../engine/maps.mjs'
import {POPS} from '../engine/lobby.mjs'

const studies=['agricultureII','agricultureIII','forestryII','forestryIII','miningII','miningIII','tools'],lookup=new Set(studies)
const num=n=>Math.round(n*10000)/10000,vec=n=>Array(n).fill(0)
export const suite=[
 {name:'coast',map:0,size:0,seats:2,seed:41,ticks:3600},
 {name:'coast-alt',map:0,size:0,seats:2,seed:654,ticks:3600},
 {name:'heartland',map:11,size:1,seats:2,seed:151,ticks:7200},
 {name:'islands',map:6,size:1,seats:4,seed:77,ticks:3600},
 {name:'gaul',map:17,size:5,seats:8,seed:731,ticks:3600},
 {name:'alpine',map:13,size:2,seats:12,seed:321,ticks:3000}
]
export function config(raw={}){
 const c={...suite[0],pop:500,level:2,...raw}
 for(const [key,min,max] of [['map',0,maps.length-1],['size',0,sizes.length-1],['seats',2,12],['seed',0,0x7ffffffe],['ticks',10,12000],['level',0,2]])
  if(!Number.isSafeInteger(c[key])||c[key]<min||c[key]>max)throw Error(key+' outside supported bound')
 if(!POPS.includes(c.pop))throw Error('Use a supported population cap')
 return c
}
function room(c){
 const players=Array.from({length:c.seats},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:true,team:0}))
 return {mode:1,conquest:true,watch:true,players,map:c.map,size:c.size,seed:c.seed,peace:c.level===0,hard:c.level===2,resources:1,era:0,pop:c.pop,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
}
const health=()=>({strictPulses:0,relaxedPulses:0,longestStrictTicks:0,longestRelaxedTicks:0,maxStrictClockRemaining:0,maxRelaxedClockRemaining:0,strictStartsAfterWait:0,relaxedStartsAfterWait:0})
const tracker=()=>({
 pulses:0,researchReadyPulses:0,researchResidualPulses:0,residualByStudy:Object.fromEntries(studies.map(k=>[k,0])),longestResearchResidualTicks:0,
 paid:Object.fromEntries(studies.map(k=>[k,0])),studyCost:vec(5),failedCivilianPay:0,
 paidCivilianConstruction:0,paidWorkers:0,paidCivilianOther:0,civilianPaidStock:vec(5),workerDelivered:vec(3),below50Ticks:vec(5),liveTicks:0,capFullTicks:0,
 workersIdle:0,workerSamples:0,activeObjectivePulses:0,activeAbstractTaskPulses:0,objectiveStartTransitions:0,taskStartTransitions:0,
 inactiveClockNotDuePulses:0,inactiveClockDuePulses:0,firstObjectiveTick:null,firstTaskTick:null,healthyWait:health(),
 _researchStreak:0,_strictStreak:0,_relaxedStreak:0,_lastObjective:false,_lastTask:false,_lastStrict:-Infinity,_lastRelaxed:-Infinity
})
function ownState(w,p){
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0)
 return {workers:own.filter(u=>u.k==='worker'),sites:own.filter(u=>u.b&&!u.build&&!u.ghost),queued:new Set(own.flatMap(u=>u.q?.map(q=>q.k)||[]))}
}
function residual(w,p,m,s){
 // Post-pulse screen only: a legal affordable idle civilian study is not
 // proof it was the best action or was skipped at the actual decision.
 const options=[]
 for(const k of studies){
  const d=types[k]
  if(p.tech[k]||s.queued.has(k)||requirement(p,d,types))continue
  if(k!=='tools'&&s.workers.filter(u=>u.resource===d.resource&&['gather','return'].includes(u.job)).length<9)continue
  if(!s.sites.some(a=>a.k===d.facility&&!a.q.length&&w.orders(a).includes(k)))continue
  if(price(p,k).some((v,r)=>v&&p.stock[r]-v<(m.hold?.[r]||0)+(m.want?.[r]??250)*.2))continue
  options.push(k)
 }
 return options
}
function observeHealth(w,p,m,s,t,objective,task,started,clockBefore){
 // Diagnostic, not a rule: keep strict and relaxed categories separate.
 // Respect actual planned workforce and existing resource/essential reserve
 // signals. These metrics cannot establish all generic game readiness gates.
 const target=m?.crew||0,headroom=p.cap-p.used-p.pending,resources=m?.want
 const funded=target>0&&Array.isArray(resources)&&[0,1,2].every(r=>p.stock[r]>=resources[r])&&
  !m.hold&&p.stock[4]>=50&&headroom>=8&&m.threats.length<=2
 const strict=funded&&s.workers.length>=target
 const relaxed=funded&&s.workers.length>=Math.ceil(target*.8)&&(strict||s.queued.has('worker'))
 const waiting=!objective&&!task&&p.next>w.tick
 if(waiting&&strict){
  t.healthyWait.strictPulses++;t._strictStreak+=20;t._lastStrict=w.tick
  t.healthyWait.longestStrictTicks=Math.max(t.healthyWait.longestStrictTicks,t._strictStreak)
  t.healthyWait.maxStrictClockRemaining=Math.max(t.healthyWait.maxStrictClockRemaining,p.next-w.tick)
 }else t._strictStreak=0
 if(waiting&&relaxed){
  t.healthyWait.relaxedPulses++;t._relaxedStreak+=20;t._lastRelaxed=w.tick
  t.healthyWait.longestRelaxedTicks=Math.max(t.healthyWait.longestRelaxedTicks,t._relaxedStreak)
  t.healthyWait.maxRelaxedClockRemaining=Math.max(t.healthyWait.maxRelaxedClockRemaining,p.next-w.tick)
 }else t._relaxedStreak=0
 if(started&&clockBefore<=w.tick){
  if(w.tick-t._lastStrict<=40)t.healthyWait.strictStartsAfterWait++
  if(w.tick-t._lastRelaxed<=40)t.healthyWait.relaxedStartsAfterWait++
 }
}
function install(w,metrics){
 const pay=w.pay,ai=w.ai
 w.pay=function(p,k){
  const d=types[k],study=lookup.has(k),construction=d?.b&&d.category==='Economy',workers=k==='worker',civilianOther=!d?.b&&!d?.tech&&d?.category==='Civil'&&!workers
  if(!study&&!construction&&!workers&&!civilianOther)return pay.call(this,p,k)
  const t=metrics[p.id],stock=p.stock.slice(),spent=p.record.spent,cost=price(p,k),ok=pay.call(this,p,k)
  assert(!p.god,'Audit cannot exercise God mode')
  if(ok){
   assert.deepEqual(stock.map((n,r)=>num(n-p.stock[r])),stock.map((_,r)=>cost[r]||0),'Civilian debit differs from ordinary quote')
   assert(Math.abs(p.record.spent-spent-cost.reduce((a,b)=>a+b,0))<1e-5,'Civilian debit not in ordinary expense record')
   if(study){t.paid[k]++;for(let r=0;r<5;r++)t.studyCost[r]+=cost[r]||0}
   else if(construction)t.paidCivilianConstruction++
   else if(workers)t.paidWorkers++
   else t.paidCivilianOther++
   for(let r=0;r<5;r++)t.civilianPaidStock[r]+=cost[r]||0
  }else{assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,spent);t.failedCivilianPay++}
  return ok
 }
 w.ai=function(p){
  const clockBefore=p.next,result=ai.call(this,p),m=p.mind,t=metrics[p.id],s=ownState(this,p)
  t.pulses++;t.workerSamples+=s.workers.length;t.workersIdle+=s.workers.filter(u=>u.job==='idle').length
  // These are existing abstract state bits, not a measure of every game
  // action or completion. In particular island tasks use other game states.
  const objective=!!m?.op,task=!!m?.missions?.length,started=objective&&!t._lastObjective||task&&!t._lastTask
  if(objective){t.activeObjectivePulses++;if(!t._lastObjective){t.objectiveStartTransitions++;t.firstObjectiveTick??=this.tick}}
  if(task){t.activeAbstractTaskPulses++;if(!t._lastTask){t.taskStartTransitions++;t.firstTaskTick??=this.tick}}
  observeHealth(this,p,m,s,t,objective,task,started,clockBefore)
  if(!objective&&!task){if(p.next>this.tick)t.inactiveClockNotDuePulses++;else t.inactiveClockDuePulses++}
  t._lastObjective=objective;t._lastTask=task
  if(m&&(m.studyAt||0)<=this.tick&&!m.studyGoal&&s.workers.length>=16&&m.threats.length<=2){
   t.researchReadyPulses++
   const options=residual(this,p,m,s)
   if(options.length){
    t.researchResidualPulses++;t._researchStreak+=20;t.longestResearchResidualTicks=Math.max(t.longestResearchResidualTicks,t._researchStreak)
    for(const k of options)t.residualByStudy[k]++
   }else t._researchStreak=0
  }else t._researchStreak=0
  return result
 }
 return ()=>{delete w.pay;delete w.ai}
}
function tickMetrics(w,metrics,alive){
 for(const p of w.players){
  const a=metrics[p.id]
  if(alive[p.id]&&p.loads){const j=w.tick%(60*T)*3;for(let r=0;r<3;r++)a.workerDelivered[r]+=p.loads[j+r]||0}
  if(p.dead)continue
  a.liveTicks++;if(p.used+p.pending>=p.cap)a.capFullTicks++
  for(let r=0;r<5;r++)if(p.stock[r]<50)a.below50Ticks[r]++
 }
}
function digest(w){
 // Opaque match footprint, identical to the existing economy observer.
 // Never export individual positions, entities or private game records.
 const h=createHash('sha256'),mix=v=>h.update(JSON.stringify(v)+'\n')
 mix([w.tick,w.win,w.random.state,w.market,w.alliance])
 for(const p of w.players)mix([p.id,p.dead,p.era,p.used,p.cap,p.pending,p.stock,p.taxCarry,p.record,p.tech,p.sites,p.loads,w.results.rows[p.id]])
 for(const a of [...w.objs].sort((a,b)=>a.id-b.id))mix([a.id,a.i,a.k,a.x,a.y,a.hp,a.build,a.plan,a.planPaid,a.q,a.job,a.resource,a.carry,a.cargo,a.stock])
 for(const tiles of [w.land,w.block,w.fields,w.terrain,w.oilLand])if(tiles)h.update(Buffer.from(tiles.buffer,tiles.byteOffset,tiles.byteLength))
 return h.digest('hex')
}
const publish=t=>Object.fromEntries(Object.entries(t).filter(([k])=>!k.startsWith('_')))
export function runAudit(raw={},instrument=true){
 const cfg=config(raw),w=new World(room(cfg));w.results=new Results(w)
 const metrics=w.players.map(tracker),detach=instrument?install(w,metrics):()=>{}
 try{
  while(w.tick<cfg.ticks&&w.win===-1){
   const alive=w.players.map(p=>!p.dead)
   w.step();w.results.record(w)
   if(instrument)tickMetrics(w,metrics,alive)
  }
 }finally{detach()}
 return {schema:1,cfg,map:maps[cfg.map],size:sizes[cfg.size],tick:w.tick,remaining:w.players.filter(p=>!p.dead).length,digest:digest(w),
  seats:w.players.map(p=>({civ:nations[p.civ][0],era:p.era,workers:w.owned.filter(u=>u.i===p.id&&u.hp>0&&u.k==='worker').length,
   sites:w.owned.filter(u=>u.i===p.id&&u.hp>0&&u.b&&!u.build&&types[u.k].category==='Economy').length,
   studies:studies.filter(k=>p.tech[k]),stock:p.stock.map(num),recordIncome:p.record.income,recordSpent:p.record.spent,...instrument?publish(metrics[p.id]):{}}))}
}
export function parseArgs(args){
 const opts={repeat:false,control:false,case:null,level:null,ticks:null,seed:null,pop:null}
 for(let i=0;i<args.length;i++){
  const a=args[i]
  if(a==='--repeat'||a==='--control'){opts[a.slice(2)]=true;continue}
  if(a==='--help')return {help:true}
  const k=a.slice(2),v=args[++i]
  if(k==='case'&&suite.some(c=>c.name===v))opts.case=v
  else if(['level','ticks','seed','pop'].includes(k)&&/^\d+$/.test(v||''))opts[k]=Number(v)
  else throw Error('Unknown option '+a+'; see --help')
 }
 return {...opts,cases:suite.filter(c=>!opts.case||c.name===opts.case).flatMap(c=>(opts.level==null?[1,2]:[opts.level]).map(level=>config({...c,level,...opts.ticks==null?{}:{ticks:opts.ticks},...opts.seed==null?{}:{seed:opts.seed},...opts.pop==null?{}:{pop:opts.pop}})))}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const opts=parseArgs(process.argv.slice(2))
 if(opts.help){console.log('Usage: CIVS=none node tools/conquest_activity_audit.mjs [--case coast|coast-alt|heartland|islands|gaul|alpine] [--level 0|1|2] [--ticks N] [--seed N] [--pop N] [--repeat] [--control]');process.exit(0)}
 for(const cfg of opts.cases){
  const r=runAudit(cfg)
  if(opts.repeat)assert.deepEqual(runAudit(cfg),r,'Independent audit reports differ')
  if(opts.control)assert.equal(runAudit(cfg,false).digest,r.digest,'Observer affected World footprint')
  console.log(JSON.stringify(r))
 }
}
