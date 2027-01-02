import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {deserialize} from 'node:v8'
const spec=JSON.parse(process.env.AON_REC_SPEC||'{}'),observed=process.env.AON_REC_OBSERVE==='1'
assert.equal(process.version,'v22.17.0');assert.equal(process.env.CIVS,'none')
const engine=resolve(spec.engine||'engine'),url=name=>pathToFileURL(resolve(engine,name)).href
assert([8,4,2].includes(spec.seats)&&Number.isInteger(spec.ticks)&&spec.ticks%600===0)
const replace=(s,old,neu)=>{assert.equal(s.split(old).length,2,'exact observer anchor');return s.replace(old,neu)}

registerHooks({load(u,ctx,next){const r=next(u,ctx);let s=String(r.source)
 if(u===url('sim.mjs')){
  s=replace(s,'priceList.forEach((v,j)=>{p.stock[j]-=v;p.record.spent+=v});return true}','priceList.forEach((v,j)=>{p.stock[j]-=v;p.record.spent+=v});globalThis.__recPay(this,p,k,priceList);return true}')
  s=replace(s,'if(!d.tech)p.pending+=d.pop||1}','if(!d.tech)p.pending+=d.pop||1;globalThis.__recQueue(this,p,k,paid,a.q.at(-1),a)}')
  s=replace(s,'if(paid)o.planPaid=paid','if(paid)o.planPaid=paid;globalThis.__recSite(this,p,k,paid,o)')
  return {...r,source:s}
 }
 if(u===url('economy.mjs')){
  s=replace(s,"if(!trip){u.job='blocked';u.waitDrop=w.tick+20+u.id%10;u.retryLayout=w.layout;return false}","if(!trip){u.job='blocked';u.waitDrop=w.tick+20+u.id%10;u.retryLayout=w.layout;globalThis.__recDelivery(w,u,false);return false}")
  s=replace(s,' u.job=\'return\';u.target=trip.o.id',' u.job=\'return\';u.target=trip.o.id;globalThis.__recDelivery(w,u,true)')
  s=replace(s,' p.loads[tick%(60*T)*3+r]+=u.cargo',' globalThis.__recUnload(p,u,tick)\n p.loads[tick%(60*T)*3+r]+=u.cargo')
  return {...r,source:s}
 }
 if(observed&&u===url('civilian_drop_rescue.mjs')){
  // Clone the existing non-ordering quote function in the QA loader only.
  // Its original callable function and room checks stay untouched.
  const start=s.indexOf('export function strandedDropPlan(');assert(start>=0)
  const duplicate=s.slice(start).replace('export function strandedDropPlan(','export function shadowStrandedDropPlan(').replace('||!dropRescueRoom(w.room)','')
  assert(!duplicate.includes('||!dropRescueRoom(w.room)')&&duplicate.includes('shadowStrandedDropPlan'))
  s+='\n'+replace(duplicate,'const choice={k,spot,builder,total,travel}','const choice={k,spot,builder,total,travel,served:served.map(v=>v.id),r:g.r}')
  return {...r,source:s}
 }
 if(observed&&u===url('city.mjs')){
  s=replace(s,"import {strandedDropPlan} from './civilian_drop_rescue.mjs'","import {strandedDropPlan,shadowStrandedDropPlan} from './civilian_drop_rescue.mjs'")
  s=replace(s,' const plan=strandedDropPlan(w,p,s,spot=>!risky(m,spot)&&!m.rivalLand?.(spot))',' const allowed=spot=>!risky(m,spot)&&!m.rivalLand?.(spot)\n globalThis.__recQuote(w,p,s,allowed,shadowStrandedDropPlan)\n const plan=strandedDropPlan(w,p,s,allowed)')
  return {...r,source:s}
 }
 return r
}})
const {World}=await import(url('sim.mjs')),{Results}=await import(url('results.mjs')),{encode}=await import(url('save.mjs')),{types}=await import(url('roster.mjs')),{CIVILIAN_STUDIES}=await import(url('civilian_research.mjs')),{geographicIslands,geographicTerrain,GEOGRAPHIC_EDGE}=await import(url('geographic_maps.mjs')),{scores}=await import(url('investment.mjs')),{LOT}=await import(url('market.mjs')),{MERCHANT}=await import(url('economic_personality.mjs'))
const groups={halls:['hq','townCenter'],housing:['home','flats'],food:['farm','field'],timber:['lumber'],steel:['mine'],energy:['oil','refinery'],exchange:['market','office'],freight:['port'],research:['university']}
const productive=new Set(Object.values(groups).flat()),core=[0,1,2,4],rawIndices=[0,1,2]
const zero=()=>[0,0,0,0,0],normalizePaid=v=>{assert(Array.isArray(v)&&v.length<=5,'actual pay vector length');const q=zero();v.forEach((x,i)=>{assert(Number.isFinite(x)&&x>=0,'actual present pay entry');q[i]=x});return q},n0=x=>Number.isFinite(x)?x:0,sum=(v,ix)=>ix.reduce((x,i)=>x+n0(v[i]),0),add=(v,q)=>{for(let i=0;i<5;i++)v[i]+=n0(q[i])},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nonnegative=v=>v.every(x=>Number.isFinite(x)&&x>=0)
const plus=(a,b)=>a.map((x,i)=>x+b[i]),minus=(a,b)=>a.map((x,i)=>x-b[i]),pos=v=>v.map(x=>Math.max(0,x)),eps=1e-8
function fraction(demand,credit,ix){let n=sum(demand,ix);return n>eps?ix.reduce((x,i)=>x+Math.max(0,demand[i]-Math.max(0,credit[i])),0)/n:null}
function ixDeficit(paid,attributed,residual){return paid.map((v,i)=>Math.max(0,v+Math.max(0,-residual[i])-attributed[i]))}
function coreDraw(delta,ix=core){return ix.reduce((n,i)=>n+Math.max(0,-delta[i]),0)}
const sha=b=>createHash('sha256').update(b).digest('hex')
function decodedDigest(root){const h=createHash('sha256'),seen=new WeakMap();let next=0;const put=(tag,value='')=>{const b=Buffer.isBuffer(value)?value:Buffer.from(String(value));h.update(tag+':'+b.length+':');h.update(b)}
 function visit(v){if(v===null){put('null');return}const t=typeof v;if(t==='undefined'){put('undef');return}if(t==='number'){const b=Buffer.allocUnsafe(8);b.writeDoubleLE(v);put('number',b);return}if(t==='string'||t==='boolean'||t==='bigint'){put(t,String(v));return}assert.equal(t,'object');if(seen.has(v)){put('ref',seen.get(v));return}seen.set(v,next);put('objectId',next++);if(ArrayBuffer.isView(v)){put('view',v.constructor.name);put('bytes',Buffer.from(v.buffer,v.byteOffset,v.byteLength));return}if(v instanceof ArrayBuffer){put('buffer',Buffer.from(v));return}if(v instanceof Date){put('date',v.getTime());return}if(v instanceof Map){put('map',v.size);for(const [k,x] of v){visit(k);visit(x)}return}if(v instanceof Set){put('set',v.size);for(const x of v)visit(x);return}put(Array.isArray(v)?'array':'prototype',Array.isArray(v)?v.length:(Object.getPrototypeOf(v)===null?'null':v.constructor?.name||'Object'));const keys=Object.keys(v);put('keys',keys.length);for(const k of keys){put('key',k);visit(v[k])}}
 visit(root);return {graph:h.digest('hex'),objects:next}
}
function digest(w,label){const a=Buffer.from(encode(w)),b=Buffer.from(encode(w)),g=decodedDigest(deserialize(a)),h=decodedDigest(deserialize(b));assert.deepEqual(g,h);return {label,tick:w.tick,raw:sha(a),repeatRaw:sha(b),...g}}
function components(map){if(!geographicIslands(map))return null;const n=GEOGRAPHIC_EDGE,land=new Uint8Array(n*n),terrain=new Float32Array(n*n),a=new Int32Array(n*n),q=new Int32Array(n*n);geographicTerrain(map,terrain,land);let id=0
 for(let i=0;i<a.length;i++){if(!land[i]||a[i])continue;a[i]=++id;let end=1;q[0]=i;for(let h=0;h<end;h++){const j=q[h],x=j%n;for(const k of [j-n,j+n,x?j-1:-1,x<n-1?j+1:-1])if(k>=0&&k<a.length&&land[k]&&!a[k]){a[k]=id;q[end++]=k}}}return a
}
const labels=components(spec.map)
function scoped(w){return w.win===-1&&w.room.mode===1&&w.room.conquest===true&&w.room.hard===true&&!w.room.peace&&!w.room.scenario&&w.islands&&!!labels}
function eligible(w,p){if(!scoped(w)||p.dead)return false;const n=GEOGRAPHIC_EDGE,zone=x=>labels[Math.floor(x.origin.x)+Math.floor(x.origin.y)*n],z=zone(p);return !!z&&w.players.some(q=>!q.dead&&!w.allied(p.id,q.id)&&zone(q)===z)}
const liveOwned=(w,p)=>w.owned.filter(a=>a.i===p.id&&a.hp>0)
function capacity(w,p,own=liveOwned(w,p)){const completed=own.filter(a=>types[a.k]?.b&&!a.build&&!a.plan&&!a.ghost)
 const sites=Object.fromEntries(Object.entries(groups).map(([k,keys])=>[k,completed.filter(a=>keys.includes(a.k)).length]))
 const workers=own.filter(a=>a.k==='worker').length,studies=CIVILIAN_STUDIES.filter(k=>p.tech[k]).length
 return {workers,sites,studies,era:p.era,cap:p.cap,target:Number.isFinite(p.mind?.crew)?p.mind.crew:null}
}
function hold(w,p,own=liveOwned(w,p)){const m=p.mind;if(!m?.hold)return {key:null,quote:null,queued:false,deficit:zero()}
 const key=m.hold===types.ind.cost?'ind':m.hold===types.avi.cost?'avi':m.studyGoal||(w.wonder&&m.hold===w.wonder.cost?'wonder':w.room.conquest&&!w.wonder?'refinery':'opaque')
 const quote=m.hold.slice(),queued=key==='refinery'?own.some(a=>a.k==='refinery'):key!=='opaque'&&own.some(a=>(a.q||[]).some(q=>q.k===key))
 return{key,quote,queued,deficit:queued?zero():quote.map((v,i)=>Math.max(0,v-p.stock[i]))}
}

