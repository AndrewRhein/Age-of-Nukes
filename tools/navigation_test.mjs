import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {regions} from '../engine/regions.mjs'
import {approach,marchPath} from '../engine/march.mjs'
import {steer,detour,indexTraffic,nearTraffic} from '../engine/traffic.mjs'
import {types} from '../engine/roster.mjs'

function arena(){
 const w=new World({players:[{civ:0},{civ:1}],seed:301,map:0})
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 w.recount()
 return w
}
function troops(w,n,x=48.5,cols=25){
 return Array.from({length:n},(_,i)=>{
  const u=w.add(0,'rifle',x+i%cols,87.5+(i/cols|0))
  u.stance='passive'
  return u
 })
}
function send(w,group,target=null,x=13050,y=9750){
 w.recount()
 w.command(0,{ids:group.map(u=>u.id),kind:'go',what:'box',x,y,target:target?.id})
}
function run(w,ticks){for(let i=0;i<ticks;i++)w.step()}

// A shared map that only covers the destination side used to trigger
// 500 exhaustive A* searches. Count probes instead of testing CPU speed.
for(const mode of ['water','reinforced','assault']){
 const w=arena()
 for(let y=0;y<N;y++){
  if(mode==='water')w.land[cell(100,y)]=0
  else w.add(1,'reinforced',100.5,y+.5)
 }
 const group=troops(w,500)
 const target=mode==='assault'?w.add(1,'hq',130.5,97.5):null
 const valid=w.walkable.bind(w)
 let probes=0
 w.walkable=(u,i)=>{probes++;return valid(u,i)}
 send(w,group,target)
 w.step()
 assert.ok(probes<N*N*2,'Avoid an exhaustive search per soldier')
 assert.ok(group.every(u=>u.move&&u.approach.x<100))
 assert.equal(new Set(group.map(a=>cell(a.approach.x,a.approach.y))).size,500)
 w.walkable=valid
 run(w,499)
 assert.ok(group.every(a=>a.x<100&&a.x>75&&(target?a.job==='attack'&&a.target===target.id:a.job==='idle')))
 console.log('Pass: 500 infantry held ranks at '+mode+' boundary, '+probes+' initial walkability probes')
}

// One order can start in two separate regions. The original destination
// must survive a temporary fallback while the wall is intact.
{
 const w=arena(),wall=[]
 for(let y=0;y<N;y++)wall.push(w.add(1,'reinforced',100.5,y+.5))
 const left=troops(w,24,60.5,6),right=troops(w,12,110.5,4)
 send(w,[...left,...right])
 run(w,10)
 assert.ok(left.every(u=>u.approach?.x<100))
 assert.ok(right.every(u=>!u.approach))
 for(let y=92;y<=99;y++)wall[y].hp=0
 run(w,430)
 assert.ok([...left,...right].every(u=>u.x>120&&u.job==='idle'))
}

// Four simultaneous crew orders share a flood fill. Gate owners stay
// separate, including when the owner requests the first map.
{
 const w=arena(),units=[0,1,2,3].map(i=>({k:'worker',i}))
 const lookup=i=>regions(w,units[i],N,false)
 let probes=0
 const walk=w.walkable.bind(w)
 w.walkable=(u,j)=>{probes++;return walk(u,j)}
 const a=lookup(0)
 for(let i=1;i<4;i++)assert(lookup(i)===a)
 assert.equal(probes,N*N)
 const gate=w.add(0,'gate',100.5,100.5)
 const j=cell(gate.x,gate.y)
 assert(lookup(0).labels[j]&&!lookup(1).labels[j])
 assert(lookup(1)===lookup(2))
 assert(lookup(2)!==a)
 w.add(1,'gate',105.5,100.5)
 assert(lookup(2)===lookup(3))
 assert(lookup(0)!==lookup(1)&&lookup(1)!==lookup(2))
 assert(lookup(1).labels[cell(105,100)]&&!lookup(0).labels[cell(105,100)])
}
console.log('Pass: shared land connectivity and private gate access')

