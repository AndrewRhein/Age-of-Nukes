import assert from 'node:assert/strict'
import {World,cell,N,types} from '../engine/sim.mjs'
import {breaks,restoreSupply,reserve} from '../engine/oil.mjs'

function arena(){
 const w=new World({players:[{civ:0},{civ:1}],seed:301,map:0})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000)
 w.recount()
 return w
}
const run=(w,n)=>{while(n--)w.step()}
const crew=(w,x,y)=>w.add(0,'worker',x+.5,y+.5)
const pipes=w=>w.owned.filter(o=>!o.i&&o.k==='pipe')
function issue(w,units,kind,what,x,y,target=0,queue=false){
 w.recount()
 w.command(0,{ids:[units].flat().map(u=>u.id),kind,what,x:x*100,y:y*100,target,queue})
}
const patch=(w,u,x,y,n,queue=false)=>issue(w,u,'up','patch',x+.5,y+.5,n,queue)
// Only actual work produces the busy pose. The assignment can remain
// unchanged when a builder is pushed away or stops to defend itself.
for(const kind of ['worker','engineer']){
 const w=arena(),u=w.add(0,kind,99.5,100.5)
 issue(w,u,'build','reinforced',100.5,100.5)
 run(w,4)
 assert(u.job==='build'&&u.busy>1)
 const site=w.ids[u.target],left=site.build
 u.x-=3
 w.step()
 assert.equal(u.job,'build')
 assert.equal(u.busy,0)
 assert.equal(site.build,left)
 run(w,25)
 assert(u.busy>0&&site.build<left)
 issue(w,u,'stop','',0,0)
 w.step()
 assert.equal(u.busy,0)
}
function cut(w,x,y,length){
 for(let j=0;j<length;j++)w.add(0,'pipe',x+j+.5,y+.5).hp=0
 w.step()
}
{
 const w=arena(),p=w.players[0]
 const group=[crew(w,89,98),crew(w,99,98),w.add(0,'engineer',109.5,98.5)]
 const idle=crew(w,95,101)
 cut(w,90,100,20)
 cut(w,110,101,1)
 assert.deepEqual(breaks(w,p).map(b=>b.length),[20,1])
 const before=[...p.stock]
 patch(w,group,95,100,19)
 patch(w,idle,115,105,1)
 patch(w,w.add(0,'rifle',92,99),95,100,20)
 issue(w,w.add(1,'worker',90,96),'up','patch',95.5,100.5,20)
 assert.deepEqual(p.stock,before)
 p.stock[2]=79
 patch(w,group,95,100,20)
 assert.equal(pipes(w).length,0)
 assert.equal(p.stock[1],before[1])
 p.stock[2]=80
 patch(w,group,95,100,20)
 assert.equal(p.stock[1],before[1]-60)
 assert.equal(p.stock[2],0)
 assert.equal(pipes(w).length,20)
 assert.deepEqual(breaks(w,p),[[cell(110,101)]])
 assert.equal(new Set(group.map(u=>u.target)).size,3)
 assert(group.every(u=>u.job==='build'&&Math.abs(w.ids[u.target].x-u.x)<=1))
 const original=group[1].target
 issue(w,group[1],'stop','',0,0)
 run(w,1160)
 assert(!w.ids[original].build&&pipes(w).every(o=>!o.build))
 assert.equal(idle.walk,0)
 assert.equal(group[1].walk,0)
 assert(group.every(u=>u.job==='idle'))
}
{
 const w=arena(),p=w.players[0],u=crew(w,95,103)
 cut(w,95,100,7)
 w.add(1,'reinforced',98.5,100.5)
 patch(w,u,95,100,7)
 assert.equal(p.stock[2],5000)
 patch(w,u,95,100,3)
 assert.equal(p.stock[2],4988)
 assert.equal(pipes(w).length,3)
 assert.deepEqual(breaks(w,p).map(g=>g.length),[3])
}
{
 const w=arena(),a=crew(w,97,99),b=crew(w,104,101)
 for(let y=0;y<N;y++)w.add(1,'reinforced',100.5,y+.5)
 cut(w,95,100,4);cut(w,101,100,4)
 patch(w,[a,b],96,100,4)
 run(w,520)
 assert(pipes(w).every(o=>!o.build))
 assert.equal(b.job,'idle')
 assert.equal(b.walk,0)
 assert(a.x<100&&b.x>101)
}
console.log('Pass: exact repair cost, separate breaks, occupied tiles, engineer participation, blocked access and crew reassignment')
{
 const w=arena(),p=w.players[0],u=crew(w,99,100),tree=w.node(100,100,1)
 w.add(0,'lumber',97,100)
 cut(w,104,99,3)
 issue(w,u,'go','line',tree.x,tree.y,tree.id)
 run(w,10)
 patch(w,u,104,99,3,true)
 issue(w,u,'build','home',105,103,0,true)
 const home=w.owned.find(a=>a.k==='home')
 assert.equal(u.job,'gather')
 assert.equal(u.route.length,2)
 run(w,520)
 assert.equal(p.stock[1],5000-9-55+17.5)
 assert.equal(u.job,'build')
 assert.equal(w.ids[u.target].k,'pipe')
 assert(home.build)
 run(w,880)
 assert(!home.build&&pipes(w).every(o=>!o.build))
 assert.equal(u.task?.r,1)
 assert(p.stock[1]>5000-9-55+14)
}
{
 const w=arena(),u=crew(w,99,100)
 issue(w,u,'build','home',102,100)
 issue(w,u,'go','line',94,105,0,true)
 issue(w,u,'build','field',103.5,106.5,0,true)
 const field=w.owned.find(a=>a.k==='field')
 assert.equal(u.route.length,2)
 let visited=false
 for(let i=0;i<920;i++){
  w.step()
  if(Math.hypot(u.x-94,u.y-105)<1)visited=true
 }
 assert(!field.build&&u.task?.field===field.id&&field.crop>0)
 assert(visited,'lost queued move')
 issue(w,u,'go','line',111,111)
 for(let i=0;i<20;i++)issue(w,u,'go','line',110,110,0,true)
 const before=[...w.players[0].stock]
 issue(w,u,'build','home',110,100,0,true)
 assert.deepEqual(w.players[0].stock,before)
 assert.equal(w.owned.filter(a=>a.k==='home').length,1)
}
{
 const w=arena(),u=crew(w,99,100),tree=w.node(100,100,1)
 w.add(0,'lumber',97,100)
 const bunker=w.add(0,'bunker',105,100)
 bunker.hp-=10
 issue(w,u,'go','line',tree.x,tree.y,tree.id)
 issue(w,u,'go','line',bunker.x,bunker.y,bunker.id,true)
 bunker.hp=bunker.max
 run(w,560)
 assert(!u.inside&&u.task?.r===1&&bunker.passengers.length===0)
 assert(w.players[0].stock[1]>5014)
}
// A temporary project must not trade the original timber order for a
// different resource or an unrequested second project in sight.
for(const [site,switchToOre] of [['mine',false],['guard',false],['mine',true]]){
 const w=arena(),u=crew(w,99,100),tree=w.node(100,100,1)
 w.add(0,'lumber',97,100)
 const ore=w.node(102,96,2)
 issue(w,u,'go','line',tree.x,tree.y,tree.id)
 run(w,10)
 issue(w,u,'build',site,99,96,0,true)
 const project=w.owned.at(-1)
 assert.equal(project.k,site)
 if(switchToOre)issue(w,u,'go','line',ore.x,ore.y,ore.id,true)
 const extra=w.add(0,'home',103,99,true)
 run(w,1160)
 assert.equal(project.build,0)
 assert(extra.plan,'worker abandoned gathering to build another site')
 if(switchToOre){
  assert.equal(u.source,ore.id,'explicit follow-up lost to old patch')
  assert.equal(u.task?.r,2)
  continue
 }
 assert.equal(u.source,tree.id,site+' changed the assigned resource')
 assert.equal(u.task?.r,1)
 assert(['gather','return'].includes(u.job))
 assert.equal(ore.stock,ore.initialStock)
 run(w,640)
 assert(w.players[0].delivered[1]>=17.5,'timber deliveries did not resume')
}
{
 // The last load exhausts the assigned tree. Resume within its original
 // patch even when the new lumberyard has its own closer forest.
 const w=arena(),u=crew(w,99,100),tree=w.node(100,100,1)
 tree.stock=9
 const nearby=w.node(102,101,1),distant=w.node(114,100,1)
 w.add(0,'lumber',97,100)
 issue(w,u,'go','line',tree.x,tree.y,tree.id)
 issue(w,u,'build','lumber',113,98,0,true)
 const yard=w.owned.at(-1)
 assert.equal(yard.x,113)
 run(w,1320)
 assert.equal(yard.build,0)
 assert.equal(u.source,nearby.id)
 assert.equal(u.task.x,tree.x)
 assert.equal(distant.stock,distant.initialStock)
 assert(tree.stock===0&&w.players[0].stock[1]>=5000-types.lumber.cost[1]+9)
}
console.log('Pass: deliveries before Shift projects, ordered construction, automatic return to assigned patch and queue overflow')
{
 const w=arena(),p=w.players[0],u=crew(w,98,103)
 const sites=()=>w.owned.filter(o=>o.i===0&&o.b)
 for(const x of [90,110]){
  assert(reserve(w,x,100))
  w.add(0,'oil',x+.5,100.5)
 }
 w.add(0,'refinery',100,100)
 for(let x=92;x<=108;x++)if(x<98||x>=102)w.add(0,'pipe',x+.5,100.5)
 w.recount();assert.equal(p.flow,8)
 const lost=pipes(w).filter(o=>o.x>93&&o.x<96)
 for(const o of lost)o.hp=0
 w.step();assert.equal(p.flow,4)
 assert(restoreSupply(w,p,sites(),[u]))
 assert.equal(p.stock[2],4988)
 run(w,520)
 assert.equal(p.flow,8)
 cut(w,120,102,3)
 assert(!restoreSupply(w,p,sites(),[u]))
 assert.equal(p.stock[2],4988)
}
{
 const w=arena(),p=w.players[0],u=crew(w,95,100)
 w.add(0,'home',110,100,true)
 const reachable=w.add(0,'home',92,100,true)
 for(let y=0;y<N;y++)w.add(1,'reinforced',100.5,y+.5)
 w.recount()
 w.ai(p)
 assert.equal(u.target,reachable.id)
}
console.log('Pass: secondary oil line recovery, no spending on redundant breaks and reachable bot construction')

// A dense column used to keep moving between already finished sections.
// Test the full 60-section drag, including the time until everyone is free.
{
 const w=arena()
 const group=Array.from({length:50},(_,i)=>crew(w,75+i%12,90+Math.floor(i/12)))
 issue(w,group,'build','pipe',134.5,100.5,cell(75,100))
 w.recount()
 assert.equal(pipes(w).length,60)
 assert.equal(new Set(group.map(u=>u.target)).size,50)
 run(w,1800)
 assert(pipes(w).every(o=>!o.build))
 assert(group.every(u=>u.job==='idle'&&!u.follow.length))
}
console.log('Pass: 50 builders split 60 sections and leave completed work')