const {dropFor,sourceFor}=await import(url('economy.mjs'))
const events=createHash('sha256'),eventCounts={pay:0,queue:0,site:0,delivery:0,unload:0},ledger=new Map(),paidSites=new Map(),lostEvents=[]
const episodes=[],active=new Map(),pairs=new Map(),rowStats=Array.from({length:spec.seats},(_,seat)=>({seat,dropLosses:0,workerLosses:0,quotePulses:0,quoteSeen:0,quoteServedAffected:0}))
let world,prevDrops=null,prevWorkers=null
const W=()=>({paid:zero(),count:0,queue:{worker:0,era:0,civilianStudy:0}});let windows=Array.from({length:spec.seats},W);const receiptWindows=[]
const rec=(tag,fields)=>{eventCounts[tag]++;events.update(JSON.stringify([tag,...fields])+'\n')}
globalThis.__recPay=(w,p,k,v)=>{const q=normalizePaid(v);rec('pay',[w.tick,p.id,q]);if(world){add(windows[p.id].paid,q);windows[p.id].count++}}
globalThis.__recQueue=(w,p,k,v,q,a)=>{assert(q?.k===k&&Number.isInteger(q.serial),'actual accepted queue');const category=k==='worker'?'worker':k==='ind'||k==='avi'?'era':CIVILIAN_STUDIES.includes(k)?'civilianStudy':'other';rec('queue',[w.tick,p.id,normalizePaid(v??zero()),a.id,category]);if(world&&category!=='other')windows[p.id].queue[category]++}
globalThis.__recSite=(w,p,k,v,o)=>{
 if(v)rec('site',[w.tick,p.id,normalizePaid(v),o.id,productive.has(k)?k:'other'])
 if(!v||!observed)return
 const rs=[0,1,2].filter(r=>dropFor({i:p.id,carry:r},{...o,build:0},r))
 if(!rs.length)return
 paidSites.set(o.id,{id:o.id,seat:p.id,rs,tick:w.tick,status:'paid',done:null})
 for(const e of active.values())if(e.seat===p.id&&rs.includes(e.r)&&w.tick>e.start&&w.tick<=e.start+1200)e.paidReplacement=true
}
globalThis.__recDelivery=(w,u,ok)=>{
 if(u.k!=='worker')return
 rec('delivery',[w.tick,u.i,u.id,u.carry,u.cargo,!!ok])
}
globalThis.__recUnload=(p,u,tick)=>{
 if(u.k!=='worker')return
 rec('unload',[tick,p.id,u.id,u.carry,u.cargo])
 if(!observed)return
 let a=ledger.get(u.id);if(!a)ledger.set(u.id,a=[])
 a.push({tick,r:u.carry,amount:u.cargo})
}
const credits=(id,r,from,to)=>{const a=(ledger.get(id)||[]).filter(v=>v.r===r&&v.tick>from&&v.tick<=to);return {count:a.length,amount:a.reduce((n,v)=>n+v.amount,0)}}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function census(w){
 const drops=new Map(),workers=new Map()
 for(const o of w.owned){
  if(o.hp<=0||o.i<0||o.i>=spec.seats)continue
  if(o.b){const rs=[0,1,2].filter(r=>dropFor({i:o.i,carry:r},o,r));if(rs.length)drops.set(o.id,{id:o.id,seat:o.i,rs,x:o.x,y:o.y})}
  if(o.k==='worker'&&!o.inside){const src=w.ids[o.source],r=o.resource
   workers.set(o.id,{id:o.id,seat:o.i,job:o.job,r,cargo:o.cargo,carry:o.carry,target:o.target,task:o.task,source:o.source,sourcePoint:o.task&&[0,1,2].includes(r)&&sourceFor(o,src,r)?{x:src.x,y:src.y}:null,alive:true})
  }
 }
 return{drops,workers}
}
function sameCivilian(v,e){return v&&v.seat===e.seat&&v.task===e.task&&v.source===e.source&&v.r===e.r}
function quoteEligible(e,v,tick){return e&&tick<=e.start+1200&&!e.ongoingLoss&&!e.paidReplacement&&sameCivilian(v,e)&&v.job==='blocked'&&v.cargo>0&&v.carry===e.r}
globalThis.__recQuote=(w,p,s,allowed,planner)=>{
 if(!observed||!p.bot||p.dead||p.forfeit)return
 const blocked=s.workers.filter(u=>quoteEligible(active.get(u.id),{seat:u.i,task:u.task,source:u.source,r:u.resource,job:u.job,cargo:u.cargo,carry:u.carry},w.tick))
 if(blocked.length<2)return
 const stats=rowStats[p.id];stats.quotePulses++
 // Neither the original World nor its region cache is touched; legal
 // existing site/placement/access tests read through this disposable facade.
 const facade=Object.create(w);facade.regions={...(w.regions||{})}
 const plan=planner(facade,p,s,allowed)
 if(!plan)return
 stats.quoteSeen++
 const served=blocked.filter(u=>plan.served.includes(u.id)&&active.get(u.id).r===plan.r)
 stats.quoteServedAffected+=served.length
 for(let i=0;i<served.length;i++)for(let j=i+1;j<served.length;j++){
  const a=active.get(served[i].id),b=active.get(served[j].id)
  if(!a.lossIds.some(x=>b.lossIds.includes(x)))continue
  const key=[a.index,b.index].sort((x,y)=>x-y).join(':')
  let v=pairs.get(key);if(!v)pairs.set(key,v={a:a.index,b:b.index,seat:p.id,r:a.r,first:w.tick,last:-1,maxSpan:0,maxRun:0,peakStart:null,peakEnd:null,run:0})
  if(v.last!==w.tick-20||a.blockedSince==null||b.blockedSince==null||a.blockedSince>v.first||b.blockedSince>v.first){v.first=w.tick;v.run=0}
  v.last=w.tick;v.run++;if(v.last-v.first>=v.maxSpan){v.maxSpan=v.last-v.first;v.peakStart=v.first;v.peakEnd=v.last}v.maxRun=Math.max(v.maxRun,v.run)
 }
}
function observeTick(w){
 if(!observed)return
 const {drops,workers}=census(w)
 if(!prevDrops){prevDrops=drops;prevWorkers=workers;return}
 const losses=[...prevDrops.values()].filter(o=>!drops.has(o.id)&&(!w.ids[o.id]||w.ids[o.id].hp<=0))
 const deadWorkers=[...prevWorkers.values()].filter(v=>!workers.has(v.id)&&(!w.ids[v.id]||w.ids[v.id].hp<=0))
 const changed=new Set([...losses.map(v=>v.seat),...deadWorkers.map(v=>v.seat)])
 for(const lost of losses){rowStats[lost.seat].dropLosses++;lostEvents.push({id:lost.id,seat:lost.seat,tick:w.tick,rs:lost.rs})}
 for(const v of deadWorkers)rowStats[v.seat].workerLosses++
 for(const e of active.values()){
  const v=workers.get(e.worker)
  if(changed.has(e.seat)&&w.tick>e.start)e.ongoingLoss=true
  if(!v&&(!w.ids[e.worker]||w.ids[e.worker].hp<=0))e.died=true
  if(e.control&&!workers.has(e.control)&&(!w.ids[e.control]||w.ids[e.control].hp<=0)&&w.tick<=e.start+600)e.controlInvalid=true
  if(!sameCivilian(v,e))e.taskChanged=true
  if(v&&sameCivilian(v,e)&&v.job==='blocked'&&v.cargo>0&&v.carry===e.r){
   if(e.blockedSince==null)e.blockedSince=w.tick
   if(w.tick<=e.start+600)e.blockedTicks++
   e.maxBlocked=Math.max(e.maxBlocked,w.tick-e.blockedSince+1)
  }else e.blockedSince=null
  if(w.tick===e.start+600)e.complete600=true
  if(w.tick>=e.start+1200)active.delete(e.worker)
 }
 if(losses.length){
  const affected=[]
  for(const v of prevWorkers.values()){
   const u=workers.get(v.id)
   if(!u||![0,1,2].includes(v.r)||!v.task||!['gather','return','blocked'].includes(v.job))continue
   const near=v.sourcePoint?Math.min(...[...prevDrops.values()].filter(d=>d.seat===v.seat&&d.rs.includes(v.r)).map(d=>gap(v.sourcePoint,d))):Infinity
   const hit=losses.filter(d=>d.seat===v.seat&&d.rs.includes(v.r)&&(v.job==='return'&&v.target===d.id||v.sourcePoint&&gap(v.sourcePoint,d)<=12&&gap(v.sourcePoint,d)<=near+1))
   if(hit.length)affected.push({v,u,hit})
  }
  const ids=new Set(affected.map(a=>a.v.id))
  for(const {v,u,hit} of affected){
   if(active.has(v.id))continue
   const pre=credits(v.id,v.r,w.tick-600,w.tick)
   const control=[...prevWorkers.values()].filter(c=>c.seat===v.seat&&c.r===v.r&&c.id!==v.id&&!ids.has(c.id)&&!active.has(c.id)&&workers.has(c.id)&&c.task&&['gather','return','blocked'].includes(c.job)).map(c=>({id:c.id,pre:credits(c.id,c.r,w.tick-600,w.tick)})).sort((a,b)=>Math.abs(a.pre.amount-pre.amount)-Math.abs(b.pre.amount-pre.amount)||a.id-b.id)[0]
   const e={index:episodes.length,seat:v.seat,worker:v.id,r:v.r,start:w.tick,source:v.source,task:v.task,lossIds:hit.map(d=>d.id),pre,control:control?.id??null,controlPre:control?.pre??null,blockedSince:null,blockedTicks:0,maxBlocked:0,ongoingLoss:false,paidReplacement:false,taskChanged:!sameCivilian(u,{seat:v.seat,task:v.task,source:v.source,r:v.r}),died:false,controlInvalid:false,complete600:false}
   if(u.job==='blocked'&&u.cargo>0&&u.carry===e.r&&sameCivilian(u,e)){e.blockedSince=w.tick;e.blockedTicks=1;e.maxBlocked=1}
   episodes.push(e);active.set(v.id,e)
  }
 }
 for(const [id,p] of paidSites){if(p.status!=='paid')continue;const o=w.ids[id];if(!o||o.hp<=0)p.status='lost';else if(!o.build&&!o.plan&&!o.ghost){p.status='completed';p.done=w.tick}}
 prevDrops=drops;prevWorkers=workers
}
const room={mode:1,conquest:true,watch:true,players:Array.from({length:spec.seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:spec.team?i%2+1:0})),map:spec.map,size:spec.size,seed:spec.seed,hard:spec.hard!==false,peace:!!spec.peace,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
world=new World(room);world.results=new Results(world)
function sample(p){const own=liveOwned(world,p),cap=capacity(world,p,own),h=hold(world,p,own);return {tick:world.tick,seat:p.id,dead:!!p.dead,stock:p.stock.slice(),raw:(p.delivered||[0,0,0]).slice(),earned:world.results.rows[p.id].income.slice(),spent:p.record.spent,score:scores(world,p.id).reduce((a,b)=>a+b,0),cap,hold:h,used:p.used,pending:p.pending,eligible:eligible(world,p),due:!p.mind?.op&&Number.isFinite(p.next)&&p.next<=world.tick,primary:!!p.mind?.op,secondary:p.mind?.missions?.length||0}}
const snapshots=[world.players.map(sample)],graphs=[digest(world,'opening')]

