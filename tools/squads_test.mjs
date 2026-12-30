import assert from 'node:assert/strict'
import {Results} from '../engine/results.mjs'
import {spec} from '../engine/doctrine.mjs'
import {marchRank} from '../engine/ranks.mjs'
import {World,T,types} from '../engine/sim.mjs'
import {indexTraffic,steer} from '../engine/traffic.mjs'
import {installRidges} from '../engine/frontier.mjs'
import {squadRoutes} from '../engine/unit_rows.mjs'
import {encode,decode} from '../engine/save.mjs'
// Rifle squads: one order trains 15 soldiers for 10 population, an order to
// one soldier goes to the squad, the squad keeps together, the last casualty
// releases the population, tank rounds blast soldiers near the burst, and a saved
// match keeps its squads.
const run=(w,n)=>{while(n--)w.step()}
const alive=(w,sq)=>w.owned.filter(u=>u.sq===sq&&u.hp>0)
assert.equal(types.rifle.squad,15)
assert.equal(types.rifle.pop,10)

const w=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3},true)
const p=w.players[0]
w.godMode(p,true)
const camp=w.add(0,'camp',p.hq.x+12,p.hq.y)
w.recount()
const before=p.used
w.command(0,{kind:'train',what:'rifle',ids:[camp.id]})
assert.equal(p.pending,10,'a squad holds 10 population while it trains')
run(w,40)
const squad=w.owned.find(u=>u.sq&&u.home===camp.id)
const guards=w.owned.filter(u=>u.k==='rifle'&&u.i===0&&!u.home)
assert.equal(guards.length,3)
assert.deepEqual(w.selection(0,{ids:[guards[0].id]}),guards)
assert(squad,'a squad left the barracks')
const sq=squad.sq
assert.equal(alive(w,sq).length,15)
// The three starting riflemen hold 2 population; 18 riflemen hold 12.
assert.equal(p.used,before+10)

// An order to one soldier moves all fifteen, in formation, and they arrive together.
const goal={x:p.hq.x+30,y:p.hq.y}
w.command(0,{kind:'go',ids:[squad.id],x:Math.round(goal.x*100),y:Math.round(goal.y*100)})
assert.equal(alive(w,sq).filter(u=>u.job==='move').length,15)
run(w,400)
let m=alive(w,sq),cx=m.reduce((t,u)=>t+u.x,0)/15,cy=m.reduce((t,u)=>t+u.y,0)/15
assert(Math.hypot(cx-goal.x,cy-goal.y)<2.5,'the squad reached its place')
assert(Math.max(...m.map(u=>Math.hypot(u.x-cx,u.y-cy)))<4,'the squad stands as one tight block')

// A soldier that strays far from the rest comes back.
const stray=m[7]
w.order(stray,stray.x,stray.y-14,null,false)
run(w,160)
w.idle(stray)
run(w,120)
cx=m.reduce((t,u)=>t+u.x,0)/15;cy=m.reduce((t,u)=>t+u.y,0)/15
assert(Math.hypot(stray.x-cx,stray.y-cy)<3.5,'the stray rejoined its squad')

// Casualties do not free individual population slots.
for(const u of m.slice(0,6))u.hp=0
run(w,1)
assert.equal(alive(w,sq).length,9)
assert.equal(p.used,before+10)

// A saved match keeps its squads, and an order to one soldier still moves them all.
const copy=decode(encode(w))
const kept=copy.owned.filter(u=>u.sq===sq&&u.hp>0)
assert.equal(kept.length,9)
copy.command(0,{kind:'go',ids:[kept[0].id],x:Math.round((goal.x-10)*100),y:Math.round(goal.y*100)})
assert.equal(kept.filter(u=>u.job==='move').length,9)

// One surviving passenger holds the original reservation, across a save
// and the final results snapshot. A second order has its own identity.
{
 const p=copy.players[0],truck=copy.add(0,'apc',80,70)
 const last=kept[0]
 for(const u of kept.slice(1))u.hp=0
 truck.passengers.push(last.id);last.inside=truck.id
 copy.recount()
 assert.equal(last.squadCapacity,15)
 assert.equal(p.used,before+10+types.apc.pop)
 const end=new Results(copy)
 end.close(copy,p)
 assert.equal(end.rows[0].pop,p.used)
 last.hp=0;copy.recount()
 assert.equal(p.used,before+types.apc.pop)
}

// A completed order waits for a single assembly area. Fourteen tiles
// and an isolated pocket across water cannot release a partial squad.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 const p=f.players[0],site=f.add(0,'camp',100,100)
 f.godMode(p,true);f.land.fill(0);f.block.fill(0)
 const open=(x,y)=>{f.land[x+y*f.n]=1}
 for(let x=98;x<=102;x++)for(let y=102;y<=104;y++)if(x!==102||y!==104)open(x,y)
 for(let x=98;x<=102;x++)open(x,96)
 f.recount()
 const base=p.used,serial=f.squads
 const train=()=>f.command(0,{kind:'train',what:'rifle',ids:[site.id]})
 train();f.stepUnit(site);f.recount()
 assert.equal(site.q[0].left,0)
 assert.equal(f.squads,serial)
 assert(!f.owned.some(u=>u.home===site.id))
 assert.deepEqual([p.used,p.pending],[base,10])
 const restored=decode(encode(f))
 for(const world of [f,restored]){
  const camp=world.ids[site.id]
  world.land[102+104*world.n]=1
  world.stepUnit(camp);world.recount()
  const men=world.owned.filter(u=>u.home===camp.id)
  assert.equal(men.length,15)
  assert.equal(new Set(men.map(u=>u.sq)).size,1)
  assert.equal(new Set(men.map(u=>u.x)).size,5)
  assert.equal(new Set(men.map(u=>u.y)).size,3)
  assert.equal(new Set(men.map(u=>u.x+world.n*u.y)).size,15)
  assert(men.every(u=>u.y>102&&u.squadCapacity===15&&u.angle===men[0].angle))
  assert.deepEqual([world.players[0].used,world.players[0].pending],[base+10,0])
 }
 // A second squad must avoid the first even before traffic is rebuilt.
 train();f.stepUnit(site)
 assert.equal(site.q.length,1)
 f.land.fill(1)
 site.rally={x:138,y:100}
 f.stepUnit(site);f.recount()
 const troops=f.owned.filter(u=>u.home===site.id)
 assert.equal(troops.length,30)
 assert.equal(new Set(troops.map(u=>u.x+f.n*u.y)).size,30)
 const next=troops.slice(15)
 assert(next.every(u=>u.x>102&&u.sq===next[0].sq&&u.job==='move'&&u.march===next[0].march))
 assert.notEqual(troops[0].sq,next[0].sq)
 for(const u of troops.slice(1,15))u.hp=0
 for(const u of next.slice(1))u.hp=0
 f.recount()
 assert.equal(p.used,base+20)
 for(const u of troops)u.hp=0
 f.recount()
 assert.equal(p.used,base)
}
// Old saves may have started releasing a paid order one soldier at
// a time. Do not count that order twice or replace an existing loss.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 const site=f.add(0,'camp',100,100),sq=f.newSquad(),base=f.players[0].used
 const veteran=f.add(0,'rifle',98.5,102.5)
 veteran.sq=sq;veteran.home=site.id
 site.q.push({k:'rifle',left:0,sq,made:2})
 f.land.fill(0);f.block.fill(0)
 f.stepUnit(site);f.recount()
 assert.equal(f.players[0].used+f.players[0].pending,base+10)
 assert.equal(site.q.length,1)
 f.land.fill(1)
 f.stepUnit(site);f.recount()
 assert.equal(site.q.length,0)
 assert.equal(alive(f,sq).length,14)
 assert(alive(f,sq).every(u=>u.squadCapacity===15))
 assert.equal(f.players[0].used,base+10)
}