// Gate and bridge completion change connectivity. Ships lose the same
// crossing when the bridge connects land. Demolition reverses both.
for(const kind of ['gate','bridge']){
 const w=arena(),j=cell(100,90)
 for(let y=0;y<N;y++){
  if(kind==='bridge')w.land[cell(100,y)]=w.land[cell(101,y)]=0
  else if(y!==90)w.add(0,'reinforced',100.5,y+.5)
 }
 // A bridge plate is two tiles wide.
 const far=kind==='bridge'?2:1,site=kind==='bridge'?w.add(0,kind,101,91,true):w.add(0,kind,100.5,90.5,true),worker=w.add(0,'worker',99.5,90.5)
 const enemy=w.add(1,'worker',110.5,90.5),boat=w.add(0,'boat',100.5,99.5)
 const joins=(u,sea=false)=>{
  const {labels}=regions(w,u,N,sea)
  return sea?labels[j-N]===labels[j+far*N]:labels[j-1]===labels[j+far]
 }
 assert.equal(joins(worker),kind==='gate')
 assert.equal(joins(enemy),kind==='gate')
 if(kind==='bridge')assert.ok(joins(boat,true))
 site.build=1
 // It steps up to the site first.
 w.order(worker,site.x,site.y,site);w.recount();for(let t=0;t<5;t++)w.step()
 assert.ok(joins(worker))
 assert.equal(joins(enemy),kind==='bridge')
 if(kind==='bridge')assert.ok(!joins(boat,true))
 site.hp=0;w.step()
 assert.equal(joins(worker),kind==='gate')
 if(kind==='bridge')assert.ok(joins(boat,true))
}

// A bank is not an obstacle for shots that reach across it.
{
 const w=arena()
 for(let y=0;y<N;y++)w.land[cell(100,y)]=0
 const target=w.add(1,'home',103,90)
 const group=troops(w,16,73.5,4)
 send(w,group,target,10300,9000)
 run(w,100)
 assert.ok(target.hp<target.max)
 assert.ok(group.every(a=>a.x<100))
}
console.log('Pass: breach response, friendly gates, bridge completion, naval passage and cross-bank fire')

// Friendly traffic may queue, but can never push through a deliberate block.
for(const mode of ['gate','gap','bridge','alternate']){
 const w=arena()
 for(let y=0;y<N;y++){
  if(mode==='bridge')w.land[cell(100,y)]=0
  else if(y!==90)w.add(0,mode==='alternate'&&y===101?'gate':'reinforced',100.5,y+.5)
 }
 if(mode==='bridge')w.add(0,'bridge',101,91)
 else if(mode!=='gap')w.add(0,'gate',100.5,90.5)
 const blocker=w.add(0,'tank',100.5,90.5)
 w.command(0,{kind:'stop',ids:[blocker.id]})
 // Two tanks side by side close both lanes of a bridge.
 const second=mode==='bridge'?w.add(0,'tank',100.5,91.5):null
 if(second){w.command(0,{kind:'stop',ids:[second.id]});w.command(0,{kind:'up',what:'stand',ids:[second.id]})}
 w.command(0,{kind:'up',what:'stand',ids:[blocker.id]})
 const column=troops(w,24,78.5,6)
 send(w,column,null,12250,9050)
 for(let tick=0;tick<500;tick++){
  w.step()
  assert.deepEqual([blocker.x,blocker.y],[100.5,90.5])
  for(const u of column)if(Math.floor(u.x)===100)assert(mode==='alternate'&&Math.floor(u.y)===101)
 }
 assert(column.every(a=>mode==='alternate'?a.x>102:a.x<100))
 if(mode==='alternate')continue
 if(mode==='gate')w.order(blocker,111.5,88.5)
 else blocker.hp=0
 run(w,60)
 assert(w.walkable(column[0],cell(100,90)))
 send(w,column,null,12250,9050)
 run(w,480)
 assert(column.every(a=>a.x>102),mode)
}
console.log('Pass: tactical gate, bridge and wall-gap blocks, alternate route, release on movement or death')
for(const vertical of [false,true]){
 const w=arena(),column=[]
 for(let y=0;y<N;y++)w.add(0,y===104?'gate':'reinforced',...vertical?[y+.5,104.5]:[104.5,y+.5])
 for(const side of [1,-1]){
  const group=Array.from({length:80},(_,i)=>{
   const x=104.5-side*(12+i%8*1.5),y=99+Math.floor(i/8)*1.5
   return w.add(0,i%4?'rifle':'tank',...vertical?[y,x]:[x,y])
  })
  send(w,group,null,10450+(vertical?0:side*2550),10450+(vertical?side*2550:0))
  column.push(...group.map(a=>[a,side]))
 }
 // Vehicles drive 15% slower since Dec 27, so give the columns longer.
 for(let t=0;t<1800;t++){
  w.step()
  for(const [a] of column)assert(w.walkable(a,cell(a.x,a.y)))
 }
 assert(column.every(([a,s])=>((vertical?a.y:a.x)-104.5)*s>2))
}
console.log('Pass: 160 mixed troops through one gate from opposite sides on both axes')

