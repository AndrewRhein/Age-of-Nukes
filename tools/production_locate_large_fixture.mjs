import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
const w=new World({players:[{civ:3},{civ:3}],map:0,size:2,seed:194,resources:1,pop:2000},true)
for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.era=2;p.stock.fill(100000)}
w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[];w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
const civic=[]
for(let i=0;i<2;i++){
 for(let j=0;j<80;j++)w.add(i,'flats',12+(j%20)*6,12+Math.floor(j/20)*6+i*35)
 for(let j=0;j<10;j++)civic.push(w.add(i,'townCenter',15+j*9,100+i*30))
 for(const [j,k] of ['farm','lumber','mine','market','university'].entries())civic.push(w.add(i,k,120+j*8,95+i*30))
 for(let j=0;j<(i===0?1800:1200);j++)w.add(i,'worker',20+(j%90)*1.5,190+Math.floor(j/90)*1.5+i*35)
}
w.recount();let paid=0
for(let i=0;i<2;i++)for(const site of [w.players[i].hq,...civic.filter(a=>a.i===i&&a.k==='townCenter').slice(0,5)]){
 const p=w.players[i],before=p.stock.slice(),cost=price(p,'worker'),n=site.q.length
 w.command(i,{ids:[site.id],kind:'train',what:'worker',target:0,x:0,y:0})
 assert.equal(site.q.length,n+1);assert.deepEqual(p.stock,before.map((v,j)=>v-(cost[j]||0)));paid++
}
const row=u=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]=u.job||'idle';a[17]=w.orders(u);a[18]=(u.q||[]).map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=u.cargo||0;a[23]=0;a[24]=[];a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[34]={};a[36]=0;a[37]=false;return a}
const p=w.players[0],builder=w.owned.find(o=>o.i===0&&o.k==='worker'),before=p.stock.slice(),cost=price(p,'field')
w.command(0,{ids:[builder.id],kind:'build',what:'field',x:16000,y:16000})
const field=w.ids[w.last];assert(field.k==='field'&&field.plan&&field.build>0);assert.deepEqual(p.stock,before.map((v,j)=>v-(cost[j]||0)))
const rows=w.owned.map(row);assert(rows.length>3000);assert(process.argv[2],'Pass output JSON path');writeFileSync(process.argv[2],JSON.stringify({rows,paid,paidFields:1,sites:civic.map(o=>o.id)}));console.log(`actual controlled civilian World ${rows.length} rows, ${paid} normally debited worker queue receipts and one paid field plan`)
