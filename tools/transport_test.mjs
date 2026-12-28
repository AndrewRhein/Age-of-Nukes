import assert from 'node:assert/strict'
import {World,nations,dist} from '../engine/sim.mjs'
import {accepts,load,slots,capacity} from '../engine/transport.mjs'

const w=new World({players:nations.slice(0,2).map(([name],civ)=>({name,civ})),map:0,seed:301})
function reset(){
 w.objs=w.players.map(a=>a.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 for(const a of w.players){a.era=2;a.stock=[9000,9000,9000,9000,9000];a.tech={}}
 for(const o of w.objs){o.x=o.i?190:12;o.y=o.i?190:12}
 w.recount()
}
const run=(n,until=()=>false)=>{w.recount();for(let j=0;j<n&&!until();j++)w.step();w.recount()}
const board=(list,t)=>w.command(0,{ids:list.map(u=>u.id),kind:'go',what:'line',x:t.x*100,y:t.y*100,target:t.id})
const unload=t=>w.command(0,{ids:[t.id],kind:'up',what:'unload'})
const squad=(k,n,x,y)=>Array.from({length:n},(_,j)=>w.add(0,k,x+j%4*1.2,y+Math.floor(j/4)*1.2))

// Helicopters and trucks carry infantry only. Transport aircraft also take
// vehicles, counted in slots: a main battle tank takes six of 32.
reset()
{
 const lift=w.add(0,'lift',100,100),plane=w.add(0,'airlift',100,100),truck=w.add(0,'apc',104,100)
 const tank=w.add(0,'tank',90,90),rifle=w.add(0,'rifle',91,91),worker=w.add(0,'worker',92,92),apc=w.add(0,'apc',93,93)
 assert(accepts(lift,rifle)&&accepts(lift,worker)&&!accepts(lift,tank)&&!accepts(lift,apc))
 assert(accepts(truck,rifle)&&!accepts(truck,tank))
 assert(accepts(plane,tank)&&accepts(plane,apc)&&accepts(plane,rifle)&&!accepts(plane,lift))
 assert.equal(capacity(plane),32)
 assert.equal(slots('tank'),6);assert.equal(slots('heavyTank'),8);assert.equal(slots('rifle'),1)
 // An ordinary right-click of a tank on a helicopter is just a move.
 board([tank],lift)
 assert.notEqual(tank.job,'board')
}

// A truck drives to meet its passengers instead of waiting for them.
reset()
{
 const truck=w.add(0,'apc',120.5,100.5),men=squad('rifle',6,100.5,100.5)
 const start=dist(truck,men[0])
 board(men,truck)
 assert(men.every(u=>u.job==='board'&&u.target===truck.id))
 assert.equal(truck.job,'pickup')
 // It turns its hull toward them first, then drives.
 run(12)
 assert(dist(truck,{x:120.5,y:100.5})>1,'truck sets off toward the squad')
 run(300,()=>men.every(u=>u.inside))
 assert(men.every(u=>u.inside===truck.id))
 assert.equal(load(w,truck),6)
 assert(Math.abs(truck.x-120.5)>3,'the truck met them partway: '+start)
 run(1)
 assert.equal(truck.job,'idle')
}

// A full transport sends the rest to the next nearest one with seats.
reset()
{
 const a=w.add(0,'apc',104.5,100.5),near=w.add(0,'apc',110.5,108.5),far=w.add(0,'apc',150.5,150.5)
 const men=squad('rifle',12,100.5,100.5)
 board(men,a)
 const toA=men.filter(u=>u.target===a.id),toNear=men.filter(u=>u.target===near.id)
 assert.equal(toA.length,8);assert.equal(toNear.length,4)
 assert(!men.some(u=>u.target===far.id))
 // The eight nearest the clicked truck take its seats.
 const gap=u=>dist(u,a)
 assert(Math.max(...toA.map(gap))<=Math.min(...toNear.map(gap))+1e-9)
 assert.equal(near.job,'pickup');assert.equal(far.job,'idle')
 run(400,()=>men.every(u=>u.inside))
 assert.equal(a.passengers.length,8);assert.equal(near.passengers.length,4)
 // A truck that fills up mid-walk sends a late arrival on as well.
 const c=w.add(0,'apc',130.5,100.5),d=w.add(0,'apc',134.5,104.5)
 const more=squad('rifle',8,124.5,100.5)
 for(const u of more.slice(0,6))w.command(0,{ids:[u.id],kind:'go',what:'line',x:c.x*100,y:c.y*100,target:c.id})
 const extra=squad('rifle',3,126.5,96.5)
 w.command(0,{ids:extra.map(u=>u.id),kind:'go',what:'line',x:c.x*100,y:c.y*100,target:c.id})
 assert.equal(extra.filter(u=>u.target===c.id).length,2)
 assert.equal(extra.filter(u=>u.target===d.id).length,1)
 assert(w.notes.length===0||!w.notes.some(n=>n.text==='Transports full'))
}
// Units with no seat anywhere nearby stay off the transport.
reset()
{
 const t=w.add(0,'apc',104.5,100.5),men=squad('rifle',10,100.5,100.5)
 board(men,t)
 assert.equal(men.filter(u=>u.job==='board').length,8)
 assert(w.notes.some(n=>n.text==='Transports full'))
 run(300,()=>t.passengers.length===8)
 assert.equal(t.passengers.length,8)
 assert.equal(men.filter(u=>!u.inside).length,2)
}

// A transport helicopter flies to the troops, sets down, loads and lifts off.
// Unload sets down again before the doors open.
reset()
{
 const lift=w.add(0,'lift',130.5,100.5),men=squad('rifle',8,100.5,100.5)
 board(men,lift)
 assert.equal(lift.job,'pickup')
 let grounded=false
 run(400,()=>{grounded||=!!lift.landed&&lift.passengers.length<8;return men.every(u=>u.inside)})
 assert(grounded,'the helicopter loads on the ground')
 assert(men.every(u=>u.inside===lift.id))
 run(3)
 assert(!lift.landed&&lift.settled>20,'starts a slow climb once loaded')
 run(30)
 assert.equal(lift.settled,0)
 w.order(lift,150.5,120.5)
 run(200,()=>dist(lift,{x:150.5,y:120.5})<.5)
 unload(lift)
 assert(!lift.landed&&lift.job==='drop')
 run(15)
 assert(!lift.landed&&lift.settled===15,'comes down slowly')
 assert.equal(lift.passengers.length,8)
 run(20,()=>!lift.passengers.length)
 assert.equal(lift.passengers.length,0)
 assert(men.every(u=>!u.inside&&dist(u,lift)<5))
 run(3)
 assert(!lift.landed)
}

// Troops scattered over a wide area walk to one landing. The helicopter
// goes down once and up once, never up and down between them.
reset()
{
 const lift=w.add(0,'lift',130.5,100.5)
 const men=Array.from({length:8},(_,i)=>w.add(0,'rifle',100.5+Math.cos(i*2.4)*(3+2*i),100.5+Math.sin(i*2.4)*(3+2*i)))
 board(men,lift)
 let turns=0,last=0,way=0
 run(700,()=>{
  const step=Math.sign((lift.settled||0)-last)
  assert(Math.abs((lift.settled||0)-last)<=1)
  if(step&&step!==way){turns++;way=step}
  last=lift.settled||0
  return men.every(u=>u.inside)&&!lift.settled
 })
 assert(men.every(u=>u.inside===lift.id))
 assert.equal(turns,2,'one descent and one climb')
}

// A transport aircraft lands on open ground near the tanks, takes five main
// battle tanks aboard and takes off. Unload lands it again ahead, the tanks
// drive off and the aircraft climbs away.
reset()
{
 const plane=w.add(0,'airlift',150.5,60.5)
 plane.angle=Math.PI
 const tanks=squad('tank',6,100.5,100.5)
 board(tanks,plane)
 const seated=tanks.filter(u=>u.target===plane.id)
 assert.equal(seated.length,5)
 assert.equal(plane.job,'pickup')
 let touched=false
 run(600,()=>{touched||=plane.field?.phase==='ground';return seated.every(u=>u.inside)})
 assert(touched,'the aircraft lands to load')
 const aboard=tanks.filter(u=>u.inside===plane.id)
 assert.equal(aboard.length,5)
 assert.equal(load(w,plane),30)
 assert(plane.landed)
 run(80,()=>!plane.landed)
 assert(!plane.landed&&!plane.field,'takes off again')
 assert.equal(plane.flight,'airborne')
 assert(aboard.every(u=>u.x===plane.x&&u.y===plane.y))
 run(30)
 unload(plane)
 assert.equal(plane.job,'drop')
 assert.equal(plane.field.why,'unload')
 run(900,()=>!plane.passengers.length)
 assert.equal(plane.passengers.length,0)
 assert(plane.landed)
 assert(aboard.every(u=>!u.inside&&dist(u,plane)<6&&w.land[Math.floor(u.x)+208*Math.floor(u.y)]))
 run(80,()=>!plane.landed)
 assert(!plane.landed&&!plane.field)
 // Fuel still matters on the approach.
 assert(plane.fuel>0&&plane.hp>0)
}

// The passengers were created first. They must follow the moving plane
// without a tick of lag and fall with it, even inside a second vehicle.
reset()
{
 const soldier=w.add(0,'rifle',100.5,100.5)
 const apc=w.add(0,'apc',102.5,100.5)
 const plane=w.add(0,'airlift',150.5,60.5)
 plane.angle=Math.PI
 w.recount()
 board([soldier],apc)
 run(60,()=>soldier.inside===apc.id)
 assert.equal(soldier.inside,apc.id)
 board([apc],plane)
 run(600,()=>apc.inside===plane.id&&!plane.landed&&!plane.field)
 assert.equal(apc.inside,plane.id)
 assert(!plane.landed&&!plane.field)
 run(5)
 assert.equal(dist(soldier,plane),0)
 plane.hp=0
 run(1)
 for(const u of [soldier,apc,plane])assert(!w.ids[u.id])
 assert.equal(w.players[0].used,0)
}

// No strip over water: the aircraft circles and reports it.
reset()
{
 w.land.fill(0)
 const plane=w.add(0,'airlift',100.5,100.5),men=[w.add(0,'rifle',90.5,90.5)]
 w.land[90+208*90]=1
 const rifle=men[0];rifle.x=90.5;rifle.y=90.5
 board(men,plane)
 run(20)
 assert(!plane.field&&!plane.landed)
 assert(w.notes.some(n=>/No open ground/.test(n.text)))
}
console.log('Pass: infantry-only helicopters and trucks, slot capacity, vehicles in transport aircraft, transports meet their passengers, overflow to the next transport, field landings for loading and unloading')
