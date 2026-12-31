// Read-only fictional game group-role allocation audit. This unchanged game
// fixture measures aggregate in-game group outcomes only: no attack/repair
// parameters, mechanisms, orders, or implementation are altered or inspected.
// Price vectors are current game quotes; the opening market replacement value
// is a limited linear currency-equivalent proxy, not actual bulk trade.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {quote,LOT} from '../engine/market.mjs'
const KIND={vehicle:'lightTank',support:'recovery'}
const vec=(p,k)=>{const q=price(p,k);return Array.from({length:5},(_,i)=>q[i]||0)}
const sum=(a,b)=>a.map((x,i)=>x+b[i])
const mul=(a,n)=>a.map(x=>x*n)
const money=(v,buy)=>v.reduce((s,x,i)=>s+x*(i===4?1:buy[i]/LOT),0)
const round=n=>Math.round(n*100)/100
function fixture(seed,civ){
 const w=new World({players:[{civ,bot:false},{civ,bot:false}],seed,map:0,era:2,pop:200},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.wild=[];w.carcasses=[]
 for(const p of w.players){p.hq.x=p.id===0?20:w.n-20;p.hq.y=20;p.bot=false}
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)for(let j=0;j<10;j++)w.add(p.id,'home',p.id===0?20:w.n-20,30+5*j)
 w.recount()
 return w
}
function side(w,seat,count,supportCount){
 const cols=Math.ceil(Math.sqrt(count)),m=w.n/2,sign=seat===0?-1:1,regular=[],support=[]
 for(let j=0;j<count;j++){
  const isSupport=supportCount>0&&((j+1)%(count/supportCount)===0)
  const actor=w.add(seat,isSupport?KIND.support:KIND.vehicle,m+(j%cols-(cols-1)/2)*2.4,m+sign*(3.5+Math.floor(j/cols)*2.4))
  actor.stance='defensive'
  ;(isSupport?support:regular).push(actor)
 }
 assert.equal(support.length,supportCount)
 return {regular,support,all:[...regular,...support]}
}
const initial=actors=>actors.reduce((s,x)=>s+x.hp,0)
const left=actors=>actors.filter(x=>x.hp>0).length
const remaining=(actors,h)=>round(100*actors.reduce((s,x)=>s+Math.max(0,x.hp),0)/h)
function trial(seed,civ,flip,count){
 const w=fixture(seed,civ),p=w.players[0],supportCount=count/6
 const regularPrice=vec(p,KIND.vehicle),supportPrice=vec(p,KIND.support)
 const regularPop=types[KIND.vehicle].pop||1,supportPop=types[KIND.support].pop||1
 assert.equal(regularPop,supportPop)
 const buy=[0,1,2,3].map(i=>quote(w.market,i).buy)
 assert.deepEqual(buy,[115,115,161,230]);assert.equal(LOT,100)
 const aCost=mul(regularPrice,count),bCost=sum(mul(regularPrice,count-supportCount),mul(supportPrice,supportCount))
 const aValue=money(aCost,buy),bValue=money(bCost,buy)
 // The same component-wise inventory ceiling funds both groups, and the
 // opening market quote for each is close, not falsely called equal.
 assert(aCost.every((x,i)=>x<=bCost[i]));assert(bValue/aValue<1.05)
 const A=side(w,flip?1:0,count,0),B=side(w,flip?0:1,count,supportCount)
 w.recount();assert(w.players.every(p=>p.used<=p.cap));assert.equal(A.all.length,B.all.length)
 const a0=initial(A.regular),b0=initial(B.regular),bt0=initial(B.all)
 for(let t=0;t<900&&left(A.regular)>0&&left(B.regular)>0;t++)w.step()
 const result={size:count,civ,seed,flip,buy,lot:LOT,A:{regularCount:count,supportCount:0,pop:count*regularPop,cost:aCost,value:round(aValue),regularAlive:left(A.regular),regularGameHpPct:remaining(A.regular,a0)},B:{regularCount:count-supportCount,supportCount,pop:(count-supportCount)*regularPop+supportCount*supportPop,cost:bCost,value:round(bValue),regularAlive:left(B.regular),regularGameHpPct:remaining(B.regular,b0),supportAlive:left(B.support),totalGameHpPct:remaining(B.all,bt0)}}
 assert.equal(result.A.pop,result.B.pop)
 console.log('GAME_SUPPORT_CASE '+JSON.stringify(result))
 return result
}
for(const count of [6,12]){
 const rows=[]
 for(const civ of [0,1,4])for(const flip of [false,true])rows.push(trial(347,civ,flip,count))
 const wins=[rows.filter(x=>x.A.regularAlive>0&&!x.B.regularAlive).length,rows.filter(x=>x.B.regularAlive>0&&!x.A.regularAlive).length]
 console.log('GAME_SUPPORT_SUM '+JSON.stringify({size:count,cases:rows.length,regularComponentWins:wins,unresolved:rows.length-wins[0]-wins[1],meanRegularGameHpPct:[round(rows.reduce((s,x)=>s+x.A.regularGameHpPct,0)/rows.length),round(rows.reduce((s,x)=>s+x.B.regularGameHpPct,0)/rows.length)],meanSupportSurvival:round(rows.reduce((s,x)=>s+x.B.supportAlive/x.B.supportCount,0)/rows.length)}))
}
console.log('Pass: unchanged fictional game support allocation audit, matched population, shared raw inventory ceiling and disclosed opening market proxy')
