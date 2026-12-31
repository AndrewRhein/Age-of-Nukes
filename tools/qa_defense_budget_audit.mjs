// Read-only game-only static vs mobile class economics audit.
// Uses generic World command entry, order price vectors, aggregate game HP,
// class counts and population; no changes to product, model or class behavior.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {quote,view} from '../engine/market.mjs'
const budget=2000,sum=a=>a.reduce((s,v)=>s+v,0),pct=v=>Math.round(v*1000)/10
function arena(civ){
 const w=new World({players:[{civ,bot:false},{civ,bot:false}],seed:347,map:0,era:2,reveal:2},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 for(const p of w.players){p.hq.x=20+p.id*140;p.hq.y=20}
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.carcasses=[];w.layoutChanged();w.recount()
 return w
}
function cohort(w,seat,k,target,staticClass=false,flip=false){
 const d=types[k],cost=Array.from({length:5},(_,i)=>price(w.players[seat],k)[i]||0),market=view(w.market,w.players[seat]),lot=market.lot,buy=Array.from({length:4},(_,i)=>quote(w.market,i).buy)
 const value=sum(cost.map((v,i)=>i<4?v*buy[i]/lot:v)),count=Math.max(1,Math.round(target/value)),units=[],ids=[]
 assert(value>0&&count<50)
 const side=flip?-1:1
 for(let o=0;o<count;o++){
  const n=d.squad||1,sq=n>1?w.newSquad():0,cols=Math.ceil(Math.sqrt(n))
  // Fixed generic game fixture coordinates, not real-world placement or tactics.
  const x=99+(o%(staticClass?4:6)-(Math.min(count,staticClass?4:6)-1)/2)*(staticClass?d.size+3:3.4)
  const y=staticClass?100+(Math.floor(o/4)-(Math.ceil(count/4)-1)/2)*side*(d.size+3):100+side*(16+Math.floor(o/6)*4)
  for(let j=0;j<n;j++){
   const u=w.add(seat,k,x+(j%cols-(cols-1)/2)*.65,y+(Math.floor(j/cols)-(Math.ceil(n/cols)-1)/2)*.65)
   if(sq)Object.assign(u,{sq,squadCapacity:n,stance:'defensive'})
   units.push(u);if(!sq)ids.push(u.id)
  }
  if(sq)ids.push(-sq)
 }
 return {k,units,ids,count,cost:cost.map(v=>v*count),value:Math.round(value*count),target,pop:staticClass?0:(d.pop||1)*count,hp:units.reduce((s,u)=>s+u.hp,0),buy,lot}
}
function trial(kind,other,civ,flip,multiple){
 const w=arena(civ),A=cohort(w,flip?1:0,kind,budget,true,flip),B=cohort(w,flip?0:1,other,budget*multiple,false,flip)
 w.layoutChanged();w.recount()
 w.command(B.units[0].i,{ids:B.ids,kind:'go',what:'unit',target:0,x:9900,y:10000,queue:false,attack:true})
 let ticks=0
 for(;ticks<1800&&A.units.some(u=>u.hp>0)&&B.units.some(u=>u.hp>0);ticks++)w.step()
 const snap=c=>({k:c.k,count:c.count,actors:c.units.length,cost:c.cost,value:c.value,target:c.target,pop:c.pop,startHp:c.hp,alive:c.units.filter(u=>u.hp>0).length,hpPct:pct(c.units.reduce((s,u)=>s+Math.max(0,u.hp),0)/c.hp),buy:c.buy,lot:c.lot})
 return {civ,flip,ticks,multiple,structure:snap(A),cohort:snap(B)}
}
for(const kind of ['guard','bunker','fort'])for(const [other,multiple] of [['rifle',1],['rifle',2],['tank',1]]){
 const results=[]
 for(const civ of [0,1,4])for(const flip of [false,true]){
  const r=trial(kind,other,civ,flip,multiple)
  if(civ===0&&!flip)assert.deepEqual(r,trial(kind,other,civ,flip,multiple),'exact repeated abstract game encounter')
  results.push(r);console.log('DEF_CASE '+JSON.stringify(r))
 }
 const mean=key=>Math.round(results.reduce((s,r)=>s+r[key].hpPct,0)/results.length*10)/10
 console.log('DEF_SUM '+JSON.stringify({kind,other,multiple,cases:results.length,meanHp:[mean('structure'),mean('cohort')],wins:[results.filter(r=>r.structure.alive&&!r.cohort.alive).length,results.filter(r=>r.cohort.alive&&!r.structure.alive).length],unresolved:results.filter(r=>r.structure.alive&&r.cohort.alive).length}))
}
console.log('Pass: deterministic read-only fictional game static class budget and aggregate outcomes audit')
