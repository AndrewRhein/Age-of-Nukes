// Observe ordinary paid era progression and civilian economy in the actual
// World. No change to rules, starting resources, prerequisites or queue.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases} from './ai_worker_continuity_benchmark.mjs'
const engine=new URL('../engine/',import.meta.url)
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
export async function measure(c,base=engine){
 const {World,T}=await import(new URL('sim.mjs',base))
 const {types,price}=await import(new URL('roster.mjs',base))
 const {spec}=await import(new URL('doctrine.mjs',base))
 const {requirement}=await import(new URL('rules.mjs',base))
 const w=new World({mode:0,watch:true,players:Array.from({length:c.seats},(_,i)=>({name:'Seat '+i,bot:true,civ:i%4,color:i})),map:c.map,size:c.size,seed:c.seed,peace:true,era:c.era,resources:c.resources,pop:200,victory:'conquest',hard:!!c.hard,aiTargets:Array(c.seats).fill(c.aiTarget)})
 const rows=w.players.map(p=>({seat:p.id,firstEligible:null,firstFunded:null,firstPaid:null,secondEligible:null,secondFunded:null,secondPaid:null,firstComplete:null,secondComplete:null,firstFundedTicks:0,secondFundedTicks:0,firstMatureTicks:0,secondMatureTicks:0,firstHoldTicks:0,secondHoldTicks:0,gross:[0,0,0],below50:[0,0,0],maxWorkers:0,workerSamples:0,idleSamples:0,blockedSamples:0}))
 const command=w.command
 w.command=function(i,c){
  const p=this.players[i],key=c.what
  if(c.kind!=='train'||!['ind','avi'].includes(key))return command.call(this,i,c)
  const site=this.ids[c.ids[0]],before=site?.q.length||0,stock=p.stock.slice(),era=p.era
  const value=command.call(this,i,c)
  if(site?.q.length>before){
   const q=site.q.at(-1),a=rows[i],label=key==='ind'?'first':'second'
   assert.equal(a[label+'Paid'],null,'Duplicate era purchase')
   assert.equal(q.k,key);assert.deepEqual(q.paid,price(p,key));assert.equal(q.left,spec(p,key).time*T)
   assert.deepEqual(p.stock,stock.map((v,r)=>v-(q.paid[r]||0)))
   assert.equal(p.era,era,'Paid purchase granted an epoch without completion')
   const workers=this.owned.filter(o=>o.i===i&&o.k==='worker'&&o.hp>0).length
   a[label+'Paid']={tick:this.tick,workers,paid:q.paid.slice(),queueTicks:q.left,eraBefore:era}
  }
  return value
 }
 try{
  for(let t=0;t<c.ticks;t++){
   w.step()
   for(const p of w.players){
    const a=rows[p.id],own=w.owned.filter(o=>o.i===p.id&&o.hp>0),workers=own.filter(o=>o.k==='worker'),n=workers.length
    a.maxWorkers=Math.max(a.maxWorkers,n)
    if(p.era>=1&&c.era===0&&a.firstComplete===null){
     assert(a.firstPaid,'Era changed without ordinary paid queue');assert(w.tick-a.firstPaid.tick>=a.firstPaid.queueTicks-1);a.firstComplete=w.tick
    }
    if(p.era>=2&&c.era<2&&a.secondComplete===null){
     assert(a.secondPaid,'Era changed without ordinary paid queue');assert(w.tick-a.secondPaid.tick>=a.secondPaid.queueTicks-1);a.secondComplete=w.tick
    }
    for(let r=0;r<3;r++){a.gross[r]+=p.loads?.[w.tick%(60*T)*3+r]||0;if(p.stock[r]<50)a.below50[r]++}
    if(w.tick%100===0)for(const u of workers){a.workerSamples++;if(u.job==='idle')a.idleSamples++;if(u.job==='blocked')a.blockedSamples++}
    const m=p.mind
    if(!m||p.era>=2||!p.sites.hq)continue
    const second=p.era===1,key=second?'avi':'ind',label=second?'second':'first',gate=second?(m.keen?30:34):(m.keen?17:20),crew=Math.min(m.keen?84:58,Math.floor(m.limit*(m.keen?.4:.36)))
    if(second&&!(p.sites.mill||(p.sites.camp||0)>1))continue
    if(n<Math.min(gate,crew))continue
    a[label+'Eligible']??=w.tick;a[label+'MatureTicks']++
    if(m.hold===types[key].cost)a[label+'HoldTicks']++
    // Observable funded end-of-tick opportunity, not an assertion the
    // next AI decision will train now. Actual payment is recorded above.
    if(requirement(p,types[key],types)||!price(p,key).every((v,r)=>p.stock[r]>=v)||p.hq.q.length>1||p.hq.q.some(q=>q.k===key))continue
    a[label+'Funded']??=w.tick;a[label+'FundedTicks']++
   }
  }
 }finally{delete w.command}
 for(const p of w.players){
  const a=rows[p.id]
  a.era=p.era;a.stock=p.stock.slice()
  a.workers=w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length
  a.completed=w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0&&!o.build&&!o.plan&&civilian.has(o.k)).length
 }
 const totals={}
 for(const k of ['firstEligible','firstFunded','firstPaid','firstComplete','secondEligible','secondFunded','secondPaid','secondComplete'])totals[k]=rows.filter(a=>a[k]!==null).length
 for(const k of ['firstFundedTicks','secondFundedTicks','firstMatureTicks','secondMatureTicks','firstHoldTicks','secondHoldTicks','workers','completed','workerSamples','idleSamples','blockedSamples'])totals[k]=rows.reduce((n,a)=>n+a[k],0)
 for(const k of ['gross','below50','stock'])totals[k]=rows[0][k].map((_,r)=>rows.reduce((n,a)=>n+a[k][r],0))
 totals.eras=[0,1,2].map(r=>rows.filter(a=>a.era===r).length)
 totals.maxWorkers=rows.map(a=>a.maxWorkers)
 totals.paidStock=[0,1,2,3,4].map(r=>rows.reduce((n,a)=>n+(a.firstPaid?.paid[r]||0)+(a.secondPaid?.paid[r]||0),0))
 return {case:c,totals,rows}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 let baseline=null,chosen=cases,eras=[0,1],target=50,ticks,hard=false
 for(let i=2;i<process.argv.length;i++){
  const k=process.argv[i],v=process.argv[++i]
  if(k==='--baseline'&&v)baseline=pathToFileURL(resolve(v)+'/')
  else if(k==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(k==='--era'&&[0,1].includes(Number(v)))eras=[Number(v)]
  else if(k==='--target'&&[50,100,200,300,400,500].includes(Number(v)))target=Number(v)
  else if(k==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=36000)ticks=Number(v)
  else if(k==='--hard'&&v==='true')hard=true
  else throw Error('Usage: node tools/ai_epoch_progression_benchmark.mjs [--baseline unchanged-engine-directory] [--seats 2|4|12] [--era 0|1] [--target 50|100|...] [--hard true] [--ticks N]')
 }
 for(const c of chosen)for(const era of eras){
  const input={...c,era,aiTarget:target,ticks:ticks??(c.seats===12?3000:4800),hard}
  console.log(JSON.stringify({case:input,...baseline?{baseline:await measure(input,baseline)}:{},candidate:await measure(input)}))
 }
}
