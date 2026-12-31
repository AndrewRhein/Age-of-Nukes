import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Actual peaceful civilian carried supplies can guide one workforce
// allocation without being credited before their ordinary real delivery.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {employ} from '../engine/city.mjs'
import {workTicks} from '../engine/gathering.mjs'
import {access,dropFor,REACH} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const current={World,employ,workTicks,access,dropFor,REACH,clone,encode,decode}
let old=current
if(process.argv[2]){
 const path=pathToFileURL(resolve(process.argv[2])+'/'),load=name=>import(new URL(name+'.mjs',path))
 const [sim,city,gather,economy,copy,save]=await Promise.all(['sim','city','gathering','economy','clone','save'].map(load))
 old={World:sim.World,employ:city.employ,workTicks:gather.workTicks,...economy,...copy,...save}
}
function fixture(api,seats=2,seed=151,opt=true){
 const w=new api.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:i===0})),seed,map:0,size:0,mode:0,peace:true,era:1})
 const p=w.players[0];w.objs=[];w.owned=[];w.ids={};w.army=[]
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 w.wild=[];w.carcasses=[]
 const hq=w.add(0,'hq',76,84),farm=w.add(0,'farm',90,84),mine=w.add(0,'mine',105,97),lumber=w.add(0,'lumber',105,104);p.hq=hq
 const food=[w.node(86,84,0),w.node(86,87,0),w.node(89,88,0),w.node(93,88,0)],trees=Array.from({length:5},(_,i)=>w.node(99+i,109,1)),ore=w.node(100,98,2),crew=[]
 const initialFood=food.reduce((n,a)=>n+a.stock,0)
 for(let i=0;i<7;i++){
  const a=food[i%3],u=w.add(0,'worker',a.x+.5,a.y)
  w.order(u,a.x,a.y,a)
  // Already invested ordinary labor; final actual extraction pays cargo
  // from the real node, with no stock credit until unloading.
  u.busy=api.workTicks(p,0)-1;w.work(u);crew.push(u)
  assert.equal(u.job,'return');assert.equal(u.cargo,17.5)
  assert.equal(u.target,farm.id);assert(api.dropFor(u,farm))
  assert.equal(u.workLayout,w.layout);assert.equal(u.routeId,farm.id)
  assert(u.path.length>=1&&u.path.length<=4)
 }
 assert.equal(initialFood-food.reduce((n,a)=>n+a.stock,0),122.5)
 for(let i=0;i<5;i++){const a=trees[i],u=w.add(0,'worker',a.x+.5,a.y);w.order(u,a.x,a.y,a);crew.push(u)}
 for(let i=0;i<3;i++){const u=w.add(0,'worker',ore.x+.5,ore.y+i*.2);w.order(u,ore.x,ore.y,ore);crew.push(u)}
 const idle=w.add(0,'worker',96.5,90.5);crew.push(idle)
 w.recount();p.era=1;w.tick=100;p.stock=[0,5000,0,0,100]
 const size=Math.min(1,p.used/220)
 const m={want:[420+size*900,360+size*380,360+size*700],sources:[food.map(a=>({a,haul:4})),trees.map(a=>({a,haul:7})),[{a:ore,haul:5}]],threats:[],moved:w.tick}
 p.mind=m
 if(opt)Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1})
 const ids={sites:[hq.id,farm.id,mine.id,lumber.id],crew:crew.map(a=>a.id),food:crew.slice(0,7).map(a=>a.id),idle:idle.id,farm:farm.id}
 return {w,p,m,ids}
}
const state=(w,ids)=>({sites:ids.sites.map(id=>w.ids[id]),workers:ids.crew.map(id=>w.ids[id])})
const cargo=(w,ids)=>ids.food.map(id=>{const u=w.ids[id];return [u.id,u.job,u.cargo,u.carry,u.target,u.route]})
const graph=(api,w)=>deserialize(api.encode(w))
function decide(api,w,ids){
 const p=w.players[0],before=p.stock.slice(),loads=structuredClone(cargo(w,ids))
 api.employ(w,p,p.mind,state(w,ids))
 assert.deepEqual(p.stock,before,'planning must never credit incoming resources')
 assert.deepEqual(cargo(w,ids),loads,'planning must not alter carried cargo or queued routes')
 return w.ids[ids.idle].resource
}
const expected=(m,stock,projected)=>{
 const base=[5,2.4,2.8]
 const weights=base.map((v,r)=>v*Math.max(.3,Math.min(2.8,(m.want[r]+150)/(stock[r]+projected[r]+150))))
 const total=weights.reduce((a,b)=>a+b,0)
 return weights.map(v=>v*16/total)
}
for(const [seats,seed] of [[2,151],[4,81],[12,198]]){
 const f=fixture(current,seats,seed),{w,p,ids}=f
 const baseline=fixture(old,seats,seed,false),disabled=fixture(current,seats,seed,false)
 assert.deepEqual(baseline.ids,disabled.ids)
 assert.equal(decide(old,baseline.w,baseline.ids),0)
 assert.equal(decide(current,disabled.w,disabled.ids),0)
 assert.deepEqual(graph(old,baseline.w),graph(current,disabled.w),'complete old/default World graph')
 assert.deepEqual(disabled.p.mind.jobs,expected(disabled.p.mind,disabled.p.stock,[0,0,0]))
 const copies=[current.clone(w),current.decode(current.encode(w))]
 for(const g of [w,...copies]){
  assert.equal(decide(current,g,ids),2,'forecast should send one idle worker to actual Steel')
  assert.deepEqual(g.players[0].mind.jobs,expected(g.players[0].mind,g.players[0].stock,[100,0,0]))
 }
 for(const g of copies)assert.deepEqual(graph(current,g),graph(current,w),'same exact saved/clone workforce decision')
 // Clear AI planning in the paired worlds, then observe actual ordinary
 // deposits. Both carry the same extracted 122.5 Food, no virtual credit.
 for(const g of [w,disabled.w])for(const q of g.players)q.bot=false
 let ticks=0
 while((cargo(w,ids).some(v=>v[2])||cargo(disabled.w,disabled.ids).some(v=>v[2]))&&ticks++<60){w.step();disabled.w.step()}
 assert.equal(ticks,21)
 for(const g of [w,disabled.w]){
  assert.equal(g.players[0].stock[0],122.5)
  assert.equal(g.players[0].delivered[0],122.5)
  assert(cargo(g,ids).every(v=>v[2]===0))
 }
 console.log(`Civilian seats ${seats}: real 122.5 Food delivered in ${ticks} ticks; idle worker Food→Steel, no resource credit`)
}
// Quarter-of-actual-desired cap is lower than the absolute 100 cap.
{
 const {w,p,ids}=fixture(current);p.mind.want[0]=200
 decide(current,w,ids)
 assert.deepEqual(p.mind.jobs,expected(p.mind,p.stock,[50,0,0]))
}
// At actual unloading reach, a path list is not required. Other paths
// are intentionally invalidated; only the 17.5 real near load counts.
{
 const {w,p,ids}=fixture(current),farm=w.ids[ids.farm],u=w.ids[ids.food[0]]
 for(const id of ids.food)w.ids[id].workLayout=w.layout-1
 u.x=farm.x-farm.size/2-.5;u.y=farm.y
 u.path=null
 assert(w.gap(u,farm)<=REACH&&access(w,u,farm))
 decide(current,w,ids)
 assert.deepEqual(p.mind.jobs,expected(p.mind,p.stock,[17.5,0,0]))
}
// All ineligible or uncertain loads must preserve the exact original
// workforce decision for the same actual world, not invent credit.
const all=(f,fn)=>f.ids.food.forEach(id=>fn(f.w.ids[id],f.w))
for(const [label,mutate] of [
 ['raw marker',f=>delete f.w.room.localPlaytestRulesVersion],['wrong version',f=>f.w.room.localPlaytestRulesVersion=2],
 ['wrong marker',f=>f.w.room.civilianPlanner=true],['default',f=>delete f.w.room.civilianPlanner],
 ['Watch',f=>f.w.room.watch=true],['online',f=>f.w.room.code='old'],['scenario',f=>f.w.room.scenario=true],
 ['mode',f=>f.w.room.mode=1],['missing mode',f=>delete f.w.room.mode],['alternate victory',f=>f.w.room.victory='hill'],
 ['city',f=>f.w.room.city=true],['stress',f=>f.w.room.stress=true],['human',f=>f.p.bot=false],
 ['stale layout',f=>all(f,u=>u.workLayout=f.w.layout-1)],['wrong target route',f=>all(f,u=>u.routeId=-1)],
 ['long route',f=>all(f,u=>u.path=Array(7).fill(u.path[0]))],['missing route',f=>all(f,u=>u.path=null)],
 ['physically far',f=>all(f,u=>u.x-=10)],['blocked job',f=>all(f,u=>u.job='blocked')],
 ['queued job',f=>all(f,u=>u.route.push({x:u.x+1,y:u.y}))],
 ['foreign drop',f=>f.w.ids[f.ids.farm].i=1],['unfinished drop',f=>f.w.ids[f.ids.farm].build=10],
 ['dead drop',f=>f.w.ids[f.ids.farm].hp=0],['future plan',f=>f.w.ids[f.ids.farm].plan=true],
 ['mismatched carrying resource',f=>all(f,u=>u.carry=1)],['zero cargo',f=>all(f,u=>u.cargo=0)],
 ['defending',f=>all(f,u=>u.defending=true)],['fled',f=>all(f,u=>u.fled=f.w.tick+1)],
 ['blocked component despite route stamp',f=>{f.w.land.fill(0);f.w.layoutChanged();all(f,u=>u.workLayout=f.w.layout)}]
]){
 const f=fixture(current),prior=fixture(old)
 mutate(f);mutate(prior)
 // Explicitly disable forecast in the paired baseline, then compare
 // relevant complete saved graph with the identical scope marker.
 const marker=prior.w.room.civilianPlanner
 delete prior.w.room.civilianPlanner
 assert.equal(decide(current,f.w,f.ids),decide(old,prior.w,prior.ids),label)
 if(marker!==undefined)prior.w.room.civilianPlanner=marker
 assert.deepEqual(graph(current,f.w),graph(old,prior.w),label+' complete legacy graph')
}
console.log('Pass: actual imminent civilian cargo ratio, 2/4/12 real extraction/deposit, no credit or route mutation, caps, strict guards, exact default and saved/clone decision parity')

for(const [seats,seed] of [[2,151],[4,81],[12,198]])for(const mask of currentSharedMasks){
 const f=fixture(current,seats,seed);markShared(f.w.room,mask,true);const before=f.p.stock.slice()
 decide(current,f.w,f.ids);assert.deepEqual(f.p.mind.jobs,expected(f.p.mind,f.p.stock,[0,0,0]));assert.deepEqual(f.p.stock,before)
 console.log('Shared negative incoming forecast',seats,mask)
}
