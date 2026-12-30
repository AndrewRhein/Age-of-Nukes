// Exact civilian AI elective depot ranking parity, no gameplay changes,
// no combat, no simulated resource credit and no timing floor.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World} from '../engine/sim.mjs'
import {depotDemand} from '../engine/civilian_depots.mjs'
import {access,dropFor,sourceFor} from '../engine/economy.mjs'
import {capacity} from '../engine/gathering.mjs'
import {lot,raise} from '../engine/city.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// Frozen exact pre-optimization ranking algorithm (core 7d289679).
function oldDemand(w,p,s,r,allowed){
 const drops=s.sites.filter(o=>dropFor({i:p.id,carry:r},o))
 const size=capacity(p)
 const groups=new Map()
 for(const u of s.workers){
  if(!['gather','return'].includes(u.job)||u.resource!==r||u.route.length||u.defending)continue
  const a=w.ids[u.source]
  if(!sourceFor(u,a,r)||!allowed(a)||a.stock<size*.5||!access(w,u,a))continue
  const haul=Math.min(Infinity,...drops.filter(d=>access(w,u,d)).map(d=>gap(a,d)))
  if(!Number.isFinite(haul)||haul<7||haul>38)continue
  const item=groups.get(a.id)||{a,u,haul,n:0}
  item.n++;groups.set(a.id,item)
 }
 const rows=[...groups.values()].map(v=>{
  // A nearly empty node cannot support many future trips. Count each
  // crew's remaining capacity only once, including shared steel deposits.
  // Timber may move to neighboring trees through the existing patch job,
  // but no unassigned tree is asserted to have a future worker.
  return {...v,weight:Math.min(v.n,v.a.stock/size)}
 }).filter(v=>v.weight>=.5)
 function benefit(spot){
  let saved=0,weight=0
  for(const v of rows){
   const distance=gap(v.a,spot)
   if(distance>10||v.haul-distance<3||!access(w,v.u,spot))continue
   saved+=(v.haul-distance)*v.weight;weight+=v.weight
  }
  return weight>=1.5?saved:0
 }
 // Stable finite list with no extra calls to the random generator.
 const anchors=rows.map(v=>({a:v.a,score:rows.reduce((n,o)=>{
  const d=gap(v.a,o.a)
  return n+(d<=9?Math.max(0,o.haul-d-2)*o.weight:0)
 },0)})).filter(v=>v.score>=9).sort((a,b)=>b.score-a.score||a.a.id-b.a.id).slice(0,4)
 return {anchors,benefit}
}