// A work order used to steer forever into the slot between two hulls.
// Test both sides of the threshold where they can occupy the same tile.
// Parked friendly armor now steps out of a builder's way (owner's rule:
// friendly troops always make room for a villager), so the line may open;
// the builder must still never cross a hull and must finish the site.
for(const spacing of [1.2,1.3,1.46]){
 const w=arena(),builder=w.add(0,'worker',87.5,100.5),site=w.add(0,'home',105,100,true)
 const line=Array.from({length:9},(_,i)=>{
  const tank=w.add(0,'tank',96.5,100.5+spacing*(i-4))
  tank.stance='stand'
  return tank
 })
 w.recount()
 w.order(builder,site.x,site.y,site)
 let outside=false
 for(let t=0;t<1440&&site.build;t++){
  w.step()
  if(Math.abs(builder.y-100.5)>4*spacing)outside=true
  for(const tank of line)assert(Math.hypot(builder.x-tank.x,builder.y-tank.y)>=.7999)
 }
 const opened=line.some((tank,i)=>tank.x!==96.5||tank.y!==100.5+spacing*(i-4))
 assert((outside||opened)&&!site.build,'Work order failed to get past stationary armor')
}
console.log('Pass: builders get past parked armor, which makes way, without crossing the line')

// Exit searches must not project recruits or passengers across an
// enclosure. A friendly gate can lead to a free slot beyond the gate.
for(const kind of ['camp','apc','bunker','fort']){
 const w=arena(),size=kind==='apc'?1:types[kind].size
 const center=100+(size%2)*.5,base=w.add(0,kind,center,center)
 const low=100-Math.floor(size/2),high=low+size
 for(let i=low;i<high;i++){
  w.add(0,'reinforced',i+.5,low-.5)
  if(i!==100)w.add(0,'reinforced',i+.5,high+.5)
  w.add(0,'reinforced',low-.5,i+.5)
  w.add(0,'reinforced',high+.5,i+.5)
 }
 const gate=w.add(1,'gate',100.5,high+.5)
 const recruit=kind==='camp'
 if(recruit)base.q.push({k:'rifle',left:1,serial:1})
 else for(let j=0;j<3;j++){
  const a=w.add(0,'rifle',center,center)
  a.inside=base.id
  base.passengers.push(a.id)
 }
 w.recount()
 const attempt=()=>{if(recruit)w.stepUnit(base);else w.unload(base)}
 const waiting=()=>recruit?base.q.length===1&&base.q[0].left===0:base.passengers.length===3
 attempt()
 assert(waiting(),kind+' crossed hostile gate')
 gate.i=0
 const blocker=w.add(0,'tank',gate.x,gate.y)
 blocker.stance='stand'
 w.recount()
 attempt()
 assert(waiting(),kind+' crossed held gate')
 blocker.x+=12
 attempt()
 assert(!base.q.length&&!base.passengers.length)
 const out=w.owned.filter(u=>u.k==='rifle')
 assert.equal(out.length,recruit?15:3) // a barracks trains a squad of 15
 // Past the gate, or around the outside of the walls for a squad that fills it.
 const beyond=a=>a.y>=high||recruit&&(a.x<low-1||a.x>high+1||a.y<low-1)
 assert(out.every(a=>!a.inside&&!w.block[cell(a.x,a.y)]&&beyond(a)))
 assert.equal(new Set(out.map(a=>cell(a.x,a.y))).size,out.length)
}
{
 const w=arena(),port=w.add(0,'port',100,100)
 w.land.fill(0);w.terrain.fill(-6)
 for(let i=0;i<N;i++)w.land[cell(i,102)]=1
 for(let i=0;i<N;i++)for(let j=0;j<102;j++)w.land[cell(i,j)]=1
 w.recount()
 assert.equal(w.spawn(port,'boat'),null,'Naval producer crossed a land strip')
 w.land[cell(100,102)]=0
 assert(w.spawn(port,'boat'))
}
console.log('Pass: recruits, garrison, transport and ship launches respect blockades and release on opening')

