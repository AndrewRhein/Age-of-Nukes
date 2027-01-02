// Ordinary paid civilian field work must not stay on the movement side of
// an already accepted terminal work cell because of a tiny endpoint offset.
import assert from 'node:assert/strict'
import {World,cell,N,price} from '../engine/sim.mjs'
import {buildDistance} from '../engine/construction.mjs'
import {access} from '../engine/economy.mjs'
import {indexTraffic} from '../engine/traffic.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {Results} from '../engine/results.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const current={World,cell,N:()=>N,price,buildDistance,access,indexTraffic,encode,decode,clone}
let prior=null
const prev=process.argv.find(a=>a.startsWith('--previous='))
if(prev){
 const base=pathToFileURL(resolve(prev.slice(11))+'/')
 const [sim,construction,economy,traffic,save,cloning]=await Promise.all(['sim','construction','economy','traffic','save','clone'].map(k=>import(new URL(k+'.mjs',base))))
 prior={...sim,...construction,...economy,...traffic,...save,...cloning,N:()=>sim.N}
}
const issue=(w,u,k,pt,queue=false)=>w.command(u.i,{kind:'build',what:k,ids:[u.id],x:pt.x*100,y:pt.y*100,queue})
function fixture(a,kind='field',mode='standard',variant='near'){
 const flags=mode==='hard'?{mode:1,conquest:true,hard:true,peace:false}:mode==='normal'?{mode:1,conquest:true,hard:false,peace:false}:mode==='peaceful'?{mode:1,conquest:true,hard:false,peace:true}:{mode:0,peace:true,localPlaytestRulesVersion:1,civilianPlanner:1,finiteFarmRules:1}
 const w=new a.World({players:[{civ:3,bot:false},{civ:3,bot:false}],map:0,size:0,seed:194,resources:1,era:1,...flags},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.wild=[];w.carcasses=[];w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.cliffs=[]
 for(const p of w.players){p.stock.fill(5000);p.bot=false;w.footprint(p.hq,j=>w.block[j]=p.hq.id)}
 const p=w.players[0],pt=w.snap(kind,100,100)
 assert(w.site(kind,pt,0))
 const u=w.add(0,'worker',pt.x+.5,pt.y+pt.size/2+.5006)
 w.layoutChanged();w.recount()
 const stock=p.stock.slice(),spent=p.record.spent
 issue(w,u,kind,pt)
 const o=w.ids[w.last],cost=a.price(p,kind)
 assert(o.k===kind&&o.i===p.id&&o.build&&o.plan&&u.job==='build'&&u.target===o.id,'ordinary paid civilian plan')
 assert.deepEqual(p.stock,stock.map((v,i)=>v-(cost[i]||0)))
 assert.equal(p.record.spent,spent+cost.reduce((v,n)=>v+n,0))
 // Ordinary route processing recognizes the real current working cell.
 // Reproduce a small fractional displacement at the completed endpoint,
 // as traffic can do after movement in a full match tick.
 w.step();assert(u.routeId===o.id&&u.path?.length===0&&o.plan&&u.busy===0)
 if(variant==='far')u.y=o.y+o.size/2+.5011
 else if(variant==='inside'){u.x=o.x+o.size/2-.0006;u.y=o.y+.5}
 else u.y=o.y+o.size/2+.5006
 if(variant==='route')u.routeId=o.id+100000
 if(variant==='path')u.path=[a.cell(u.x,u.y)]
 if(variant==='foreign')o.i=1
 if(variant==='blocked'){w.land[a.cell(u.x,u.y)]=0;w.layoutChanged()}
 // A normal nearby civilian prevents closeIn's larger approach; the
 // builder is still in a legal working cell. No movement/collision rule
 // is replaced in the test.
 w.add(0,'worker',u.x,u.y-.48);w.recount()
 if(variant==='queue'){
  const next=w.snap('field',110,100);assert(w.site('field',next,0))
  const before=p.stock.slice();issue(w,u,'field',next,true)
  assert(u.route.length===1&&w.ids[w.last].plan&&w.ids[w.last].i===p.id&&w.ids[w.last].build)
  assert.deepEqual(p.stock,before.map((v,i)=>v-(a.price(p,'field')[i]||0)))
 }
 return {a,w,p,u,o}
}
const stamp=(f)=>({stock:f.p.stock.slice(),spent:f.p.record.spent,x:f.u.x,y:f.u.y,build:f.o.build,plan:f.o.plan,hp:f.o.hp,busy:f.u.busy,route:JSON.stringify(f.u.route),job:f.u.job,target:f.u.target})
function pulse(f){const {a,w,u}=f;w.indexTargets();a.indexTraffic(w,a.N());w.work(u);return stamp(f)}
for(const mode of ['standard','hard','normal','peaceful']){
 const f=fixture(current,'field',mode),{a,w,p,u,o}=f,before=stamp(f)
 const gap=a.buildDistance(o,u.x,u.y)
 assert(gap>0&&gap<=.001&&a.buildDistance(o,Math.floor(u.x)+.5,Math.floor(u.y)+.5)===0&&w.walkable(u,a.cell(u.x,u.y))&&a.access(w,u,o,a.buildDistance))
 const after=pulse(f)
 assert.equal(after.build,before.build-1);assert.equal(after.plan,false);assert.equal(after.busy,before.busy+1)
 assert.equal(after.x,before.x);assert.equal(after.y,before.y);assert.deepEqual(after.stock,before.stock);assert.equal(after.spent,before.spent)
 assert.equal(after.route,before.route);assert.equal(after.job,'build');assert.equal(after.target,o.id)
 if(prior){const g=fixture(prior,'field',mode),base=stamp(g),old=pulse(g);assert.equal(old.build,base.build);assert(old.plan);assert.equal(old.busy,base.busy)}
}
for(const [kind,variant] of [['field','far'],['field','inside'],['field','route'],['field','path'],['field','foreign'],['field','blocked'],['home','near']]){
 const f=fixture(current,kind,'standard',variant),before=stamp(f),after=pulse(f)
 assert.equal(after.build,before.build,kind+' '+variant+' must not start field endpoint labor')
 assert.equal(after.plan,before.plan)
 if(prior){const g=fixture(prior,kind,'standard',variant);assert.deepEqual(after,pulse(g),kind+' '+variant+' exact prior behavior')}
}
{
 const f=fixture(current,'field','standard','queue'),{w,p,u,o}=f,ids=[u.id,o.id,w.last]
 const saved=decode(encode(w)),copied=clone(w),stock=p.stock.slice(),spent=p.record.spent
 const extract=g=>({a:current,w:g,p:g.players[0],u:g.ids[ids[0]],o:g.ids[ids[1]]})
 const receipts=[]
 for(const g of [w,saved,copied]){
  const a=extract(g),before=stamp(a),after=pulse(a)
  assert.equal(after.build,before.build-1);assert.equal(after.route,before.route)
  assert.deepEqual(after.stock,stock);assert.equal(after.spent,spent)
  const queued=g.ids[ids[2]]
  assert(queued.plan&&queued.build&&queued.i===0)
  for(let tick=0;tick<700&&g.ids[ids[1]].build;tick++)g.step()
  assert.equal(g.ids[ids[1]].build,0,'real prior paid field finishes normally')
  assert(g.ids[ids[2]].hp>0&&g.ids[ids[2]].i===0)
  receipts.push({tick:g.tick,field:g.ids[ids[1]].build,next:g.ids[ids[2]].build,job:g.ids[ids[0]].job,target:g.ids[ids[0]].target,stock:g.players[0].stock})
 }
 assert.deepEqual(receipts[1],receipts[0]);assert.deepEqual(receipts[2],receipts[0])
}
console.log('Pass: actual ordinary paid field terminal work in Standard/Hard/Normal/Peaceful; no new cost/movement, outside tolerances/unreachable/foreign/mismatched route/other construction unchanged; queued plan and save/clone deterministic')
if(process.argv.includes('--natural')){
 const w=new World({mode:1,conquest:true,watch:true,players:Array.from({length:4},(_,i)=>({name:'Seat '+(i+1),civ:i%9,color:i,bot:true,team:0})),map:6,size:1,seed:77,peace:false,hard:true,resources:1,era:0,pop:300,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
 w.results=new Results(w)
 let id,paidTick
 const command=w.command
 w.command=function(i,c){const before=this.owned.length,v=command.call(this,i,c);if(i===0&&c.kind==='build'&&c.what==='field'&&this.tick===2867)for(const o of this.owned.slice(before))if(o.k==='field'&&o.build&&o.plan){id=o.id;paidTick=this.tick}return v}
 try{while(w.tick<3100&&w.win===-1){w.step();w.results.record(w)}}finally{delete w.command}
 assert.equal(paidTick,2867,'actual natural seed reproduces paid field receipt')
 assert(w.ids[id]?.hp>0&&w.ids[id].build===0,'actual natural paid field completes before 3100 rather than stalled until 3448')
 console.log('Pass: actual Islands seed77 Watch paid field tick2867 completed by 3100')
}
