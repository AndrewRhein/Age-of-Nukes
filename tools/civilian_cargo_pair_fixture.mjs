// Peaceful civilian commerce fixture: ordinary legal coastal terminals,
// existing civilian housing/worker/fishing capacity, actual paid cargo
// queue and real delivery. Terrain is prepared once before orders.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {freight} from '../engine/city.mjs'
import {price,types} from '../engine/roster.mjs'
import {encode} from '../engine/save.mjs'
import {regions} from '../engine/regions.mjs'
import {gap} from '../engine/intel.mjs'
export const current={World,freight,price,types,encode,regions,gap}
export const graph=(w,e=current)=>deserialize(e.encode(w))
export const vessels=w=>w.owned.filter(o=>o.i===0&&o.hp>0&&o.k==='cargo')
export const queues=w=>w.owned.filter(o=>o.i===0&&o.hp>0&&o.k==='port').flatMap(port=>port.q.filter(q=>q.k==='cargo').map(q=>({port,q})))
export function fixture(n=2,{split=true,multiple=false,flags={}}={},e=current){
 const w=new e.World({players:Array.from({length:n},(_,i)=>({civ:i%9})),seed:41,map:6,size:n===12?5:n===4?2:0,mode:0,peace:true,era:1,localPlaytestRulesVersion:1,civilianPlanner:1,...flags},true)
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 function water(x0,y0,x1,y1){for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){w.land[x+y*w.n]=0;w.terrain[x+y*w.n]=-5}}
 water(25,75,95,103)
 if(split)water(120,18,160,45)
 // B touches a second, separated northern component. Its own footprint
 // still straddles a legal shore, not an entirely water/land fake port.
 if(multiple)water(78,55,82,74)
 const p=w.players[0];p.era=1;p.stock=[5000,5000,5000,5000,5000]
 const spots=[[35,75],[80,75],...split?[[135,45]]:[]]
 const ports=spots.map(([x,y])=>{const a=w.snap('port',x,y);assert(w.site('port',a,0),'valid ordinary coastal site');return w.add(0,'port',a.x,a.y)})
 let homes=0
 for(let r=6;r<30&&homes<4;r++)for(let i=0;i<20&&homes<4;i++){
  const a=w.snap('home',p.hq.x+Math.cos(i*Math.PI/10)*r,p.hq.y+Math.sin(i*Math.PI/10)*r)
  if(w.site('home',a,0)){w.add(0,'home',a.x,a.y);homes++}
 }
 assert.equal(homes,4)
 w.layoutChanged()
 for(let j=0;j<18;j++)assert(w.spawn(p.hq,'worker'))
 for(let j=0;j<8;j++){
  const boat=w.add(0,'fishing',38.5+j*6,95.5)
  assert(!w.land[Math.floor(boat.x)+Math.floor(boat.y)*w.n])
  w.command(0,{kind:'up',what:'fish',ids:[boat.id]})
  assert.equal(boat.job,'fish')
 }
 w.recount();assert(p.used+p.pending< p.cap)
 return {w,p,ports}
}
export function snapshot(w,e=current){
 const p=w.players[0],own=w.owned.filter(a=>a.i===0&&a.hp>0),count={}
 for(const a of own){count[a.k]=(count[a.k]||0)+1;for(const q of a.q)count[q.k]=(count[q.k]||0)+1}
 const s={own,sites:own.filter(o=>o.b),workers:own.filter(o=>o.k==='worker'),count,age:5,hired:new Set()}
 const ends=s.sites.filter(a=>a.k==='port'&&!a.build),dock=ends.slice().sort((a,b)=>e.gap(b,p.hq||b)-e.gap(a,p.hq||a))[0]
 const other=ends.filter(a=>a!==dock&&e.gap(a,dock)>=8).sort((a,b)=>e.gap(b,dock)-e.gap(a,dock))[0]
 const m={keen:false,hold:[],limit:100}
 return {p,m,s,ends,dock,other}
}
export function decision(w,hold=false,e=current,bot=true){
 const x=snapshot(w,e),had=Object.hasOwn(x.p,'bot'),old=x.p.bot
 if(hold)x.m.hold=x.p.stock.slice()
 x.p.bot=bot
 try{e.freight(w,x.p,x.m,x.s)}finally{if(had)x.p.bot=old;else delete x.p.bot}
 return x
}
export function wait(w,done,max=2200){
 for(let t=0;t<=max;t++){if(done())return t;w.step()}
 assert.fail('ordinary civilian container production/round trip did not resolve')
}
export function paidCargo(f,index,e=current){
 const {w,p,ports}=f,a=ports[index],before=p.stock.slice(),spent=p.record.spent
 w.command(0,{kind:'train',what:'cargo',ids:[a.id]})
 const q=a.q.at(-1),cost=e.price(p,'cargo')
 assert(q?.k==='cargo');assert.deepEqual(q.paid,cost)
 assert.deepEqual(p.stock,before.map((v,r)=>v-(cost[r]||0)));assert.equal(p.record.spent-spent,cost.reduce((x,y)=>x+y,0))
 wait(w,()=>vessels(w).length)
 const u=vessels(w)[0];assert.equal(u.home,a.id);assert.equal(u.job,'idle')
 return u
}
export function components(w,port,e=current){
 const proxy=Object.create(w);proxy.regions={...w.regions}
 const labels=e.regions(proxy,{k:'cargo',i:port.i},w.n,true).labels,result=new Set()
 for(let y=Math.floor(port.y-5);y<=port.y+5;y++)for(let x=Math.floor(port.x-5);x<=port.x+5;x++){
  const j=x+y*w.n
  if(labels[j]&&w.gap({x:x+.5,y:y+.5},port)<=.8)result.add(labels[j])
 }
 return result
}
