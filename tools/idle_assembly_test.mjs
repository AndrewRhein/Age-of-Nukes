// Fictional game NPC idle assembly only. Exercise the existing runWar
// path and normal group command, without changing goals, combat or units.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {runWar} from '../engine/warfare.mjs'
import {localIdleAssembly} from '../engine/idle_assembly.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const setup={mode:0,watch:true,peace:true,map:0,size:0,seed:301,resources:2,players:[{civ:0,bot:true},{civ:1,bot:true}]}
const stage={x:80,y:80}
// Use the existing game's generic squad member and declared squad size.
// No equipment or combat values are measured.
const kind='rifle',SIZE=types[kind].squad
assert.equal(SIZE,15,'Update the fixture if the existing game squad size changes')

function fixture(flags={}){
 const w=new World({...setup,...flags}),p=w.players[0]
 w.ai(p);const m=p.mind
 m.stage={...stage};m.threats=[];m.op=null;m.missions=[]
 // Isolate a known open sandbox in the actual seeded game world so the
 // grouping assertion is not affected by a random obstruction or path.
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.layoutChanged()
 const units=[]
 function batch(count=SIZE,squad=true,near=false){
  const id=squad?w.newSquad():0,group=[]
  const offset=units.length
  for(let i=0;i<count;i++){
   const u=w.add(p.id,kind,stage.x-21-(offset/SIZE|0)*5+(i%5)*.9,stage.y+(i/5|0)*.9)
   if(id)u.sq=id
   if(near&&i===0){u.x=stage.x-2;u.y=stage.y}
   group.push(u);units.push(u)
  }
  w.recount();return group
 }
 return {w,p,m,units,batch}
}
function actualAssembly(f,pool=f.units){
 const {w,p,m}=f
 const commands=[]
 const command=w.command
 w.command=function(seat,c){
  if(seat===p.id&&c.kind==='go'&&c.ids.every(id=>!w.ids[id].b))commands.push({...c,ids:c.ids.slice()})
  return command.call(w,seat,c)
 }
 try{runWar(w,p,m,{army:pool,sites:[],own:pool})}
 finally{delete w.command}
 return commands
}
const ids=group=>group.map(u=>u.id).sort((a,b)=>a-b)
const sent=command=>command.ids.slice().sort((a,b)=>a-b)

// Reproduced on the original #173 actual World: two complete squads made
// a 14-member command, leaving one member of the first squad idle. Now
// the existing formation command receives exactly the entire first group.
{
 const f=fixture(),a=f.batch(),b=f.batch(),{w,p}=f
 const stock=p.stock.slice(),record={...p.record}
 const [first,...extra]=actualAssembly(f)
 assert.equal(extra.length,0)
 assert.deepEqual(sent(first),ids(a))
 assert.equal(first.ids.length,SIZE)
 assert(a.every(u=>u.job!=='idle'&&u.nextMuster===w.tick+200))
 assert(b.every(u=>u.job==='idle'))
 const anchor=a[0].id*2.4
 assert.equal(first.x,(stage.x+Math.cos(anchor)*4)*100)
 assert.equal(first.y,(stage.y+Math.sin(anchor)*4)*100)
 assert.equal(first.what,'box')
 assert.deepEqual(p.stock,stock)
 assert.equal(p.record.spent,record.spent)
 const old=a.map(u=>({job:u.job,dest:u.dest&&{...u.dest},nextMuster:u.nextMuster}))
 w.tick+=20
 const [second]=actualAssembly(f)
 assert.deepEqual(sent(second),ids(b))
 assert.deepEqual(a.map(u=>({job:u.job,dest:u.dest,nextMuster:u.nextMuster})),old,'Existing group movement was overwritten')
 assert.deepEqual(actualAssembly(f),[],'An already assigned group received another idle assembly')
}
{
 const f=fixture(),a=f.batch(SIZE,true,true)
 const [c]=actualAssembly(f)
 assert.deepEqual(sent(c),ids(a),'A nearby free member was left out of a regroup')
 // The first far candidate, not the first near member, remains the anchor.
 assert.equal(c.ids[0],a[1].id)
 const angle=a[1].id*2.4
 assert.equal(c.x,(stage.x+Math.cos(angle)*4)*100)
 assert.equal(c.y,(stage.y+Math.sin(angle)*4)*100)
}
{
 const f=fixture(),a=f.batch()
 a.at(-1).hp=0;f.w.recount()
 const [c]=actualAssembly(f)
 assert.deepEqual(sent(c),ids(a.slice(0,-1)),'Dead member included or surviving group split')
}
console.log('Pass: actual existing 15-member NPC game squad assembly, unchanged stage offset/normal command/cost/cooldown, near member and living-only groups')

