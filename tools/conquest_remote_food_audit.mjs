// Standalone observations of completed remote civilian settlements.
// No game AI policy or resource modifications.
import {World,maps,price} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
import {access,dropFor,sourceFor,fieldOwner} from '../engine/economy.mjs'
import {createHash} from 'node:crypto'
const [map=15,seats=8,seed=731,size=5,ticks=3600,audit=1]=process.argv.slice(2).map(Number)
const w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,hard:true,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1})
const rows=w.players.map(()=>({samples:0,townSamples:0,farTown:0,farTownNoField:0,farTownWorkers:0,foodDeficit:0,stockFunded:0,freeFieldElsewhere:0,events:[]}))
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
for(let t=0;t<ticks&&w.win===-1;t++){
 w.step()
 if(!audit||w.tick%100)continue
 for(const p of w.players){
 const m=p.mind;if(!m?.jobs||!m.towns||p.dead)continue
 const row=rows[p.id],own=w.owned.filter(o=>o.i===p.id&&o.hp>0),workers=own.filter(o=>o.k==='worker'),sites=own.filter(o=>o.b)
 row.samples++
 for(const town of m.towns.slice(1).filter(t=>t.open)){
  const hall=w.ids[town.id]
  if(!hall||hall.build)continue
  row.townSamples++
  if(gap(town,m.towns[0])<=60)continue
  row.farTown++
  if(sites.some(o=>o.k==='field'&&gap(o,town)<16))continue
  row.farTownNoField++
  const crew=workers.filter(u=>gap(u,town)<18)
  if(crew.length<3)continue
  row.farTownWorkers++
  if(p.stock[0]>=m.want[0]*.6||m.jobs[0]-workers.filter(u=>['gather','return'].includes(u.job)&&u.resource===0).length<1.2)continue
  row.foodDeficit++
  if(!price(p,'field').every((v,i)=>p.stock[i]-v>=(m.hold?.[i]||0)+(i===1?40:0)))continue
  row.stockFunded++
  if(sites.some(x=>x.k==='field'&&!x.build&&sourceFor({i:p.id,resource:0},x)&&!fieldOwner(w,x)&&crew.some(u=>access(w,u,x)))){row.freeFieldElsewhere++;continue}
  row.events.push([w.tick,Math.round(gap(town,m.towns[0])),crew.length,Math.round(m.jobs[0]),Math.floor(p.stock[0]),Math.floor(p.stock[1])])
 }
 }
}
console.log(JSON.stringify({map:maps[map],seats,seed,ticks:w.tick,rows,digest:createHash('sha256').update(encode(w)).digest('hex')}))