const cpu=c=>{const t=process.cpuUsage(c);return(t.user+t.system)/1000}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return(s[(s.length-1)/2|0]+s[s.length/2|0])/2}
const p95=a=>[...a].sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1]
function blank(W,seats,size){
 const w=new W({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),map:0,size,seed:301,mode:0,peace:true},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const [i,p] of w.players.entries()){p.hq.x=10+i*18;p.hq.y=w.n-10;p.stock.fill(5000);w.footprint(p.hq,j=>w.block[j]=p.hq.id)}
 w.layoutChanged();return w
}
function fixture(W,seats,workers,size){
 const w=blank(W,seats,size),districts=[]
 for(const p of w.players){
  const i=p.id
  const X=seats===12?20+(i%3)*140:40+(i%2)*(seats===2?120:180)
  const Y=seats===12?20+(i/3|0)*105:40+(i/2|0)*180
  const centers=seats===12?[[X,Y],[X+48,Y],[X+96,Y]]:seats===2?[[X,Y],[X,Y+54]]:[[X,Y],[X+60,Y],[X,Y+60],[X+60,Y+60]]
  const depots=centers.map(([x,y])=>w.add(i,'lumber',x,y))
  const crew=[],nodes=[]
  for(let j=0;j<workers;j++){
   const d=depots[j%depots.length],n=j/depots.length|0
   const a=w.node(Math.floor(d.x+10+(n%10)*2),Math.floor(d.y-12+(n/10|0)*2),1),u=w.add(i,'worker',a.x-.9,a.y)
   crew.push(u);nodes.push(a)
  }
  districts.push({p,crew,nodes,sites:[p.hq,...depots]})
 }
 w.recount()
 for(const d of districts)for(let j=0;j<d.crew.length;j++){
  const u=d.crew[j],a=d.nodes[j];w.order(u,a.x,a.y,a)
  assert.equal(u.job,'gather');assert.equal(u.source,a.id)
 }
 return {w,districts}
}
function result(w,d,fn,r=1,allowed=()=>true){
 const demand=fn(w,d.p,{workers:d.crew,sites:d.sites},r,allowed)
 const scores=demand.anchors.map(a=>[a.a.id,a.score]),benefits=[]
 for(const {a} of demand.anchors){
  let tries=0
  for(let y=-6;y<=6&&tries<30;y+=2)for(let x=-6;x<=6&&tries<30;x+=2){
   const spot=w.snap(['farm','lumber','mine'][r],a.x+x,a.y+y)
   if(!w.site(['farm','lumber','mine'][r],spot,d.p.id))continue
   benefits.push([spot.x,spot.y,demand.benefit(spot)]);tries++
  }
 }
 return {scores,benefits}
}
function exact(w,d,r=1,allowed=()=>true){
 const calls=[[],[]],wrap=i=>a=>{calls[i].push(a.id);return allowed(a)}
 const a=result(w,d,oldDemand,r,wrap(0)),b=result(w,d,depotDemand,r,wrap(1))
 assert.deepEqual(b,a,'ordered anchor IDs, exact numeric scores and candidate benefits')
 assert.deepEqual(calls[1],calls[0],'same live source eligibility callback order')
 return b
}
function fractional(){
 const w=blank(World,2,5),p=w.players[0]
 const deltas=[[9,0],[9-1e-7,0],[9+1e-7,0],[9+2e-6,0],[0,9],[6.3,6.3],[6.4,6.4],[-9,0],[0,-9.000002]]
 for(const [i,[dx,dy]] of deltas.entries()){
  const x=40.25+(i%3)*100,y=40.25+(i/3|0)*85
  const depot=w.add(0,'lumber',Math.floor(x+(dx<0?12:-12)),Math.floor(y+(dy<0?2:-2)))
  const crew=[],nodes=[]
  for(const [xx,yy] of [[x,y],[x+dx,y+dy]]){
   const a=w.add(-1,'supply',xx,yy);a.r=1;a.stock=a.initialStock=150;nodes.push(a)
   for(let j=0;j<3;j++)crew.push(w.add(0,'worker',xx-.9,yy+j*.1))
  }
  w.recount()
  for(let j=0;j<crew.length;j++){w.order(crew[j],nodes[j/3|0].x,nodes[j/3|0].y,nodes[j/3|0]);assert.equal(crew[j].source,nodes[j/3|0].id)}
  const d={p,crew,sites:[p.hq,depot]}
  const v=exact(w,d)
  assert.equal(v.scores.length,2,'both actual source groups remain in ranked anchors')
  // Exact fractional coordinates go through the original metric inside
  // the margin; if an axis skips, its true norm cannot qualify.
  if(Math.abs(dx)>9.000001||Math.abs(dy)>9.000001)assert(Math.hypot(dx,dy)>9)
 }
 console.log('Pass: actual fractional/circular 9-tile boundary and conservative margin, exact ordered anchor scores and benefits')
}
function eligibleRows(w,d){
 const drops=d.sites.filter(o=>dropFor({i:d.p.id,carry:1},o)),seen=new Set(),size=capacity(d.p)
 for(const u of d.crew){
  if(!['gather','return'].includes(u.job)||u.resource!==1||u.route.length||u.defending)continue
  const a=w.ids[u.source]
  if(!sourceFor(u,a,1)||a.stock<size*.5||!access(w,u,a))continue
  const haul=Math.min(Infinity,...drops.filter(v=>access(w,u,v)).map(v=>gap(a,v)))
  if(Number.isFinite(haul)&&haul>=7&&haul<=38)seen.add(a.id)
 }
 return seen.size
}
function denseFractional(){
 const {w,districts}=fixture(World,4,260,5)
 for(const [i,d] of districts.entries()){
  const left=i===3?20:0,right=i===3?0:20,a=d.nodes[left],b=d.nodes[right],u=d.crew[right]
  const dx=[9,9+1e-7,9+2e-6,-9-2e-6][i]
  w.footprint(b,j=>{if(w.block[j]===b.id)w.block[j]=0})
  b.x=a.x+dx;b.y=a.y;w.footprint(b,j=>w.block[j]=b.id);w.layoutChanged()
  u.x=b.x-.9;u.y=b.y;w.order(u,b.x,b.y,b)
  assert.equal(u.source,b.id);assert(eligibleRows(w,d)>=256,'dense guard actually eligible')
  assert(exact(w,d).scores.length>0)
 }
 console.log('Pass: actual >=256 eligible dense source groups with fractional 9-tile and margin pairs; exact guarded ordered anchor scores/benefits')
}
function mixed(){
 const w=blank(World,2,5),p=w.players[0]
 for(const [r,k] of ['farm','lumber','mine'].entries()){
  const depot=w.add(0,k,80,40+r*80),rival=w.add(1,k,104,40+r*80)
  const incomplete=w.add(0,k,105,35+r*80,true),dead=w.add(0,k,108,45+r*80);dead.hp=0
  const crew=[],nodes=[]
  for(let j=0;j<12;j++){
   const a=w.node(92+(j%4)*3,34+r*80+(j/4|0)*4,r);nodes.push(a)
   for(let n=0;n<(r===2?3:2);n++)crew.push(w.add(0,'worker',a.x-.9,a.y+n*.1))
  }
  const per=r===2?3:2
  w.recount()
  for(let j=0;j<crew.length;j++){const a=nodes[j/per|0];w.order(crew[j],a.x,a.y,a);assert.equal(crew[j].source,a.id)}
  // Actual live predicates: mixed jobs, returning cargo, protected queue,
  // defending worker, depleted and partly funded source groups.
  crew[0].job='return';crew[0].cargo=capacity(p);crew[0].carry=r
  crew[1].route.push({x:1,y:1});crew[2].defending=true
  nodes[3].stock=0;nodes[3].hp=0;nodes[4].stock=capacity(p)*.5
  const d={p,crew,sites:[p.hq,depot,rival,incomplete,dead]}
  assert(exact(w,d,r,a=>a.id%5!==0).scores.length>0)
 }
 console.log('Pass: mixed Food/Timber/Steel, shared fractional weights, queued/defending/depleted/partial sources and enemy/unfinished/dead depots; exact eligibility order, rankings and benefits')
}
const oldPath=process.argv.find(x=>!x.startsWith('--')&&x!==process.argv[0]&&x!==process.argv[1])
const oldBase=oldPath?pathToFileURL(resolve(oldPath)+'/'):null
function paidFixture(W,demandFn,lotFn,raiseFn){
 const w=new W({players:[{civ:0,bot:true},{civ:2,bot:false}],map:0,size:0,seed:194,mode:0,era:1,resources:2,peace:true},true),p=w.players[0],h=p.hq
 w.owned=w.players.map(v=>v.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const v of w.players){v.stock.fill(5000);w.footprint(v.hq,j=>w.block[j]=v.hq.id)}
 const sx=h.x>w.n/2?-1:1,sy=h.y>w.n/2?-1:1,crew=[]
 for(const [dx,dy] of [[16,3],[19,5],[30,15]]){
  const a=w.node(Math.floor(h.x+sx*dx),Math.floor(h.y+sy*dy),2)
  for(let j=0;j<3;j++){
   const u=w.add(0,'worker',a.x-sx*1.5,a.y+j*.25);crew.push(u);w.order(u,a.x,a.y,a)
  }
 }
 const builder=w.add(0,'worker',h.x+sx*14,h.y+sy*8)
 w.layoutChanged();w.recount()
 const state={sites:[h],workers:[...crew,builder],hands:[builder],hired:new Set(),count:{},city:1}
 const mind={sources:[[],[],[]],guns:[],wellLot:null}
 const demand=demandFn(w,p,state,2,()=>true);assert(demand.anchors.length>=2)
 const spot=lotFn(w,p,mind,state,'mine',demand.anchors[0].a,1.5,6,{ok:v=>demand.benefit(v)>=9,rank:v=>-demand.benefit(v)})
 assert(spot&&w.site('mine',spot,p.id))
 const balance=p.stock.slice();assert(raiseFn(w,p,mind,state,'mine',spot))
 const depot=w.owned.at(-1);assert(depot.planPaid&&depot.build>0)
 assert.deepEqual(p.stock,balance.map((v,i)=>v-(depot.planPaid[i]||0)))
 p.bot=false
 return {w,depot:depot.id}
}
async function timeline(){
 const OldWorld=oldBase?(await import(new URL('sim.mjs',oldBase))).World:World
 const oldEncode=oldBase?(await import(new URL('save.mjs',oldBase))).encode:encode
 const graph=(fn,w)=>deserialize(fn(w))
 const oldDepot=oldBase?(await import(new URL('civilian_depots.mjs',oldBase))).depotDemand:oldDemand
 const oldCity=oldBase?await import(new URL('city.mjs',oldBase)):{lot,raise}
 const pa=paidFixture(OldWorld,oldDepot,oldCity.lot,oldCity.raise),pb=paidFixture(World,depotDemand,lot,raise)
 assert.equal(pa.depot,pb.depot);assert(isDeepStrictEqual(graph(oldEncode,pa.w),graph(encode,pb.w)))
 for(let t=1;t<=800;t++){pa.w.step();pb.w.step();if(t%40===0)assert(isDeepStrictEqual(graph(oldEncode,pa.w),graph(encode,pb.w)),'paid depot exact graph '+t)}
 assert.equal(pb.w.ids[pb.depot].build,0);assert((pb.w.players[0].delivered?.[2]||0)>0)
 console.log('Pass: actual ranked paid mine lot/invoice, construction and delivered steel, exact old World graph every40 ticks')
 for(const [seats,size] of [[2,2],[4,5],[12,5]]){
  const a=fixture(OldWorld,seats,24,size),b=fixture(World,seats,24,size)
  // The prepared real civilian crews are already harvesting, then the
  // actual peaceful computer planner takes control in ordinary Solo.
  for(const f of [a,b])for(const p of f.w.players)if(p.id!==0)p.bot=true
  const check=label=>assert(isDeepStrictEqual(graph(oldEncode,a.w),graph(encode,b.w)),seats+' seats '+label+' complete saved World graph')
  check('initial')
  for(let t=1;t<=160;t++){a.w.step();b.w.step();if(t%20===0)check('tick '+t)}
  assert(b.w.players.filter(p=>p.bot).every(p=>p.mind?.surveyed>0))
  const c=clone(b.w),d=decode(encode(b.w))
  for(let t=0;t<40;t++){a.w.step();b.w.step();c.step();d.step();if(t%10===9){check('continued '+b.w.tick);assert(isDeepStrictEqual(graph(encode,b.w),graph(encode,c)));assert(isDeepStrictEqual(graph(encode,b.w),graph(encode,d)))}}
  console.log('Pass: '+seats+' seats actual peaceful AI timber crews through tick '+b.w.tick+', complete saved graph every20/10 and save/clone')
 }
 const x=fixture(OldWorld,4,256,5),y=fixture(World,4,256,5)
 for(const f of [x,y]){
  for(const p of f.w.players)if(p.id!==0)p.bot=true
  assert(f.districts.every(d=>eligibleRows(f.w,d)===256))
 }
 for(let t=1;t<=40;t++){x.w.step();y.w.step();if(t%10===0)assert(isDeepStrictEqual(graph(oldEncode,x.w),graph(encode,y.w)),'dense peaceful graph '+t)}
 console.log('Pass: actual dense 4-seat 1,024 timber-worker peaceful AI timeline, exact full saved graph every10 ticks')
}
function benchmark(){
 for(const [seats,workers,size] of [[2,50,2],[4,192,5],[4,256,5],[4,500,5],[12,120,5]]){
  const {w,districts}=fixture(World,seats,workers,size),times=[[],[]],fns=[oldDemand,depotDemand]
  assert(districts.every(d=>eligibleRows(w,d)===workers),'exact live source group count')
  for(let n=0;n<24;n++){
   const values=[]
   for(const i of n%2?[1,0]:[0,1]){
    const c=process.cpuUsage();values[i]=districts.map(d=>result(w,d,fns[i]));const t=cpu(c);if(n>=6)times[i].push(t)
   }
   assert.deepEqual(values[1],values[0]);assert(values[0].every(v=>v.scores.length>0))
  }
  console.log(JSON.stringify({seats,workersPerSeat:workers,actualWorkers:seats*workers,groupDemandAndBenefitCpuP50:times.map(med),groupDemandAndBenefitCpuP95:times.map(p95),pairedRatio:med(times[1].map((v,i)=>v/times[0][i])),exactDistricts:24*seats}))
 }
}
if(process.argv.includes('--bench'))benchmark()
else{
 fractional();denseFractional();mixed()
 for(const [seats,size] of [[2,2],[4,5],[12,5]]){
  const {w,districts}=fixture(World,seats,50,size)
  for(const d of districts)assert(exact(w,d).scores.length>0)
 }
 console.log('Pass: actual 2/4/12-seat civilian timber districts, exact ordered anchor and lot-benefit decisions')
 if(!process.argv.includes('--edges'))await timeline()
}
