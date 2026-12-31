// Actual ordinary peaceful finite crop and Stop, direct World accelerated
// only by stepping in-process. This is not a raw TCP row claim.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {fieldOwner} from '../engine/economy.mjs'
import {FARM_SUPPLIES_WAIT} from '../engine/finite_farms.mjs'
const w=new World({players:[{civ:0},{civ:1}],seed:301,map:0,size:0,mode:0,peace:true,era:0,gatherPace:200,localPlaytestRulesVersion:1,finiteFarmRules:1})
const p=w.players[0],f=w.owned.find(o=>o.i===0&&o.k==='field'),u=w.owned.find(o=>o.i===0&&o.k==='worker')
assert.equal(f.stock,300);assert.equal(f.fieldCapacity,300)
p.stock[1]=price(p,'field')[1]-1
u.x=f.x-.75;u.y=f.y+.5;w.order(u,f.x,f.y,f);w.recount()
let delivered=0,old=u.cargo
for(let i=0;i<30000&&!u.fieldReplantWait;i++){w.step();if(old>0&&!u.cargo)delivered+=old;old=u.cargo}
assert(u.fieldReplantWait&&u.job==='blocked'&&f.stock===0&&u.cargo===0&&u.task.field===f.id)
assert.equal(delivered,300)
const field=Array(37).fill(null);field[0]=f.id;field[1]='field';field[2]=0;field[34]={field:{remaining:0,capacity:300,assigned:true,waiting:true}}
const row=(a,notice='')=>{const out=Array(37).fill(null);out[0]=a.id;out[1]=a.k;out[2]=a.i;out[3]=a.x;out[4]=a.y;out[7]=a.hp;out[8]=a.max;out[9]=a.build||0;out[15]=a.job;out[17]=[];out[18]=[];out[21]=a.cargo||0;out[22]=a.carry??-1;out[26]=a.resource??-1;out[30]=a.route.map(o=>[o.x,o.y]);out[31]=notice;out[36]=0;return out}
const farmer=row(u,FARM_SUPPLIES_WAIT),rival=row(w.owned.find(a=>a.i===1&&a.k==='worker'))
const init={seat:0,watch:false,online:false,popLimit:w.pop,finiteFarmRules:1,players:w.players.map(q=>({name:'Player '+q.id,civ:q.civ}))},packet={win:-1,dead:false,stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,tick:w.tick,pause:false,god:false}
w.command(0,{ids:[u.id],kind:'stop'});assert(!fieldOwner(w,f));const afterStop=row(u)
assert.equal(afterStop[15],'idle');assert.equal(afterStop[31],'')
// Separate actual route failure: a civilian on a genuinely disconnected
// islet is ordered to the same exhausted plot, with no supplies wait.
const x=Math.floor(f.x)+(f.x<w.n/2?19:-19),y=Math.floor(f.y)
for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const j=x+dx+(y+dy)*w.n;w.land[j]=0;w.terrain[j]=-5}
w.land[x+y*w.n]=1;w.terrain[x+y*w.n]=1;w.block[x+y*w.n]=0
w.layoutChanged();const blocked=w.add(0,'worker',x+.5,y+.5);w.recount()
w.order(blocked,f.x,f.y,f)
for(let i=0;i<20&&blocked.job!=='blocked';i++)w.step()
assert.equal(blocked.job,'blocked');assert(!blocked.fieldReplantWait);assert(blocked.retryAt>w.tick&&blocked.retryLayout===w.layout)
const route=row(blocked,'Route blocked')
w.command(0,{ids:[blocked.id],kind:'stop'});assert.equal(blocked.job,'idle');assert(!blocked.retryAt&&!blocked.fieldReplantWait);const routeAfterStop=row(blocked)
writeFileSync(process.env.AON_FIELD_SUPPLY_FIXTURE||'field-wait-status.json',JSON.stringify({init,packet,farmer,field,rival,afterStop,route,routeAfterStop}))
console.log('Actual direct full crop',delivered,'Food; ordinary waiting and Stop; row projection for native status UI')
