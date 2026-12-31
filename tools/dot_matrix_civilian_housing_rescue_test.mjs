import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Actual peaceful housing deadlock, ordinary paid House and resumed worker
// recruitment. All terrain/population is prepared once, then normal orders,
// cap accounting, construction and worker queues run the real World.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {access} from '../engine/economy.mjs'
import {buildDistance} from '../engine/construction.mjs'
import {price,types} from '../engine/roster.mjs'
import {recoverHousing} from '../engine/city.mjs'
import {housingRecoveryBuilders,housingRecoveryRoom} from '../engine/civilian_housing_recovery.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
const graph=w=>deserialize(encode(w))
const cmd=(w,p,ids,kind,what='',o={})=>{w.recount();w.command(p.id,{ids:[ids].flat().map(v=>v.id),kind,what,x:Math.round((o.x||0)*100),y:Math.round((o.y||0)*100),target:o.id})}
const until=(w,done,max=400)=>{for(let i=0;i<max;i++){if(done())return i;w.step()}assert.fail('No expected housing event in '+max+' ticks')}
const homes=(w,p)=>w.owned.filter(o=>o.i===p.id&&['home','flats'].includes(o.k)&&o.hp>0)
function fixture(count=2,flags={}){
 const w=new World({mode:0,players:Array.from({length:count},(_,i)=>({civ:i%9,bot:i===0})),seed:41,map:0,size:count===12?5:count===4?2:0,peace:true,era:1,resources:2,pop:100,victory:'conquest',aiTargets:Array.from({length:count},(_,i)=>i===0?50:0),localPlaytestRulesVersion:1,civilianPlanner:1,...flags},true)
 const p=w.players[0],h=p.hq,dir=h.x<w.n/2?1:-1,dy=h.y<w.n/2?1:-1
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 w.layoutChanged();w.recount()
 for(let x=7;x<=20&&p.cap<46;x+=3)for(let y=7;y<=20&&p.cap<46;y+=3){const a=w.snap('home',h.x+dir*x,h.y-dy*y);if(w.site('home',a,0)){w.add(0,'home',a.x,a.y);w.recount()}}
 assert.equal(p.cap,46)
 const crew=[]
 while(crew.length<12){const i=crew.length;crew.push(w.add(0,'worker',h.x+dir*(4+i%6),h.y+dy*(5+Math.floor(i/6))));w.recount()}
 // Entirely civilian population accounting; avoid saturating the normal
 // worker target itself so actual worker production resumes after rescue.
 let vehicles=0;while(p.cap-p.used-p.pending>1){w.add(0,'trade',h.x-dir*(12+vehicles%6),h.y+dy*(10+Math.floor(vehicles/6)));vehicles++;w.recount()}
 const remote=w.snap('flats',h.x+dir*30,h.y+dy*6)
 assert(w.site('flats',remote,0));p.stock=[500,800,500,0,1000]
 const before=p.stock.slice(),spent=p.record.spent
 cmd(w,p,crew[0],'build','flats',remote)
 const orphan=homes(w,p).find(o=>o.k==='flats'&&o.plan&&o.build)
 assert(orphan&&orphan.planPaid);assert.deepEqual(orphan.planPaid,price(p,'flats'));assert.deepEqual(p.stock,before.map((v,j)=>v-(orphan.planPaid[j]||0)));assert(p.record.spent>spent)
 cmd(w,p,crew[0],'stop')
 // Prepared disconnection after paid ordinary plan; retain the actual
 // plan and receipt while making it physically unreachable from the crew.
 const x=Math.floor(orphan.x),y=Math.floor(orphan.y),ring=[]
 for(let yy=y-8;yy<=y+8;yy++)for(let xx=x-8;xx<=x+8;xx++)if(xx===x-8||xx===x+8||yy===y-8||yy===y+8){const j=xx+yy*w.n;w.land[j]=0;ring.push(j)}
 w.layoutChanged();w.recount();assert(crew.every(u=>!access(w,u,orphan,buildDistance)))
 assert.equal(p.cap-p.used-p.pending,1)
 const nearby=w.snap('home',h.x-dir*6,h.y+dy*6);assert(w.site('home',nearby,0)&&crew.some(u=>access(w,u,nearby,buildDistance)))
 const owned=w.owned.filter(o=>o.i===0&&o.hp>0&&o.b),countBy={};for(const o of owned)countBy[o.k]=(countBy[o.k]||0)+1
 const s={sites:owned.slice(),workers:crew,hands:crew.slice(),hired:new Set(),count:countBy},m={limit:50,hold:null,threats:[],rivalLand:()=>false,sources:[[],[],[]],guns:[]}
 return {w,p,h,crew,orphan,ring,nearby,s,m,dir,dy}
}
for(const count of [2,4,12]){
 const r=fixture(count),{w,p,orphan}=r,originalHomes=homes(w,p).length,cap=p.cap,oldBuild=orphan.build,receipt=orphan.planPaid.slice(),workers=r.crew.length
 let newHome,paid=0
 const command=w.command
 // Inspect the actual accepted ordinary paid House at its exact purchase
 // instant; other normal city expenses in the 320-tick run are unrelated.
 w.command=function(i,c){const before=this.owned.length,stock=this.players[i].stock.slice(),held=this.players[i].mind?.hold?.slice(),beforeCap=this.players[i].cap;const v=command.call(this,i,c)
  if(i===0&&c.kind==='build'&&c.what==='home')for(const o of this.owned.slice(before))if(o.i===0&&o.k==='home'&&o.plan&&o.build){
   paid++;newHome=o;assert.deepEqual(o.planPaid,price(p,'home'));assert.deepEqual(p.stock,stock.map((v,j)=>v-(o.planPaid[j]||0)));assert.equal(p.cap,beforeCap)
   if(held)for(let j=0;j<held.length;j++)if(o.planPaid[j])assert(p.stock[j]>=held[j])
  }
  return v
 }
 try{until(w,()=>!!newHome,80)}finally{delete w.command}
 assert.equal(paid,1);assert.equal(p.cap,cap);assert.equal(newHome.build,types.home.time*10)
 assert.deepEqual(orphan.planPaid,receipt);assert.equal(orphan.build,oldBuild);assert(!access(w,r.crew[0],orphan,buildDistance))
 const saved=decode(encode(w)),copied=clone(w)
 assert(isDeepStrictEqual(graph(w),graph(saved))&&isDeepStrictEqual(graph(w),graph(copied)))
 const workerCount=()=>w.owned.filter(o=>o.i===0&&o.k==='worker'&&o.hp>0).length
 const observedPaid=new Set()
 const paidQueue=()=>{
  const queue=w.owned.filter(o=>o.i===0&&o.b&&o.hp>0).flatMap(o=>o.q.filter(q=>q.k==='worker'))
  for(const q of queue){assert.deepEqual(q.paid,price(p,'worker'),'ordinary exact paid worker receipt');observedPaid.add(q.serial)}
  return queue
 }
 const advance=()=>{for(const a of [w,saved,copied])a.step();paidQueue()}
 paidQueue();while(w.tick<320)advance()
 // The latest ordinary producer timing can leave the next already-paid
 // worker in its legitimate queue at t320. Require that real receipt (or
 // already completed additional workers), then allow at most 120 more
 // actual ticks. Capacity, payment and replay checks remain unchanged.
 const pendingAt320=paidQueue()
 assert(workerCount()>workers+1||pendingAt320.length>0,'ordinary paid recruitment already resumed by t320')
 const deadline=w.tick+120
 while(workerCount()<=workers+1&&w.tick<deadline)advance()
 assert(isDeepStrictEqual(graph(w),graph(saved))&&isDeepStrictEqual(graph(w),graph(copied)),'actual housing and recruitment saved replay')
 assert.equal(p.cap,cap+types.home.capacity);assert(!newHome.build);assert.equal(homes(w,p).length,originalHomes+1)
 assert.equal(orphan.build,oldBuild);assert.deepEqual(orphan.planPaid,receipt);assert(orphan.hp>0)
 assert(workerCount()>workers+1,'normal worker recruitment completed beyond the one existing spare slot')
 assert(observedPaid.size>=2,'at least two normal paid worker queue identities observed')
 assert(p.used+p.pending<=p.mind.limit);assert(p.mind.limit===50)
 console.log('Pass:',count,'actual bot paid reachable House, cap 46→54 only after labor, old apartment paid and untouched, worker growth resumed and completed by tick',w.tick,', exact save/clone')
}