// On irregular ground use a connected patch when no rectangle fits.
// Three starting guards keep their two population until the last loss.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 const site=f.add(0,'camp',100,100),p=f.players[0],base=p.used
 const guards=f.army.filter(u=>u.i===0&&u.k==='rifle')
 assert(guards.length===3&&guards.every(u=>u.squadCapacity===3))
 guards[0].hp=guards[1].hp=0;f.recount()
 assert.equal(p.used,base)
 guards[2].hp=0;f.recount()
 assert.equal(p.used,base-2)
 f.land.fill(0);f.block.fill(0)
 for(let x=98;x<=101;x++)for(let y=102;y<=105;y++)if(x!==100||y!==103)f.land[x+y*f.n]=1
 site.q.push({k:'rifle',left:0})
 f.stepUnit(site)
 const men=f.owned.filter(u=>u.home===site.id)
 assert.equal(men.length,15)
 assert(men.every(u=>f.land[Math.floor(u.x)+Math.floor(u.y)*f.n]))
 assert.equal(new Set(men.map(u=>u.x+f.n*u.y)).size,15)
}

console.log('Pass: cohesive exits, blocked queues, simultaneous squads, rallies and last-survivor population')

// A tank round throws soldiers around its target off their feet.
{
 const f=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3},true)
 const crowd=[],blastSquad=f.newSquad()
 for(let i=0;i<9;i++){const u=f.add(1,'rifle',100+(i%3)*1.04,100+Math.floor(i/3)*1.04);u.sq=blastSquad;crowd.push(u)}
 const tank=f.add(0,'tank',106,101.04)
 f.recount()
 f.command(0,{kind:'go',ids:[tank.id],target:crowd[4].id,x:10104,y:10104})
 for(let t=0;t<80&&!crowd.some(u=>u!==crowd[4]&&u.hp<u.max);t++)f.step()
 assert(crowd.filter(u=>u.hp<u.max).length>=3,'one round hurt several soldiers')
}
// Three squads sent together stand as three blocks: no soldier of one
// stands among another, and each stays tight on the march.
{
 const f=new World({players:[{name:'A',civ:1},{name:'B',civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields?.fill(0);f.block?.fill(0);for(const o of f.objs)if(o.i<0)o.hp=0
 const squads=[90,100,110].map((y,k)=>{const m=[];for(let n=0;n<15;n++){const u=f.add(0,'rifle',40+(n%5)*1.04,y+Math.floor(n/5)*1.04);u.sq=900+k;m.push(u)}return m})
 f.recount()
 f.command(0,{kind:'go',ids:squads.map(m=>m[0].id),x:11000,y:10000})
 let worst=0
 const mid=m=>({x:m.reduce((t,u)=>t+u.x,0)/m.length,y:m.reduce((t,u)=>t+u.y,0)/m.length})
 for(let t=0;t<600;t++){f.step();for(const m of squads){const c=mid(m);worst=Math.max(worst,...m.map(u=>Math.hypot(u.x-c.x,u.y-c.y)))}}
 assert(worst<4,'each squad keeps within 4 tiles of its middle on the march: '+worst.toFixed(1))
 const centers=squads.map(mid)
 for(const [k,m] of squads.entries())for(const u of m){
  const own=Math.hypot(u.x-centers[k].x,u.y-centers[k].y)
  assert(centers.every((c,j)=>j===k||Math.hypot(u.x-c.x,u.y-c.y)>own),'a soldier stands nearest its own squad')
 }
}
console.log('Pass: squads of 15 for 10 population, one order for the squad, tight blocks that never mix, losses, saves and tank blasts')

// Go around the same end of a wall, turn twice, and replay a save taken
// during the detour. Check both intact and depleted squads.
for(const count of [15,9]){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0)
 for(const o of f.objs)if(o.i<0)o.hp=0
 for(let y=88;y<112;y++)f.add(0,'reinforced',70.5,y+.5)
 const sq=900
 const m=Array.from({length:count},(_,n)=>{
  const u=f.add(0,'rifle',40+(n%3)*.95,98+Math.floor(n/3)*.95)
  u.sq=sq
  return u
 })
 f.recount()
 const ids=[m[0].id]
 f.command(0,{kind:'go',ids,x:10000,y:10000})
 f.command(0,{kind:'go',ids,x:10000,y:14000,queue:true})
 f.command(0,{kind:'go',ids,x:6000,y:14000,queue:true})
 assert(m.every(u=>Math.abs(u.route[0].facing-Math.PI/2)<1e-6),'turn starts at first waypoint')
 const route=squadRoutes(m,0)[sq]
 assert.equal(route.turns.length,2)
 for(const [i,[x,y]] of [route.via,...route.turns].entries()){
  assert(Math.hypot(x-[100,100,60][i],y-[100,140,140][i])<.001,'one marker at each formation center')
 }
 assert.deepEqual(squadRoutes(m,1),{},'rival must not see our queue')
 assert.deepEqual(squadRoutes(decode(encode(f)).active,0)[sq],route,'saved shared legs')
 const pending=m[0].route
 const firstWith=orders=>squadRoutes([{...m[0],route:orders},...m.slice(1)],0)[sq]
 assert.deepEqual(firstWith([{x:70,y:99},...pending]),{via:null,turns:route.turns},'ignore private regroup')
 assert.deepEqual(firstWith(pending.slice(1)),{via:null,turns:route.turns.slice(1)},'front moved ahead')
 assert.equal(firstWith([]),undefined,'no common queued leg')
 assert.equal(firstWith([pending[0],{...pending[1],march:{},convoy:{}}]),undefined,'matching coordinates alone are insufficient')
 assert.equal(firstWith([pending[0],{...pending[1],id:41}]),undefined,'never plot a targeted attack as a ground order')
 assert.deepEqual(squadRoutes([...m,{...m[0],i:1,route:[]}],0)[sq],route,'same squad number on another side')
 const crossing=new Set()
 let worst=0,replay
 for(let t=0;t<750;t++){
  if(t===100)replay=decode(encode(f))
  f.step()
  if(replay)replay.step()
  const cx=m.reduce((sum,u)=>sum+u.x,0)/count,cy=m.reduce((sum,u)=>sum+u.y,0)/count
  for(const u of m){
   if(u.x>=70&&u.x<71&&u.y<130)crossing.add(Math.sign(u.y-100))
   worst=Math.max(worst,Math.hypot(u.x-cx,u.y-cy))
   if(replay){
    const v=replay.ids[u.id]
    assert.equal(v.x,u.x);assert.equal(v.y,u.y)
   }
  }
 }
 assert.equal(crossing.size,1,'the squad split around opposite sides of the wall')
 assert(worst<2.8,'squad spread through obstacle and turns: '+worst)
 assert(m.every(u=>u.job==='idle'&&Math.hypot(u.x-60,u.y-140)<3),'did not finish both queued turns')
 f.command(0,{kind:'delete',ids:[m[2].id]})
 assert.equal(m[2].hp,0)
 assert.equal(m.filter(u=>u.hp>0).length,count-1,'delete only the requested soldier')
 console.log('Pass: shared detour, queued corners, mid-march save and individual deletion with',count,'soldiers. Max spread:',worst.toFixed(2))
}

// A short straight-line distance to the waypoint can still mean a long
// walk around a ridge. Do not split at opposite ends or strand a file
// on the near side when the back rank would land inside the wall.
for(const [obstacle,x,queue] of [['ridge',7100,false],['wall',7000,true],['wall',6900,false]]){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 const sq=f.newSquad()
 const m=Array.from({length:15},(_,n)=>Object.assign(
  f.add(0,'rifle',40+(n%3-1)*.76,100+((n/3|0)-2)*.76),{sq,stance:'passive'}))
 f.recount()
 const order={kind:'go',ids:[m[0].id],x,y:10000}
 const before=f.markers(0,order)
 const ridge=Array.from({length:24},(_,j)=>[69,88+j])
 if(obstacle==='ridge')installRidges(f,[ridge])
 else{
  const wall=ridge.map(([a,b])=>f.add(1,'reinforced',a+.5,b+.5))
  f.recount()
  assert.deepEqual(f.markers(0,order),before,'markers disclosed a distant enemy wall')
  for(const panel of wall)panel.i=0
  f.recount()
 }
 const preview=f.markers(0,order)
 assert.equal(preview.length,15)
 assert(preview.every(([a])=>x===6900?a<69:a>=70),'slot on wrong side of ridge')
 f.command(0,order)
 const key=({dest})=>[+dest.x.toFixed(4),+dest.y.toFixed(4)].join()
 assert.deepEqual(m.map(key).sort(),preview.map(String).sort())
 if(queue)f.command(0,{...order,x:11000,y:11000,queue:true})
 const ends=new Set()
 let peak=0,replay
 for(let t=0;t<(queue?420:280);t++){
  if(queue&&t===85)replay=decode(encode(f))
  f.step()
  if(replay)replay.step()
  const cx=m.reduce((s,u)=>s+u.x,0)/m.length,cy=m.reduce((s,u)=>s+u.y,0)/m.length
  for(const u of m){
   if(Math.floor(u.x)===69){
    assert(u.y<88||u.y>=112,'walked through the ridge')
    ends.add(Math.sign(u.y-100))
   }
   peak=Math.max(peak,Math.hypot(u.x-cx,u.y-cy))
   if(replay){
    const v=replay.ids[u.id]
    assert.deepEqual([v.x,v.y,v.job],[u.x,u.y,u.job],'detour changed after loading')
   }
  }
 }
 assert.equal(ends.size,x===6900?0:1,'split around opposite ends of the ridge')
 assert(peak<2.8,'straggler at ridge: '+peak)
 assert(m.every(u=>u.job==='idle'&&!u.route.length&&Math.hypot(u.x-u.dest.x,u.y-u.dest.y)<.04),'failed to settle')
 if(queue)assert(m.every(u=>u.x>107&&u.y>107),'lost the queued move')
 console.log('Pass:',obstacle,x,'waypoint, max radius',peak.toFixed(2))
}

// A gate is open ground for destination markers, even with temporary
// traffic in its doorway. A lock is public to the owner.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0)
 const sq=f.newSquad()
 const m=Array.from({length:15},(_,n)=>Object.assign(f.add(0,'rifle',40+n%3,98+(n/3|0)),{sq}))
 f.recount()
 const order={kind:'go',ids:[m[0].id],x:7000,y:10000,queue:true}
 f.command(0,{...order,x:5200,queue:false})
 const open=f.markers(0,order)
 const gate=f.add(0,'gate',69.5,100,false,{size:6,span:1})
 f.closed=new Set([69+100*f.n])
 assert.deepEqual(f.markers(0,order),open,'gate traffic changed preview')
 gate.locked=true
 const shifted=f.markers(0,order)
 assert(shifted.every(([x])=>x>=70),'queued rank in locked door')
 f.command(0,order)
 assert.deepEqual(m.map(u=>[u.route[0].x,u.route[0].y].map(a=>+a.toFixed(4)).join()).sort(),shifted.map(String).sort())
}

// A long chase must not replace the original attack-move or the turn after it.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 const m=Array.from({length:15},(_,n)=>{
  const u=f.add(0,'rifle',40+n%5,98+Math.floor(n/5))
  u.sq=10
  return u
 })
 const soldier=m[0],enemy=f.add(1,'rifle',55,100)
 f.recount()
 const ids=[soldier.id]
 f.command(0,{kind:'go',ids,x:9000,y:10000,attack:true})
 f.command(0,{kind:'go',ids,x:9000,y:13000,queue:true})
 const {dest,march,convoy}=soldier,turn=soldier.route[0]
 soldier.x=53;soldier.foe=enemy.id
 f.keepSquads()
 assert.equal(soldier.job,'move')
 assert.equal(soldier.route[1],turn)
 assert.equal(soldier.route[0].attack,true)
 assert.equal(soldier.route[0].x,dest.x)
 assert.equal(soldier.route[0].y,dest.y)
 assert.equal(soldier.route[0].march,march)
 assert.equal(soldier.route[0].convoy,convoy)
 assert(m.slice(1).every(u=>u.job==='advance'&&u.route.length===1))
 console.log('Pass: break off a chase and resume the original attack-move before queued orders')
}

