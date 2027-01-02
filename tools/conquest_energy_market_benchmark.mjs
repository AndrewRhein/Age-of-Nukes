// Ordinary Hard Conquest civilian economy observations; no gameplay hooks
// alter stock, orders, knowledge or rules. Fixed budgets, not win rates.
import {World,T,maps,price} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import assert from 'node:assert/strict'
import {quote,proceeds,LOT} from '../engine/market.mjs'
const [map=0,seats=2,seed=41,size=0,ticks=3600,level=2]=process.argv.slice(2).map(Number)
const w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:seats},(_,i)=>({name:'P'+i,civ:i%9,color:i,bot:true,team:0})),map,size,seed,peace:level===0,hard:level===2,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1});w.results=new Results(w)
const pay=w.pay,rows=w.players.map(()=>({marketBuy:[0,0,0,0],marketSell:[0,0,0,0],cashSpent:0,cashEarned:0,oilSell:[],cashLow:0,townPaid:[],townDone:[],workerPaid:0,resource:[0,0,0],stalled:[0,0,0],capFull:0,live:0,blocked:0,idle:0,observations:0,seen:new Set(),samples:[]}))
w.pay=function(p,k){
 const prev=p.stock.slice(),out=pay.call(this,p,k),r=rows[p.id]
 if(out&&k==='worker')r.workerPaid++
 if(out&&k==='townCenter'){
  const cost=price(p,k);assert(cost.every((v,i)=>Math.abs((prev[i]-p.stock[i])-v)<1e-6),'real ordinary paid cost')
  r.townPaid.push(w.tick)
 }
 return out
}
const command=w.command
w.command=function(i,c){
 if(c.kind!=='up'||!/^(buy|sell)[0-3]$/.test(c.what))return command.call(this,i,c)
 const p=this.players[i],g=Number(c.what.at(-1)),before=p.stock.slice(),q=quote(this.market,g),out=command.call(this,i,c),r=rows[i]
 if(c.what.startsWith('buy')&&p.stock[g]-before[g]===LOT){assert.equal(before[4]-p.stock[4],q.buy);r.marketBuy[g]++;r.cashSpent+=q.buy}
 if(c.what.startsWith('sell')&&before[g]-p.stock[g]===LOT){const gain=proceeds(p,q.sell);assert(Math.abs(p.stock[4]-before[4]-gain)<1e-6);r.marketSell[g]++;r.cashEarned+=gain;if(g===3)r.oilSell.push([this.tick,before[g],before[4],gain,p.stock[3]])}
 return out
}
function obs(){
 for(const p of w.players){
  const r=rows[p.id],own=w.owned.filter(o=>o.i===p.id&&o.hp>0),crew=own.filter(o=>o.k==='worker')
  for(const a of own)if(a.k==='townCenter'&&!a.build&&!r.seen.has(a.id)){r.seen.add(a.id);r.townDone.push(w.tick)}
  if(!p.dead){r.observations+=crew.length;r.blocked+=crew.filter(o=>o.job==='blocked').length;r.idle+=crew.filter(o=>o.job==='idle').length}
  if(w.tick%300===0||w.tick===ticks||w.win!==-1)r.samples.push({tick:w.tick,workers:crew.length,pop:p.used,cap:p.cap,stocks:p.stock.map(v=>Math.round(v)),centers:own.filter(o=>o.k==='townCenter'&&!o.build).length,building:own.filter(o=>o.k==='townCenter'&&o.build).length,taken:p.mind?.taken.size??0,fields:own.filter(o=>o.k==='field'&&!o.build).length})
 }
}
for(let j=0;j<ticks&&w.win===-1;j++){
 w.step();w.results.record(w)
 for(const p of w.players){const r=rows[p.id];if(p.dead)continue;r.live++;if(p.stock[4]<600)r.cashLow++;for(let i=0;i<3;i++){r.resource[i]+=p.loads?.[(w.tick%(60*T))*3+i]||0;if(p.stock[i]<50)r.stalled[i]++};if(p.used+p.pending>=p.cap)r.capFull++}
 if(w.tick%20===0||w.tick===ticks||w.win!==-1)obs()
}
console.log(JSON.stringify({map:maps[map],seats,seed,size,ticks:w.tick,level,rows:rows.map(({seen,...r})=>r)}))