// A worker with a load must choose a reachable drop-off, even when the
// geometrically closest one is behind an enemy gate. Losing a drop-off
// en route preserves the load and redirects to another reachable depot.
{
 const w=arena(),p=w.players[0]
 const near=w.add(0,'mine',100,100),far=w.add(0,'mine',90,103),backup=w.add(0,'mine',86,103)
 for(let y=98;y<=101;y++)for(let x=98;x<=101;x++)
  if(x===98||x===101||y===98||y===101)w.add(1,'reinforced',x+.5,y+.5)
 const worker=w.add(0,'worker',96.5,100.5),node=w.node(95,101,2)
 w.recount()
 const stock=p.stock[2]
 w.order(worker,node.x,node.y,node)
 run(w,495)
 assert(worker.cargo>0&&worker.job==='return'&&worker.target===far.id,'chose sealed depot')
 const load=worker.cargo
 far.hp=0
 run(w,5)
 assert.equal(worker.cargo,load)
 assert.equal(worker.target,backup.id)
 run(w,100)
 assert(p.stock[2]>=stock+load)
 assert(worker.x<98)
 // Explicitly change resource before depositing the current load.
 w.idle(worker);worker.cargo=9;worker.carry=2
 const food=w.node(86,100,0)
 const old=p.stock[2]
 w.order(worker,food.x,food.y,food)
 run(w,100)
 assert(p.stock[2]>=old+9)
}
console.log('Pass: reachable drop-offs, rerouting destroyed storage and cargo preservation on new orders')
// A deliberate blockade interrupts a loaded worker without deleting
// its cargo. Opening the route resumes delivery without another click.
{
 const w=arena(),p=w.players[0],worker=w.add(0,'worker',99.5,99.5)
 let gate
 for(let y=98;y<=102;y++)for(let x=98;x<=102;x++){
  if(x!==98&&x!==102&&y!==98&&y!==102)continue
  const a=w.add(0,x===98&&y===100?'gate':'reinforced',x+.5,y+.5)
  if(a.k==='gate')gate=a
 }
 const depot=w.add(0,'mine',94,101),blocker=w.add(0,'rifle',gate.x,gate.y)
 blocker.stance='stand';w.recount()
 worker.carry=2;worker.cargo=14
 const before=p.stock[2]
 w.order(worker,depot.x,depot.y,depot)
 run(w,100)
 assert.equal(worker.cargo,14)
 assert.equal(p.stock[2],before)
 blocker.x-=6
 worker.waitDrop=w.tick+100
 w.step()
 assert.equal(worker.job,'return','opening the gate should wake blocked deliveries immediately')
 run(w,149)
 assert.equal(worker.cargo,0)
 assert.equal(p.stock[2],before+14)
}
console.log('Pass: cargo waits behind a tactical blockade and resumes when cleared')

// A short step doesn't have to test the whole adjacent tile. A detour
// does. Verify both decisions on the same frame, then vacate the tile.
{
 const w=arena(),u=w.add(0,'rifle',100.5,100.5)
 const guard=w.add(1,'rifle',101.5,100.5)
 guard.stance='stand'
 w.recount()
 indexTraffic(w,N)
 assert.equal(steer(w,u,.12,0,N),0)
 assert.equal(w.lane.length,0)
 u.path=[cell(100,101)]
 detour(w,u,{x:120.5,y:100.5},N)
 assert.notEqual(u.path.at(-1),cell(101,100))
 guard.x=101.10
 indexTraffic(w,N)
 assert.notEqual(steer(w,u,.12,0,N),0,'swept step reaches a stationary guard')
 guard.x=140.5
 indexTraffic(w,N)
 u.path=[cell(100,101)]
 detour(w,u,{x:120.5,y:100.5},N)
 assert.equal(u.path.at(-1),cell(101,100))
}

