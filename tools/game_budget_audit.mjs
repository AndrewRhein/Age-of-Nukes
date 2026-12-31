// Read-only QA of fictional RTS game economy and aggregate outcomes.
// Uses only game classes, paid-order cost vectors, generic player move/engage commands,
// game HP/population and deterministic match replay; no real-world modeling.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {quote,view} from '../engine/market.mjs'
const budget=Number(process.argv[3]||1500);assert([1000,1500,2400].includes(budget))
const profile=process.argv[4]||'current-current';const [basic,specialist]=profile.split('-')
assert(['current','260'].includes(basic)&&['current','moderate','hypothesis'].includes(specialist))
const sum=v=>v.reduce((a,b)=>a+b,0)
const pct=v=>Math.round(v*1000)/10
const specs=[['rifle','mg']]
const mode=process.argv[2]||'market';assert(['market','pop'].includes(mode))
function arena(civ,seed){
 const w=new World({players:[{civ,bot:false},{civ,bot:false}],seed,map:0,era:1},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 for(const p of w.players){p.hq.x=p.id===0?20:180;p.hq.y=20+p.id*7}
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.recount()
 return w
}
function cohort(w,seat,k){
 const d=types[k],cost=k==='rifle'&&basic==='260'?[260,0,0,0,25]:k==='mg'&&specialist==='hypothesis'?[216,0,0,0,18]:k==='mg'&&specialist==='moderate'?[264,0,0,0,24]:price(w.players[seat],k),orderCost=sum(cost),market=view(w.market,w.players[seat]),lot=market.lot,buy=Array.from({length:4},(_,i)=>quote(w.market,i).buy),value=sum(cost.map((v,i)=>i<4?v*buy[i]/lot:v)),count=Math.max(1,Math.round(mode==='market'?budget/value:40/(d.pop||1))),units=[],ids=[]
 assert(orderCost>0&&count<50)
 for(let o=0;o<count;o++){
  const n=d.squad||1,sq=n>1?w.newSquad():0,cols=Math.ceil(Math.sqrt(n)),x=99+(o%6-(Math.min(count,6)-1)/2)*3.4,y=seat===0?91-Math.floor(o/6)*4:109+Math.floor(o/6)*4
  for(let j=0;j<n;j++){
   const u=w.add(seat,k,x+(j%cols-(cols-1)/2)*.65,y+(Math.floor(j/cols)-(Math.ceil(n/cols)-1)/2)*.65)
   if(sq)Object.assign(u,{sq,squadCapacity:n,stance:'defensive'})
   units.push(u)
   if(!sq)ids.push(u.id)
  }
  if(sq)ids.push(-sq)
 }
 const hp=units.reduce((acc,u)=>acc+u.hp,0)
 return {k,units,ids,count,orderCost,stock:cost.map(v=>v*count),budget:orderCost*count,value:Math.round(value*count),buy,lot,hp,pop:(d.pop||1)*count}
}
function trial(a,b,civ,seed,flip){
 const w=arena(civ,seed),A=cohort(w,flip?1:0,a),B=cohort(w,flip?0:1,b);w.recount()
 for(const c of [A,B]){const seat=c.units[0].i;w.command(seat,{ids:c.ids,kind:'go',what:'unit',target:0,x:9900,y:(seat===0?110:90)*100,queue:false,attack:true})}
 let ticks=0
 for(;ticks<900&&A.units.some(u=>u.hp>0)&&B.units.some(u=>u.hp>0);ticks++)w.step()
 const snap=c=>({k:c.k,count:c.count,actors:c.units.length,cost:c.stock,budget:c.budget,value:c.value,buy:c.buy,lot:c.lot,pop:c.pop,startHp:c.hp,alive:c.units.filter(u=>u.hp>0).length,hpPct:pct(c.units.reduce((s,u)=>s+Math.max(0,u.hp),0)/c.hp)})
 return {mode,budget,profile,civ,seed,flip,ticks,A:snap(A),B:snap(B)}
}
for(const [a,b] of specs){
 const results=[]
 for(const civ of [0,1,4])for(const flip of [false,true]){
  const r=trial(a,b,civ,347,flip)
  if(civ===0&&!flip)assert.deepEqual(r,trial(a,b,civ,347,flip))
  results.push(r);console.log('AUDIT_CASE '+JSON.stringify(r))
 }
 const mean=key=>Math.round(results.reduce((s,r)=>s+r[key].hpPct,0)/results.length*10)/10
 console.log('AUDIT_SUM '+JSON.stringify({mode,budget,profile,a,b,cases:results.length,meanHp:[mean('A'),mean('B')],wins:[results.filter(r=>r.A.alive&&!r.B.alive).length,results.filter(r=>r.B.alive&&!r.A.alive).length],unresolved:results.filter(r=>r.A.alive&&r.B.alive).length}))
}
console.log('Pass: repeated exact fictional simulation; complete whole-order resource-vector and health audit')
