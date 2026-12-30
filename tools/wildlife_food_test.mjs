import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {CARCASS_FOOD,carcass,visibleWildlife,wildlife} from '../engine/frontier.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {workTicks,capacity} from '../engine/gathering.mjs'
const seed=194
const setup={players:[{name:'A',civ:3},{name:'B',civ:3}],map:10,seed,peace:true,size:0}
const run=(w,n)=>{while(n--)w.step()}
const command=(w,i,ids,what,target)=>w.command(i,{kind:'up',what,ids,x:0,y:0,target,queue:false})
function arena(kind='cow'){
 const w=new World(setup,true),p=w.players[0]
 // A clean local plot of actual World terrain isolates the test from
 // opening villagers and civilian AI. Keep the two headquarters so the
 // match hasn't ended. Food reserves and normal haul code are untouched.
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 const animal=w.wild.find(v=>v.k===kind)
 assert(animal,kind+' fixture missing')
 const x=100.5,y=100.5
 // Use the real seeded animal, retaining its separate wildlife identity.
 Object.assign(animal,{x,y,hp:1,move:false,home:0})
 w.wild=[animal]
 const barn=w.add(0,'farm',105.5,100.5)
 const hunter=w.add(0,'rifle',x-1,y)
 const crew=[w.add(0,'worker',x-3,y-1),w.add(0,'worker',x-3,y+1)]
 p.stock=[100,100,100,100,100]
 p.gatherPace=200
 w.recount()
 return {w,p,animal,hunter,crew,barn}
}
for(const [kind,food] of Object.entries(CARCASS_FOOD)){
 const {w,p,animal,hunter,crew}=arena(kind)
 const before=p.stock[0],layout=w.layout,seed=w.random.state
 // Corpses arise from genuine in-game hunting; no ordinary resource
 // object or stock credit is made by killing or by the next tick.
 command(w,0,[hunter.id],'hunt',animal.id)
 for(let j=0;j<20&&!carcass(w,animal.id);j++)w.step()
 const dead=carcass(w,animal.id)
 assert(dead,kind+' did not produce carcass')
 assert.equal(dead.food,food)
 assert.equal(dead.hp,0)
 assert.equal(p.stock[0],before)
 assert.equal(w.layout,layout)
 assert.equal(w.random.state,seed)
 assert.equal(w.carcasses.length,1)
 wildlife(w);assert(!w.wild.some(v=>v.id===animal.id))
 command(w,0,[hunter.id],'hunt',animal.id)
 command(w,0,[hunter.id],'harvestWild',animal.id)
 assert.equal(w.carcasses.length,1)
 assert(!hunter.task?.carcass)
 const fog=new Uint8Array(w.n*w.n);assert.equal(visibleWildlife(w,fog).length,0)
 fog[Math.floor(dead.y)*w.n+Math.floor(dead.x)]=255
 assert.deepEqual(visibleWildlife(w,fog),[dead])
 if(kind!=='cow')continue
 // Foreign workers, an ID collision, and a fogged order cannot consume food.
 const foreign=w.add(1,'worker',20,20);w.recount()
 command(w,1,[foreign.id],'harvestWild',dead.id)
 command(w,1,[crew[0].id],'harvestWild',dead.id)
 assert(!foreign.task?.carcass&&!crew[0].task?.carcass)
 const remote=w.ids[dead.id] // Existing ordinary IDs are not this carcass.
 assert(!remote||remote!==dead)
 command(w,0,crew.map(u=>u.id),'harvestWild',dead.id)
 assert(crew.every(u=>u.task?.carcass===dead.id&&u.job==='gather'&&u.resource===0&&u.target===0))
 const snapshot=decode(encode(w)),replica=clone(w)
 // Save during movement/labor; use real worker stepping and normal depot
 // deliveries. Parallel workers can't create more food than remains.
 const ticks=workTicks(p,0)
 for(let i=0;i<ticks+20;i++)w.step()
 run(snapshot,ticks+20);run(replica,ticks+20)
 const facts=m=>[m.players[0].stock[0],m.carcasses.map(v=>[v.id,v.food]),crew.map(u=>{
  const a=m.ids[u.id];return [a.x,a.y,a.job,a.cargo||0,a.busy,a.task?.carcass??0]
 })]
 assert.deepEqual(facts(w),facts(snapshot))
 assert.deepEqual(facts(w),facts(replica))
 assert(dead.food<food,'Villagers did not collect normal loads')
 const finish=()=>p.stock[0]===before+food&&crew.every(u=>!u.cargo&&!u.task)
 for(let n=0;n<3500&&!finish();n++)w.step()
 assert(finish(),JSON.stringify({food:p.stock[0],expected:before+food,remaining:w.carcasses,crew:crew.map(u=>[u.job,u.cargo,u.x,u.y,u.task])}))
 assert.equal(w.carcasses.length,0)
 assert.equal(p.stock[0],before+food)
 assert.equal(w.layout,layout)
 assert.equal(visibleWildlife(w,fog).length,0)
 assert(crew.every(u=>u.job==='idle'))
}
// A preexisting cargo load keeps its own type and delivers before the new
// food job; a foundation blocking the corpse prevents collection, and an
// explicit Stop ends the assignment.
{
 const {w,p,animal,hunter,crew}=arena('horse')
 command(w,0,[hunter.id],'hunt',animal.id)
 while(!carcass(w,animal.id))w.step()
 const dead=carcass(w,animal.id),u=crew[0],timber=p.stock[1]
 u.cargo=capacity(p);u.carry=1
 const yard=w.add(0,'lumber',95.5,100.5);w.recount()
 command(w,0,[u.id],'harvestWild',dead.id)
 assert.equal(u.job,'return');assert.equal(u.carry,1)
 for(let i=0;i<300&&u.cargo;i++)w.step()
 assert.equal(p.stock[1],timber+capacity(p));assert.equal(dead.food,CARCASS_FOOD.horse)
 const blocker=w.add(0,'reinforced',Math.floor(dead.x)+.5,Math.floor(dead.y)+.5)
 w.recount();run(w,workTicks(p,0)+40)
 assert.equal(dead.food,CARCASS_FOOD.horse)
 blocker.hp=0;w.step()
 command(w,0,[u.id],'harvestWild',dead.id)
 for(let j=0;j<workTicks(p,0)+120&&dead.food===CARCASS_FOOD.horse;j++)w.step()
 assert(dead.food<CARCASS_FOOD.horse)
 w.command(0,{kind:'stop',ids:[u.id]})
 assert.equal(u.task,null)
}
console.log('Pass: actual animal kills create finite food, hidden/foreign/ordinary-ID isolation, save/clone/parallel harvest, normal depot delivery, previous cargo, no through-foundation food and depletion')
