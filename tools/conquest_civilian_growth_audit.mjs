// Standalone actual-game diagnostic. Observe every 100 ticks; audit=0 replays
// with the same payment log but without any sampling. No game policy changes.
import {World,maps,price} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
import {depotDemand} from '../engine/civilian_depots.mjs'
import {access,dropFor,sourceFor} from '../engine/economy.mjs'
import {buildDistance} from '../engine/construction.mjs'
import {types} from '../engine/roster.mjs'
import {createHash} from 'node:crypto'
const [map=15,seats=8,seed=731,size=5,ticks=3600,audit=1]=process.argv.slice(2).map(Number)
const w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,hard:true,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1})
const rows=w.players.map(()=>({samples:0,timberLow:0,timberReserve:0,actualLongHaul:0,existingPending:0,capGate:0,closeGate:0,closeAndFunded:0,capAndFunded:0,ungated:0,capFull:0,capFullUnderLimit:0,paidHousing:0,paidUnreachable:0,paidUnstaffed:0,paidUnstaffedFunded:0,events:[]}))
const affordable=(p,k,hold)=>price(p,k).every((v,i)=>!v||p.stock[i]-v>=(hold?.[i]||0))
const pay=w.pay;let paid=[]
w.pay=function(p,k){const out=pay.call(this,p,k);if(out&&['lumber','home','flats','townCenter'].includes(k))paid.push([w.tick,p.id,k]);return out}
for(let t=0;t<ticks&&w.win===-1;t++){
 w.step()
 if(!audit||w.tick%100)continue
 for(const p of w.players){
  const m=p.mind;if(!m?.sources||p.dead)continue
  const row=rows[p.id],own=w.owned.filter(o=>o.i===p.id&&o.hp>0),workers=own.filter(o=>o.k==='worker'),sites=own.filter(o=>o.b)
  const s={workers,sites},crew=workers.filter(u=>['gather','return'].includes(u.job)&&u.resource===1),lumber=sites.filter(o=>o.k==='lumber'),pending=lumber.some(x=>x.build)
  row.samples++
  if(p.stock[1]<50)row.timberLow++
  // Only examine existing workers, reachable real timber sources and deposits.
  if(p.stock[1]<m.want[1]*.6&&crew.length>=3){
   const reserve=[0,35,0,0,0].map((v,i)=>Math.max(v,m.hold?.[i]||0)),funded=affordable(p,'lumber',reserve)
   if(funded)row.timberReserve++
   const demand=depotDemand(w,p,s,1,a=>!m.rivalLand?.(a)&&!m.threats.some(t=>types[t.k].only!=='air'&&Math.hypot(t.x-a.x,t.y-a.y)<12))
   if(demand.anchors.length){row.actualLongHaul++
    const cap=lumber.length>=1+Math.floor(crew.length/7),close=m.sources[1].filter(o=>o.haul<6).length>=crew.length*1.5
    if(pending)row.existingPending++
    else if(cap){row.capGate++;if(funded)row.capAndFunded++}
    else if(close){row.closeGate++;if(funded)row.closeAndFunded++}
    else row.ungated++
    if(funded&&!pending&&(cap||close))row.events.push([w.tick,'timber',Math.floor(p.stock[1]),crew.length,lumber.length,cap?'cap':'close',Math.round(demand.anchors[0].score)])
   }
  }
  if(p.used+p.pending>=p.cap){row.capFull++
   if(p.cap<m.limit){row.capFullUnderLimit++
    const homes=sites.filter(o=>o.build&&['home','flats'].includes(o.k))
    if(homes.length){row.paidHousing++
     if(!homes.some(h=>workers.some(u=>access(w,u,h,buildDistance))))row.paidUnreachable++
     if(!homes.some(h=>workers.some(u=>u.job==='build'&&u.target===h.id))){row.paidUnstaffed++
      if(affordable(p,'home',m.hold)){row.paidUnstaffedFunded++;row.events.push([w.tick,'housing',Math.floor(p.stock[1]),homes.length])}
     }
    }
   }
  }
 }
}
delete w.pay
console.log(JSON.stringify({map:maps[map],seats,seed,ticks:w.tick,rows,paid,digest:createHash('sha256').update(encode(w)).digest('hex')}))
