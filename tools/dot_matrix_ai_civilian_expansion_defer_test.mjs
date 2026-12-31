import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Civilian town expansion: a temporary empty builder pool must not
// permanently blacklist an otherwise legal economic resource anchor.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mature} from './civilian_research_benchmark.mjs'
import {expand} from '../engine/city.mjs'
import {landTest} from '../engine/commander.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const current={mature,expand,landTest,price,clone,encode,decode}
let old=current
// Optional frozen prior engine: export the exact previously private
// function in memory, leaving its source and behavior unchanged.
if(process.argv[2]){
 const path=pathToFileURL(resolve(process.argv[2])+'/')
 const src=readFileSync(new URL('city.mjs',path),'utf8').replace(/from '\.\/(.*?)'/g,(_,f)=>`from '${new URL(f,path)}'`)
 const [city,bench,commander,roster,copy,save]=await Promise.all([
  import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {expand}').toString('base64')),
  import(new URL('../tools/civilian_research_benchmark.mjs',path)),
  import(new URL('commander.mjs',path)),import(new URL('roster.mjs',path)),
  import(new URL('clone.mjs',path)),import(new URL('save.mjs',path))
 ])
 old={mature:bench.mature,expand:city.expand,landTest:commander.landTest,price:roster.price,clone:copy.clone,...save}
}
const state=(w,p,ready=false)=>{
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={own,sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),count:{},done:{},hands:[],hired:new Set(),age:6}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}
 if(ready)s.hands=s.workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job)&&!(u.fled>w.tick))
 return s
}
function fixture(api,seats=2,seed=151,hard=false,opt=true){
 const w=api.mature(seats,seed,hard,false),p=w.players[1],at=p.hq
 w.reserves.clear() // one actual neutral ore anchor, no competing survey.
 const m={towns:[{x:at.x,y:at.y,open:true}],keen:hard,deposits:[],taken:new Set(),threats:[],sources:[[],[],[]],guns:[],known:new Map()}
 m.rivalLand=api.landTest(w,p,m)
 const a=w.objs.filter(o=>o.i<0&&o.r===2&&o.stock>0&&Math.hypot(o.x-at.x,o.y-at.y)>=28&&Math.hypot(o.x-at.x,o.y-at.y)<50&&!m.rivalLand(o)).sort((a,b)=>Math.hypot(a.x-at.x,a.y-at.y)-Math.hypot(b.x-at.x,b.y-at.y))[0]
 assert(a,'actual eligible neutral resource anchor')
 m.deposits=[a];p.mind=m;p.stock=[500,1000,1000,0,1000]
 if(opt)Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1})
 return {w,p,m,a,s:state(w,p)}
}
const paid=(api,w,p,m,initial)=>{
 assert.equal(m.towns.length,2)
 const row=w.ids[m.towns[1].id]
 assert(row&&row.k==='townCenter'&&row.i===p.id&&row.build>0)
 assert.deepEqual(p.stock,initial.map((v,i)=>v-(api.price(p,'townCenter')[i]||0)))
 assert.equal(w.owned.filter(a=>a.k==='townCenter'&&a.i===p.id).length,1)
 return row
}
const exact=(apiA,a,apiB,b,label)=>assert.deepEqual(apiA.encode(a),apiB.encode(b),label)
for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,151,false]]){
 const {w,p,m,a,s}=fixture(current,seats,seed,hard),legacy=fixture(old,seats,seed,hard,false),disabled=fixture(current,seats,seed,hard,false)
 const before=current.encode(w),rng=w.random.state
 current.expand(w,p,m,s)
 assert.deepEqual(current.encode(w),before,'no state or RNG change while no civilian builder')
 assert.equal(w.random.state,rng);assert(!m.taken.has(a.id));assert.equal(m.surveyAt,undefined)
 // The actual exact default prior behavior still marks the anchor.
 old.expand(legacy.w,legacy.p,legacy.m,legacy.s);current.expand(disabled.w,disabled.p,disabled.m,disabled.s)
 assert(legacy.m.taken.has(legacy.a.id));assert.equal(legacy.m.surveyAt,200)
 exact(old,legacy.w,current,disabled.w,'default complete saved graph after failed search')
 for(const q of [legacy,disabled])q.w.tick=200
 old.expand(legacy.w,legacy.p,legacy.m,state(legacy.w,legacy.p,true))
 current.expand(disabled.w,disabled.p,disabled.m,state(disabled.w,disabled.p,true))
 assert.equal(legacy.m.towns.length,1);assert.equal(disabled.m.towns.length,1)
 exact(old,legacy.w,current,disabled.w,'default complete graph still preserves original blacklist')
 // Saved and cloned deferred decision, and a fresh eligible control
 // with the same original RNG, choose the identical legal ordinary lot.
 const copies=[current.clone(w),current.decode(current.encode(w))]
 for(const g of [w,...copies]){
  const q=g.players[p.id],mind=q.mind
  mind.rivalLand=current.landTest(g,q,mind)
  g.tick=200;const ready=state(g,q,true);assert(ready.hands.length)
  current.expand(g,q,mind,ready)
  paid(current,g,q,mind,[500,1000,1000,0,1000])
 }
 for(const g of copies)exact(current,w,current,g,'identical deferred clone/save replay graph')
 const fresh=fixture(current,seats,seed,hard);fresh.w.tick=200
 current.expand(fresh.w,fresh.p,fresh.m,state(fresh.w,fresh.p,true))
 paid(current,fresh.w,fresh.p,fresh.m,[500,1000,1000,0,1000])
 exact(current,w,current,fresh.w,'deferred town and RNG identical to fresh eligible survey')
 console.log(`Civilian seats ${seats}: no RNG, no blacklist on temporary no-hands; then exact paid town at same legal anchor ${a.id}`)
}
// Stage real ordinary worker rows unavailable because of existing
// queue/cargo or already allocated hands; no job or stock is changed.
for(const reason of ['queued','hired','cargo']){
 const f=fixture(current),{w,p,m}=f,s=state(w,p,true)
 assert(s.hands.length)
 for(const u of s.hands){
  if(reason==='queued')u.route.push({x:u.x+1,y:u.y})
  if(reason==='hired')s.hired.add(u.id)
  if(reason==='cargo')u.cargo=1
 }
 const before=current.encode(w),hired=[...s.hired]
 current.expand(w,p,m,s)
 assert.deepEqual(current.encode(w),before,reason)
 assert.deepEqual([...s.hired],hired)
}
// Existing actual blocked-lot failure still blacklists if there really
// is an available worker; no automatic retry/new data is introduced.
{
 const f=fixture(current),{w,p,m,a}=f
 w.land.fill(0);w.layoutChanged()
 current.expand(w,p,m,state(w,p,true))
 assert(m.taken.has(a.id));assert.equal(m.surveyAt,200);assert.equal(m.towns.length,1)
 assert.deepEqual(p.stock,[500,1000,1000,0,1000])
}
// All nonlocal/raw/alternate/human contexts preserve legacy behavior.
for(const [label,alter] of [
 ['raw marker',f=>delete f.w.room.localPlaytestRulesVersion],
 ['wrong version',f=>f.w.room.localPlaytestRulesVersion=2],
 ['wrong marker',f=>f.w.room.civilianPlanner=true],
 ['Watch',f=>f.w.room.watch=true],['online',f=>f.w.room.code='old'],
 ['scenario',f=>f.w.room.scenario=true],['mode',f=>f.w.room.mode=1],
 ['missing mode',f=>delete f.w.room.mode],['alternate victory',f=>f.w.room.victory='hill'],
 ['script city',f=>f.w.room.city=true],['script stress',f=>f.w.room.stress=true],
 ['human',f=>f.p.bot=false]
]){
 const f=fixture(current),prior=fixture(old);alter(f);alter(prior)
 current.expand(f.w,f.p,f.m,f.s);old.expand(prior.w,prior.p,prior.m,prior.s)
 assert(f.m.taken.has(f.a.id),label)
 exact(current,f.w,old,prior.w,label+' prior graph')
}
console.log('Pass: actual peaceful civilian expansion defer 2/4/12, original exact default graph, RNG/stock, paid same legal lot, queue/hired/cargo, genuine failed site, save/clone')

for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,151,false]])for(const mask of currentSharedMasks){
 const f=fixture(current,seats,seed,hard);markShared(f.w.room,mask,true);const before=f.p.stock.slice()
 current.expand(f.w,f.p,f.m,f.s);assert(f.m.taken.has(f.a.id));assert.deepEqual(f.p.stock,before)
 console.log('Shared legacy unavailable-builder behavior',seats,mask)
}