// A front rank stopping at maximum range used to screen its own back ranks.
// Test both a designated target and a target picked up on the march.
for(const manual of [false,true]){
 const field=new World({players:[{civ:1},{civ:1}],map:0,seed:3})
 field.land.fill(1);field.fields.fill(0);field.block.fill(0);field.wild=[]
 const sq=field.newSquad()
 const line=Array.from({length:15},(_,i)=>Object.assign(field.add(0,'rifle',70+i%5*.76,100+Math.floor(i/5)*.76),{sq}))
 const target=field.add(1,'heavyTank',92,102)
 target.stance='passive';target.hp=target.max=100000
 field.recount()
 field.command(0,{kind:'go',ids:[line[0].id],x:11500,y:10000,attack:true,...manual?{target:target.id}:{}})
 let max=0
 for(let t=0;t<180;t++){
  field.step()
  const cx=line.reduce((s,u)=>s+u.x,0)/line.length,cy=line.reduce((s,u)=>s+u.y,0)/line.length
  max=Math.max(max,...line.map(a=>Math.hypot(a.x-cx,a.y-cy)))
 }
 assert(max<2.8,'Open-ground formation spread '+max)
 assert(line.every(u=>u.fired>0),'The back ranks never reached firing range')
 console.log('Pass: all fifteen riflemen fired on',manual?'direct attack':'attack-move','with max radius',max.toFixed(2))
}

