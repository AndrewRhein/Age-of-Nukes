// Read-only fictional game archetype audit. No game rules, actor statistics,
// weapon logic, parameters, or targeting are changed or inspected here.
// Arena actors are a controlled game fixture, not paid orders. Price vectors
// use the current in-game quote; opening market replacement value is a limited
// linear currency-equivalent proxy, not actual bulk trade or equal total cost.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {quote,LOT} from '../engine/market.mjs'
const ROLE={A:'boat',B:'corvette'}
const V=(p,k)=>{const v=price(p,k);return Array.from({length:5},(_,i)=>v[i]||0)}
const times=(v,n)=>v.map(x=>x*n)
const money=(v,buy)=>v.reduce((sum,x,i)=>sum+x*(i===4?1:buy[i]/LOT),0)
const round=x=>Math.round(x*100)/100
function fixture(seed,civ){
 const w=new World({players:[{civ,bot:false},{civ,bot:false}],seed,map:0,era:2,pop:200},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.wild=[];w.carcasses=[]
 for(const p of w.players){p.hq.x=p.id===0?20:w.n-20;p.hq.y=20;p.bot=false}
 w.land.fill(0);w.terrain.fill(-3);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 // Only generic game terrain for a neutral naval fixture; normal game rules unchanged.
 for(const p of w.players)for(let y=12;y<85;y++)for(let x=p.hq.x-6;x<=p.hq.x+6;x++){const j=x+y*w.n;w.land[j]=1;w.terrain[j]=7}
 w.layoutChanged()
 for(const p of w.players)for(let j=0;j<10;j++)w.add(p.id,'home',p.id===0?20:w.n-20,30+5*j)
 w.recount()
 return w
}
function side(w,seat,k,count){
 const cols=Math.ceil(Math.sqrt(count)),m=w.n/2,sign=seat===0?-1:1
 const actors=Array.from({length:count},(_,j)=>w.add(seat,k,m+(j%cols-(cols-1)/2)*4.5,m+sign*(6+Math.floor(j/cols)*4.5)))
 for(const u of actors)u.stance='defensive'
 return actors
}
function allocations(w){
 const p=w.players[0],a=V(p,ROLE.A),b=V(p,ROLE.B),buy=[0,1,2,3].map(i=>quote(w.market,i).buy)
 assert.deepEqual(buy,[115,115,161,230]);assert.equal(LOT,100)
 const ap=types[ROLE.A].pop||1,bp=types[ROLE.B].pop||1,heavy=6,popBudget=heavy*bp
 assert.equal(popBudget%ap,0)
 const vectorBudget=times(b,heavy),currencyBudget=money(vectorBudget,buy)
 const market=Math.floor(currencyBudget/money(a,buy)+1e-9)
 const vector=Math.min(...a.map((x,i)=>x>0?Math.floor(vectorBudget[i]/x):Infinity))
 assert(market>0&&vector>0)
 return {a,b,buy,ap,bp,heavy,popBudget,vectorBudget,currencyBudget,market,vector}
}
function trial(seed,civ,flip,mode){
 const w=fixture(seed,civ),q=allocations(w),nB=q.heavy
 const nA=mode==='population'?q.popBudget/q.ap:mode==='market'?q.market:q.vector
 const Q=(k,n,vec,pop)=>({role:k,count:n,pop:n*pop,cost:times(vec,n),value:round(money(times(vec,n),q.buy))})
 const A=Q('light naval',nA,q.a,q.ap),B=Q('mid-tier naval',nB,q.b,q.bp)
 if(mode==='population')assert.equal(A.pop,B.pop)
 if(mode==='market')assert(A.value<=B.value+0.01&&money(times(q.a,nA+1),q.buy)>money(times(q.b,nB),q.buy))
 if(mode==='vector')assert(A.cost.every((x,i)=>x<=B.cost[i]))
 const a=side(w,flip?1:0,ROLE.A,nA),b=side(w,flip?0:1,ROLE.B,nB)
 w.recount()
 assert(w.players.every(p=>p.used<=p.cap))
 const init=xs=>xs.reduce((sum,x)=>sum+x.hp,0),ah=init(a),bh=init(b)
 let ticks=0
 for(;ticks<900&&a.some(u=>u.hp>0)&&b.some(u=>u.hp>0);ticks++)w.step()
 const end=(label,xs,h)=>({...label,alive:xs.filter(u=>u.hp>0).length,hpPct:round(100*xs.reduce((sum,u)=>sum+Math.max(0,u.hp),0)/h)})
 const result={mode,civ,seed,flip,buy:q.buy,lot:LOT,A:end(A,a,ah),B:end(B,b,bh),complete:!a.some(u=>u.hp>0)||!b.some(u=>u.hp>0)}
 console.log('GAME_NAVAL_CASE '+JSON.stringify(result))
 return result
}
for(const mode of ['population','market','vector']){
 const rows=[]
 for(const civ of [0,1,4])for(const flip of [false,true])rows.push(trial(347,civ,flip,mode))
 const wins=[rows.filter(x=>x.A.alive>0&&!x.B.alive).length,rows.filter(x=>x.B.alive>0&&!x.A.alive).length]
 console.log('GAME_NAVAL_SUM '+JSON.stringify({mode,cases:rows.length,wins,unresolved:rows.length-wins[0]-wins[1],meanGameHpPct:[round(rows.reduce((s,x)=>s+x.A.hpPct,0)/rows.length),round(rows.reduce((s,x)=>s+x.B.hpPct,0)/rows.length)]}))
}
console.log('Pass: exact unchanged fictional naval game role allocation audit, separate population, opening market proxy and raw resource vectors')
