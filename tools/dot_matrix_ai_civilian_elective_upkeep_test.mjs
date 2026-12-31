import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Paid civilian elective construction with real labor and ordinary Stop.
// No new payment, critical project reorder, or manual/nonlocal changes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mature} from './civilian_research_benchmark.mjs'
import {upkeep} from '../engine/city.mjs'
import {access} from '../engine/economy.mjs'
import {buildDistance} from '../engine/construction.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const current={upkeep,encode,decode,clone}
let old=current
if(process.argv[2]){
 const path=pathToFileURL(resolve(process.argv[2])+'/')
 const src=readFileSync(new URL('city.mjs',path),'utf8').replace(/from '\.\/(.*?)'/g,(_,f)=>`from '${new URL(f,path)}'`)
 const [city,save,copy]=await Promise.all([
  import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {upkeep}').toString('base64')),
  import(new URL('save.mjs',path)),import(new URL('clone.mjs',path))
 ])
 old={upkeep:city.upkeep,...save,clone:copy.clone}
}
function state(w,p){
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={own,sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),hired:new Set()}
 s.hands=s.workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job)&&!(u.fled>w.tick))
 return s
}
function plan(w,p,k){
 const at=p.hq,workers=state(w,p).workers
 let chosen,reach=k==='home'?30:15
 outer:for(let y=-reach;y<=reach;y++)for(let x=-reach;x<=reach;x++){
  const a=w.snap(k,at.x+x,at.y+y)
  if(w.site(k,a,p.id)){
   const u=workers.find(u=>access(w,u,a,buildDistance)&&!u.cargo)
   if(u){chosen={a,u};break outer}
  }
 }
 assert(chosen,'legal '+k+' plan')
 const {a,u}=chosen,before=w.owned.length,stock=p.stock.slice()
 w.command(p.id,{kind:'build',what:k,ids:[u.id],x:a.x*100,y:a.y*100})
 const site=w.owned.slice(before).find(o=>o.i===p.id&&o.k===k)
 assert(site&&site.build>0)
 assert.deepEqual(site.planPaid,price(p,k))
 assert.deepEqual(p.stock,stock.map((v,i)=>v-(price(p,k)[i]||0)))
 return {site,u}
}
function fixture(seats,seed,hard,withHome=false){
 const w=mature(seats,seed,hard,false),p=w.players[1]
 for(const q of w.players)q.bot=false
 // This is a civilian-only controlled town. Remove unrelated opening
 // units and neutral wildlife before the actual construction fixture;
 // no unrelated unit simulation enters the paired replay.
 w.owned=w.owned.filter(u=>u.b||u.k==='worker')
 w.objs=w.objs.filter(u=>u.i<0||u.b||u.k==='worker')
 w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.wild=[];w.carcasses=[];w.recount();w.layoutChanged()
 p.stock=[1000,3000,1500,0,1000]
 const ids=[]
 let home=0
 if(withHome){
  const {site,u}=plan(w,p,'home');home=site.id
  w.command(p.id,{kind:'stop',ids:[u.id]})
 }
 for(const k of ['office','office','office','market']){
  const {site,u}=plan(w,p,k);ids.push(site.id)
  if(k==='market'){
   const full=site.build;let i=0
   while(site.build>full*.2&&i++<1200)w.step()
   assert(site.build>0&&site.build<=full*.2&&!site.plan,'actual paid market did not reach near-complete stage')
  }
  w.command(p.id,{kind:'stop',ids:[u.id]})
 }
 p.bot=true;p.mind={threats:[]}
 Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1})
 assert(ids.slice(0,3).every(id=>w.ids[id].build===560&&w.ids[id].plan))
 return {w,p,ids,home}
}
const targets=(w,s)=>[...s.hired].map(id=>w.ids[id].target)
const exact=(a,b,label)=>assert.deepEqual(deserialize(current.encode(a)),deserialize(old.encode(b)),label)
function run(api,w){
 const p=w.players[1],s=state(w,p),stock=p.stock.slice()
 api.upkeep(w,p,p.mind,s)
 assert.deepEqual(p.stock,stock,'resuming paid sites must not charge again')
 assert(s.hired.size<=3)
 return targets(w,s)
}
let first
for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,81,false]]){
 const prepared=fixture(seats,seed,hard),ids=prepared.ids,market=ids[3],snapshot=current.encode(prepared.w)
 // Start every measured continuation from the same cold saved state;
 // the setup World has already warmed unrelated route-search caches.
 const w=current.decode(snapshot),p=w.players[1]
 if(seats===2)first={snapshot,ids}
 const prior=old.decode(snapshot)
 delete prior.room.civilianPlanner
 assert.deepEqual(run(old,prior),ids.slice(0,3))
 {
  const disabled=current.decode(snapshot);delete disabled.room.civilianPlanner
  assert.deepEqual(run(current,disabled),ids.slice(0,3))
  exact(disabled,prior,'complete exact old default graph after ordinary assignments')
 }
 assert.deepEqual(run(current,w),[market,...ids.slice(0,2)],'one stable lift, no extra assignments')
 // Check full save/clone decision graphs one at a time. Do not keep
 // four large path-search worlds alive during the actual stepping test.
 for(const make of [()=>current.clone(current.decode(snapshot)),()=>current.decode(snapshot)]){
  const g=make()
  assert.deepEqual(run(current,g),[market,...ids.slice(0,2)])
  assert.deepEqual(deserialize(current.encode(g)),deserialize(current.encode(w)),'same paid labor assignment after save/clone')
 }
 // Actual paid construction in the paired candidate and old World.
 // No other bot planning during this isolated interval.
 for(const g of [w,prior])for(const q of g.players)q.bot=false
 const begin=w.tick
 let early=0
 for(let i=0;i<700;i++){
  w.step();prior.step()
  if(!w.ids[market].build){early=w.tick;break}
 }
 assert(early&&prior.ids[market].build>0,'prior almost-complete market should remain unfinished')
 // Legacy may resume the same ordinary project on its next upkeep
 // once previous assignments cover its old priorities.
 const p0=prior.players[1];p0.bot=true;run(old,prior);p0.bot=false
 let late=0
 for(let i=0;i<700;i++){prior.step();if(!prior.ids[market].build){late=prior.tick;break}}
 assert(late>early,'actual legacy completion should happen later')
 console.log(`Civilian seats ${seats}: actual paid market completes ${early-begin} ticks vs legacy ${late-begin}, no extra assignments or payments`)
}
// Strict nonlocal/raw contexts retain complete prior graph.
for(const [label,change] of [
 ['raw marker',w=>delete w.room.localPlaytestRulesVersion],['wrong version',w=>w.room.localPlaytestRulesVersion=2],
 ['wrong marker',w=>w.room.civilianPlanner=true],['default',w=>delete w.room.civilianPlanner],
 ['Watch',w=>w.room.watch=true],['online',w=>w.room.code='old'],['scenario',w=>w.room.scenario=true],
 ['mode',w=>w.room.mode=1],['missing mode',w=>delete w.room.mode],['alternate victory',w=>w.room.victory='hill'],
 ['script city',w=>w.room.city=true],['script stress',w=>w.room.stress=true],['human',w=>w.players[1].bot=false]
]){
 const a=current.decode(first.snapshot),b=old.decode(first.snapshot);change(a);change(b)
 assert.deepEqual(run(current,a),run(old,b),label)
 exact(a,b,label+' full exact prior graph')
}
// An already assigned or queued candidate is covered; no duplicate.
for(const queued of [false,true]){
 const w=current.decode(first.snapshot),p=w.players[1],market=w.ids[first.ids[3]],u=state(w,p).hands[0]
 if(queued)w.command(p.id,{kind:'go',what:'line',ids:[u.id],target:market.id,x:market.x*100,y:market.y*100,queue:true})
 else w.order(u,market.x,market.y,market)
 const s=state(w,p)
 current.upkeep(w,p,p.mind,s)
 assert(!targets(w,s).includes(market.id),'covered market is not hired twice')
}
// Entirely unreachable current layout: the near-complete facility is
// not promoted or assigned by either planner. No route shortcuts.
{
 const a=current.decode(first.snapshot),b=old.decode(first.snapshot)
 for(const w of [a,b]){w.land.fill(0);w.layoutChanged()}
 assert.deepEqual(run(current,a),run(old,b))
 exact(a,b,'unreachable construction full prior graph')
}
// A real paid critical housing plan created before elective work
// keeps its original scan slot in both actual planners.
{
 const {w,p,ids,home}=fixture(2,151,false,true),s=state(w,p)
 const stock=p.stock.slice(),original=s.sites.map(a=>a.id)
 current.upkeep(w,p,p.mind,s)
 assert.deepEqual(targets(w,s),[home,ids[3],ids[0]])
 assert.deepEqual(s.sites.map(a=>a.id),original)
 assert.deepEqual(p.stock,stock)
}
console.log('Pass: actual peaceful elective upkeep completion earlier, max3 stable essential slots, exact default and queue/coverage/blocked/legacy, real paid labor and saved clone (2/4/12)')

for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,81,false]])for(const mask of currentSharedMasks){
 const f=fixture(seats,seed,hard);markShared(f.w.room,mask,true);const ids=f.ids,market=ids[3],before=f.p.stock.slice()
 const targets_=run(current,f.w);assert(!targets_.includes(market));assert.deepEqual(f.p.stock,before)
 console.log('Shared legacy elective priority',seats,mask)
}
