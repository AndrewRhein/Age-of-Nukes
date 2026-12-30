// A modest, persistent savings goal for civilian productivity research in
// ordinary local matches. Uses the established paid research queue; no
// special resources, worker assignment, visibility or unit behavior.
import {FREIGHT_STUDIES,freightStudyKind} from './freight_research.mjs'
import {MUNICIPAL,municipalSite,municipalRoom} from './municipal.mjs'
import {types,price} from './roster.mjs'
import {income,requirement} from './rules.mjs'
import {SCHOLAR,scholarCrew,SCHOLAR_FOOD} from './economic_personality.mjs'
export const CIVILIAN_STUDIES=Object.freeze(['agricultureII','agricultureIII','forestryII','forestryIII','miningII','miningIII','tools',...MUNICIPAL,...FREIGHT_STUDIES])
export const STALL_TICKS=600,MAX_HOLD_TICKS=1200,BACKOFF_TICKS=300,BUDGET_BREAK_TICKS=100
export function localCivilianResearch(w,p){
 const r=w.room
 return !!p.bot&&!!r&&!r.code&&!r.city&&!r.front&&!r.stress&&!r.deathMatch&&!r.conquest&&!r.regicide&&
  (r.mode==null||r.mode===0)&&['conquest','hq','time','prosperity'].includes(r.victory??'conquest')
}
// A small opt-in local town can finish its planned workforce below the
// normal 30-worker savings threshold. Match the ordinary worker target,
// not a new cap: the existing queued recruitment, affordability, legal
// research sites and essential-project priority remain authoritative.
export function civilianResearchCrew(w,p,m){
 if(m.economy===SCHOLAR)return scholarCrew(m)
 const r=w.room
 if(!localCivilianResearch(w,p)||r.localPlaytestRulesVersion!==1||r.civilianPlanner!==1||r.mode!==0||r.watch||r.scenario||
  !Number.isFinite(m.limit)||m.limit<=0)return 30
 const target=Math.min(m.keen?84:58,Math.floor(m.limit*(m.keen?.4:.36)))
 return Math.min(30,Math.max(16,target))
}
const laborers=s=>{
 const count=[0,0,0]
 for(const u of s.workers)if((u.job==='gather'||u.job==='return')&&Number.isInteger(u.resource)&&u.resource>=0&&u.resource<3)count[u.resource]++
 return count
}
const deficit=(p,cost)=>cost.reduce((n,v,r)=>n+Math.max(0,v-p.stock[r]),0)
function candidates(w,p,m,s,existing){
 const crew=laborers(s),working=crew.reduce((a,b)=>a+b,0),ready=new Set()
 const builders=s.workers.filter(u=>u.job==='build'&&municipalSite(w.ids[u.target]?.k)&&w.ids[u.target].build).length
 const freight=(s.own||w.owned.filter(u=>u.i===p.id)).filter(u=>u.hp>0&&u.job==='trade'&&u.trade?.phase!=='recall'&&u.trade?.value>=10&&!(u.retryAt>w.tick))
 const repairers=s.workers.filter(u=>u.job==='build'&&municipalSite(w.ids[u.target]?.k)&&!w.ids[u.target].build&&w.ids[u.target].hp<w.ids[u.target].max).length
 for(const a of s.sites)if(['farm','lumber','mine','university','market','port'].includes(a.k)&&a.hp>0&&!a.ghost&&!a.build&&!a.plan&&!a.q.length)
  for(const key of w.orders(a))if(CIVILIAN_STUDIES.includes(key))ready.add(key)
 const hasMarket=!!s.done.market,hasIncome=income(p)>0
 const list=[]
 for(const key of CIVILIAN_STUDIES){
  const d=types[key]
  if(p.tech[key]||s.count[key]||requirement(p,d,types)||!ready.has(key)||w.tick<(m.studyBackoff?.[key]||0))continue
  const logistics=key==='tools',municipal=d.municipal,freightStudy=d.freightResearch,affected=freightStudy?freight.filter(u=>u.k===freightStudyKind(key)).length:municipal?(key==='buildingCare'?repairers:builders):logistics?working:crew[d.resource]
  // The active reserve has a little hysteresis: a few workers returning or
  // finishing a shift needn't discard a sensible existing purchase plan.
  const minimum=freightStudy?key==='roadFreight'?3:2:municipal?key==='buildingCare'?3:4:m.economy===SCHOLAR?(logistics?15:d.resource===0?7:5):(logistics?20:d.resource===0?9:7)
  if(affected<(key===existing?Math.ceil(minimum*.75):minimum))continue
  const cost=price(p,key)
  // Municipal investments are discretionary: only reserve them when the
  // city already has their entire price plus breathing room for essentials.
  if((municipal||freightStudy)&&(!municipalRoom(w.room)||s.workers.length<30||p.cap-p.used-p.pending<6||cost.some((v,r)=>p.stock[r]<v+[96,80,60,0,60][r])))continue
  // Don't reserve for a missing good the town has no current way to earn.
  if(cost.some((v,r)=>v>p.stock[r]&&(r<3?!crew[r]&&!hasMarket:r===4?!hasIncome&&!hasMarket:false)))continue
  // Relative physical throughput benefit per total supplies, not a claim
  // of exact wall-clock income: travel and distribution are separate.
  const benefit=affected*(freightStudy?15:municipal?key==='buildingCare'?25:15:logistics?42:key.endsWith('III')?24:25)
  const total=Math.max(1,cost.reduce((a,b)=>a+b,0))
  const reserve=m.economy===SCHOLAR?cost.map((v,r)=>r===0?v+SCHOLAR_FOOD:v):cost
  list.push({key,cost,reserve,benefit,total,missing:deficit(p,reserve)})
 }
 list.sort((a,b)=>Number(b.missing===0)-Number(a.missing===0)||b.benefit*a.total-a.benefit*b.total||a.missing-b.missing||CIVILIAN_STUDIES.indexOf(a.key)-CIVILIAN_STUDIES.indexOf(b.key))
 return list
}
export function civilianResearchGoal(w,p,m,s){
 if(!localCivilianResearch(w,p))return null
 if(!p.era||s.workers.length<civilianResearchCrew(w,p,m)||m.threats.length>2||w.tick<Math.max(m.studyAt||0,m.studyBudgetAt||0)){
  delete m.studyPlan;return null
 }
 const list=candidates(w,p,m,s,m.studyPlan?.key)
 let plan=m.studyPlan,choice=plan&&list.find(c=>c.key===plan.key)
 if(choice){
  // If an essential larger project preempted the reserve, paused time is
  // not counted as time spent trying to save. Re-evaluate current funds.
  if(w.tick-plan.last>40){plan.started=w.tick;plan.progress=w.tick;plan.missing=choice.missing}
  if(choice.missing<plan.missing-.5)plan.progress=w.tick
  plan.missing=choice.missing
  if(w.tick-plan.started>=MAX_HOLD_TICKS||w.tick-plan.progress>=STALL_TICKS){
   (m.studyBackoff??={})[plan.key]=w.tick+BACKOFF_TICKS
   delete m.studyPlan
   // A brief unreserved window protects the rest of the town even when
   // several different studies are waiting for the same scarce good.
   m.studyBudgetAt=w.tick+BUDGET_BREAK_TICKS
   return null
  }
 }
 if(!choice){
  delete m.studyPlan
  choice=list.find(c=>w.tick>=(m.studyBackoff?.[c.key]||0))
  if(!choice)return null
  plan=m.studyPlan={key:choice.key,started:w.tick,progress:w.tick,missing:choice.missing,last:w.tick}
 }
 plan.last=w.tick
 m.studyGoal=choice.key
 return choice.reserve
}