observeTick(world)
while(world.tick<spec.ticks&&world.win===-1){
 world.step();world.results.record(world);observeTick(world)
 if(world.tick%600===0){snapshots.push(world.players.map(sample));receiptWindows.push(windows);windows=Array.from({length:spec.seats},W);if(world.tick%1800===0)graphs.push(digest(world,'checkpoint'))}
}
if(graphs.at(-1).tick!==world.tick)graphs.push(digest(world,'final'))
const cleanEpisodes=episodes.map(e=>{
 const {index,seat,worker,r,start,source,lossIds,pre,control,controlPre,blockedTicks,maxBlocked,ongoingLoss,paidReplacement,taskChanged,died,complete600}=e
 const matchValid=!!control&&start>=600&&complete600&&!e.controlInvalid&&!episodes.some(x=>x.worker===control&&x.start>=start-600&&x.start<=start+600)
 return {index,seat,worker,r,start,source,lossIds,pre,post:credits(worker,r,start,start+600),control:matchValid?{worker:control,pre:controlPre,post:credits(control,r,start,start+600)}:null,blockedTicks,maxBlocked,ongoingLoss,paidReplacement,taskChanged,died,complete600}
})
const pairRows=[...pairs.values()].map(v=>{const a=cleanEpisodes[v.a],b=cleanEpisodes[v.b];return {...v,qualifies:v.maxSpan>=600&&[a,b].every(e=>e.complete600&&!e.ongoingLoss&&!e.paidReplacement&&!e.died&&!e.taskChanged&&credits(e.worker,e.r,v.peakStart-1,v.peakEnd).amount===0)}})
const rows=observed?rowStats.map(x=>{const es=cleanEpisodes.filter(e=>e.seat===x.seat),matched=es.filter(e=>e.control&&!e.died),ps=pairRows.filter(p=>p.seat===x.seat),aggregate=(name)=>matched.reduce((a,e)=>a+name(e),0)
 return {...x,episodes:es.length,complete600:es.filter(e=>e.complete600).length,matched:matched.length,ongoingLoss:es.filter(e=>e.ongoingLoss).length,paidReplacement:es.filter(e=>e.paidReplacement).length,taskChanged:es.filter(e=>e.taskChanged).length,workerDied:es.filter(e=>e.died).length,maxBlocked:Math.max(0,...es.map(e=>e.maxBlocked)),blocked600:es.filter(e=>e.maxBlocked>=600).length,pairedQuoteCount:ps.length,longestQuoteSpan:Math.max(0,...ps.map(p=>p.maxSpan)),qualified:ps.filter(p=>p.qualifies).length,matchedPre:aggregate(e=>e.pre.amount),matchedPost:aggregate(e=>e.post.amount),controlPre:aggregate(e=>e.control.pre.amount),controlPost:aggregate(e=>e.control.post.amount),paidSites:[...paidSites.values()].filter(v=>v.seat===x.seat).reduce((a,v)=>(a[v.status]=(a[v.status]||0)+1,a),{})}
}):null
const evidence=observed?{rows,episodes:cleanEpisodes,pairs:pairRows,lossEvents:lostEvents,paidSites:[...paidSites.values()]}:null
console.log(JSON.stringify({spec,observed,tick:world.tick,win:world.win,snapshots,graphs,receiptWindows,eventCounts,eventDigest:events.digest('hex'),evidenceHash:evidence?sha(JSON.stringify(evidence)):null,evidence}))