// Once formation movement hands off to the final approach, don't pull
// a trailing file backwards or insert a new order ahead of a queued turn.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 const camp=f.add(1,'camp',80,80)
 const m=Array.from({length:9},(_,i)=>Object.assign(f.add(0,'rifle',71+i%3,79+Math.floor(i/3)),{sq:10}))
 const rear=m[0]
 f.recount()
 for(const u of m)f.order(u,camp.x,camp.y,camp)
 f.command(0,{kind:'go',ids:[rear.id],queue:true,x:6000,y:8000})
 const turn=rear.route[0]
 assert(turn)
 for(const [x,y] of [[68,80],[72,83.5]]){
  Object.assign(rear,{x,y})
  f.keepSquads()
  assert.equal(rear.job,'attack','closing soldier sent back to a stale regroup point')
  assert.equal(rear.target,camp.id)
  assert.equal(rear.route.length,1)
  assert.equal(rear.route[0],turn)
 }
 // A stranded file must still regroup and then resume the assault.
 rear.fallback=f.layout
 f.keepSquads()
 assert.equal(rear.job,'move')
 assert.equal(rear.route[0].id,camp.id)
 assert.equal(rear.route[1],turn)
}

// A short final step can pass a squadmate attacking the same building.
// Held lines, other squads and opponents must still block that step.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.block.fill(0)
 const rear=f.add(0,'rifle',70,80),front=f.add(0,'rifle',70.55,80)
 const camp=f.add(1,'camp',76.5,80),tank=f.add(1,'tank',77,90)
 const attack={sq:f.newSquad(),job:'attack',target:camp.id}
 for(const u of [rear,front])Object.assign(u,attack)
 f.army=[rear,front]
 indexTraffic(f,f.n)
 const straight=()=>steer(f,rear,.2,0,f.n)===0
 assert(straight(),'rear rank blocked by a squadmate')
 for(const change of [{sq:f.newSquad()},{i:1},{target:tank.id},{job:'idle',braced:true}]){
  Object.assign(front,attack,{i:0,braced:false},change)
  assert(!straight(),'incorrect clearance for '+JSON.stringify(change))
 }
 Object.assign(front,attack,{braced:false,target:tank.id})
 rear.target=tank.id
 assert(!straight(),'building approach clearance carried over to a mobile target')
}

// #72: a direct attack through a forest gap used to strand riflemen
// behind the tanks or repeatedly send them back to a regroup point.
// Also cover a broad line folding into multiple rows. One rifleman
// used to stay outside weapon range even after 500 ticks in each case.
for(const [count,kind,gap=2,offset=0,limit] of [[1,'tank',2,0,2.5],[2,'tank',2,0,4],[4,'camp',2,0,4.8],[4,'camp',3,0,5],[4,'camp',3,3,5.1],[4,'camp',2,-3,6],[4,'camp',4,4,5.2],
 [6,'camp',null,0,4],[9,'camp',3,0,4.8]]){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 if(gap!==null){
  for(let x=60;x<76;x++)for(let y=90;y<110;y++)if(y<100-gap||y>100+gap)f.node(x,y,x%7?1:2)
  for(let i=0;i<2;i++)Object.assign(f.add(0,'tank',63.5+i*6,100.5-i),{braced:true,stance:'stand',angle:0})
 }
 const squads=Array.from({length:count},(_,j)=>{
  const sq=f.newSquad(),y=98.5+(j-(count-1)/2)*4
  return Array.from({length:15},(_,i)=>{
   const u=f.add(0,'rifle',40+(i%3)*.76,y+Math.floor(i/3)*.76)
   u.sq=sq
   return u
  })
 })
 const target=f.add(1,kind,kind==='tank'?99:98,100+offset)
 target.hp=target.max=1e6;target.stance='passive';target.braced=true
 f.recount()
 const ids=squads.map(m=>count>4?-m[0].sq:m[0].id)
 f.command(0,{kind:'go',ids,x:target.x*100,y:target.y*100,target:target.id})
 let worst=0,replay
 for(let t=0;t<(count===4?600:500);t++){
  if(count===1&&t===90)replay=decode(encode(f))
  f.step()
  if(replay)replay.step()
  // The target blocks its own center. A reachable edge must not send
  // the outer files to a displaced rally point beyond the building.
  if(target.b&&t===0)assert(squads.flat().every(u=>!u.approach),'unnecessary rally at a reachable footprint')
  if(target.b&&t===119)replay=decode(encode(f)) // Midway through the bottleneck.
  if(target.b&&t===349){
   assert(squads.flat().every(u=>u.fired>0),'rear ranks late to the assault')
   assert(worst<(count>4?limit:3.8),'assault formation stretched on approach: '+worst)
  }
  for(const m of squads){
   const x=m.reduce((s,u)=>s+u.x,0)/m.length,y=m.reduce((s,u)=>s+u.y,0)/m.length
   for(const u of m){
    worst=Math.max(worst,Math.hypot(u.x-x,u.y-y))
    if(replay){
     const v=replay.ids[u.id]
     assert.deepEqual([v.x,v.y,v.fired],[u.x,u.y,u.fired],'approach diverged after reload')
    }
   }
  }
 }
 assert(worst<limit,'split at the forest gap: '+worst)
 assert(squads.flat().every(u=>u.fired>0),'rear ranks failed to engage')
 console.log('Pass: direct attack',gap===null?'on open ground by':'through forest and armor by',count,'squad(s), gap',gap,'offset',offset,'max radius',worst.toFixed(2))
}