// The same traffic index is used for several movers during a tick. The
// contact size must follow the hull's latest heading and the current stance.
{
 const w=arena(),u=w.add(0,'rifle',100.5,100.5),tank=w.add(0,'tank',101.65,100.5)
 tank.stance='stand';tank.angle=Math.PI/2
 w.recount();indexTraffic(w,N)
 assert.equal(steer(w,u,.2,0,N),0)
 tank.angle=0
 assert.notEqual(steer(w,u,.2,0,N),0)
 assert.equal(w.blocker,tank)
 tank.angle=Math.PI/2
 tank.x=101.53
 assert.notEqual(steer(w,u,.2,0,N),0,'Standing tank holds its full width')
 tank.stance='passive'
 assert.equal(steer(w,u,.2,0,N),0,'Later movers must use the current contact clearance')
 assert.equal(w.blocker,null)
}

// Reuse a hull clearance across candidate turns, never across steps.
// A second step in this same tick can see a different heading or stance.
{
 const w=arena(),u=w.add(0,'rifle',100.5,100.5),guard=w.add(1,'tank',101.85,100.5)
 u.job='move';guard.angle=0;guard.stance='stand'
 w.recount();indexTraffic(w,N)
 assert.notEqual(steer(w,u,.2,0,N),0)
 assert.equal(w.blocker,guard)
 guard.angle=Math.PI/2
 assert.equal(steer(w,u,.2,0,N),0,'the shorter side now faces the mover')
 assert.equal(w.blocker,null)
 guard.angle=0;u.bypass=w.tick+1;guard.stance='aggressive'
 assert.equal(steer(w,u,.2,0,N),0,'squeeze past an unbraced hull')
 guard.braced=true
 assert.notEqual(steer(w,u,.2,0,N),0,'a braced guard keeps full clearance')
}
{
 const w=arena(),u=w.add(0,'tank',100.5,100.5),guard=w.add(1,'tank',102.3,102.3)
 u.job='advance';guard.stance='stand';u.angle=guard.angle=Math.PI/4
 w.recount();indexTraffic(w,N)
 // Centers are over 2.4 tiles apart but within the axis bounds.
 assert.notEqual(steer(w,u,.32,.32,N),0,'nose-to-nose diagonal contact')
 assert.equal(w.blocker,guard)
 assert.equal(steer(w,u,.08,.08,N),0)
 assert.equal(w.lane.length,0,'the shorter sweep cannot reach either hull')
 assert(nearTraffic(w,u,2).includes(guard),'trade still needs square corners')
}
console.log('Pass: steering respects heading, bracing and diagonal sweeps within a tick')

// Compare the sorted local pairs with a full pair scan across grid seams.
// Hold intended movement constant so the comparison isolates contact
// resolution. Remove half the force midway to catch stale bucket indices.
{
 const w=arena(),round=x=>Math.round(x*10000)/10000
 for(let i=0;i<128;i++){
  const u=w.add(i%2,i%3?'rifle':'tank',94+(i*37%128)*.058,93+(i*79%127)*.057)
  u.move=i%4!==0
  u.job=u.move?'move':i%12===0?'idle':i%12===4?'attack':'idle'
  u.braced=i%12===0
  if(i%12===8)u.stance='stand'
 }
 w.recount()
 w.stepUnit=u=>{if(u.move&&u.id%3===0)u.blockedAt=w.tick}
 for(let tick=0;tick<8;tick++){
  if(tick===4){
   w.army.forEach((a,i)=>{if(i%2)a.hp=0})
   w.recount()
  }
  // Parked units with no Stop or Stand ground give way to a blocked friend.
  const expected=w.army.map(a=>{
   const giveWay=!a.move&&a.job==='idle'&&!a.braced&&a.stance!=='stand'
   const left=a.move?.045:a.job==='idle'?(giveWay?.03:0):.012
   return {x:a.x,y:a.y,r:a.radius,ext:a.ext,angle:a.angle,i:a.i,move:a.move,
    blocked:a.id%3===0||a.blockedAt>=w.tick,giveWay,left}
  })
  // Vehicles reach farther along their own heading (hull length).
  const along=(v,dx,dy)=>v.r+v.ext*Math.abs(dx*Math.cos(v.angle)+dy*Math.sin(v.angle))/Math.hypot(dx,dy)
  for(let i=0;i<expected.length;i++)for(let j=0;j<i;j++){
   const a=expected[i],b=expected[j]
   const dx=a.x-b.x,dy=a.y-b.y,gap=Math.hypot(dx,dy)
   const push=((along(a,-dx,-dy)+along(b,dx,dy))*(a.move||b.move?.94:.72)-gap)*.13
   if(push<=0)continue
   for(const v of [a,b]){
    const other=v===a?b:a
    if(!v.left||!v.move&&(v.giveWay?!(other.move&&other.i===v.i&&other.blocked):other.move))continue
    const shift=Math.min(push,v.left),scale=(a===v?shift:-shift)/gap
    v.x=round(v.x+dx*scale);v.y=round(v.y+dy*scale);v.left-=shift
   }
  }
  w.step()
  assert.deepEqual(w.army.map(u=>[u.x,u.y]),expected.map(u=>[u.x,u.y]))
 }
}
console.log('Pass: swept contact bounds, wider detours and dense movement match exhaustive pair ordering')