// Bounded individuals and whole-group exception. A group that does not
// fit beside earlier singles waits for the next normal decision.
{
 const f=fixture(),single=f.batch(20,false),[c]=actualAssembly(f)
 assert.deepEqual(sent(c),ids(single.slice(0,14)))
 assert(single.slice(14).every(u=>u.job==='idle'))
}
{
 const f=fixture(),[u]=f.batch(1,false),a=f.batch()
 const [first]=actualAssembly(f)
 assert.deepEqual(first.ids,[u.id]);assert(a.every(v=>v.job==='idle'))
 f.w.tick+=20
 const [second]=actualAssembly(f)
 assert.deepEqual(sent(second),ids(a))
}
{
 const f=fixture(),a=f.batch(),u=a[0],{w,p}=f
 // Actual ordinary orders with a queued second leg. Assembly must not
 // overwrite that member's existing order or take only the idle others.
 w.command(p.id,{kind:'go',ids:[u.id],what:'line',x:6200,y:7400,target:0,attack:false})
 w.command(p.id,{kind:'go',ids:[u.id],what:'line',x:6400,y:7400,target:0,attack:false,queue:true})
 assert(u.route.length)
 const route=JSON.stringify(u.route),job=u.job,dest={...u.dest}
 assert.deepEqual(actualAssembly(f),[])
 assert.equal(JSON.stringify(u.route),route);assert.equal(u.job,job);assert.deepEqual(u.dest,dest)
 assert(a.slice(1).every(v=>v.job==='idle'))
 // An idle member with an already scheduled route must be left to dispatch
 // it normally, including ordinary ungrouped members.
 w.idle(u)
 assert(u.route.length)
 assert.deepEqual(actualAssembly(f),[])
 assert.equal(JSON.stringify(u.route),route)
 u.route=[];u.braced=true
 assert.deepEqual(actualAssembly(f),[])
 u.braced=false
 assert.deepEqual(actualAssembly(f,a.slice(1)),[],'A squad member absent from the free pool was ignored')
 u.nextMuster=w.tick+40
 assert.deepEqual(actualAssembly(f),[])
 w.tick+=40
 const [c]=actualAssembly(f)
 assert.deepEqual(sent(c),ids(a))
}
{
 const f=fixture(),[u]=f.batch(1,false)
 u.route=[{x:60,y:60}]
 assert.deepEqual(actualAssembly(f),[])
 assert.equal(u.route.length,1)
}
{
 const f=fixture(),a=f.batch(5),{w,p}=f
 const producer=w.owned.find(u=>u.i===p.id&&u.b&&u.k==='camp')
 assert(producer)
 // Represent the real in-progress generic squad queue: only five of its
 // members have left so far. No new idle assembly interrupts that queue.
 producer.q=[{k:kind,left:0,sq:a[0].sq,made:5}]
 assert.deepEqual(actualAssembly(f),[])
 for(let i=a.length;i<SIZE;i++){const u=w.add(p.id,kind,stage.x-23+(i%5)*.9,stage.y+(i/5|0)*.9);u.sq=a[0].sq;a.push(u);f.units.push(u)}
 producer.q=[]
 w.recount()
 const [c]=actualAssembly(f)
 assert.deepEqual(sent(c),ids(a))
}
console.log('Pass: bounded single-unit batches, no squad splitting to fit, existing queued/held/cooldown/assignment/partial training preserved')

