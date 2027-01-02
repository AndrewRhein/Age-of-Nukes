// QA prototype: ordinary Hardest fictional-game civilian macro feedback.
// Existing own resource receipts and actual otherwise-lawful unmet queue
// quotes are advisory. No new command authority, reserve, site/exit/path
// search, random draw, worker capacity, cost, or abstract objective policy.
import {types,price,QUEUE_LIMIT} from './roster.mjs'
import {dropFor} from './economy.mjs'
import {requirement} from './rules.mjs'
import {CIVILIAN_STUDIES} from './civilian_research.mjs'
import {MERCHANT,SCHOLAR,scholarCrew} from './economic_personality.mjs'
const WINDOW=600,PULSE=20,MIN=.3,MAX=2.8
const z=()=>[0,0,0],five=()=>[0,0,0,0,0],sum=a=>a.reduce((s,n)=>s+n,0)
const finite=n=>Number.isFinite(n)?n:0
const plus=(to,a)=>{for(let i=0;i<to.length;i++)to[i]+=finite(a[i])}
const diff=(a,b)=>a.map((v,i)=>v-(b[i]||0))
const paidKeys=['workers','study','production','sites']
const blankPaid=()=>Object.fromEntries(paidKeys.map(k=>[k,five()]))
const category=k=>k==='worker'?'worker':k==='ind'||k==='avi'?'era':CIVILIAN_STUDIES.includes(k)?'study':null
const sites=new Set(['hq','townCenter','home','flats','office','farm','field','lumber','mine','market','university','port','oil','refinery'])
const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const paidShape=a=>a&&paidKeys.every(k=>vector(a[k],5))
const snapshotShape=a=>a&&Number.isFinite(a.tick)&&vector(a.stock,5)&&vector(a.labor,3)&&vector(a.city,5)&&vector(a.production,5)&&paidShape(a.paid)&&vector(a.marketBuy,5)&&vector(a.marketSell,5)
const windowShape=a=>a&&Number.isFinite(a.from)&&Number.isFinite(a.to)&&vector(a.raw,3)&&vector(a.labor,3)&&vector(a.recurring,3)&&paidShape(a.paid)
function allowed(w,p){
 const r=w.room
 return p.bot&&!p.dead&&!p.forfeit&&!p.god&&w.win===-1&&r.mode===1&&r.conquest===true&&r.hard===true&&!r.peace&&
 !r.scenario&&!r.authored&&!r.front&&!r.city&&!r.stress&&!r.regicide&&!r.deathMatch&&
 (r.victory==null||['conquest','hq','time','prosperity'].includes(r.victory))
}
function workforce(s){
 const a=z()
 for(const u of s.workers)if((u.job==='gather'||u.job==='return')&&Number.isInteger(u.resource)&&u.resource>=0&&u.resource<3)a[u.resource]++
 return a
}
function activeStudyWorkers(s,k){
 const counts=workforce(s),d=types[k]
 return k==='tools'?sum(counts):d?.program&&Number.isInteger(d.resource)&&d.resource>=0&&d.resource<3?counts[d.resource]:0
}
function basicLegal(w,p,m,s,a,k,depth){
 const d=types[k]
 if(!a||!d||a.i!==p.id||a.hp<=0||a.build||a.ghost||a.plan||a.q.length>depth||a.q.length>=QUEUE_LIMIT||
 requirement(p,d,types)||!w.orders(a).includes(k))return false
 if(d.tech)return !p.tech[k]&&!s.own.some(o=>o.q.some(q=>q.k===k))
 return k==='worker'&&!w.limitReason(p,k)&&p.used+p.pending+(d.pop||1)<=Math.min(p.cap,m.limit)
}
function currentWorkerIntent(p,m,s){
 const crew=Math.min(m.keen?84:58,Math.floor(m.limit*(m.keen?.4:.36))),n=s.count.worker||0
 const glut=p.used>m.limit*.8&&[0,1,2].every(r=>p.stock[r]>m.want[r]*3)
 if(n>=(glut?crew*.7:crew)||m.threats.length>2&&s.workers.length>16)return null
 const hold=n<(m.economy===SCHOLAR&&m.studyGoal?scholarCrew(m):p.era?26:14)?null:m.hold
 return {depth:m.keen&&p.stock[0]>200?1:0,reserve:hold}
}
function bareGap(stock,quote){return stock.map((v,i)=>Math.max(0,(quote[i]||0)-v))}
function reserveGap(stock,quote,reserve){return stock.map((v,i)=>quote[i]?Math.max(0,quote[i]+finite(reserve?.[i])-v):0)}
function quoteFloor(quote,reserve){return five().map((_,i)=>quote[i]?quote[i]+finite(reserve?.[i]):0)}
function ticketValid(w,p,m,s,t,base){
 if(!t||t.tick!==w.tick-PULSE||!['worker','study'].includes(t.cat)||!types[t.k]||!Array.isArray(t.quote)||!t.quote.every(Number.isFinite)||!Number.isInteger(t.facility))return null
 const a=w.ids[t.facility],k=t.k,quote=price(p,k)
 if(!quote.every((v,i)=>v===t.quote[i])||quote.length!==t.quote.length)return null
 let intent
 if(t.cat==='worker')intent=currentWorkerIntent(p,m,s)
 else{
  // Only a real ordinary ranked civilian study, with its current active
  // productive beneficiaries. A current mandatory/age goal remains primary.
  if(w.tick<(m.studyAt||0)||s.workers.length<16||m.threats.length>2||
     (t.source==='spare'?!!m.studyGoal:m.studyGoal!==k||a?.q.length!==0)||m.hold===types.ind.cost||m.hold===types.avi.cost||
     activeStudyWorkers(s,k)<=0)return null
  intent={depth:t.depth,reserve:t.source==='spare'?five().map((_,i)=>finite(m.hold?.[i])+(base[i]??250)*.2):null}
 }
 if(!intent||!basicLegal(w,p,m,s,a,k,intent.depth))return null
 const gap=bareGap(p.stock,quote)
 if(!gap.some(Boolean))return null
 return {...t,quote:quote.slice(),gap,floor:quoteFloor(quote,intent.reserve)}
}
function initial(s){
 return {version:2,phase:'observe',reason:'collecting actual own receipts',labor:z(),city:five(),production:five(),paid:blankPaid(),
 paidCount:Object.fromEntries(paidKeys.map(k=>[k,0])),marketBuy:five(),marketSell:five(),pendingSites:[],completedSites:0,lostSites:0,
 workers:s.workers.length,centers:0,reviews:0,resets:0,phases:0,budgetChanges:0,budgetMoved:0,donorPulses:0,receiverPulses:0,
 shiftPlans:0,shiftSlots:0,executedShifts:0,otherTransfers:0,idleToFocused:0,bareOffers:0,reserveOffers:0,ticketUses:0,settledTickets:0,unmet:[]}
}
function sane(f){
 return f?.version===2&&vector(f.labor,3)&&vector(f.city,5)&&vector(f.production,5)&&paidShape(f.paid)&&
 vector(f.marketBuy,5)&&vector(f.marketSell,5)&&f.paidCount&&paidKeys.every(k=>Number.isFinite(f.paidCount[k]))&&
 Array.isArray(f.pendingSites)&&f.pendingSites.every(Number.isInteger)&&Array.isArray(f.unmet)&&
 (!f.open||snapshotShape(f.open))&&(!f.previous||windowShape(f.previous))&&(!f.window||windowShape(f.window))&&
 (!f.openBucket||vector(f.openBucket,3))&&(!f.lastAssigned||vector(f.lastAssigned,3))&&
 (!('lastLabor'in f)||Number.isFinite(f.lastLabor))&&['reviews','resets','phases','budgetChanges','budgetMoved','donorPulses','receiverPulses','shiftPlans','shiftSlots','executedShifts','otherTransfers','idleToFocused','bareOffers','reserveOffers','ticketUses','settledTickets','completedSites','lostSites'].every(k=>Number.isFinite(f[k]))
}
function snapshot(w,p,f){
 return {tick:w.tick,stock:p.stock.slice(),labor:f.labor.slice(),city:f.city.slice(),production:f.production.slice(),
 paid:Object.fromEntries(paidKeys.map(k=>[k,f.paid[k].slice()])),marketBuy:f.marketBuy.slice(),marketSell:f.marketSell.slice()}
}
function observation(p,f,now,base){
 const old=f.open
 // Exact same-phase [open,end) raw: current expireLoads removed opening
 // bucket, captured at following own pulse before its expiration.
 const raw=(p.delivered||z()).slice(0,3).map((v,i)=>finite(v)+f.openBucket[i]),delta=diff(now.stock,old.stock),labor=diff(now.labor,old.labor)
 const paid=Object.fromEntries(paidKeys.map(k=>[k,diff(now.paid[k],old.paid[k])]))
 const effective=raw.map((v,i)=>Math.max(0,v-delta[i]))
 const surplusDraw=raw.map((_,i)=>Math.max(0,Math.max(0,old.stock[i]-base[i])-Math.max(0,now.stock[i]-base[i])))
 const recurring=effective.map((v,i)=>Math.max(0,v-surplusDraw[i]))
 return {from:old.tick,to:now.tick,raw,delta,labor,paid,city:diff(now.city,old.city),production:diff(now.production,old.production),
 marketBuy:diff(now.marketBuy,old.marketBuy),marketSell:diff(now.marketSell,old.marketSell),effective,surplusDraw,recurring}
}
function paidLower(w,r){return paidKeys.reduce((n,k)=>n+finite(w.paid[k][r]),0)}
function currentProtection(p,m,f){
 const line=f.base.map((v,r)=>Math.max(finite(m.hold?.[r]),v*(m.economy===MERCHANT?(r===0?.42:.35):.3),m.economy===MERCHANT&&r===0?80:0))
 const quote=z(),gap=z(),floor=line.slice()
 for(const t of f.activeTickets){
  for(let r=0;r<3;r++){
   quote[r]=Math.max(quote[r],finite(t.quote[r]))
   gap[r]=Math.max(gap[r],Math.max(0,finite(t.quote[r])-p.stock[r]))
   floor[r]=Math.max(floor[r],finite(t.floor[r]))
  }
 }
 return {line,quote,gap,floor}
}
function pressures(p,m,f,counts=f.assigned){
 const protection=currentProtection(p,m,f),margin=z(),pressure=z(),donorOutput=z()
 for(let r=0;r<3;r++)if(f.valid[r]){
  const now=p.stock[r],oldLine=protection.line[r],floor=protection.floor[r]
  // Conservative donor projection: no assumed future market purchases,
  // and never add paid receipts on top of net demand (double counting).
  // Never assume historical output survives earlier actual transfers.
  // Current sampled workers cap the credited-rate projection.
  donorOutput[r]=Math.min(f.rawMin[r],f.rate[r]*counts[r])
  const projected=now+donorOutput[r]-f.donorDemand[r]
  if(now>=oldLine&&protection.gap[r]===0&&now>floor&&projected>floor)
   margin[r]=Math.min(now-floor,projected-floor)
  const forecast=now+Math.min(f.rawMean[r],f.rate[r]*counts[r])-f.demand[r]
  pressure[r]=Math.max(0,oldLine-now,oldLine-forecast,protection.gap[r])
  if(margin[r]>0)pressure[r]=0
 }
 return {margin,pressure,donorOutput,...protection}
}
function redistribute(p,m,f,info){
 const B=f.base,donor=z(),receiver=z()
 for(let r=0;r<3;r++)if(info.margin[r]>0)
  donor[r]=Math.max(0,Math.min(info.margin[r],B[r]-Math.max(B[r]*MIN,finite(m.hold?.[r])*1.25,info.floor[r])))
 else if(info.pressure[r]>0)receiver[r]=B[r]*(MAX-1)
 const available=sum(donor),capacity=sum(receiver),amount=Math.min(available,capacity)
 if(!(amount>1e-7))return {budget:B.slice(),amount:0,donor,receiver}
 const out=B.map((v,r)=>v-amount*donor[r]/available)
 let left=amount,keys=[0,1,2].filter(r=>receiver[r]>0)
 for(let pass=0;pass<3&&left>1e-8&&keys.length;pass++){
  const weight=keys.reduce((n,r)=>n+info.pressure[r],0),old=left,next=[]
  let used=0
  for(const r of keys){
   const add=Math.min(receiver[r]-(out[r]-B[r]),old*(weight?info.pressure[r]/weight:1/keys.length))
   out[r]+=add;used+=add
   if(out[r]-B[r]<receiver[r]-1e-8)next.push(r)
  }
  left-=used;keys=next;if(used<=1e-8)break
 }
 if(left>1e-7||Math.abs(sum(out)-sum(B))>1e-6||out.some((v,r)=>!Number.isFinite(v)||v<finite(m.hold?.[r])*1.25-1e-6||
    v<B[r]-1e-6&&!(info.margin[r]>0&&info.gap[r]===0&&p.stock[r]>=info.line[r])))return {budget:B.slice(),amount:0,donor,receiver}
 return {budget:out,amount,donor,receiver}
}
export function flowBegin(w,p,m,s){
 if(!allowed(w,p))return false
 if(!sane(m.flow))m.flow=initial(s)
 const f=m.flow,base=m.want.slice(0,3),counts=workforce(s)
 f.workers=s.workers.length
 f.centers=s.sites.filter(a=>a.hp>0&&!a.build&&!a.ghost&&!a.plan&&(a.k==='hq'||a.k==='townCenter')).length
 for(const id of f.pendingSites.slice()){
  const a=w.ids[id];if(a?.i===p.id&&a.hp>0&&a.build)continue
  if(a?.i===p.id&&a.hp>0&&!a.build){f.completedSites++;f.lastMilestone={id,tick:w.tick}}else f.lostSites++
  f.pendingSites.splice(f.pendingSites.indexOf(id),1)
 }
 const elapsed=f.lastLabor===undefined?0:w.tick-f.lastLabor
 if(f.lastLabor!==undefined&&elapsed!==PULSE){
  f.open=null;f.openBucket=null;f.previous=null;f.window=null;f.lastAssigned=null;f.unmet=[];f.resets++
 }else if(elapsed===PULSE&&f.lastAssigned)plus(f.labor,f.lastAssigned.map(v=>v*elapsed))
 f.lastLabor=w.tick
 const now=snapshot(w,p,f)
 if(!f.open){f.open=now;f.openBucket=null}
 else if(w.tick-f.open.tick<WINDOW&&!f.openBucket){
  const i=f.open.tick%WINDOW*3
  f.openBucket=p.loads?Array.from(p.loads.slice(i,i+3),finite):z()
 }else if(w.tick-f.open.tick>=WINDOW){
  if(w.tick-f.open.tick===WINDOW&&f.openBucket?.length===3){f.previous=f.window||null;f.window=observation(p,f,now,base);f.reviews++}
  else{f.previous=null;f.window=null}
  f.open=now;f.openBucket=null
 }
 const a=f.previous,b=f.window
 const support=[0,1,2].map(r=>counts[r]>0&&s.sites.some(o=>o.hp>0&&!o.build&&!o.ghost&&!o.plan&&dropFor({i:p.id,carry:r},o)))
 const valid=support.map((ok,r)=>!!(ok&&a&&b&&a.to===b.from&&a.raw[r]>0&&b.raw[r]>0&&a.labor[r]>0&&b.labor[r]>0))
 const demand=z(),donorDemand=z(),rawMean=z(),rawMin=z(),rate=z()
 for(let r=0;r<3;r++)if(valid[r]){
  const da=Math.max(a.recurring[r],paidLower(a,r)),db=Math.max(b.recurring[r],paidLower(b,r))
  demand[r]=(da+db)/2;donorDemand[r]=Math.max(da,db)
  rawMean[r]=(a.raw[r]+b.raw[r])/2;rawMin[r]=Math.min(a.raw[r],b.raw[r])
  // Historical credited cargo per sampled assigned worker-window, NOT
  // exact continuously productive labor or current per-worker reachability.
  rate[r]=(a.raw[r]+b.raw[r])*WINDOW/(a.labor[r]+b.labor[r])
  if(!Number.isFinite(rate[r])||rate[r]<=0)valid[r]=false
 }
 f.activeTickets=f.unmet.map(t=>ticketValid(w,p,m,s,t,base)).filter(Boolean)
 f.ticketUses+=f.activeTickets.length
 f.base=base;f.valid=valid;f.demand=demand;f.donorDemand=donorDemand;f.rawMean=rawMean;f.rawMin=rawMin;f.rate=rate;f.assigned=counts
 const info=pressures(p,m,f),plan=redistribute(p,m,f,info)
 f.margin=info.margin;f.pressure=info.pressure;f.donorOutput=info.donorOutput;f.floor=info.floor;f.line=info.line;f.gap=info.gap;f.budget=plan.budget
 f.donor=plan.donor;f.receiver=plan.receiver
 if(plan.donor.some(v=>v>0))f.donorPulses++
 if(plan.receiver.some(v=>v>0))f.receiverPulses++
 if(plan.amount>1e-7){f.budgetChanges++;f.budgetMoved+=plan.amount}
 const phase=!a||!b?'observe':!f.centers?'recovery':m.hold?'committed':plan.amount>1e-7?'rebalance':info.pressure.some(v=>v>0)?'scarce':'sustain'
 if(f.phase!==phase)f.phases++
 f.phase=phase;f.reason=phase==='rebalance'?'measured donor excess and current resource shortfall':phase==='scarce'?'no proven resource donor; preserve original priorities':phase==='committed'?'ordinary goal remains authoritative':phase
 f.need=null;f.legacyNeed=null;f.shift=null
 m.want=plan.budget
 s.flow={beforeCity:p.stock.slice(),tick:w.tick,unmet:{},seen:new Set(),shift:null,liveDonor:null}
 return true
}
export function flowNeed(p,m,s,base,legacy,hands,counts){
 const f=m.flow
 if(!s.flow||!f?.valid||!f.valid.some(Boolean)||!(hands>0))return legacy
 const info=pressures(p,m,f,counts),total=sum(legacy)
 if(!(total>0))return legacy
 const target=legacy.map(v=>v*hands/total),minimum=base.map(v=>v*MIN*hands/total),maximum=base.map(v=>v*MAX*hands/total)
 const give=z(),take=z()
 for(let r=0;r<3;r++)if(f.valid[r]&&f.rate[r]>0&&counts[r]>0){
  // A budget donation is not a debit, but don't reuse the same finite
  // headroom to promise both budget and labor focus during this pulse.
  const residual=Math.max(0,info.margin[r]-Math.max(0,f.base[r]-f.budget[r]))
  if(residual>0)give[r]=Math.max(0,Math.min(Math.floor(residual/f.rate[r]),Math.floor(target[r]-minimum[r]),counts[r]-1))
  else if(info.pressure[r]>0)take[r]=Math.max(0,Math.min(Math.ceil(info.pressure[r]/f.rate[r]),Math.floor(maximum[r]-target[r])))
 }
 let moved=0
 const transfers=[]
 const donors=[0,1,2].filter(r=>give[r]>0).sort((a,b)=>give[b]-give[a]||a-b)
 const receivers=[0,1,2].filter(r=>take[r]>0).sort((a,b)=>take[b]-take[a]||a-b)
 for(const to of receivers)for(const from of donors){
  const n=Math.min(give[from],take[to]);if(n<=0)continue
  give[from]-=n;take[to]-=n;target[from]-=n;target[to]+=n;moved+=n
  transfers.push({from,to,n})
 }
 if(!moved)return legacy
 const need=target.map(v=>v*total/hands)
 // Unknown resource retains exactly its original normalized share.
 for(let r=0;r<3;r++)if(!f.valid[r])need[r]=legacy[r]
 if(Math.abs(sum(need)-total)>1e-6||need.some((v,r)=>!Number.isFinite(v)||v<base[r]*MIN-1e-6||v>base[r]*MAX+1e-6))return legacy
 f.need=need.slice();f.legacyNeed=legacy.slice();f.shift=transfers.map(x=>({...x}));f.shiftPlans++;f.shiftSlots+=moved
 s.flow.shift=transfers.map(x=>({...x}))
 return need
}
export function flowUnmet(w,p,m,s,a,k,reserve,depth,source){
 if(!s.flow)return
 const cat=category(k)
 if(!cat||!basicLegal(w,p,m,s,a,k,depth))return
 if(cat==='study'&&activeStudyWorkers(s,k)<=0)return
 const quote=price(p,k),bare=bareGap(p.stock,quote),gap=reserveGap(p.stock,quote,reserve)
 const key=cat+':'+k+':'+quote.join(',')
 if(s.flow.seen.has(key))return
 s.flow.seen.add(key)
 if(!bare.some(Boolean)){if(gap.some(Boolean))m.flow.reserveOffers++;return}
 m.flow.bareOffers++
 // One actual ranked worker/study identity per seat/pulse; never
 // accumulate attempts as guaranteed liabilities or create a new hold.
 if(cat==='era'||s.flow.unmet[cat])return
 s.flow.unmet[cat]={tick:w.tick,cat,k,facility:a.id,depth,source,quote:quote.slice()}
}
export function flowQueueReceipt(w,p,m,s,a,k,q){
 if(!s.flow||!q||!Array.isArray(q.paid)||!Number.isFinite(q.serial))return
 const f=m.flow,c=k==='worker'?'workers':types[k].tech?'study':'production'
 plus(f.paid[c],q.paid);f.paidCount[c]++
 if(f.activeTickets.some(t=>t.k===k&&t.facility===a.id&&q.paid.length===t.quote.length&&q.paid.every((v,i)=>v===t.quote[i])))f.settledTickets++
}
export function flowSiteReceipt(w,p,m,k,before,stock){
 const f=m.flow
 if(!f||!allowed(w,p)||!sites.has(k))return
 const site=w.owned.slice(before).find(o=>o.i===p.id&&o.k===k&&o.hp>0&&o.build)
 if(!site)return
 const quote=price(p,k),actual=diff(stock,p.stock)
 if(!quote.every((v,i)=>Math.abs(v-(actual[i]||0))<1e-7))return
 plus(f.paid.sites,quote);f.paidCount.sites++;f.pendingSites.push(site.id)
}
export function flowMarketReceipt(m,s,what,before,after){
 if(!s.flow)return
 const q=/^(buy|sell)([0-3])$/.exec(what);if(!q)return
 const kind=q[1],r=Number(q[2]),amount=kind==='buy'?after[r]-before[r]:before[r]-after[r],cash=kind==='buy'?before[4]-after[4]:after[4]-before[4]
 if(!(amount>0&&cash>0))return
 const a=kind==='buy'?m.flow.marketBuy:m.flow.marketSell
 a[r]+=amount;a[4]+=cash
}
export function flowIdleReceipt(m,s,r){
 if(s.flow?.shift?.some(x=>x.to===r))m.flow.idleToFocused++
}
export function flowTransferAllowed(p,m,s,from,to,counts){
 const f=m.flow
 if(!s.flow?.shift?.some(x=>x.from===from&&x.to===to&&x.n>0)||!f.valid[from]||!f.valid[to]||counts[from]<=1)return false
 // Idle assignment and earlier normal transfers can change real workers.
 // Recompute live donor feasibility after the budget donation, not just
 // the original target arithmetic. No extra work/route/exit query.
 const now=pressures(p,m,f,counts),residual=now.margin.map((v,r)=>Math.max(0,v-Math.max(0,f.base[r]-f.budget[r])))
 if(!s.flow.liveDonor)s.flow.liveDonor={initial:residual.slice(),used:z()}
 const d=s.flow.liveDonor,remaining=Math.min(residual[from],d.initial[from]-d.used[from]*f.rate[from])
 return now.pressure[to]>0&&remaining+1e-8>=f.rate[from]
}
export function flowTransfer(m,s,from,to,adjusted){
 if(!s.flow)return
 const planned=adjusted&&s.flow.shift?.find(x=>x.from===from&&x.to===to&&x.n>0)
 if(planned){planned.n--;s.flow.liveDonor.used[from]++;m.flow.executedShifts++}else m.flow.otherTransfers++
}
export function flowEndCity(w,p,m,s){
 if(!s.flow)return
 const f=m.flow,counts=workforce(s)
 plus(f.city,diff(s.flow.beforeCity,p.stock))
 s.flow.beforeProduction=p.stock.slice()
 f.lastLabor=w.tick;f.lastAssigned=counts;f.assigned=counts
}
export function flowEndProduction(w,p,m,s){
 if(!s.flow)return
 const f=m.flow
 plus(f.production,diff(s.flow.beforeProduction,p.stock))
 f.unmet=Object.values(s.flow.unmet)
}