function pure(r){return housingRecoveryBuilders(r.w,r.p,r.m,r.s)}
function attempt(r){return recoverHousing(r.w,r.p,r.m,r.s)}
for(const kind of ['human','raw','legacy','watch','remote','scenario','headroom','reserve','no-builder','partial','queued','cargo','field']){
 const r=fixture(),{w,p,crew,s,m}=r
 if(kind==='human')p.bot=false
 if(kind==='raw')delete w.room.localPlaytestRulesVersion
 if(kind==='legacy')delete w.room.civilianPlanner
 if(kind==='watch')w.room.watch=true
 if(kind==='remote')w.room.code='OLD'
 if(kind==='scenario')w.room.scenario={version:1}
 if(kind==='headroom')p.used=p.cap-4
 if(kind==='reserve'){m.hold=[0,p.stock[1]-price(p,'home')[1]+1,0,0,0]}
 if(kind==='no-builder')s.hands=[]
 if(['partial','queued','cargo','field'].includes(kind)){
  const u=crew[0];s.hands=[u]
  const a=w.node(Math.floor(r.h.x+r.dir*5),Math.floor(r.h.y+r.dy*13),1);w.layoutChanged();w.order(u,a.x,a.y,a)
  assert.equal(u.job,'gather')
  if(kind==='partial')u.busy=1
  if(kind==='queued')u.route.push({x:u.x+1,y:u.y})
  if(kind==='cargo')u.cargo=17.5
  if(kind==='field')u.task.field=999 // prepared protected assigned-task sentinel
 }
 const before=p.stock.slice(),spent=p.record.spent,old=homes(w,p).length
 assert.equal(pure(r).length,0,kind);assert(!attempt(r),kind);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent);assert.equal(homes(w,p).length,old)
}
// A paid plan which is reachable by even a presently busy worker must
// remain ordinary credible future housing, rather than an orphan rescue.
{
 const r=fixture(),{w,p,orphan,crew}=r
 for(const j of r.ring)w.land[j]=1;w.layoutChanged()
 assert(crew.some(u=>access(w,u,orphan,buildDistance)))
 assert.equal(pure(r).length,0);assert(!attempt(r))
 const old=homes(w,p).length;assert(crew.some(u=>u.job==='idle'));assert.equal(homes(w,p).length,old)
}
// A differently situated occupied worker on the remote bank still makes
// that paid apartment credible. Do not purchase a second plan merely
// because the worker able to reach the old one is not currently idle.
{
 const r=fixture(),{w,p,orphan,crew}=r,worker=crew[0]
 worker.x=orphan.x+3;worker.y=orphan.y+2;worker.cargo=17.5;worker.job='return';w.layoutChanged()
 assert(access(w,worker,orphan,buildDistance));assert.equal(pure(r).length,0);assert(!attempt(r))
}
// If the only otherwise eligible hand is isolated on too small a patch
// of land for any ordinary reachable House, no plan is purchased.
{
 const r=fixture(),{w,p,h,crew,s,dir,dy}=r,u=crew[0]
 const x=Math.floor(h.x-dir*17),y=Math.floor(h.y+dy*19)
 for(let yy=y-7;yy<=y+7;yy++)for(let xx=x-7;xx<=x+7;xx++)w.land[xx+yy*w.n]=0
 w.land[x+y*w.n]=1;u.x=x+.5;u.y=y+.5;s.hands=[u];w.layoutChanged()
 assert.deepEqual(pure(r),[u]);const before=p.stock.slice(),spent=p.record.spent
 assert(!attempt(r));assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent)
}
// A second ordinary reachable paid but stopped House is also credible.
{
 const r=fixture(),{w,p,crew,nearby}=r
 cmd(w,p,crew[0],'build','home',nearby);const plan=homes(w,p).find(o=>o.k==='home'&&o.plan&&o.build);assert(plan&&plan.planPaid)
 cmd(w,p,crew[0],'stop');const old=homes(w,p).length,spent=p.record.spent
 assert(!attempt(r));assert.equal(homes(w,p).length,old);assert.equal(p.record.spent,spent)
}
// With no idle hand, only a genuinely zero-invested raw gatherer is used.
// Its ordinary task is preserved by the normal bot order and resumed after
// the short House. The paid orphan does not get cancelled or refunded.
{
 const r=fixture(),{w,p,crew,s}=r,u=crew[0]
 const patch=w.node(Math.floor(r.h.x+r.dir*5),Math.floor(r.h.y+r.dy*13),1);w.layoutChanged();w.order(u,patch.x,patch.y,patch);assert.equal(u.job,'gather');assert.equal(u.busy,0)
 const task=u.task,src=u.source;s.hands=[u]
 assert.deepEqual(pure(r),[u]);assert(attempt(r));const home=homes(w,p).find(o=>o.k==='home'&&o.plan&&o.build);assert(home&&u.target===home.id&&u.task===task)
 p.bot=false;until(w,()=>!home.build,500);assert.equal(u.job,'gather');assert.equal(u.task,task);assert.equal(u.source,src)
}
// Stop after the emergency purchase leaves the actual paid foundation;
// no second House can be purchased while that viable foundation exists.
{
 const r=fixture(),{w,p,crew}=r;assert(attempt(r));const home=homes(w,p).find(o=>o.k==='home'&&o.plan&&o.build),u=crew.find(v=>v.target===home.id)
 assert(home&&u);const spent=p.record.spent,receipt=home.planPaid.slice()
 cmd(w,p,u,'stop');assert(!attempt(r));assert.equal(p.record.spent,spent);assert.deepEqual(home.planPaid,receipt)
 p.bot=false;cmd(w,p,crew.find(v=>v!==u),'go','line',home);until(w,()=>!home.build,500);assert.equal(p.record.spent,spent)
}
for(const flags of [{mode:1},{localPlaytestRulesVersion:2},{watch:true},{code:'OLD'},{scenario:{version:1}},{front:true},{city:true},{stress:true},{conquest:true},{regicide:true},{deathMatch:true}])assert(!housingRecoveryRoom({mode:0,localPlaytestRulesVersion:1,civilianPlanner:1,...flags}))
console.log('Pass: excluded room/human, live headroom, held reserves, cargo/queue/partial/field eligibility, viable pending prevention, zero-labor raw task resume and Stop/paid receipt')

for(const seats of [2,4,12])for(const mask of currentSharedMasks){
 const r=fixture(seats),{w,p,crew}=r;markShared(w.room,mask,true)
 const before=p.stock.slice(),spent=p.record.spent,old=homes(w,p).length,routes=crew.map(u=>structuredClone(u.route))
 assert.equal(pure(r).length,0);assert(!attempt(r));assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent);assert.equal(homes(w,p).length,old);assert.deepEqual(crew.map(u=>u.route),routes)
 console.log('Shared negative paid housing',seats,mask)
}