// Online and scripted/fixed games retain the exact historical branch.
// Only standard local openings apply the new selection rule.
for(const flags of [{code:'existing-online',seats:setup.players},{conquest:true,mode:1}]){
 const f=fixture(flags),a=f.batch()
 const [c]=actualAssembly(f)
 assert.deepEqual(sent(c),ids(a.slice(0,14)))
 assert.equal(a.at(-1).job,'idle')
}
for(const flags of [{code:'room'},{conquest:true},{city:true},{front:true},{stress:true},{deathMatch:true},{regicide:true},{mode:1},{mode:5},{mode:6},{mode:7},{mode:8},{mode:9},{victory:'hill'},{victory:'wonder'},{victory:'defend'},{victory:'regicide'}])
 assert(!localIdleAssembly({...setup,...flags}))
for(const victory of ['conquest','hq','time','prosperity'])assert(localIdleAssembly({...setup,victory}))
assert(localIdleAssembly({...setup,hard:true}))
console.log('Pass: actual online and Conquest opening preserve old batching; all fixed/special gate and normal difficulties isolated')

function digest(w){
 return {tick:w.tick,rng:w.random.state,stock:w.players.map(p=>p.stock),units:w.owned.filter(u=>u.hp>0).map(u=>[u.id,u.x,u.y,u.job,u.target,u.nextMuster??0,u.route?.length]),minds:w.players.map(p=>p.mind?.stage)}
}
{
 // Actual movement, local replay from the same seed and both ordinary
 // save/clone paths keep the same generic group schedule.
 const f=fixture(),a=f.batch(),b=f.batch()
 actualAssembly(f)
 const opening=a.map(u=>[u.x,u.y])
 const saved=decode(encode(f.w)),copied=clone(f.w)
 const replay=fixture();replay.batch();replay.batch();actualAssembly(replay)
 assert.deepEqual(digest(saved),digest(f.w));assert.deepEqual(digest(copied),digest(f.w));assert.deepEqual(digest(replay.w),digest(f.w))
 for(const game of [f.w,saved,copied,replay.w])for(let n=0;n<80;n++)game.step()
 for(const game of [saved,copied,replay.w])assert.deepEqual(digest(game),digest(f.w))
 assert(a.some((u,i)=>Math.hypot(u.x-opening[i][0],u.y-opening[i][1])>.1),'No actual group movement occurred')
}
console.log('Pass: ordinary saved, cloned and replayed seeded World play continues deterministically')

// Natural peaceful Watch simulations. Identify only the existing idle
// assembly command by its already-set nextMuster marker. No target,
// weapon, engagement, or tactical metrics are collected.
const metrics=[]
for(const seed of [19,301]){
 const w=new World({...setup,seed}),batches=[]
 const command=w.command
 w.command=function(seat,c){
  const units=c.ids?.map(id=>w.ids[id])||[]
  if(c.kind==='go'&&c.what==='box'&&units.length&&units.every(u=>u&&!u.b&&u.nextMuster===w.tick+200)){
   const squads=new Map()
   for(const u of units)if(u.sq)squads.set(u.sq,(squads.get(u.sq)||0)+1)
   batches.push({n:units.length,queued:units.filter(u=>u.route?.length).length,squads:[...squads].map(([id,moved])=>({moved,living:w.owned.filter(u=>u.i===seat&&u.hp>0&&u.sq===id).length}))})
  }
  return command.call(w,seat,c)
 }
 for(let n=0;n<1800;n++)w.step()
 delete w.command
 const groups=batches.flatMap(b=>b.squads)
 const partial=groups.filter(g=>g.moved<g.living).length
 const queued=batches.reduce((n,b)=>n+b.queued,0)
 assert.equal(partial,0,'A naturally assembled squad was split');assert.equal(queued,0,'A queued assignment was overwritten')
 metrics.push({seed,ticks:w.tick,batches:batches.length,moved:batches.reduce((n,b)=>n+b.n,0),squadBatches:groups.length,partial,queued})
}
assert(metrics.some(m=>m.squadBatches>0),'Natural test never exercised an existing squad assembly')
console.log('Pass: natural Peaceful Watch idle assembly metrics',JSON.stringify(metrics))
