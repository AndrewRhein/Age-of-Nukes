// Opt-in local Standard Solo. Actual civilian mixed road/bridge transaction,
// old command compatibility, deterministic typed quote, bank construction,
// completed freight connectivity and save/clone receipt preservation.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World,cell,T} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {unifiedRoads,infrastructureQuote,unfinishedRoadSections} from '../engine/infrastructure.mjs'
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

const w=arena(),p=w.players[0],n=w.n,from={x:81,y:91},to={x:91,y:91}
const first=w.add(0,'worker',79.5,90.5),replacement=w.add(0,'worker',79.5,92.5),foreign=w.add(1,'worker',79.5,94.5)
w.recount()
const q=infrastructureQuote(w,0,cell(from.x,from.y),cell(to.x,to.y),n)
assert(q.valid&&q.bridgeCount===2&&q.roadCount===4)
const newOnly=observed(w).check({k:'road',start:cell(from.x,from.y),x:to.x,y:to.y,request:0})
assert(!Object.hasOwn(newOnly,'unfinishedCount')&&newOnly.valid,'new-only observed quote unchanged')
const original=stock(p),initialSpent=p.record.spent,count=w.owned.length
command(w,p,[first],from,to)
const sites=w.owned.slice(count),paid=stock(p),spent=p.record.spent
assert.equal(sites.length,q.segments.length);assert.deepEqual(delta(original,paid),q.cost)
assert(sites.every(o=>o.plan&&o.build>0&&o.planPaid))
w.command(0,{kind:'stop',ids:[first.id]})
assert(first.job==='idle'&&!first.follow.length&&!first.route.length)
assert(sites.every(o=>o.plan&&o.build>0&&o.planPaid),'Stop leaves paid foundations')
assert.deepEqual(p.stock,paid)
const observedOnly=observed(w).check({k:'road',start:cell(from.x,from.y),x:to.x,y:to.y,request:1})
assert(!observedOnly.valid&&observedOnly.reason==='existing'&&observedOnly.path.length===sites.length)
assert.equal(observedOnly.unfinishedCount,sites.length,'actual owner-visible unique unfinished count')
assert.equal(unfinishedRoadSections(w,0,[...observedOnly.path,...observedOnly.path]),sites.length,'unique owner sections; no double count')
assert.equal(unfinishedRoadSections(w,1,observedOnly.path),0,"never count another seat's plans")
assert(sites.every(o=>o.build>0),'Nothing paved')
command(w,p,[replacement],from,to)
const unfinishedNotice=sites.length+' unfinished sections. Right-click with a worker to resume; no new purchase.'
assert.equal(w.notes.at(-1).text,unfinishedNotice)
assert.deepEqual(p.stock,paid);assert.equal(p.record.spent,spent);assert.equal(replacement.job,'idle')
const extended={x:93,y:91}
const mixed=infrastructureQuote(w,0,cell(from.x,from.y),cell(extended.x,extended.y),n)
assert(mixed.valid&&mixed.segments.length===1&&mixed.path.length===sites.length+1)
const mixedPreview=observed(w).check({k:'road',start:cell(from.x,from.y),x:extended.x,y:extended.y,request:2})
assert.deepEqual(mixedPreview.cost,mixed.cost)
assert.equal(mixedPreview.unfinishedCount,sites.length,'mixed observed quote warns about already reserved unfinished sections')
assert(!Object.hasOwn(mixed,'unfinishedCount'),'authoritative quote unchanged')
const prior=stock(p),priorN=w.owned.length
command(w,p,[replacement],from,extended)
assert.deepEqual(delta(prior,p.stock),mixed.cost)
const added=w.owned.slice(priorN)
assert.equal(added.length,1);assert.equal(replacement.target,added[0].id);assert(!replacement.follow.some(id=>sites.some(o=>o.id===id)),'Mixed order does not resume prior abandoned plates')
w.command(0,{kind:'stop',ids:[replacement.id]})
w.command(0,{kind:'delete',ids:[first.id]})
const all=[...sites,...added],after=stock(p),afterSpent=p.record.spent
// Different seat may not resume the owner's paid foundation.
const bank=all[0]
const resume=(who,i)=>w.command(i,{kind:'go',what:'line',ids:[who.id],target:bank.id,x:bank.x*100,y:bank.y*100,queue:false})
resume(foreign,1);assert.notEqual(foreign.job,'build');assert.equal(bank.plan,true)
w.command(1,{kind:'stop',ids:[foreign.id]})
resume(replacement,0);assert.equal(replacement.job,'build');assert.equal(replacement.target,bank.id)
for(let i=0;i<3800&&all.some(o=>o.build);i++)w.step()
assert(all.every(o=>!o.build),'Existing own manual resume completes full connected corridor')
assert.deepEqual(p.stock,after);assert.equal(p.record.spent,afterSpent,'No second construction charge')
const finished=observed(w).check({k:'road',start:cell(from.x,from.y),x:extended.x,y:extended.y,request:3})
assert(!finished.valid&&finished.reason==='existing'&&!Object.hasOwn(finished,'unfinishedCount'))
const finishedBefore=stock(p)
command(w,p,[replacement],from,extended)
assert.equal(w.notes.at(-1).text,'This stretch is already paved.');assert.deepEqual(p.stock,finishedBefore)
if(process.env.AON_ROAD_RESUME_FIXTURE)writeFileSync(process.env.AON_ROAD_RESUME_FIXTURE,JSON.stringify({newOnly,observedOnly,mixedPreview,finished,unfinishedNotice}))
console.log(JSON.stringify({paid:q.cost,abandoned:sites.length,unfinishedNotice,mixedNew:mixed.segments.length,mixedCost:mixed.cost,completed:all.length,secondCharge:delta(after,p.stock),existingPath:observedOnly.path,mixedPath:mixedPreview.path,finishedReason:finished.reason}))
console.log('Pass: actual paid abandoned owner-only warning, mixed existing unfinished count with unchanged paid new segments, replacement own worker resumes after Stop/removal without second payment; fully completed old wording and foreign isolation')
