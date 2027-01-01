// Development-only fictional RTS economy/production telemetry, not a gameplay
// policy. Run the exact normal Conquest Watch World, no extra stock, workers,
// commands, knowledge or hand-tuned opponent state. All reports are local.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {World,T,maps,nations,types,price} from '../engine/sim.mjs'
import {Results,cityBuilding} from '../engine/results.mjs'
import {sizes} from '../engine/maps.mjs'
import {encode,decode} from '../engine/save.mjs'
import {POPS} from '../engine/lobby.mjs'

const vec=n=>Array(n).fill(0),sum=a=>a.reduce((s,n)=>s+n,0)
const fixed=n=>Math.round(n*10000)/10000
const ratio=(a,b)=>b?fixed(a/b):null
const plus=(a,b)=>{for(let i=0;i<a.length;i++)a[i]+=b[i]||0}
const categories=['construction','research','workers','civilianProduction','otherProduction']
const jobKinds=['idle','blocked','gather','return','build','other']
const reasons=['supplies','population','queueFull','facilityCapacity','prerequisite','placement','other']
const reason=text=>/insufficient|need.*supplies/i.test(text)?'supplies':/population limit/i.test(text)?'population':
 /queue full/i.test(text)?'queueFull':/capacity reached/i.test(text)?'facilityCapacity':/requires|research|prerequisite|not available/i.test(text)?'prerequisite':
 /cannot build|no room|invalid site|occupied|blocked/i.test(text)?'placement':'other'
const category=k=>types[k]?.b?'construction':types[k]?.tech?'research':k==='worker'?'workers':types[k]?.category==='Civil'?'civilianProduction':'otherProduction'
const histogram=names=>Object.fromEntries(names.map(k=>[k,0]))
const increment=(a,k,n=1)=>a[k]=(a[k]||0)+n
const validateInt=(k,v,min,max)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error(k+' must be '+min+'..'+max)}