// A direct attack should keep ranks through a bend, then release all
// rifles to take their shots. Reload during a tank detour, and check
// that a fleeing target does not draw the rear into a regroup loop.
for(const mode of ['ridge','parked','chase']){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 const sq=f.newSquad()
 const m=Array.from({length:15},(_,n)=>Object.assign(
  f.add(0,'rifle',40+(n%3-1)*.76,100+((n/3|0)-2)*.76),{sq}))
 if(mode==='ridge')installRidges(f,[Array.from({length:24},(_,j)=>[69,88+j])])
 const parked=mode==='parked'?Array.from({length:6},(_,i)=>Object.assign(
  f.add(0,'tank',62,95+2*i),{stance:'stand',braced:true,angle:0})):[]
 const target=Object.assign(f.add(1,'tank',mode==='ridge'?76:94,100),{stance:'passive',hp:1e6,max:1e6,braced:true})
 f.recount()
 const ids=[m[0].id]
 f.command(0,{kind:'go',ids,x:target.x*100,y:10000,target:target.id})
 f.command(0,{kind:'go',ids,x:11000,y:12000,queue:true})
 let peak=0,replay
 const ends=new Set()
 for(let tick=0;tick<(mode==='chase'?440:320);tick++){
  if(mode==='chase'&&tick===125)f.command(1,{kind:'go',ids:[target.id],x:13000,y:13000})
  if(mode==='parked'&&tick===115)replay=decode(encode(f))
  f.step()
  if(replay)replay.step()
  const x=m.reduce((s,u)=>s+u.x,0)/m.length,y=m.reduce((s,u)=>s+u.y,0)/m.length
  for(const u of m){
   peak=Math.max(peak,Math.hypot(u.x-x,u.y-y))
   if(mode==='ridge'&&Math.floor(u.x)===69){
    assert(u.y<88||u.y>=112,'crossed a blocked cliff')
    ends.add(Math.sign(u.y-100))
   }
   if(replay){
    const v=replay.ids[u.id]
    assert.deepEqual([v.x,v.y,v.fired],[u.x,u.y,u.fired],'detour diverged after reload')
   }
  }
 }
 if(mode==='ridge')assert.equal(ends.size,1,'pursuit split at the ridge')
 if(mode==='chase')assert(target.x>128,'target did not flee')
 for(const [i,t] of parked.entries())assert.deepEqual([t.x,t.y],[62,95+2*i],'pushed a parked tank')
 assert(m.every(u=>u.fired>0&&u.target===target.id&&u.route.length===1),'lost contact or queued turn: '+mode)
 assert(peak<(mode==='chase'?3.6:2.8),'direct attack spread: '+mode+' '+peak)
 console.log('Pass: squad pursuit',mode,'max radius',peak.toFixed(2))
}

// Follow a moving contact without turning the attack into a move or
// discarding the order queued behind it.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3})
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 const sq=f.newSquad()
 const ranks=Array.from({length:15},(_,i)=>Object.assign(f.add(0,'rifle',40+i%3,98+Math.floor(i/3)),{sq}))
 const tank=f.add(1,'tank',100,100)
 tank.stance='passive';tank.hp=tank.max=1e6
 f.recount()
 const ids=[ranks[0].id]
 f.command(0,{kind:'go',ids,target:tank.id,x:10000,y:10000})
 f.command(0,{kind:'go',ids,x:11000,y:14000,queue:true})
 run(f,40)
 f.command(1,{kind:'go',ids:[tank.id],x:10000,y:12800})
 run(f,340)
 assert(tank.y>125)
 assert(ranks.every(u=>u.fired>0&&u.target===tank.id&&u.route.length===1),'lost the moving target or queued turn')
 tank.hp=0
 run(f,220)
 assert(ranks.every(u=>Math.hypot(u.x-110,u.y-140)<3),'lost destination after the target died')
 console.log('Pass: moving target, target death and queued squad move')
}

// A patrol used to reverse one soldier at a time and lose its shared
// route after the first turn. Contact en route must not count as arrival.
for(const contact of [false,true]){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0)
 for(const o of f.objs)if(o.i<0)o.hp=0
 for(let y=88;y<112;y++)f.add(0,'reinforced',70.5,y+.5)
 const sq=f.newSquad()
 const m=Array.from({length:15},(_,i)=>Object.assign(f.add(0,'rifle',40+i%3*.95,98+Math.floor(i/3)*.95),{sq}))
 const ids=[m[0].id]
 f.recount()
 f.command(0,{kind:'go',what:'line patrol',ids,x:10000,y:10000})
 const tank=contact?f.add(1,'tank',62,86):null
 if(tank){tank.stance='passive';tank.hp=tank.max=1e6}
 let turns=0,peak=0,replay
 for(let tick=0;tick<1250&&turns<3;tick++){
  if(tank&&tick===200){
   assert(m.every(u=>u.fired>0),'patrol ignored the tank')
   tank.hp=0
  }
  f.step()
  if(replay)replay.step()
  const alive=m.filter(u=>u.hp>0)
  const cx=alive.reduce((s,u)=>s+u.x,0)/alive.length,cy=alive.reduce((s,u)=>s+u.y,0)/alive.length
  const outbound=m[0].patrol[0].x>70
  for(const u of alive){
   peak=Math.max(peak,Math.hypot(u.x-cx,u.y-cy))
   assert.equal(u.patrol[0].x>70,outbound,'part of the patrol turned early')
   if(replay){
    const v=replay.ids[u.id]
    assert.deepEqual([v.x,v.y,v.job,v.patrol[0].x],[u.x,u.y,u.job,u.patrol[0].x])
   }
  }
  if(outbound===(turns%2===0))continue
  assert(alive.every(u=>outbound?u.x<46:u.x>95),'patrol reversed before reaching its posts')
  assert(alive.every(u=>u.march&&u.march===m[0].march),'patrol lost its shared field')
  turns++
  if(turns===1){
   if(!contact)for(const u of m.slice(9))u.hp=0
   replay=decode(encode(f))
  }
 }
 assert.equal(turns,3,'patrol failed to return and repeat')
 assert(peak<5,'patrol spread: '+peak)
 f.command(0,{kind:'go',ids,x:4000,y:13000,queue:true})
 run(f,550)
 assert(m.filter(u=>u.hp>0).every(u=>!u.patrol&&Math.hypot(u.x-40,u.y-130)<3),'queued order lost after patrol')
 console.log('Pass: patrol around wall, reload and queued exit with',contact?'combat':'casualties','peak radius',peak.toFixed(2))
}

