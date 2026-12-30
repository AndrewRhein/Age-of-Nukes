// Exact civilian food-field distance reuse only. Actual ordinary worker
// orders, paid finite plots, no combat, no timing floor or resource credit.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const oldArg=process.argv.find(x=>!x.startsWith('--')&&x!==process.argv[0]&&x!==process.argv[1])
const oldURL=oldArg?pathToFileURL(resolve(oldArg)+'/'):null
async function api(base){
 const get=p=>import(new URL(p,base))
 const [sim,city,save,economy,cloning,finite,roster]=await Promise.all(['sim.mjs','city.mjs','save.mjs','economy.mjs','clone.mjs','finite_farms.mjs','roster.mjs'].map(get))
 return {...sim,employ:city.employ,encode:save.encode,decode:save.decode,access:economy.access,clone:cloning.clone,finiteFarms:finite.finiteFarms,price:roster.price}
}
const next=await api(new URL('../engine/',import.meta.url)),old=oldURL?await api(oldURL):next
const graph=(a,w)=>deserialize(a.encode(w))
const cpu=c=>{const t=process.cpuUsage(c);return(t.user+t.system)/1000}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return(s[(s.length-1)/2|0]+s[s.length/2|0])/2}
const p95=a=>[...a].sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1]
function fixture(a,seats,workers,plots,barns,size,local=false){
 const room={players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),map:0,size,seed:301,mode:0,era:1,peace:true}
 if(local)Object.assign(room,{localPlaytestRulesVersion:1,finiteFarmRules:1,civilianPlanner:1})
 const w=new a.World(room,true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 const districts=[]
 for(const p of w.players){
  const i=p.id,X=seats===12?15+(i%3)*140:25+(i%2)*(seats===2?120:180),Y=seats===12?15+(i/3|0)*105:25+(i/2|0)*180
  p.hq.x=X;p.hq.y=Y;p.stock=[0,5000,5000,0,5000];w.footprint(p.hq,j=>w.block[j]=p.hq.id)
  const barnsList=[],fields=[],crew=[]
  for(let j=0;j<barns;j++)barnsList.push(w.add(i,'farm',X+10+(j%10)*6,Y+(j/10|0)*6))
  for(let j=0;j<plots;j++)fields.push(w.add(i,'field',X+5+(j%20)*5,Y+25+(j/20|0)*5))
  for(let j=0;j<workers;j++)crew.push(w.add(i,'worker',X+3+(j%25)*4+.5,Y+85+(j/25|0)%12*.35))
  districts.push({p,fields,crew,barnsList})
 }
 w.layoutChanged();w.recount()
 for(const d of districts){
  for(let j=0;j<Math.min(d.crew.length,Math.floor(d.fields.length/3));j++){
   const u=d.crew[j],f=d.fields[j];w.order(u,f.x,f.y,f);assert.equal(u.job,'gather')
  }
  if(d.crew.length)assert(a.access(w,d.crew[0],d.p.hq))
  d.p.bot=!local||d.p.id!==0
 }
 w.tick=100
 if(local)assert(a.finiteFarms(w.room))
 return {a,w,districts}
}
function state(w,p,override){
 const s={sites:w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0),workers:w.owned.filter(o=>o.i===p.id&&o.k==='worker'&&o.hp>0)}
 return {p,s:override?override(s):s,m:{want:[5000,330,220],sources:[[],[],[]],threats:[],moved:w.tick}}
}
function actualEmploy(f,override){
 const {a,w}=f,states=w.players.filter(p=>p.bot).map(p=>state(w,p,override&&((s)=>override(s,p))))
 for(const {p,s,m} of states)a.employ(w,p,m,s)
 return states.map(({m})=>m)
}
function same(a,b,label,override){
 const ma=actualEmploy(a,override),mb=actualEmploy(b,override)
 assert(isDeepStrictEqual(graph(a.a,a.w),graph(b.a,b.w)),label+' complete saved World graph')
 assert.deepEqual(mb,ma,label+' exact civilian planner data')
}
function resetCrew(f){
 const {w}=f
 for(const u of w.owned.filter(o=>o.k==='worker')){
  w.idle(u);w.clearRoute(u);u.task=null;u.source=0;u.cargo=0
 }
}
function relocate(w,o,dx,dy){
 const grid=o.k==='field'?w.fields:w.block
 w.footprint(o,j=>{if(grid[j]===o.id)grid[j]=0})
 o.x+=dx;o.y+=dy;w.footprint(o,j=>grid[j]=o.id);w.layoutChanged()
}
function remove(w,o){
 const grid=o.k==='field'?w.fields:w.block
 w.footprint(o,j=>{if(grid[j]===o.id)grid[j]=0})
 o.hp=0;w.owned=w.owned.filter(v=>v!==o);w.objs=w.objs.filter(v=>v!==o);delete w.ids[o.id];w.layoutChanged()
}
function dynamic(){
 const a=fixture(old,2,18,12,4,2),b=fixture(next,2,18,12,4,2)
 same(a,b,'initial fractional-ready ordinary field assignment')
 for(const f of [a,b]){
  resetCrew(f)
  const w=f.w,d=f.districts[0]
  relocate(w,d.barnsList[0],3.125,1.25);relocate(w,d.fields[0],.25,.125)
  d.barnsList[1].hp=0;remove(w,d.barnsList[2]);remove(w,d.fields[1]);d.fields[2].hp=0
  w.add(0,'farm',d.barnsList[0].x+7.5,d.barnsList[0].y+2.25)
  w.recount()
  assert.equal(w.tick,100,'same-tick separate invocation')
 }
 same(a,b,'same-tick fresh distance, moved/fractional/dead/missing field or drop and appended depot')
 for(const f of [a,b])resetCrew(f)
 same(a,b,'zero food drops',s=>({...s,sites:s.sites.filter(o=>o.k==='field')}))
 for(const f of [a,b])resetCrew(f)
 same(a,b,'zero fields',s=>({...s,sites:s.sites.filter(o=>o.k!=='field')}))
 console.log('Pass: same-tick separate employ calls, actual moved/fractional/dead/missing/appended food depots/fields, zero fields/drops, exact live order and saved graphs')
}
function finiteOrphan(){
 const a=fixture(old,2,3,1,1,2,true),b=fixture(next,2,3,1,1,2,true)
 for(const f of [a,b]){
  const d=f.districts[1],field=d.fields[0],p=d.p
  p.stock.fill(5000);field.stock=0;field.crop=0;field.labor=0
  assert(Number.isFinite(field.fieldCapacity)&&field.fieldCapacity>0)
  d.crew[0].x=field.x-.5;d.crew[0].y=field.y
 }
 same(a,b,'finite orphan idle choice')
 const assigned=f=>f.districts[1].crew.filter(u=>u.task?.field===f.districts[1].fields[0].id)
 assert.equal(assigned(a).length,1);assert.equal(assigned(b).length,1)
 const spent=[a,b].map(f=>f.districts[1].p.record.spent)
 const prices=[a,b].map(f=>f.a.price(f.districts[1].p,'field'))
 for(const f of [a,b])f.districts[1].p.bot=false
 let paid=false
 for(let t=0;t<400;t++){
  a.w.step();b.w.step()
  assert(isDeepStrictEqual(graph(a.a,a.w),graph(b.a,b.w)),'finite paid orphan step '+t)
  if(b.districts[1].fields[0].planPaid){
   assert.deepEqual(b.districts[1].fields[0].planPaid,prices[1])
   assert.equal(b.districts[1].p.record.spent-spent[1],prices[1].reduce((x,y)=>x+y,0));paid=true
  }
  if(paid&&!b.districts[1].fields[0].build&&b.districts[1].fields[0].stock>0)break
 }
 assert(paid&&b.districts[1].fields[0].stock>0,'real paid finite replant completed')
 console.log('Pass: actual opted-in orphan finite field one live assignment, exact paid crop receipt/replant and complete graph every step')
}
async function timeline(){
 for(const local of [false,true])for(const [seats,size] of [[2,2],[4,5],[12,5]]){
  const a=fixture(old,seats,24,12,3,size,local),b=fixture(next,seats,24,12,3,size,local)
  const check=label=>assert(isDeepStrictEqual(graph(a.a,a.w),graph(b.a,b.w)),seats+' seats '+local+' '+label+' exact complete saved World')
  check('initial')
  for(let t=1;t<=120;t++){a.w.step();b.w.step();if(t%20===0)check('tick '+t)}
  const c=next.clone(b.w),d=next.decode(next.encode(b.w));next.useSize(b.w.n)
  for(let t=0;t<40;t++){
   a.w.step();b.w.step();c.step();d.step()
   if(t%10===9){check('continued '+b.w.tick);assert(isDeepStrictEqual(graph(next,b.w),graph(next,c)));assert(isDeepStrictEqual(graph(next,b.w),graph(next,d)))}
  }
  assert(b.w.players.filter(p=>p.bot).every(p=>p.mind?.surveyed>0))
  console.log('Pass: '+seats+' seats actual peaceful AI '+(local?'opted-in finite/planner':'default')+' timeline through '+b.w.tick+', exact complete saved graphs every20/10 and save/clone')
 }
}
function bench(){
 for(const [seats,workers,plots,barns,size] of [[2,1,1,1,2],[2,50,30,4,2],[4,500,180,20,5],[12,120,60,8,5]]){
  const f=fixture(old,seats,workers,plots,barns,size),start=old.encode(f.w),apis=[old,next],times=[[],[]],assigned=[]
  for(let n=0;n<12;n++){
   const worlds=apis.map(a=>{const w=a.decode(start);a.useSize(w.n);return {a,w}}),out=[]
   for(const i of n%2?[1,0]:[0,1]){
    const c=process.cpuUsage(),m=actualEmploy(worlds[i]),elapsed=cpu(c)
    if(n>=4)times[i].push(elapsed)
    out[i]={graph:graph(apis[i],worlds[i].w),m,assigned:worlds[i].w.owned.filter(o=>o.k==='worker'&&o.job==='gather').length}
   }
   assert(isDeepStrictEqual(out[1].graph,out[0].graph),'paired benchmark complete saved World')
   assert.deepEqual(out[1].m,out[0].m);assert.equal(out[1].assigned,out[0].assigned);assigned.push(out[0].assigned)
   global.gc?.()
  }
  console.log(JSON.stringify({seats,workersPerSeat:workers,fieldsPerSeat:plots,foodDepotsPerSeat:barns+1,assignedActual:assigned[0],exactWorlds:12,cpuP50:times.map(med),cpuP95:times.map(p95),pairedRatio:med(times[1].map((v,i)=>v/times[0][i]))}))
 }
}
if(process.argv.includes('--bench')){assert(oldURL,'Provide frozen old engine for paired timing');bench()}
else{
 dynamic();finiteOrphan()
 for(const local of [false,true])for(const [seats,size] of [[2,2],[4,5],[12,5]]){
  const a=fixture(old,seats,50,30,4,size,local),b=fixture(next,seats,50,30,4,size,local)
  same(a,b,seats+' seats actual generated field planning '+local)
 }
 console.log('Pass: actual direct 2/4/12 default and local field workforce decisions, complete saved graphs and planner data')
 if(!process.argv.includes('--edges'))await timeline()
}
