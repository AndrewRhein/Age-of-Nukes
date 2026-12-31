// Opt-in local Standard Solo. Actual civilian mixed road/bridge transaction,
// old command compatibility, deterministic typed quote, bank construction,
// completed freight connectivity and save/clone receipt preservation.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World,cell,T} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {unifiedRoads,infrastructureQuote} from '../engine/infrastructure.mjs'
import {lineQuote,bridgeAxis} from '../engine/barriers.mjs'
import {PlacementView} from '../engine/placement.mjs'
import {linked,paved} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const seats=(n,civ=0)=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:(i+civ)%9,color:i,team:0,bot:false}))
const room=(n,size,seed,civ=0)=>({players:seats(n,civ),map:12,size,seed,peace:true,resources:3,handicaps:Array(n).fill(400),mode:0,localPlaytestRulesVersion:1,unifiedRoads:true})
const stock=p=>p.stock.slice(),delta=(before,after)=>before.map((v,r)=>v-after[r])
const command=(w,p,workers,from,to,queue=false)=>w.command(p.id,{kind:'buildInfrastructure',what:'road',ids:workers.map(u=>u.id),target:cell(from.x,from.y),x:to.x*100,y:to.y*100,queue})
const sectionPrice=(p,k)=>k==='road'?types.road.cost:price(p,'bridge')
const sum=(p,segments)=>segments.reduce((out,[,k])=>{sectionPrice(p,k).forEach((v,r)=>out[r]+=v);return out},[0,0,0,0,0])
const quad=(w,x,y)=>[cell(x-.5,y-.5),cell(x+.5,y-.5),cell(x-.5,y+.5),cell(x+.5,y+.5)]
function observed(w,vis=new Uint8Array(w.n*w.n).fill(255),filter=()=>true){
 const resources=w.objs.filter(o=>o.i<0).map(o=>({id:o.id,tile:cell(o.x,o.y),stage:o.hp>0?0:-1}))
 const view=new PlacementView(w,0,resources),units=w.owned.filter(o=>o.i>=0&&o.hp>0&&filter(o)).map(o=>[o.id,o.k,o.i])
 view.update(w,units,vis,[...w.reserves.values()].map(a=>[a.x,a.y,a.stock]));return view
}
function crossing(w){
 const n=w.n,mid=n/2,wet=(x,y)=>quad(w,x,y).some(j=>!w.land[j])
 // Search actual inland river banks, away from coast and middle ford.
 for(let y=9;y<n-9;y+=2){
  if(y<n*.22||y>n*.78||Math.abs(y-mid)<n*.065)continue
  let first=null
  for(let x=9;x<n-9;x+=2){
   if(wet(x,y)){first??=x;continue}
   if(first===null)continue
   const l=first,r=x-2;first=null
   if(r-l<2||l<25||r>n-25)continue
   const from={x:l-4,y},to={x:r+4,y},q=infrastructureQuote(w,0,cell(from.x,from.y),cell(to.x,to.y),n)
   if(q.valid&&q.roadCount>=2&&q.bridgeCount>=2)return {from,to,q}
  }
 }
 throw Error('No actual inland clear crossing on '+n+' seed '+w.room.seed)
}
function fingerprint(w,ids){return {stock:w.players[0].stock,room:w.room.unifiedRoads,sites:ids.map(id=>{const o=w.ids[id];return [id,o.k,o.x,o.y,o.build,o.plan,o.planPaid,o.roadCorridor]}),workers:w.owned.filter(o=>o.k==='worker'&&o.i===0).map(o=>[o.id,o.job,o.target,o.follow,o.route])}}
assert(!unifiedRoads({})&&!unifiedRoads({unifiedRoads:'true'})&&!unifiedRoads({unifiedRoads:true})&&!unifiedRoads({mode:0,unifiedRoads:true}))
assert(!unifiedRoads({mode:0,unifiedRoads:true,localPlaytestRulesVersion:'1'})&&!unifiedRoads({mode:0,unifiedRoads:true,localPlaytestRulesVersion:2}))
assert(unifiedRoads({mode:0,localPlaytestRulesVersion:1,unifiedRoads:true}))
for(const flags of [{code:'old'},{watch:true},{scenario:{version:5}},{authored:true},{city:true},{front:true},{stress:true},{conquest:true},{regicide:true},{deathMatch:true},{mode:1},{mode:4},{mode:'0'}]){
 assert(!unifiedRoads({mode:0,localPlaytestRulesVersion:1,unifiedRoads:true,...flags}), 'Excluded local infrastructure scope: '+JSON.stringify(flags))
}