// Shift while the first soldier waits must queue for the whole squad.
// A single survivor can still patrol and take a Stop command.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0)
 const sq=f.newSquad()
 const pair=[40,41].map(x=>Object.assign(f.add(0,'rifle',x,100),{sq}))
 f.recount()
 const ids=[pair[0].id]
 const patrol={kind:'go',what:'line patrol',ids,x:7000,y:10000}
 f.command(0,patrol)
 f.idle(pair[0])
 f.command(0,{kind:'go',ids,x:7000,y:12000,queue:true})
 assert(pair.every(u=>u.patrol&&u.route.length===1))
 f.command(0,patrol)
 pair[1].hp=0
 run(f,140)
 assert(pair[0].patrol[0].x<45,'last survivor waited for a casualty')
 f.command(0,{kind:'stop',ids})
 run(f,5)
 assert(!pair[0].patrol&&!pair[0].route.length&&pair[0].job==='idle')
}

// Measure against the assigned slot relative to the moving center, not
// just the squad's radius. A ball of soldiers can be tight but out of rank.
function slotError(m){
 const dx=m.reduce((s,u)=>s+u.dest.x-u.x,0)/m.length
 const dy=m.reduce((s,u)=>s+u.dest.y-u.y,0)/m.length
 return Math.max(...m.map(u=>Math.hypot(u.dest.x-u.x-dx,u.dest.y-u.y-dy)))
}
// The outer file used to split around a parked tank. Approach from
// either side, keep the queued turn and reload during the first leg.
function parkedLane(offset,owner=0){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 const sq=f.newSquad(),ids=[-sq]
 const m=Array.from({length:15},(_,i)=>Object.assign(
  f.add(0,'rifle',40+(i%3-1)*.76,100+((i/3|0)-2)*.76),{sq,stance:'passive'}))
 const tank=Object.assign(f.add(owner,'tank',58,100+offset),{braced:true,stance:'passive'})
 f.recount()
 f.command(0,{kind:'go',ids,x:9500,y:10000})
 f.command(0,{kind:'go',ids,x:11500,y:10000,queue:true})
 return {f,m,tank}
}
for(const offset of [-1.5,0,1.5]){
 const {f,m,tank}=parkedLane(offset)
 let replay,peak=0
 for(let tick=0;tick<320;tick++){
  if(tick===50)replay=decode(encode(f))
  const before=m.map(u=>u.x)
  f.step();replay?.step()
  if(tick>=30&&tick<110){
   peak=Math.max(peak,slotError(m))
   assert(m.every((u,i)=>u.x>=before[i]),'file doubled back')
   assert(m.every(u=>Math.hypot(u.x-tank.x,u.y-tank.y)>=tank.radius+tank.ext+u.radius),'clipped tank')
  }
  if(replay)for(const u of m){
   const v=replay.ids[u.id]
   assert.deepEqual([u.x,u.y,u.job,u.route.length],[v.x,v.y,v.job,v.route.length])
  }
 }
 assert(peak<.05,'formation split around parked tank: '+peak)
 assert.deepEqual([tank.x,tank.y],[58,100+offset])
 assert(m.every(u=>u.job==='idle'&&!u.route.length&&u.x>113),'lost queued leg')
}

// Leave ordinary steering in charge if the free flank disappears,
// a parked hull gets a new order, or the hull belongs to an opponent.
for(const mode of ['wall','closing','moving','enemy','pair']){
 const {f,m,tank}=parkedLane(1.5,mode==='enemy'?1:0)
 const center=()=>m.reduce((s,u)=>s+u.y,0)/m.length
 if(mode==='pair')Object.assign(f.add(0,'tank',62,98.5),{braced:true})
 f.recount()
 if(mode==='wall')for(let x=54;x<62;x++)f.add(0,'reinforced',x+.5,97.5)
 run(f,50)
 if(mode==='moving'||mode==='closing'){
  const y=center()
  assert(y<99.7,'expected squad to start turning')
  if(mode==='closing')f.add(0,'reinforced',58.5,97.5)
  else f.command(0,{kind:'go',ids:[tank.id],x:5800,y:12000})
  run(f,6)
  assert(center()>y,'squad kept turning toward a stale waypoint')
 }else assert(Math.abs(center()-100)<.01,'unexpected early turn: '+mode)
}
console.log('Pass: parked tank flank clearance, blocked flank, enemy, moving hull, queued order and reload')

