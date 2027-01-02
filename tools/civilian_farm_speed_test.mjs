import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World,useSize} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {farmWorkTicks,workTicks,capacity} from '../engine/gathering.mjs'
import {Results} from '../engine/results.mjs'
import {encode,decode} from '../engine/save.mjs'
import {finiteFarms} from '../engine/finite_farms.mjs'
function arena(distance,finite=false){
 const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:301,map:0,peace:true,era:1,mode:0,...finite?{localPlaytestRulesVersion:1,finiteFarmRules:1}:{}},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const p of w.players){p.hq.x=30+100*p.id;p.hq.y=30;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock.fill(5000)}
 const p=w.players[0],x=p.hq.x+distance,y=p.hq.y,u=w.add(0,'worker',x-1,y-1);w.layoutChanged();w.recount();w.results=new Results(w)
 const cost=price(p,'field'),stock=p.stock.slice(),spent=p.record.spent
 w.command(0,{ids:[u.id],kind:'build',what:'field',x:x*100,y:y*100,target:0})
 const f=w.owned.at(-1);assert.equal(f.k,'field');assert.deepEqual(p.stock,stock.map((v,r)=>v-(cost[r]||0)));assert.equal(p.record.spent,spent+cost.reduce((a,b)=>a+b,0))
 return {w,p,u,f,cost,stock,spent}
}
const step=w=>{w.step();w.results.record(w)}
const until=(w,yes,limit)=>{const start=w.tick;while(!yes()&&w.tick-start<limit)step(w);assert(yes(),'actual paid farm did not reach milestone');return w.tick-start}
for(const pace of [50,100,150,200])for(const tech of [{},{agricultureII:true},{agricultureIII:true}]){
 const p={tech,gatherPace:pace};assert.equal(farmWorkTicks(p),Math.ceil(workTicks(p,0)/3));assert.equal(capacity(p),17.5)
}
for(const [distance,oldTicks,limit] of [[6,2006,726],[15,2225,945],[25,2470,1190],[40,2835,1555]]){
 const {w,p,f,stock}=arena(distance)
 assert.equal(until(w,()=>!f.build,1000),166)
 const earned=until(w,()=>w.results.rows[0].income[0]>=52.5,5000)
 assert.equal(earned,limit);assert.equal(p.stock[0],stock[0]+52.5);assert.equal(f.stock,Infinity)
 if(distance<=25)assert(earned*2<oldTicks)
 console.log('Pass: actual paid field '+distance+' tiles from HQ, 52.5 Food delivered in '+earned+' ticks (old '+oldTicks+')')
}
{
 const {w,p,u,f,cost,stock,spent}=arena(6,true);assert(finiteFarms(w.room))
 until(w,()=>!f.build,1000);assert.equal(f.stock,300);assert.equal(f.fieldCapacity,300)
 until(w,()=>f.crop>0&&f.crop<100,500)
 const restored=decode(encode(w));useSize(w.n)
 for(let i=0;i<200;i++){step(w);step(restored)}
 assert.deepEqual(deserialize(encode(w)),deserialize(encode(restored)),'partial faster crop survives save')
 let deliveries=[],credited=w.results.rows[0].income[0]
 while(!(f.plan&&f.build)&&w.tick<15000){
  step(w);const value=w.results.rows[0].income[0];if(value>credited){deliveries.push(value-credited);credited=value}
 }
 assert(f.plan&&f.build,'automatically paid finite replacement planting')
 assert.equal(w.results.rows[0].income[0],300);assert.equal(p.stock[0],stock[0]+300)
 assert.equal(deliveries.at(-1),2.5,'final real partial load retained')
 assert.equal(p.record.spent,spent+2*cost.reduce((a,b)=>a+b,0));assert.equal(p.stock[1],stock[1]-2*cost[1]);assert.equal(f.stock,0)
 until(w,()=>!f.build,1000);assert.equal(f.stock,300);assert.equal(f.fieldCapacity,300)
 console.log('Pass: finite paid crop exact 300 Food incl final 2.5 load, exact second planting payment, unchanged crop stock and save continuation')
}