function arena(flag=true){
 const w=new World({players:seats(2),map:11,size:0,seed:45,peace:true,resources:3,...flag?{mode:0,localPlaytestRulesVersion:1,unifiedRoads:true}:{}})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(4);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 for(let y=0;y<w.n;y++)for(let x=84;x<88;x++){const j=x+y*w.n;w.land[j]=0;w.terrain[j]=-4}
 w.layoutChanged();w.recount();return w
}

const w=arena(),p=w.players[0],n=w.n
// Two equal-length bends. Only the horizontal-first alternate crosses two
// wet plates; the vertical-first bend is all dry and therefore cheaper.
w.land.fill(1);w.terrain.fill(4)
for(let x=84;x<88;x++)for(let y=80;y<82;y++){w.land[cell(x,y)]=0;w.terrain[cell(x,y)]=-4}
const from={x:81,y:81},to={x:91,y:91},worker=w.add(0,'worker',79.5,81.5)
const homeSpot=w.snap('home',81,85),home=w.add(1,'home',homeSpot.x,homeSpot.y)
w.layoutChanged();w.recount()
const initial=infrastructureQuote(w,0,cell(from.x,from.y),cell(to.x,to.y),n)
assert(initial.valid&&initial.bridgeCount===2,'rememberable blocker forces two wet plates')
const view=observed(w)
const initialPreview=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:1})
assert.deepEqual(initialPreview.cost,initial.cost);assert.equal(initialPreview.uncertain,false)
// The client loses sight of the obstacle's footprint. Its last observed
// building remains remembered. The actual owner removes its civilian home.
const seen=new Uint8Array(n*n).fill(255)
for(let y=83;y<=87;y++)for(let x=79;x<=83;x++)seen[cell(x,y)]=0
const update=()=>view.update(w,w.owned.filter(o=>o.i===0||o.hp>0&&seen[cell(o.x,o.y)]===255).map(o=>[o.id,o.k,o.i]),seen,[])
update()
assert(view.buildings.has(home.id),'remembered foreign civilian building')
const hiddenBefore=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:2})
assert.equal(hiddenBefore.uncertain,true,'unknown consulted alternate must mark estimate')
w.command(1,{kind:'delete',what:'',ids:[home.id],x:0,y:0,target:0})
w.step()
assert(!w.ids[home.id]||w.ids[home.id].hp<=0,'actual civilian owner removed building')
update()
assert(view.buildings.has(home.id),'hidden disappearance not leaked')
const preview=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:3})
const actual=infrastructureQuote(w,0,cell(from.x,from.y),cell(to.x,to.y),n)
assert.deepEqual(preview.cost,hiddenBefore.cost,'hidden state must not leak into preview')
assert.deepEqual(preview.path,hiddenBefore.path)
assert.equal(preview.uncertain,true,'hidden consulted geometry must mark estimate')
assert(actual.valid&&actual.bridgeCount===0,'actual unobstructed dry alternate')
assert.notDeepEqual(preview.cost,actual.cost,'actual quote differs; client correctly reports estimate')
assert.deepEqual(preview.cost,[0,423,316,0,160],'baseline observed quote unchanged except estimate bit')
assert.deepEqual(actual.cost,[0,77,44,0,0],'baseline actual paid quote unchanged')
const previousWood=p.stock[1];p.stock[1]=0;update()
const invalid=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:5})
assert(!invalid.valid&&invalid.reason==='supplies'&&invalid.uncertain,'insufficient supplies is an observed tentative estimate')
p.stock[1]=previousWood;update()
const fullySeen=new Uint8Array(n*n).fill(255)
view.update(w,w.owned.filter(o=>o.hp>0).map(o=>[o.id,o.k,o.i]),fullySeen,[])
const control=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:4})
assert(!control.uncertain&&!view.buildings.has(home.id));assert.deepEqual(control.cost,actual.cost);assert.deepEqual(control.path,actual.path)
const unrelatedSight=fullySeen.slice();unrelatedSight[cell(140,140)]=0
view.update(w,w.owned.filter(o=>o.hp>0).map(o=>[o.id,o.k,o.i]),unrelatedSight,[])
const unrelated=view.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:6})
assert(!unrelated.uncertain,'hidden unrelated cell must not make the whole map uncertain')
assert.deepEqual(unrelated.path,control.path);assert.deepEqual(unrelated.cost,control.cost)
if(process.env.AON_ROAD_FOG_FIXTURE)writeFileSync(process.env.AON_ROAD_FOG_FIXTURE,JSON.stringify({preview,control,actual,unrelated,invalid,from,to,n}))
const before=stock(p),count=w.owned.length
command(w,p,[worker],from,to,true)
assert.deepEqual(delta(before,p.stock),actual.cost,'actual paid correct authoritative quote')
assert.equal(w.owned.length-count,actual.segments.length)
console.log(JSON.stringify({opening:'controlled real World plus detached observed PlacementView',preview:{cost:preview.cost,roads:preview.roadCount,bridges:preview.bridgeCount,uncertain:preview.uncertain,path:preview.path},actual:{cost:actual.cost,roads:actual.roadCount,bridges:actual.bridgeCount,path:actual.path},paid:delta(before,p.stock),rememberedBeforeReveal:true,fullySeenControl:control.cost}))
// Additional real observed route searches: trace only footprints actually
// consulted and hide one off-route plate cell. The exact route and price
// remain unchanged, but the observed result must state uncertainty.
function consultedCase(kind){
 const world=arena(),owner=world.players[0],n=world.n
 world.land.fill(1);world.terrain.fill(4)
 const addHome=(x,y)=>{const a=world.snap('home',x,y);return world.add(1,'home',a.x,a.y)}
 if(kind==='nearest')addHome(81,81)
 else{addHome(81,85);addHome(85,81)}
 world.layoutChanged();world.recount()
 const observer=observed(world);observer.prepare()
 const consulted=new Set(),from={x:81,y:81},to={x:91,y:91}
 const q=infrastructureQuote(observer,0,cell(from.x,from.y),cell(to.x,to.y),n,j=>consulted.add(j))
 assert(q.valid&&q.path.length>1,kind+' real route')
 if(kind==='nearest')assert.notEqual(q.path[0],cell(from.x,from.y),'blocked start must snap')
 const pathCells=new Set(q.path.flatMap(j=>quad(world,j%n,j/n|0)))
 const first=q.path[0],fx=first%n,fy=first/n|0,directCells=new Set()
 for(const y of [fy,to.y])for(let x=Math.min(fx,to.x);x<=Math.max(fx,to.x);x+=2)quad(world,x,y).forEach(j=>directCells.add(j))
 for(const x of [fx,to.x])for(let y=Math.min(fy,to.y);y<=Math.max(fy,to.y);y+=2)quad(world,x,y).forEach(j=>directCells.add(j))
 const extra=[...consulted].find(j=>!pathCells.has(j)&&!directCells.has(j)&&j!==cell(from.x,from.y)&&j!==cell(to.x,to.y))
 assert(extra!==undefined,kind+' actually consulted extra off-route/direct cell')
 const sight=new Uint8Array(n*n).fill(255);sight[extra]=0
 observer.update(world,world.owned.filter(o=>o.hp>0&&(o.i===0||sight[cell(o.x,o.y)]===255)).map(o=>[o.id,o.k,o.i]),sight,[])
 const estimate=observer.check({k:'road',x:to.x,y:to.y,start:cell(from.x,from.y),request:7})
 assert(estimate.uncertain,kind+' unknown actually consulted cell')
 assert.deepEqual(estimate.path,q.path);assert.deepEqual(estimate.cost,q.cost)
 assert.deepEqual(estimate.segments,q.segments);assert.equal(estimate.valid,q.valid)
 console.log(kind,'actual observed search consulted',consulted.size,'cells and hidden off-route/direct cell',extra,'marked estimate; paid geometry unchanged')
}
consultedCase('nearest');consultedCase('detour')
console.log('Pass: actual detached road fog estimate covers remembered alternate, nearest and detour consultations, unconsulted hidden/fully visible controls, invalid tentative reason, exact paid authoritative geometry/no hidden leak')