for(const mode of ['diagonal','crossing','breach','halt','occupied']){
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 if(mode==='breach')for(let y=88;y<112;y++)if(y!==100)f.add(0,'reinforced',70.5,y+.5)
 function make(x){
  const sq=f.newSquad()
  return Array.from({length:15},(_,n)=>Object.assign(f.add(0,'rifle',x+(n%3-1)*.76,100+((n/3|0)-2)*.76),{sq,stance:'passive'}))
 }
 const a=make(40),groups=[a]
 if(mode==='crossing')groups.push(make(100))
 const tank=mode==='occupied'?Object.assign(f.add(0,'tank',100,100),{braced:true}):null
 f.recount()
 groups.forEach((m,i)=>f.command(0,{kind:'go',ids:[m[0].id],x:i?4000:10000,y:mode==='diagonal'?13800:10000}))
 let peak=0,haltX
 for(let t=0;t<320;t++){
  if(t===77&&mode==='halt'){
   // Simulate a few men deflected by passing traffic just before Stop.
   a[0].x-=.38;a[4].y-=.28;a[9].x+=.24
   haltX=a.reduce((s,u)=>s+u.x,0)/a.length
   f.command(0,{kind:'stop',ids:[a[0].id]})
  }
  f.step()
  for(const m of groups){
   if(t>=25)peak=Math.max(peak,slotError(m))
   if(mode==='breach')for(const u of m)if(Math.floor(u.x)===70)assert.equal(Math.floor(u.y),100,'cut through wall')
  }
 }
 for(const m of groups){
  assert(m.every(u=>u.job==='idle'&&!u.move),'stuck in '+mode)
  if(tank){
   assert.deepEqual([tank.x,tank.y],[100,100],'shoved a braced tank')
   assert(m.every(u=>Math.hypot(u.x-tank.x,u.y-tank.y)<2.5),'did not settle around tank')
   continue
  }
  if(mode==='halt'){
   assert(Math.abs(m.reduce((s,u)=>s+u.x,0)/m.length-haltX)<.025,'halt drifted')
   assert(m.every(u=>u.braced&&Math.abs(u.angle)<.001),'lost facing or stop order')
  }else assert(m.every(u=>Math.hypot(u.dest.x-u.x,u.dest.y-u.y)<.04),'missed slots after '+mode)
  assert(slotError(m)<.025,'did not close ranks after '+mode)
 }
 if(mode==='diagonal'||mode==='crossing')assert(peak<.35,'lost rank during '+mode+': '+peak)
 const settled=a.map(u=>[u.x,u.y])
 run(f,30)
 assert.deepEqual(a.map(u=>[u.x,u.y]),settled,'idle jitter')
 console.log('Pass:',mode,'max slot error',peak.toFixed(3),'final',slotError(a).toFixed(3))
 if(mode==='diagonal'){
  // A passing actor deflects a previously settled file. It must close the
  // gap without a fresh command, recentering, or moving the other files.
  const original=a.map(u=>[u.x,u.y])
  a[0].x-=.32;a[0].y+=.17
  run(f,45)
  assert(a.every(u=>Math.hypot(u.x-u.halt.x,u.y-u.halt.y)<.08),'a displaced idle file did not return to its rank')
  assert(a.slice(1).every((u,i)=>Math.hypot(u.x-original[i+1][0],u.y-original[i+1][1])<.025),'other files shifted their halt')
  const quiet=a.map(u=>[u.x,u.y]);run(f,25)
  assert.deepEqual(a.map(u=>[u.x,u.y]),quiet,'idle file recovery jittered')
  console.log('Pass: a deflected idle file closes its gap without shifting the squad')
 }
 if(tank){
  const before=Math.max(...a.map(u=>Math.hypot(u.x-u.halt.x,u.y-u.halt.y)))
  assert(before>.4,'fixture must have a temporarily obstructed rank')
  const recoveredSave=decode(encode(f))
  const clear={kind:'go',ids:[tank.id],x:11000,y:10000}
  f.command(0,clear);recoveredSave.command(0,clear)
  for(let t=0;t<135;t++){
   f.step();recoveredSave.step()
   for(const u of a){
    const v=recoveredSave.ids[u.id]
    assert.deepEqual([u.x,u.y,u.halt],[v.x,v.y,v.halt],'formation clearance differed after reload')
   }
  }
  assert(tank.x>107,'the actual game obstruction moved away')
  const after=Math.max(...a.map(u=>Math.hypot(u.x-u.halt.x,u.y-u.halt.y)))
  assert(after<.08,'squad failed to close temporary gaps after the parked hull left: '+after)
  const recovered=a.map(u=>[u.x,u.y])
  run(f,30)
  assert.deepEqual(a.map(u=>[u.x,u.y]),recovered,'idle recovery jittered')
  console.log('Pass: temporary formation gap closes after traffic clears, error',before.toFixed(2),'→',after.toFixed(3))
 }
}
// A deflected rear file used to make the entire formation brake, even
// reverse. Measure against the nation's normal pace and replay mid-run.
for(const [count,civ,back,lag,y] of [[15,1,1,3.5,100],[15,1,5,1.5,100],[9,0,1,1.5,145]]){
 const f=new World({players:[{civ},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 const sq=f.newSquad(),ids=[-sq]
 const m=Array.from({length:count},(_,i)=>Object.assign(
  f.add(0,'rifle',40+(i%3-1)*.76,100+((i/3|0)-2)*.76),{sq,stance:'passive'}))
 f.recount()
 f.command(0,{kind:'go',ids,x:12000,y:y*100,attack:count===9})
 run(f,45)
 const speed=spec(f.players[0],'rifle').speed/T
 const length=Math.hypot(80,y-100),dx=80/length,dy=(y-100)/length
 const along=u=>u.x*dx+u.y*dy
 m.sort((a,b)=>along(a)-along(b))
 for(const u of m.slice(0,back)){u.x-=lag*dx;u.y-=lag*dy}
 let replay
 for(let tick=0;tick<95;tick++){
  if(tick===10)replay=decode(encode(f))
  const prev=m.map(u=>({x:u.x,y:u.y}))
  f.step();replay?.step()
  m.forEach((u,i)=>{
   const step=Math.hypot(u.x-prev[i].x,u.y-prev[i].y)
   assert(step<=speed*(i<back?1.18:1)+.0001,'excess catch-up speed')
   if(i>=back)assert(along(u)-along(prev[i])>speed*.98,'front rank slowed down')
   if(i<back&&tick===0)assert(step>speed,'rear did not accelerate')
   if(replay){
    const v=replay.ids[u.id]
    assert.deepEqual([u.x,u.y,u.job],[v.x,v.y,v.job])
   }
  })
 }
 assert(slotError(m)<.015,'rear failed to rejoin')
}
console.log('Pass: bounded rifle catch-up, normal front pace, diagonal attack-move and reload')

// Only a trailing file gets the narrower gap beside moving friendly
// infantry. The same sweep must still respect a guard, tank or enemy.
{
 const f=new World({players:[{civ:1},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.block.fill(0)
 const rear=f.add(0,'rifle',70,80),front=f.add(0,'rifle',70.54,80)
 const tank=f.add(0,'tank',70.54,80)
 Object.assign(rear,{sq:f.newSquad(),job:'move',dest:{x:91,y:80}})
 for(const b of [front,tank])Object.assign(b,{job:'move',dest:{x:92,y:80}})
 const straight=(b,lag=1)=>{
  f.army=[rear,b];rear.x=70;rear.y=80
  rear.rankStep={x:21-lag,y:0,tx:21-lag,ty:0,d:21-lag,pace:1,formed:true}
  indexTraffic(f,f.n)
  return marchRank(f,rear,f.n,.27)&&rear.y===80
 }
 assert(straight(front),'narrow moving gap blocked')
 assert(!straight(front,.4),'ordinary stride got the narrower gap')
 assert(!straight(tank),'moving tank lost clearance')
 front.i=1
 assert(!straight(front),'enemy lost clearance')
 Object.assign(front,{i:0,job:'idle',braced:true})
 assert(!straight(front),'held file lost clearance')
}

// Squads meeting several enemies used to split every volley, even
// when all fifteen soldiers could reach the same target.
function crossfire(civ=1){
 const f=new World({players:[{civ},{civ:1}],map:0,seed:3},true)
 f.land.fill(1);f.fields.fill(0);f.block.fill(0);f.wild=[]
 for(const o of f.objs)if(o.i<0)o.hp=0
 const sq=f.newSquad()
 const ranks=Array.from({length:15},(_,i)=>Object.assign(f.add(0,'rifle',40+i%3*.65,98.7+Math.floor(i/3)*.65),{sq}))
 const targets=[99,101].map(y=>Object.assign(f.add(1,'rifle',43,y),{stance:'passive',hp:1e6,max:1e6,braced:true}))
 f.recount()
 return {f,ranks,targets,ids:[ranks[0].id]}
}
const volley=(f,ranks)=>f.fx.filter(e=>e.t===f.tick&&e.to&&ranks.some(u=>u.id===e.from)).map(e=>e.to)
for(const mode of ['idle','stand','advance']){
 const {f,ranks,targets,ids}=crossfire()
 if(mode==='stand')f.command(0,{kind:'up',what:'stand',ids})
 if(mode==='advance')f.command(0,{kind:'go',x:8000,y:10000,attack:true,ids})
 f.step()
 const shots=volley(f,ranks)
 assert.equal(shots.length,15)
 assert.equal(new Set(shots).size,1,mode+' split the first volley')
 const first=f.ids[shots[0]],next=targets.find(t=>t!==first)
 assert(targets.includes(first))
 run(f,types.rifle.delay)
 assert.deepEqual(volley(f,ranks),shots,'lost a reachable focus')
 first.hp=0
 const replay=decode(encode(f))
 for(const w of [f,replay]){
  run(w,types.rifle.delay)
  assert.deepEqual(volley(w,ranks),Array(15).fill(next.id),'failed to switch after target death')
 }
}
// A second squad standing beside the first can prefer the other enemy.
// Both targets are in every rifleman's range.
{
 const {f,ranks,targets:[a,b],ids}=crossfire()
 const sq=f.newSquad()
 const pair=[42,41].map(x=>Object.assign(f.add(0,'rifle',x,102),{sq}))
 f.recount()
 f.command(0,{kind:'up',what:'stand',ids:[...ids,pair[0].id]})
 f.step()
 assert.deepEqual(volley(f,ranks),Array(15).fill(a.id))
 assert.deepEqual(volley(f,pair),[b.id,b.id])
}
// A soldier under fire still answers its own attacker. A player order
// owns every shot, and passive troops must not join automatic fire.
{
 const {f,ranks,targets:[a,b],ids}=crossfire()
 f.command(0,{kind:'up',what:'stand',ids})
 const hit=ranks.at(-1)
 hit.attacker=b.id;hit.hit=f.tick
 f.step()
 assert.equal(volley(f,ranks).filter(id=>id===b.id).length,1)
 assert.equal(hit.foe,b.id)
 f.command(0,{kind:'go',ids,x:a.x*100,y:a.y*100,target:a.id})
 run(f,types.rifle.delay)
 assert.deepEqual(volley(f,ranks),Array(15).fill(a.id))
 f.command(0,{kind:'stop',ids})
 f.command(0,{kind:'up',what:'passive',ids})
 run(f,types.rifle.delay)
 assert.deepEqual(volley(f,ranks),[])
}
// The forward post can hit the first target. The rear post is 4.5 tiles
// away from it and has a closer shot. Only the French bonus reaches both.
for(const civ of [0,1]){
 const {f,ranks,targets:[a,b],ids}=crossfire(civ)
 for(const u of ranks.slice(2))u.hp=0
 Object.assign(ranks[0],{x:40,y:100})
 Object.assign(ranks[1],{x:39,y:100})
 Object.assign(a,{x:43.5,y:100})
 Object.assign(b,{x:35.8,y:100})
 f.recount()
 f.command(0,{kind:'up',what:'stand',ids})
 f.step()
 assert.deepEqual(volley(f,ranks),[a.id,civ===0?a.id:b.id],'incorrect national weapon range')
 assert.equal(ranks[1].x,39)
}
console.log('Pass: shared rifle fire, target loss, retaliation, stances and national range')

// #284: only the last file can see a passive enemy at the edge of
// sight. Previously it repeatedly broke off to rejoin fourteen idle men.
function edgeContact(advance=false){
 const {f,ranks,targets:[enemy,other]}=crossfire()
 other.hp=0
 Object.assign(enemy,{x:53.03,y:101.52})
 // Exercise both phases of the alternating keepSquads update.
 const sq=advance?f.newSquad():ranks[0].sq,ids=[-sq]
 ranks.forEach((u,i)=>Object.assign(u,{sq,x:40+i%5*.76,y:100+Math.floor(i/5)*.76}))
 f.recount()
 assert.deepEqual(ranks.filter(u=>f.gap(u,enemy)<=types.rifle.vision),[ranks.at(-1)])
 if(advance){
  f.command(0,{kind:'go',ids,x:4100,y:14000,attack:true})
  f.command(0,{kind:'go',ids,x:2200,y:13000,queue:true})
 }
 f.step()
 return {f,ranks,enemy,ids}
}
for(const advance of [false,true]){
 const {f,ranks,enemy}=edgeContact(advance)
 const replay=decode(encode(f))
 const state=w=>ranks.map(a=>{
  const u=w.ids[a.id]
  return [u.x,u.y,u.foe,u.fired,u.job,u.route.length]
 })
 for(let tick=2;tick<=60;tick++){
  f.step();replay.step()
  assert.deepEqual(state(f),state(replay))
  if(tick===2)assert(ranks.every(u=>u.foe===enemy.id&&u.move),'rear ranks ignored the spotter')
  for(const u of ranks){
   if(u.fired===tick)assert(f.gap(u,enemy)<=types.rifle.range+.001,'shared sight extended weapon range')
   if(advance)assert(u.job==='advance'&&u.route[0]?.squadLeg,'attack-move lost its queued turn')
  }
 }
 assert(ranks.every(u=>u.fired>0),'some riflemen never joined the fight')
 if(advance){
  enemy.hp=0
  run(f,350)
  assert(ranks.every(u=>u.job==='idle'&&!u.route.length&&Math.hypot(u.x-22,u.y-130)<3))
 }
}
for(const loss of ['casualty','retreat','stand','passive','defensive','move']){
 const {f,ranks,enemy,ids}=edgeContact()
 if(loss==='casualty')ranks.at(-1).hp=0
 else if(loss==='retreat')enemy.x+=10
 else if(loss==='move')f.command(0,{kind:'go',ids,x:4100,y:14000})
 else f.command(0,{kind:'up',what:loss,ids})
 run(f,12)
 assert(ranks.every(u=>!u.fired&&u.x<45),loss+' allowed pursuit')
 if(loss==='casualty'||loss==='retreat')assert(ranks.every(u=>u.hp<=0||!u.foe),'stale spotter lock')
 if(loss==='move')assert(ranks.every(u=>u.job==='move'&&u.y>102))
}
console.log('Pass: one spotter, squad pursuit, sight loss, stance change, queued turn and replay')
