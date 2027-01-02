import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {deserialize} from 'node:v8'
const spec=JSON.parse(process.env.AON_READY_SPEC||'{}'),observed=process.env.AON_READY_OBSERVE==='1'
assert.equal(process.version,'v22.17.0');assert.equal(process.env.CIVS,'none')
const engine=resolve(spec.engine||'engine'),url=name=>pathToFileURL(resolve(engine,name)).href
assert([8,4,2].includes(spec.seats)&&Number.isInteger(spec.ticks)&&spec.ticks%600===0)
const replace=(s,old,neu)=>{assert.equal(s.split(old).length,2,'exact observer anchor');return s.replace(old,neu)}
if(observed)registerHooks({load(u,ctx,next){const r=next(u,ctx);let s=String(r.source)
 if(u===url('sim.mjs')){
  s=replace(s,'priceList.forEach((v,j)=>{p.stock[j]-=v;p.record.spent+=v});return true}','priceList.forEach((v,j)=>{p.stock[j]-=v;p.record.spent+=v});globalThis.__readyDebit(this,p,k,priceList);return true}')
  s=replace(s,'if(!d.tech)p.pending+=d.pop||1}','if(!d.tech)p.pending+=d.pop||1;globalThis.__readyQueue(this,p,k,paid,a.q.at(-1),a)}')
  s=replace(s,'if(paid)o.planPaid=paid','if(paid)o.planPaid=paid;globalThis.__readySite(this,p,k,paid,o)')
  return {...r,source:s}
 }
 if(u===url('city.mjs')){
  s=replace(s,' exchange(w,p,m,s)\n expand(w,p,m,s)',' globalThis.__readyOperating(w,p,m,s)\n exchange(w,p,m,s)\n expand(w,p,m,s)')
  return {...r,source:s}
 }
 if(u===url('commander.mjs')){
  s=replace(s,' runCity(w,p,m,s)\n raiseForces(w,p,m,s)',' runCity(w,p,m,s)\n globalThis.__readyHold(w,p,m,s,0)\n raiseForces(w,p,m,s)')
  s=replace(s,' droneOrders(w,p,m,ready)\n runWar(w,p,m,s)',' droneOrders(w,p,m,ready)\n globalThis.__readyHold(w,p,m,s,1)\n runWar(w,p,m,s)')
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
function protectedRunway(stock,h,operating,D){
 if(!operating||!Array.isArray(operating.rawBase)||operating.rawBase.length!==4)return null
 const outstanding=h.quote&&!h.queued?normalizePaid(h.quote):zero()
 // Reuse the actual ordinary exchange profile's raw shortage line, not its
 // larger discretionary sale floor. Re-apply only the current outstanding
 // hold after production (a paid queue/site is not a second reserve).
 const line=operating.rawBase.map((v,i)=>Math.max(v,outstanding[i]))
 const saving=outstanding[4]>stock[4],restricted=saving&&outstanding[4]>2000
 line.push(restricted?outstanding[4]:Math.max(200,outstanding[4]+120))
 const floor=stock.map((v,i)=>Math.max(outstanding[i],Math.min(v,line[i])))
 const free=minus(stock,floor),pass=free.every((v,i)=>v+eps>=D[i])
 return {pass,D,line,floor,free,blocked:free.map((v,i)=>Math.max(0,D[i]-v)),cashRestricted:restricted}
}
const window=()=>({allPaid:zero(),productivePaid:zero(),queue:{worker:0,era:0,civilianStudy:0},siteCount:0,acceptedGoalKeys:[],completedSites:0,lostSites:0,marketNet:zero(),debitCount:0})
const scopeRows=Array.from({length:spec.seats},()=>({window:window(),lastDebit:null,plans:new Map(),windows:[],latestBefore:null,latestAfter:null,latestOperating:null,token:null,runwayToken:null,potentialByRule:{},runwayPotentialPulses:0,runwayRefusedDuePulses:0,runwayFirstPotential:null,runwayLastPotential:null,runwayMaxDeferralTicks:0,runwayDeferralRun:0,runwayPulseRefusals:{},eligibleDuePulses:0,potentialPulses:0,refusedDuePulses:0,firstPotential:null,lastPotential:null,maxDeferralTicks:0,deferralRun:0,pulseRefusals:{}}))
let world
const track=(w,p)=>w===world&&!p.god&&Number.isInteger(p.id)&&p.id>=0&&p.id<scopeRows.length?scopeRows[p.id]:null
if(observed){
 globalThis.__readyDebit=(w,p,k,paid)=>{const r=track(w,p);if(!r)return;const q=normalizePaid(paid);add(r.window.allPaid,q);r.window.debitCount++;r.lastDebit={tick:w.tick,k,paid:q}}
 function accepted(w,p,k,paid){const r=track(w,p);if(!r)return null;const last=r.lastDebit;assert(last&&last.tick===w.tick&&last.k===k,'actual accepted action requires same synchronous debit');if(paid)assert.deepEqual(normalizePaid(paid),last.paid);return {r,paid:last.paid}}
 globalThis.__readyQueue=(w,p,k,paid,q,a)=>{const x=accepted(w,p,k,paid);if(!x)return;assert(q.k===k&&Number.isInteger(q.serial),'actual accepted queue');const kind=k==='worker'?'worker':k==='ind'||k==='avi'?'era':CIVILIAN_STUDIES.includes(k)?'civilianStudy':null;if(!kind)return;add(x.r.window.productivePaid,x.paid);x.r.window.queue[kind]++;if(kind!=='worker'&&!x.r.window.acceptedGoalKeys.includes(k))x.r.window.acceptedGoalKeys.push(k)}
 globalThis.__readySite=(w,p,k,paid,o)=>{const x=accepted(w,p,k,paid);if(!x||!productive.has(k))return;assert(o.i===p.id&&o.k===k&&w.ids[o.id]===o,'actual accepted productive site');add(x.r.window.productivePaid,x.paid);x.r.window.siteCount++;x.r.plans.set(o.id,{k,tick:w.tick});if(!x.r.window.acceptedGoalKeys.includes(k))x.r.window.acceptedGoalKeys.push(k)}
 const original=Results.prototype.marketReceipt;Results.prototype.marketReceipt=function(i,r,sell,lots,amount){const a=original.call(this,i,r,sell,lots,amount);if(world?.results===this&&Number.isInteger(i)&&scopeRows[i]&&lots){const v=scopeRows[i].window.marketNet;v[r]+=LOT*lots*(sell?-1:1);v[4]+=amount*(sell?1:-1)}return a}
 globalThis.__readyOperating=(w,p,m,s)=>{const r=track(w,p);if(!r)return
  const preHold=m.hold?.slice()||null,merchant=m.economy===MERCHANT,rawBase=[0,1,2,3].map(i=>i===3?p.era&&s.done.mill?180:0:m.want[i]*(merchant?(i===0?.42:.35):.3))
  const rawLine=rawBase.map((v,i)=>Math.max(v,preHold?.[i]||0)),saving=!!preHold&&preHold[4]>p.stock[4],cashRestricted=saving&&preHold[4]>2000
  r.latestOperating={tick:w.tick,want:m.want.slice(),merchant,era:p.era,mill:!!s.done.mill,marketReady:s.sites.some(a=>a.k==='market'&&!a.build),preHold,rawBase,rawLine,cashLine:cashRestricted?null:Math.max(200,(preHold?.[4]||0)+120),cashRestricted,strength:Number.isFinite(m.strength)?m.strength:null}
 }
 globalThis.__readyHold=(w,p,m,s,phase)=>{const r=track(w,p);if(!r)return;const h=hold(w,p);if(phase===0){r.latestBefore={tick:w.tick,...h};return}r.latestAfter={tick:w.tick,...h};const due=eligible(w,p)&&!m.op&&Number.isFinite(p.next)&&p.next<=w.tick
  if(!due){r.deferralRun=0;r.runwayDeferralRun=0;return}
  r.eligibleDuePulses++
  let reason='noReviewToken'
  if(r.token&&w.tick<=r.token.until){const c=capacity(w,p),lost=c.sites.halls<r.token.cap.sites.halls||c.workers<r.token.cap.workers&&sum(p.delivered||zero(),rawIndices)<r.token.rawTotal
   const sameHold=h.key!==null&&h.key!=='opaque'&&h.key===r.token.hold.key&&same(h.quote,r.token.hold.quote)
   const currentSupport=!h.quote||h.queued||h.deficit.every(x=>x<=eps)||(sameHold&&h.deficit.every((x,i)=>x<=r.token.hold.deficit[i]+eps))
   reason=lost?'currentLoss':!currentSupport?'currentHold':'potential'
  }
  if(reason==='potential'){r.potentialPulses++;r.firstPotential??=w.tick;r.lastPotential=w.tick;r.deferralRun=0;r.potentialByRule[r.token.rule]=(r.potentialByRule[r.token.rule]||0)+1}
  else{r.refusedDuePulses++;r.deferralRun+=20;r.maxDeferralTicks=Math.max(r.maxDeferralTicks,r.deferralRun);r.pulseRefusals[reason]=(r.pulseRefusals[reason]||0)+1}
  let runwayReason='noRunwayToken'
  if(r.runwayToken&&w.tick<=r.runwayToken.until){
   if(reason!=='potential')runwayReason='original:'+reason
   else if(r.latestOperating?.tick!==w.tick)runwayReason='missingCurrentOperating'
   else runwayReason=protectedRunway(p.stock,h,r.latestOperating,r.runwayToken.D)?.pass?'potential':'currentOperatingFloor'
  }
  if(runwayReason==='potential'){r.runwayPotentialPulses++;r.runwayFirstPotential??=w.tick;r.runwayLastPotential=w.tick;r.runwayDeferralRun=0}
  else{r.runwayRefusedDuePulses++;r.runwayDeferralRun+=20;r.runwayMaxDeferralTicks=Math.max(r.runwayMaxDeferralTicks,r.runwayDeferralRun);r.runwayPulseRefusals[runwayReason]=(r.runwayPulseRefusals[runwayReason]||0)+1}
 }
}
const room={mode:1,conquest:true,watch:true,players:Array.from({length:spec.seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:spec.team?i%2+1:0})),map:spec.map,size:spec.size,seed:spec.seed,hard:spec.hard!==false,peace:!!spec.peace,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1,god:false}
world=new World(room);world.results=new Results(world)
function sample(p){const own=liveOwned(world,p),cap=capacity(world,p,own),h=hold(world,p,own);return {tick:world.tick,seat:p.id,dead:!!p.dead,stock:p.stock.slice(),raw:(p.delivered||[0,0,0]).slice(),earned:world.results.rows[p.id].income.slice(),spent:p.record.spent,score:scores(world,p.id).reduce((a,b)=>a+b,0),cap,hold:h,used:p.used,pending:p.pending,eligible:eligible(world,p),due:!p.mind?.op&&Number.isFinite(p.next)&&p.next<=world.tick,primary:!!p.mind?.op,secondary:p.mind?.missions?.length||0}}
const snapshots=[world.players.map(sample)],graphs=[digest(world,'opening')]
function evaluate(s,prev,prevWindow,r){const W=r.window,delta=minus(s.stock,prev.stock),earned=minus(s.earned,prev.earned),attributed=plus(earned,W.marketNet),residual=plus(minus(minus(delta,earned),W.marketNet),W.allPaid),draw=coreDraw(delta),rawDraw=coreDraw(delta,rawIndices),residualDrain=coreDraw(residual),U=fraction(W.productivePaid,s.raw,rawIndices),totalGap=fraction(W.allPaid,attributed,core)
 const hallLoss=s.cap.sites.halls===0||s.cap.sites.halls<prev.cap.sites.halls
 const rawFell=sum(s.raw,rawIndices)<sum(prev.raw,rawIndices)-eps
 const siteLoss=Object.keys(s.cap.sites).some(k=>s.cap.sites[k]<prev.cap.sites[k])
 const workerLoss=s.cap.workers<prev.cap.workers
 const loss=hallLoss||workerLoss&&rawFell||siteLoss&&(rawFell||s.score<prev.score)
 for(const [id,v] of r.plans){const o=world.ids[id];if(!o||o.hp<=0){W.lostSites++;r.plans.delete(id)}else if(!o.build&&!o.plan&&!o.ghost){W.completedSites++;r.plans.delete(id)}}
 const completedProgress=s.cap.workers>prev.cap.workers||s.cap.cap>prev.cap.cap||s.cap.era>prev.cap.era||s.cap.studies>prev.cap.studies||Object.keys(s.cap.sites).some(k=>s.cap.sites[k]>prev.cap.sites[k])||W.completedSites>0
 const hasEarn=core.some(i=>earned[i]>eps)||rawIndices.some(i=>s.raw[i]>eps),totalPositive=sum(W.allPaid,core)>eps,productivePositive=sum(W.productivePaid,[0,1,2,3,4])>eps
 const stable=Number.isFinite(s.cap.target)&&s.cap.workers>=s.cap.target&&!workerLoss&&!siteLoss&&hasEarn&&totalPositive
 const progress=completedProgress&&(productivePositive||W.completedSites>0||s.cap.workers>prev.cap.workers||s.cap.studies>prev.cap.studies||s.cap.era>prev.cap.era)||stable
 const h=s.hold,H=prev.hold,knownSame=h.key!==null&&h.key!=='opaque'&&h.key===H.key&&same(h.quote,H.quote)
 let holdReason=!h.quote?'none':h.queued?'paidQueued':h.deficit.every(x=>x<=eps)?'funded':knownSame&&h.deficit.every((x,i)=>x<=H.deficit[i]+eps)?'sameGoalNotWorse':
    h.key!=='opaque'&&H.key&&H.key!=='opaque'&&h.key!==H.key&&W.acceptedGoalKeys.includes(H.key)&&h.deficit.every((x,i)=>x<=Math.max(0,attributed[i])+eps)?'newAfterPaidGoal':'unsupported'
 const support=holdReason!=='unsupported'
 const priorValid=prevWindow!==null,noWorse=priorValid&&draw<=prevWindow.draw+eps&&residualDrain<=prevWindow.residualDrain+eps
 const totalNotWorse=totalGap!==null&&((prevWindow?.totalGap!=null&&totalGap<=prevWindow.totalGap+eps)||totalGap<=eps)
 const A=productivePositive&&U!==null&&U<=eps&&noWorse&&totalNotWorse
 const B=totalPositive&&hasEarn&&core.every(i=>delta[i]>=-eps)&&totalGap!==null&&totalGap<=eps&&priorValid&&residualDrain<=prevWindow.residualDrain+eps
 const C=U!==null&&prevWindow?.U!=null&&U<prevWindow.U-eps&&rawDraw<prevWindow.rawDraw-eps&&noWorse&&totalNotWorse
 const rule=!s.eligible?'scopeOrTopology':!priorValid?'warmup':loss?'recovery':!progress?'noActualProgress':!support?'essentialHold':A?'A':B?'B':C?'C':'flowNoContinuity'
 const ready=['A','B','C'].includes(rule)
 r.token=ready?{until:s.tick+600,rule,cap:s.cap,hold:h,rawTotal:sum(s.raw,rawIndices)}:null
 const D=ixDeficit(W.allPaid,attributed,residual),freshOperating=r.latestOperating&&s.tick-r.latestOperating.tick>=0&&s.tick-r.latestOperating.tick<20
 const runway=freshOperating?protectedRunway(s.stock,h,r.latestOperating,D):null,runwayReady=rule==='A'&&!!runway?.pass
 r.runwayToken=runwayReady?{until:s.tick+600,D}:null
 const out={tick:s.tick,rule,ready,eligible:s.eligible,dueAtReview:s.due,workers:s.cap.workers,target:s.cap.target,sites:s.cap.sites,cap:s.cap.cap,era:s.cap.era,studies:s.cap.studies,score:s.score,stock:s.stock,spent:s.spent,raw:s.raw,earned,marketNet:W.marketNet,allPaid:W.allPaid,productivePaid:W.productivePaid,queue:W.queue,siteCount:W.siteCount,completedSites:W.completedSites,lostSites:W.lostSites,debitCount:W.debitCount,acceptedGoalKeys:W.acceptedGoalKeys,bankDelta:delta,residual,draw,rawDraw,residualDrain,U,totalGap,progress,stable,loss,hold:h,holdReason,latestBefore:r.latestBefore,latestAfter:r.latestAfter,latestOperating:r.latestOperating,runway,runwayReady,A,B,C}
 r.windows.push(out);r.window=window();return out
}
while(world.tick<spec.ticks&&world.win===-1){
 world.step();world.results.record(world)
 if(world.tick%600===0){
  const prev=snapshots.at(-1),current=world.players.map(sample);snapshots.push(current)
  if(observed)for(const s of current){const r=scopeRows[s.seat];evaluate(s,prev[s.seat],r.windows.at(-1)||null,r)}
  if(world.tick%1800===0)graphs.push(digest(world,'checkpoint'))
 }
}
if(graphs.at(-1).tick!==world.tick)graphs.push(digest(world,'final'))
const rows=observed?scopeRows.map((r,i)=>({seat:i,windows:r.windows,eligibleDuePulses:r.eligibleDuePulses,potentialPulses:r.potentialPulses,refusedDuePulses:r.refusedDuePulses,firstPotential:r.firstPotential,lastPotential:r.lastPotential,maxDeferralTicks:r.maxDeferralTicks,pulseRefusals:r.pulseRefusals,potentialByRule:r.potentialByRule,runwayPotentialPulses:r.runwayPotentialPulses,runwayRefusedDuePulses:r.runwayRefusedDuePulses,runwayFirstPotential:r.runwayFirstPotential,runwayLastPotential:r.runwayLastPotential,runwayMaxDeferralTicks:r.runwayMaxDeferralTicks,runwayPulseRefusals:r.runwayPulseRefusals})):null
console.log(JSON.stringify({version:1,case:spec.id,tick:world.tick,win:world.win,observed,snapshots,graphs,rows}))
