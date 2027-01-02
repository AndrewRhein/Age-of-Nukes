import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World,N,cell,useSize} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {encode,decode} from '../engine/save.mjs'
import {constructionHold} from '../engine/construction.mjs'
function arena(){
 const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],seed:301,map:0,peace:true,era:1})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const p of w.players){p.hq.x=20+100*p.id;p.hq.y=20;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock.fill(50000)}
 w.layoutChanged();w.recount();return w
}
const cmd=(w,crew,kind,what,x,y,target=0,queue=false)=>w.command(0,{ids:crew.map(u=>u.id),kind,what,x:x*100,y:y*100,target,queue})
function step(w,ids){const prior=ids.map(id=>{const o=w.ids[id];return [o.x,o.y]});w.step();for(let j=0;j<ids.length;j++){const o=w.ids[ids[j]];assert(o.hp>0);assert(Math.hypot(o.x-prior[j][0],o.y-prior[j][1])<.7,'no teleport during clearance')}}
for(const [n,count,reverse] of [[64,14,false],[64,14,true],[36,12,false],[16,12,false]]){
 const w=arena(),crew=Array.from({length:n},(_,i)=>w.add(0,'worker',97.5+i%Math.ceil(Math.sqrt(n)),97.5+(i/Math.ceil(Math.sqrt(n))|0))),ids=crew.map(u=>u.id)
 w.recount();const p=w.players[0],stock=p.stock.slice(),cost=price(p,'reinforced'),spent=p.record.spent
 cmd(w,crew,'build','reinforced',reverse?98.5:97.5+count,100.5,cell(reverse?97+count:98,100))
 const sites=w.owned.filter(o=>o.k==='reinforced'&&o.plan),siteIds=sites.map(o=>o.id)
 assert.equal(sites.length,count);assert.deepEqual(p.stock,stock.map((v,r)=>v-(cost[r]||0)*count));assert.equal(p.record.spent,spent+cost.reduce((a,b)=>a+b,0)*count)
 let saved=null,seenAside=false,seenHold=false,t=0
 for(;t<1000&&sites.some(o=>o.build);t++){
  step(w,ids)
  if(crew.some(u=>u.constructionAside))seenAside=true
  if(sites.some(o=>o.constructionClearance))seenHold=true
  if(!saved&&seenAside&&seenHold&&n===64){saved=decode(encode(w));useSize(w.n)}
  else if(saved)step(saved,ids)
 }
 assert(sites.every(o=>o.build===0),'dense paid wall crew failed to finish')
 if(n===64){
  assert(seenAside&&seenHold&&saved,'actual active clearance state must survive save')
  assert.deepEqual(deserialize(encode(saved)),deserialize(encode(w)))
 }
 for(let i=0;i<300;i++)step(w,ids)
 assert(crew.every(o=>o.job==='idle'&&!o.constructionAside&&!w.block[cell(o.x,o.y)]))
 let min=Infinity
 for(let a=0;a<crew.length;a++)for(let b=a+1;b<crew.length;b++)min=Math.min(min,Math.hypot(crew[a].x-crew[b].x,crew[a].y-crew[b].y))
 assert(min>.1,'no lingering coincident worker centers after normal clearance returns')

 assert(sites.every(o=>!o.constructionClearance));assert.equal(p.record.spent,spent+cost.reduce((a,b)=>a+b,0)*count)
 console.log('Pass:',n+' ordinary paid builders, '+count+' panels, reverse='+reverse+', finished '+t+' ticks; exact receipts and no teleport')
}
for(const [k,n] of [['home',16],['flats',36],['office',36],['field',16]]){
 const w=arena(),crew=Array.from({length:n},(_,i)=>w.add(0,'worker',97.5+i%Math.ceil(Math.sqrt(n)),97.5+(i/Math.ceil(Math.sqrt(n))|0))),ids=crew.map(u=>u.id)
 w.recount();cmd(w,crew,'build',k,100,100);const site=w.owned.at(-1);assert.equal(site.k,k)
 for(let i=0;i<1200&&site.build;i++)step(w,ids)
 assert.equal(site.build,0,k+' ordinary build completion')
}
// Real explicit Shift task survives an active temporary clearance state.
{
 const w=arena(),crew=Array.from({length:64},(_,i)=>w.add(0,'worker',97.5+i%8,97.5+(i/8|0))),ids=crew.map(u=>u.id)
 w.recount();cmd(w,crew,'build','reinforced',111.5,100.5,cell(98,100))
 const sites=w.owned.filter(o=>o.k==='reinforced'&&o.plan)
 for(let i=0;i<400&&!crew.some(o=>o.constructionAside);i++)step(w,ids)
 const aside=crew.find(o=>o.constructionAside);assert(aside,'actual active clearance worker')
 const target=aside.target,follow=aside.follow.slice(),task=aside.task
 cmd(w,[aside],'build','home',116,95,0,true);const followSite=w.owned.at(-1);assert.equal(followSite.k,'home')
 assert.equal(aside.route.length,1);assert.equal(aside.target,target);assert.deepEqual(aside.follow,follow);assert.equal(aside.task,task)
 const checkpoint=decode(encode(w));const restored=checkpoint.ids[aside.id];assert.deepEqual(restored.constructionAside,aside.constructionAside);assert.deepEqual(restored.route,aside.route)
 for(let i=0;i<1200&&(sites.some(o=>o.build)||aside.route.length||followSite.build);i++){step(w,ids);step(checkpoint,ids)}
 assert(sites.every(o=>!o.build));assert.equal(aside.route.length,0);assert.equal(followSite.build,0)
 assert.deepEqual(deserialize(encode(checkpoint)),deserialize(encode(w)))
}
// A queued ordinary movement order still dispatches after the paid
// construction sequence; generic crowded movement may independently stop.
{
 const w=arena(),crew=Array.from({length:64},(_,i)=>w.add(0,'worker',97.5+i%8,97.5+(i/8|0))),ids=crew.map(u=>u.id)
 w.recount();cmd(w,crew,'build','reinforced',111.5,100.5,cell(98,100))
 for(let i=0;i<400&&!crew.some(o=>o.constructionAside);i++)step(w,ids)
 const u=crew.find(o=>o.constructionAside);assert(u)
 cmd(w,[u],'go','line',80.5,85.5,0,true);assert.equal(u.route.length,1)
 let dispatched=false
 for(let i=0;i<1000&&!dispatched;i++){step(w,ids);dispatched=u.job==='move'&&u.dest?.x===80.5&&u.dest?.y===85.5&&!u.route.length}
 assert(dispatched,'explicit queued move dispatched after construction')
}
// A real hold must release on user Stop, invalid/dead lead, expiry, or
// the instant the site starts. No manual task resumes after Stop.
for(const cause of ['stop','death','expiry','started']){
 const w=arena(),crew=Array.from({length:64},(_,i)=>w.add(0,'worker',97.5+i%8,97.5+(i/8|0))),ids=crew.map(u=>u.id)
 w.recount();cmd(w,crew,'build','reinforced',111.5,100.5,cell(98,100))
 const sites=w.owned.filter(o=>o.k==='reinforced'&&o.plan)
 let site;for(let i=0;i<300&&!site;i++){step(w,ids);site=sites.find(o=>o.constructionClearance)}
 assert(site,'actual dense site hold')
 const lead=w.ids[site.constructionClearance.lead],other=crew.find(o=>o!==lead&&o.target===site.id)
 assert(other,'actual same-site crew')
 if(cause==='stop'){cmd(w,[lead],'stop','',0,0);assert.equal(lead.route.length,0);assert(!lead.constructionAside);assert.equal(lead.target,0)}
 if(cause==='death')lead.hp=0
 if(cause==='expiry')site.constructionClearance.until=w.tick
 if(cause==='started')site.plan=false
 assert.equal(constructionHold(w,other,site),false);assert(!site.constructionClearance)
}
console.log('Pass: ordinary house/apartment/office/field construction and real queued manual task through active clearance/save/reload')
