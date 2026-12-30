import {report as prosperityReport} from './prosperity.mjs'
// Local match statistics. No commands, changes to the roster or network orders.
// The bridge attaches a fresh recorder to each World, including a rewind.
import {squadPopulation} from './squad_production.mjs'
import {types} from './roster.mjs'
import {municipalRoom} from './municipal.mjs'
import {T} from './sim.mjs'
import {unavailable} from './rules.mjs'
import {scores} from './investment.mjs'
import {stranded} from './transport.mjs'
import {LOT} from './market.mjs'
export {scores}

export const cityBuilding=d=>d.b&&!d.surface&&!['field','wall','reinforced','gate','pipe'].includes(d.k)
const military=d=>!d.b&&!d.transient&&d.category!=='Civil'
const technologies=Object.values(types).filter(d=>d.tech)
function research(w,p){
 let known=0,possible=0
 for(const d of technologies){
  if(unavailable(p,d)||(d.municipal||d.freightResearch)&&!municipalRoom(w.room))continue
  possible++
  if(p.tech[d.k])known++
 }
 return {known,possible}
}
// Commodity totals are match-wide, not attributed to individual players.
// Only the final report exposes these existing market-wide counters.
export function marketSummary(w){
 const {bought,sold}=w.market||{}
 const valid=a=>Array.isArray(a)&&a.length===4&&a.every(n=>Number.isSafeInteger(n)&&n>=0)
 return valid(bought)&&valid(sold)?{lot:LOT,bought:bought.slice(),sold:sold.slice()}:undefined
}
export class Results{
 constructor(w){
  this.interval=10*T
  this.history=[]
  this.rows=w.players.map(p=>({
   income:[0,0,0,0,0],lost:0,peak:p.used,granted:research(w,p).known,
   // A restored legacy recorder (or one started mid-match) cannot know
   // its previous freight credits. Absence means unavailable, not zero.
   ...(w.tick===0?{freightDelivered:{truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0},marketExchange:{bought:[0,0,0,0],sold:[0,0,0,0],moneySpent:0,moneyReceived:0}}:{}),
   industrial:p.era>=1?0:-1,modern:p.era>=2?0:-1
  }))
  this.record(w)
 }
 earn(i,resource,amount){this.rows[i].income[resource]+=amount}
 freightReturn(i,k,amount){
  // Exactly one event per positive loaded return, at the existing home
  // credit. Empty recalls and legacy recorders do not become deliveries.
  const totals=this.rows[i].freightDelivered
  if(!totals||!(amount>0))return
  if(k==='trade'){totals.truckTrips++;totals.truckSteel+=amount}
  else if(k==='cargo'){totals.shipTrips++;totals.shipSteel+=amount}
 }
 marketReceipt(i,r,sell,lots,amount){
  // Per-commander accounting, never a new resource/score input. A legacy
  // partial-history recorder cannot know the earlier market transactions.
  const totals=this.rows[i].marketExchange
  if(!totals||!lots)return
  if(sell){totals.sold[r]+=lots;totals.moneyReceived+=amount}
  else{totals.bought[r]+=lots;totals.moneySpent+=amount}
 }
 deadline(i,investment,timeValue){
  // Preserve the unrounded values used to decide the match.
  Object.assign(this.rows[i],{investment,timeValue})
 }
 loss(u){
  // Elimination clears all assets in one go. Those are not casualties.
  if(u.i>=0&&military(types[u.k])&&this.rows[u.i].end===undefined)this.rows[u.i].lost++
 }
 close(w,p){
  // Called immediately before the defeat sweep or for survivors at full time.
  // Recount here because the regular population counters still describe the
  // preceding tick when a producer is destroyed.
  const row=this.rows[p.id]
  const soldiers=[]
  let land=0,air=0,navy=0,workers=0,pop=0,buildings=0
  let freight=0,assignedFreight=0,residential=0,exchange=0
  for(const u of w.owned){
   if(u.i!==p.id||u.build)continue
   const d=types[u.k]
   if(u.hp<=0||stranded(w,u)){this.loss(u);continue}
   if(d.transient)continue
   if(d.b){
    if(cityBuilding(d))buildings++
    if(u.k==='townCenter'&&!u.plan&&u.district?.left===0){
     if(u.district.kind==='districtHousing')residential++
     if(u.district.kind==='districtExchange')exchange++
    }
    continue
   }
   if(d.squad)soldiers.push(u)
   else pop+=d.pop||1
   if(u.k==='worker')workers++
   if(u.k==='trade'||u.k==='cargo'){
    freight++
    if(u.job==='trade'&&u.trade)assignedFreight++
   }
   if(military(d)){
    if(d.air)air++
    else if(d.sea)navy++
    else land++
   }
  }
  const {known,possible}=research(w,p)
  const [economy,army]=scores(w,p.id)
  pop+=squadPopulation(soldiers)
  // A tiny immutable snapshot of actual exit-time balances and services,
  // not an additional per-tick history. God mode has a synthetic stockpile;
  // omit it rather than pretending that those resources were earned.
  const stock=!p.god&&Array.isArray(p.stock)&&p.stock.length===5&&p.stock.every(Number.isFinite)?p.stock.slice():null
  const spent=Number.isFinite(p.record?.spent)?p.record.spent:null
  const civilian={stock,god:!!p.god,spent,freight,assignedFreight,civicCredits:p.civic?.credits??0,residential,exchange}
  Object.assign(row,{end:w.tick,land,air,navy,workers,pop,buildings,economy,army,civilian,
   total:economy+army,peak:Math.max(row.peak,pop),era:p.era,known,possible,
   researched:known-row.granted,reason:p.forfeit||(p.dead?'lost the last unit producer':'')})
 }
 record(w){
  // Read resolved sites after damage. A rebuild starts its own clock.
  if(w.wonder)for(const site of w.wonder.sites){
   const row=this.rows[site.i]
   const elapsed=w.tick-(site.ready-w.wonder.duration)
   row.wonderTicks=Math.max(row.wonderTicks||0,elapsed)
  }
  for(const p of w.players){
   const row=this.rows[p.id]
   // Team progress can outlive an individual commander. Keep the longest
   // hold, never a sum of separate captures or time spent contested.
   if(w.hill&&w.hill.side===w.alliance[p.id])row.hillBest=Math.max(row.hillBest||0,w.hill.held)
   if(p.era>=1&&row.industrial<0)row.industrial=w.tick
   if(p.era>=2&&row.modern<0)row.modern=w.tick
   if(!p.dead){
    row.peak=Math.max(row.peak,p.used)
    if(w.win!==-1)this.close(w,p)
   }
  }
  if(w.tick%this.interval&&w.win===-1)return
  const race=w.prosperity?prosperityReport(w):null
  if(race&&w.win!==-1)for(const p of w.players){
   const side=race.sides.find(s=>s.key===w.alliance[p.id])
   Object.assign(this.rows[p.id],{prosperityEarned:race.earned[p.id],prosperitySide:side.earned,prosperityGoal:side.goal,prosperityPercent:side.percent})
  }
  // Preserve both endpoints. Double the interval in very long matches.
  if(this.history.length>=360){
   this.history=this.history.filter((_,i)=>i%2===0)
   this.interval*=2
  }
  // Keep the population columns stable. Only the optional final column
  // holds public objective data, so it follows the same sampling and thinning.
  const sample=[w.tick,...w.players.map(p=>p.used)]
  if(w.hill){
   const {side,held,contested}=w.hill
   sample.push({side,held,contested})
  }else if(race){sample.push({leader:race.leader,percent:race.leaderPercent})
  }else if(w.wonder){
   const [first,next]=w.wonder.sites
   sample.push(first?{leader:first.i,ready:first.ready,end:first.end,tied:next?.end===first.end}:{leader:-1})
  }
  this.history.push(sample)
 }
}
