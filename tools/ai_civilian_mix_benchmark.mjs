// Actual World observer, not a custom economy simulator. Generated cases
// use ordinary seeded Watch; staged starts only after prepared workers
// acquire a genuine loaded return through the normal game.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases} from './ai_worker_continuity_benchmark.mjs'
import {mixRoom,mixFixture} from './civilian_mix_fixture.mjs'
const engine=new URL('../engine/',import.meta.url)
const civilian=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
const vector=()=>[0,0,0]
export async function measure(c,mode='generated',base=engine){
 const {World,T}=await import(new URL('sim.mjs',base))
 const {dropFor}=await import(new URL('economy.mjs',base))
 const fixture=mode==='staged'?mixFixture(World,c):null,w=fixture?.w||new World(mixRoom(c))
 const initial=new Set(fixture?.crew.map(u=>u.id)||[]),begin=w.tick
 const rows=w.players.map(p=>({seat:p.id,directOrders:0,queuedOrders:0,queueLoadedPreserved:0,queueUnloaded:0,queueStartedAfterUnload:0,queueStartedWithoutObservedUnload:0,queueCanceled:0,queuePending:0,queueWaitTicks:0,gross:vector(),below50:vector(),workerSamples:0,idleSamples:0,blockedSamples:0}))
 const queues=new Map(),transitions=[],stage={ready:fixture?.ready??null,immediateBefore:fixture?.immediateBefore??null,firstNewResource:null,firstNewUnload:null,crewGross:vector()}
 let planning=false
 const ai=w.ai,order=w.order,command=w.command,work=w.work
 w.ai=function(p){planning=true;try{return ai.call(this,p)}finally{planning=false}}
 w.order=function(u,x,y,o,...args){
  const changed=planning&&u.k==='worker'&&u.job==='gather'&&o?.r!==undefined&&o.r!==u.resource
  const value=order.call(this,u,x,y,o,...args)
  if(changed&&u.job==='gather'&&u.resource===o.r)rows[u.i].directOrders++
  return value
 }
 w.command=function(i,c){
  const before=planning&&c.kind==='go'&&c.queue?(c.ids||[]).map(id=>{
   const u=this.ids[id];return u?.k==='worker'&&u.job==='return'&&u.cargo>0?{id,cargo:u.cargo,from:u.resource,route:u.route.length,source:u.source,target:u.target,stock:this.players[i].stock.slice()}:null
  }).filter(Boolean):[]
  const value=command.call(this,i,c)
  for(const v of before){
   const u=this.ids[v.id],q=u.route[v.route]
   if(!q?.patch||q.patch.r===v.from)continue
   const a=rows[i]
   a.queuedOrders++
   if(u.job==='return'&&u.cargo===v.cargo&&u.source===v.source&&u.target===v.target)a.queueLoadedPreserved++
   if(queues.has(u.id))throw Error('Duplicate pending civilian raw reassignment')
   const observed={seat:i,id:u.id,tick:this.tick,from:v.from,to:q.patch.r,sourceStock:v.stock[v.from],targetStock:v.stock[q.patch.r],unloaded:false,status:'pending'}
   transitions.push(observed);queues.set(u.id,observed)
  }
  return value
 }
 w.work=function(u){
  const p=this.players[u.i],r=u.carry
  if(u.k!=='worker'||u.job!=='return'||!u.cargo||![0,1,2].includes(r))return work.call(this,u)
  const slot=this.tick%(60*T)*3+r,before=p.loads?.[slot]||0,value=work.call(this,u),gain=(p.loads?.[slot]||0)-before
  if(gain>0){
   const q=queues.get(u.id)
   if(q&&r===q.from&&!q.unloaded){q.unloaded=true;rows[q.seat].queueUnloaded++}
   if(initial.has(u.id)){
    stage.crewGross[r]+=gain
    if(r!==2&&stage.firstNewUnload===null)stage.firstNewUnload=this.tick-begin
   }
  }
  return value
 }
 try{
  if(fixture)w.ai(fixture.p)
  for(let t=0;t<c.ticks;t++){
   w.step()
   if(fixture&&stage.firstNewResource===null&&fixture.crew.some(u=>u.job==='gather'&&u.resource!==2))stage.firstNewResource=w.tick-begin
   for(const [id,q] of queues){
    const u=w.ids[id],a=rows[q.seat]
    if(u?.job==='gather'&&u.resource===q.to&&!u.cargo){
     if(q.unloaded)a.queueStartedAfterUnload++;else a.queueStartedWithoutObservedUnload++
     a.queueWaitTicks+=w.tick-q.tick;q.status='started';queues.delete(id)
    }else if(!u||u.hp<=0||!u.route.some(v=>v.patch?.r===q.to)){a.queueCanceled++;q.status='canceled';queues.delete(id)}
   }
   for(const p of w.players){
    const a=rows[p.id]
    for(let r=0;r<3;r++){a.gross[r]+=p.loads?.[w.tick%(60*T)*3+r]||0;if(p.stock[r]<50)a.below50[r]++}
   }
   if(w.tick%100===0)for(const u of w.owned)if(u.k==='worker'&&u.hp>0){const a=rows[u.i];a.workerSamples++;if(u.job==='idle')a.idleSamples++;if(u.job==='blocked')a.blockedSamples++}
  }
 }finally{delete w.ai;delete w.order;delete w.command;delete w.work}
 for(const q of queues.values())rows[q.seat].queuePending++
 for(const p of w.players){
  const a=rows[p.id]
  a.workers=w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0).length
  a.completed=w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0&&!o.build&&!o.plan&&civilian.has(o.k)).length
  a.stock=p.stock.slice()
 }
 const totals=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='seat'&&typeof rows[0][k]==='number').map(k=>[k,rows.reduce((a,v)=>a+v[k],0)]))
 for(const k of ['gross','below50','stock'])totals[k]=rows[0][k].map((_,r)=>rows.reduce((a,v)=>a+v[k][r],0))
 return {case:c,mode,begin,stage,totals,rows,transitions}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 let baseline=null,chosen=cases,mode='generated',ticks,mature=false
 for(let i=2;i<process.argv.length;i++){
  const k=process.argv[i],v=process.argv[++i]
  if(k==='--baseline'&&v)baseline=pathToFileURL(resolve(v)+'/')
  else if(k==='--seats'&&[2,4,12].includes(Number(v)))chosen=cases.filter(c=>c.seats===Number(v))
  else if(k==='--mode'&&['generated','staged'].includes(v))mode=v
  else if(k==='--ticks'&&Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=36000)ticks=Number(v)
  else if(k==='--mature'&&v==='true')mature=true
  else throw Error('Usage: node tools/ai_civilian_mix_benchmark.mjs [--baseline unchanged-engine-directory] [--seats 2|4|12] [--mode generated|staged] [--ticks N] [--mature true]')
 }
 for(const c of chosen){
  const input={...c,ticks:ticks??(mode==='staged'?1800:mature?(c.seats===12?4000:6000):c.ticks)}
  console.log(JSON.stringify({case:input,mode,...baseline?{baseline:await measure(input,mode,baseline)}:{},candidate:await measure(input,mode)}))
 }
}
