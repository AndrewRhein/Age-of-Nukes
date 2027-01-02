// Standalone actual-game diagnostic. Observe every 100 ticks; audit=0 replays
// with the same payment log but without any sampling. No game policy changes.
import {World,maps,price} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
import {access,dropFor,sourceFor,fieldOwner} from '../engine/economy.mjs'
import {capacity} from '../engine/gathering.mjs'
import {createHash} from 'node:crypto'
const [map=0,seats=2,seed=41,size=0,ticks=3600,audit=1]=process.argv.slice(2).map(Number)
const w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,hard:true,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1})
const rows=w.players.map(()=>({samples:0,foodLow:0,foodDemand:0,existingField:0,naturalQuota:0,inaccessiblePotential:0,remainingPotential:0,funded:0,pending:0,events:[]}))
const pay=w.pay;let paid=[]
w.pay=function(p,k){const out=pay.call(this,p,k);if(out&&['field','farm','home','worker'].includes(k))paid.push([w.tick,p.id,k]);return out}
for(let t=0;t<ticks&&w.win===-1;t++){
 w.step()
 if(!audit||w.tick%100)continue
 for(const p of w.players){
 const m=p.mind;if(!m?.sources||!m.jobs||p.dead)continue
 const row=rows[p.id],own=w.owned.filter(o=>o.i===p.id&&o.hp>0),workers=own.filter(o=>o.k==='worker'),sites=own.filter(o=>o.b)
 row.samples++
 if(p.stock[0]<50)row.foodLow++
 if(p.stock[0]>=m.want[0]*.6)continue
 const count=workers.filter(u=>['gather','return'].includes(u.job)&&u.resource===0).length
 if(m.jobs[0]-count<1.2)continue
 row.foodDemand++
 const fields=sites.filter(x=>x.k==='field'),usable=fields.filter(x=>!x.build&&sourceFor({i:p.id,resource:0},x)&&!fieldOwner(w,x))
 if(usable.length){row.existingField++;continue}
 const near=m.sources[0].filter(x=>x.haul<14),actual=near.length*2,quota=Math.min(46,Math.ceil(m.jobs[0]-actual+1))
 if(!near.length||fields.length<quota)continue
 row.naturalQuota++
 const avail=near.reduce((n,{a})=>n+(sourceFor({i:p.id,resource:0},a,0)&&workers.some(u=>access(w,u,a))?Math.min(2,Math.floor(a.stock/capacity(p))):0),0)
 const accessOnly=near.reduce((n,{a})=>n+(sourceFor({i:p.id,resource:0},a,0)&&workers.some(u=>access(w,u,a))?2:0),0)
 if(fields.length<Math.min(46,Math.ceil(m.jobs[0]-accessOnly+1)))row.inaccessiblePotential++
 if(fields.length>=Math.min(46,Math.ceil(m.jobs[0]-avail+1)))continue
 row.remainingPotential++
 if(fields.some(x=>x.build)){row.pending++;continue}
 if(!price(p,'field').every((v,i)=>p.stock[i]-v>=(m.hold?.[i]||0)+(i===1?40:0)))continue
 row.funded++
 row.events.push([w.tick,Math.floor(p.stock[0]),Math.floor(p.stock[1]),count,Math.round(m.jobs[0]),fields.length,actual,avail])
 }
}
delete w.pay
console.log(JSON.stringify({map:maps[map],seats,seed,ticks:w.tick,rows,paid,digest:createHash('sha256').update(encode(w)).digest('hex')}))