export const suite=[
 {name:'coast',map:0,size:0,seats:2,seed:41,pop:500,ticks:3600},
 {name:'heartland',map:11,size:1,seats:2,seed:151,pop:500,ticks:7200},
 {name:'islands',map:6,size:1,seats:4,seed:77,pop:300,ticks:3600},
 {name:'alpine',map:13,size:2,seats:12,seed:321,pop:200,ticks:1800},
]
export function config(raw={}){
 const c={...suite[0],level:2,sample:300,...raw}
 for(const [k,min,max] of [['seats',2,12],['map',0,maps.length-1],['size',0,sizes.length-1],['seed',0,0x7ffffffe],['ticks',10,12000],['sample',10,12000],['level',0,2]])validateInt(k,c[k],min,max)
 if(!POPS.includes(c.pop))throw Error('Use a supported match population cap')
 if(Math.ceil(c.ticks/c.sample)>240)throw Error('At most 240 samples per case')
 return c
}
function room(c){
 const players=Array.from({length:c.seats},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:true,team:0}))
 // These are the normal local Watch/Conquest flags from the desktop Start
 // route. Standard resources, normal starting era, legal population option.
 return {mode:1,conquest:true,watch:true,players,map:c.map,size:c.size,seed:c.seed,peace:c.level===0,hard:c.level===2,resources:1,era:0,pop:c.pop,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
}
function tracker(p){
 return {seat:p.id,civ:nations[p.civ][0],liveTicks:0,fullPopTicks:0,below50Ticks:vec(5),holdActiveTicks:0,holdShortTicks:vec(5),workerDelivered:vec(3),
  attempts:histogram(categories),withoutObservedPay:histogram(categories),paidEvents:histogram(categories),paidStock:Object.fromEntries(categories.map(k=>[k,vec(5)])),failedPay:histogram(categories),
  refusalNotes:histogram(reasons),workerObservations:0,idleObservations:0,blockedObservations:0,resourceComparisons:0,resourceChanges:0,previous:new Map(),
  producerObservations:0,idleProducerObservations:0,governmentObservations:0,idleGovernmentObservations:0,blockedQueueObservations:0,
  peakWorkers:0,peakPaidQueue:0,peakGamePopulation:0,samples:[]}
}
function installObserver(w,a){
 const pay=w.pay,command=w.command,note=w.note
 // Observe only synchronous public game economy commands/payments. No
 // coordinates, opponents, targets, individual attack orders or caller
 // stack traces. A command without this pay receipt is NOT necessarily a
 // refusal: some legal operations have distinct accounting paths.
 w.note=function(i,text){if(a[i])increment(a[i].refusalNotes,reason(text));return note.call(this,i,text)}
 w.pay=function(p,k){
  const t=a[p.id],group=category(k),stock=p.stock.slice(),spent=p.record.spent,quote=price(p,k)
  const result=pay.call(this,p,k)
  assert(!p.god,'benchmark cannot exercise God mode')
  const actual=stock.map((n,r)=>fixed(n-p.stock[r]))
  if(result){
   assert.deepEqual(actual,vec(5).map((_,r)=>quote[r]||0),'observed actual pay must equal normal quote')
   assert(Math.abs(p.record.spent-spent-sum(actual))<1e-5,'actual pay must enter normal expense record')
   increment(t.paidEvents,group);plus(t.paidStock[group],actual)
  }else{
   assert(actual.every(n=>n===0)&&p.record.spent===spent,'failed pay may not deduct supplies')
   increment(t.failedPay,group)
  }
  return result
 }
 w.command=function(i,cmd){
  if(!a[i]||!['train','build','buildPlot'].includes(cmd.kind)||!types[cmd.what])return command.call(this,i,cmd)
  const t=a[i],group=category(cmd.what),before=sum(Object.values(t.paidEvents))
  increment(t.attempts,group)
  try{return command.call(this,i,cmd)}
  finally{if(sum(Object.values(t.paidEvents))===before)increment(t.withoutObservedPay,group)}
 }
 return ()=>{delete w.pay;delete w.command;delete w.note}
}
function observeTick(w,track,alive){
 for(const p of w.players){
  const a=track[p.id]
  if(alive[p.id]&&p.loads){const j=w.tick%(60*T)*3;for(let r=0;r<3;r++)a.workerDelivered[r]+=p.loads[j+r]||0}
  if(p.dead)continue
  a.liveTicks++
  if(p.used+p.pending>=p.cap)a.fullPopTicks++
  p.stock.forEach((v,i)=>{if(v<50)a.below50Ticks[i]++})
  if(Array.isArray(p.mind?.hold)){
   a.holdActiveTicks++
   for(let r=0;r<5;r++)if(p.stock[r]<(p.mind.hold[r]||0))a.holdShortTicks[r]++
  }
 }
}
function observe(w,track){
 const owned=w.players.map(()=>[])
 for(const o of w.owned)if(o.hp>0)owned[o.i]?.push(o)
 for(const p of w.players){
  const a=track[p.id],row=w.results.rows[p.id],jobs=histogram(jobKinds),resources=vec(3),blocked=vec(3),current=new Map()
  const queues={ready:0,idle:0,government:0,idleGovernment:0,entries:0,blockedAtCompletion:0,workers:0,research:0},sites={completed:0,planned:0},composition={}
  for(const o of owned[p.id]){
   const d=types[o.k]
   if(d.transient)continue
   if(o.k==='worker'){
    increment(jobs,jobKinds.includes(o.job)?o.job:'other')
    const r=['gather','return','blocked'].includes(o.job)&&[0,1,2].includes(o.resource)?o.resource:null
    if(r!==null){if(o.job==='blocked')blocked[r]++;else resources[r]++}
    const prior=a.previous.get(o.id)
    if(r!==null&&prior!=null){a.resourceComparisons++;if(prior!==r)a.resourceChanges++}
    current.set(o.id,r)
   }
   if(cityBuilding(d)){if(o.build||o.plan)sites.planned++;else sites.completed++}
   if(!o.build&&!o.plan&&(d.producer||o.k==='carrier')){
    queues.ready++;if(!o.q.length)queues.idle++
    if(o.k==='hq'||o.k==='townCenter'){queues.government++;if(!o.q.length)queues.idleGovernment++}
    queues.entries+=o.q.length
    if(o.q[0]?.left<=0)queues.blockedAtCompletion++
    queues.workers+=o.q.filter(q=>q.k==='worker').length
    queues.research+=o.q.filter(q=>types[q.k]?.tech).length
   }
   if(!d.b&&!o.build)increment(composition,d.category)
  }
  a.previous=current
  const workers=sum(Object.values(jobs)),otherGameUnits=sum(Object.entries(composition).filter(([k])=>k!=='Civil').map(([,n])=>n))
  if(!p.dead){
   a.workerObservations+=workers;a.idleObservations+=jobs.idle;a.blockedObservations+=jobs.blocked
   a.producerObservations+=queues.ready;a.idleProducerObservations+=queues.idle
   a.governmentObservations+=queues.government;a.idleGovernmentObservations+=queues.idleGovernment
   a.blockedQueueObservations+=queues.blockedAtCompletion
  }
  a.peakWorkers=Math.max(a.peakWorkers,workers);a.peakPaidQueue=Math.max(a.peakPaidQueue,queues.entries);a.peakGamePopulation=Math.max(a.peakGamePopulation,p.used)
  a.samples.push({tick:w.tick,dead:!!p.dead,era:p.era,workerCount:workers,jobs,workerAssignments:resources,blockedAssignments:blocked,
   cap:p.cap,used:p.used,pending:p.pending,planningLimit:p.mind?.limit??null,stock:p.stock.map(fixed),income:row.income.map(fixed),recordedSpent:fixed(p.record.spent),
   delivered:a.workerDelivered.map(fixed),paidStock:Object.fromEntries(categories.map(k=>[k,a.paidStock[k].map(fixed)])),sites,queues,composition,otherGameUnits,
   studyGoal:p.mind?.studyGoal||null,reserve:Array.isArray(p.mind?.hold)?vec(5).map((_,r)=>p.mind.hold[r]||0):null,
   freight:row.freightDelivered??null,market:row.marketExchange??null})
  // Snapshot these result-side mutable counters now, never keep a reference
  // which could rewrite earlier observations after a later return.
  const s=a.samples.at(-1);s.freight=structuredClone(s.freight);s.market=structuredClone(s.market)
 }
}
function summarize(a){
 const {previous,...rest}=a
 return {...rest,workerDelivered:a.workerDelivered.map(fixed),idleShare:ratio(a.idleObservations,a.workerObservations),
  blockedShare:ratio(a.blockedObservations,a.workerObservations),idleProducerShare:ratio(a.idleProducerObservations,a.producerObservations),
  idleGovernmentShare:ratio(a.idleGovernmentObservations,a.governmentObservations),end:a.samples.at(-1)}
}
// Canonical semantic checksum, not the V8 serialization byte stream
// (which encodes internal reference layout). Include the deterministic
// seeded state and actual economy/ownership/queue/actor state; only the
// opaque hash is returned, never opponent coordinates or private records.
// This verifies the observed simulation footprint, not every engine cache.
function digest(w){
 const h=createHash('sha256'),mix=state=>h.update(JSON.stringify(state)+'\n')
 mix([w.tick,w.win,w.random.state,w.market,w.alliance])
 for(const p of w.players)mix([p.id,p.dead,p.era,p.used,p.cap,p.pending,p.stock,p.taxCarry,p.record,p.tech,p.sites,p.loads,w.results.rows[p.id]])
 for(const a of [...w.objs].sort((a,b)=>a.id-b.id))mix([a.id,a.i,a.k,a.x,a.y,a.hp,a.build,a.plan,a.planPaid,a.q,a.job,a.resource,a.carry,a.cargo,a.stock])
 for(const tiles of [w.land,w.block,w.fields,w.terrain,w.oilLand])if(tiles)h.update(Buffer.from(tiles.buffer,tiles.byteOffset,tiles.byteLength))
 return h.digest('hex')
}
export function runCase(raw={}, {instrument=true,reloadAt=0}={}){
 const c=config(raw),w0=new World(room(c));w0.results=new Results(w0);let w=w0
 const trackerRows=w.players.map(tracker);let detach=instrument?installObserver(w,trackerRows):()=>{}
 if(instrument)observe(w,trackerRows)
 try{
  while(w.tick<c.ticks&&w.win===-1){
   const alive=w.players.map(p=>!p.dead);w.step();w.results.record(w)
   if(instrument){
    observeTick(w,trackerRows,alive)
    if(w.tick%c.sample===0||w.tick===c.ticks||w.win!==-1)observe(w,trackerRows)
   }
   if(reloadAt===w.tick&&w.win===-1){detach();w=decode(encode(w));detach=instrument?installObserver(w,trackerRows):()=>{}}
  }
 }finally{detach()}
 return {schema:1,config:c,mode:'Conquest Watch',map:maps[c.map],size:sizes[c.size],difficulty:['Peaceful','Normal','Hard'][c.level],tickRate:T,
  actualTicks:w.tick,ended:w.win!==-1,winner:w.win,remaining:w.players.filter(p=>!p.dead).length,digest:digest(w),...(instrument?{seats:trackerRows.map(summarize)}:{})}
}
export function parseArgs(args){
 const opts={repeat:false,control:false,case:null,level:null,ticks:null,sample:null,seed:null,pop:null}
 for(let i=0;i<args.length;i++){
  const a=args[i]
  if(a==='--repeat'||a==='--control'){opts[a.slice(2)]=true;continue}
  if(a==='--help')return {help:true}
  const k=a.slice(2),v=args[++i]
  if(k==='case'&&suite.some(c=>c.name===v))opts.case=v
  else if(['level','ticks','sample','seed','pop'].includes(k)&&/^\d+$/.test(v||''))opts[k]=Number(v)
  else throw Error('Unknown option '+a+'; see --help')
 }
 return {...opts,cases:suite.filter(c=>!opts.case||c.name===opts.case).flatMap(c=>(opts.level==null?[0,1,2]:[opts.level]).map(level=>config({...c,level,...opts.ticks==null?{}:{ticks:opts.ticks},...opts.sample==null?{}:{sample:opts.sample},...opts.seed==null?{}:{seed:opts.seed},...opts.pop==null?{}:{pop:opts.pop}})))}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const opts=parseArgs(process.argv.slice(2))
 if(opts.help){console.log('Usage: node tools/conquest_ai_benchmark.mjs [--case coast|heartland|islands|alpine] [--level 0|1|2] [--ticks N] [--sample N] [--seed N] [--pop N] [--repeat] [--control]\nJSONL one case per line; timing separately stderr. All cases run normal bounded local Conquest Watch, 0 peaceful, 1 normal, 2 hardest. --repeat asserts independently identical reports; --control compares exact World save digest with all observation hooks disabled.');process.exit(0)}
 for(const c of opts.cases){
  const started=performance.now(),r=runCase(c)
  if(opts.repeat)assert.deepEqual(runCase(c),r,'independent deterministic reports differed')
  if(opts.control)assert.equal(runCase(c,{instrument:false}).digest,r.digest,'observer affected World state')
  console.log(JSON.stringify(r))
  console.error(c.name+' '+r.difficulty+' '+r.actualTicks+' ticks; '+Math.round(performance.now()-started)+' ms wall'+(opts.repeat?' (repeat)':'')+(opts.control?' (control)':''))
 }
}