// Keep the reverse search local for battlefield adjustments. A later
// group member can extend it without changing distances already found.
{
 const w=arena(),order={x:120.5,y:90.5,rx:0,ry:0}
 const u=w.add(0,'rifle',110.5,90.5)
 u.march=order;u.dest={x:order.x,y:order.y}
 approach(w,u,u.dest,N,false,.8)
 assert.equal(marchPath(w,u,u.dest,N,false,.8),null)
 assert.equal(order.land.cost,undefined,'short move built a distance field')
 u.x=100.5
 const leg=marchPath(w,u,u.dest,N,false,.8)
 assert.equal(leg.at(-1),cell(101,90))
 const costs=order.land.cost
 const nearby=costs.reduce((sum,cost)=>sum+Number(cost>0),0)
 assert(nearby>0&&nearby<N*N/8,'short leg searched distant cells')
 u.x=55.5
 assert.equal(marchPath(w,u,u.dest,N,false,.8).at(-1),cell(56,90))
 assert.equal(order.land.cost,costs,'farther unit discarded existing distances')
 assert.equal(costs[cell(55,90)],66)
 assert.equal(costs[cell(100,90)],21)
 console.log('Pass: short moves skip the distance field and longer legs extend it on demand')
}

// One shared order can contain a dog and regular infantry. The dog sees
// through a continuous line of trees while the riflemen remain on this bank.
for(const dogFirst of [false,true]){
 const w=arena()
 for(let y=0;y<N;y++)w.node(100,y,1)
 const dog=w.add(0,'dog',68.5,98.5)
 const infantry=troops(w,16,72.5,4)
 const group=dogFirst?[dog,...infantry]:[...infantry,dog]
 // The group creation order controls which unit initializes routing first.
 if(!dogFirst){
  w.owned.splice(w.owned.indexOf(dog),1)
  w.owned.push(dog)
 }
 send(w,group)
 run(w,350)
 assert(dog.x>106.5,'Scout dog inherited the blocked infantry route')
 assert(infantry.every(u=>u.x<100),'Infantry crossed the forest')
}
console.log('Pass: scout dogs and infantry in one formation respect distinct forest access')

// A direct order keeps its designated target across a blocked frontier.
// Once A* has proved that a stationary target is out of reach, hundreds
// of infantry should reuse that approach until the topology changes.
for(const reopen of ['breach','target moves']){
 const w=arena(),panels=[]
 for(let y=0;y<N;y++)panels.push(w.add(1,'reinforced',100.5,y+.5))
 const victim=w.add(1,'tank',120.5,97.5)
 victim.stance='passive'
 const group=troops(w,100,93.5,5)
 const route=w.route.bind(w)
 let searches=0
 w.route=(u,o,...args)=>{
  if(o===victim)searches++
  return route(u,o,...args)
 }
 send(w,group,victim,12050,9750)
 run(w,150)
 assert(group.every(u=>u.job==='attack'&&u.target===victim.id&&u.x<100))
 assert(searches<group.length*4,'stationary contact forced repeated searches across the wall')
 if(reopen==='breach'){
  for(let y=93;y<101;y++)panels[y].hp=0
 }else victim.x=78.5
 assert.equal(victim.hp,victim.max)
 for(let i=0;i<250&&victim.hp===victim.max;i++)w.step()
 assert(victim.hp<victim.max,'original attack did not resume after '+reopen)
}
console.log('Pass: explicit pursuit reuses sealed routes and resumes after a breach or target movement')
