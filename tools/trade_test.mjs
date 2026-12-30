import assert from 'node:assert/strict'
import {World,N,cell,types} from '../engine/sim.mjs'
import {lineQuote} from '../engine/barriers.mjs'
import {paved} from '../engine/trade.mjs'
import {Results} from '../engine/results.mjs'

function arena(){
 const w=new World({players:[{civ:0},{civ:1}],seed:347,map:0})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000)
 w.recount()
 return w
}
function order(w,u,kind,o={},what='',queue=false){
 w.command(0,{ids:[u.id],kind,what,target:o.id||0,x:100*(o.x||0),y:100*(o.y||0),queue})
}
function run(w,n,done=()=>false){
 for(let t=0;t<n;t++){
  w.step()
  if(done())return true
 }
 return false
}
// Plates are named by their upper left tile, on the even grid.
const road=(w,x,y)=>w.add(0,'road',x+1,y+1)
function depots(w){
 // Markets are 4 x 4: a covers x 76-79, b covers x 112-115, both rows 85-88,
 // so the roads beside them at x 80 and 110 touch their sides.
 const a=w.add(0,'market',78,87),b=w.add(0,'market',114,87)
 w.recount()
 return [a,b]
}
function bend(w){
 for(let y=88;y<=98;y+=2){road(w,80,y);road(w,110,y)}
 for(let x=82;x<=108;x+=2)road(w,x,98)
}
{
 const w=arena(),[a,b]=depots(w),p=w.players[0]
 w.results=new Results(w)
 const u=w.add(0,'worker',81.5,91.5)
 w.recount()
 assert(w.orders(a).includes('trade'))
 assert(types.market.train.includes('trade'))
 order(w,a,'go',b)
 order(w,a,'train',{},'trade')
 run(w,90)
 assert.equal(a.q[0].left,0)
 const drag=(x,y,X,Y,shift)=>order(w,u,'build',{x:X+.5,y:Y+.5,id:cell(x,y)},'road',shift)
 const start=p.stock[2]
 drag(80,88,80,94,false)
 assert(!w.spawn(a,'trade'),'unfinished road released truck')
 const q=lineQuote(w,0,'road',cell(80,94),cell(110,94),N)
 assert(q.valid&&q.route.length===15)
 drag(80,94,110,94,true)
 drag(110,94,110,88,true)
 assert.equal(start-p.stock[2],22*types.road.cost[2])
 assert(run(w,7200,()=>p.stock[2]>start-22*types.road.cost[2]),'worker-built route did not pay')
 assert.equal(w.owned.filter(o=>o.k==='road'&&!o.build).length,22)
 assert.equal(w.owned.find(o=>o.k==='trade').job,'trade')
 const paid=w.results.rows[0].freightDelivered
 assert.equal(paid.truckTrips,1);assert.equal(paid.truckSteel,p.stock[2]-(start-22*types.road.cost[2]));assert.equal(paid.shipTrips,0);assert.equal(paid.shipSteel,0)
}
console.log('Pass: Shift-drag, junction costs, actual construction, blocked exit and automatic rally')
{
 const w=arena(),[a,b]=depots(w),p=w.players[0]
 bend(w)
 road(w,76,90) // isolated spur on the first production exit
 order(w,a,'go',b)
 const u=w.spawn(a,'trade')
 assert.equal(Math.floor(u.x/2),40)
 w.recount()
 const amount=u.trade.value
 let maxY=0
 assert(run(w,1200,()=>{
  assert(paved(w,cell(u.x,u.y)));maxY=Math.max(maxY,u.y)
  return u.trade.load>0
 }))
 assert(maxY>=98&&p.stock[2]===5000)
 const section=w.ids[w.fields[cell(94,98)]]
 section.hp=0
 run(w,800)
 assert(u.retryAt>w.tick&&u.trade.load===amount&&p.stock[2]===5000)
 road(w,94,98)
 assert(run(w,1200,()=>p.stock[2]>5000))
 assert.equal(p.stock[2],5000+amount)
 assert.equal(u.trade.load,0)
 // An order to go somewhere frees a truck from its road, whatever is in the way.
 order(w,u,'go',{x:70.5,y:100.5})
 assert(run(w,1040,()=>Math.hypot(u.x-70.5,u.y-100.5)<1),'a truck told to go somewhere stayed on its road')
 assert(!paved(w,cell(u.x,u.y)))
 assert.equal(p.stock[2],5000+amount)
 // A new trade order drives it back to the pavement and on along the route.
 order(w,u,'go',b)
 assert(run(w,1920,()=>u.trade.load))
 assert(paved(w,cell(u.x,u.y)))
 order(w,u,'stop')
 run(w,560)
 assert.equal(p.stock[2],5000+amount)
}
console.log('Pass: connected exits, detours, loaded road cuts and repairs, off-road commands, cancellation')
{
 const w=arena(),[a,b]=depots(w),p=w.players[0]
 bend(w)
 const trucks=[]
 for(let tick=0;tick<800&&trucks.length<24;tick++){
  if(tick%12===0){
   const src=trucks.length%2?a:b
   order(w,src,'go',src===a?b:a)
   const u=w.spawn(src,'trade')
   if(u){trucks.push(u);w.recount()}
  }
  w.step()
 }
 assert.equal(trucks.length,24)
 const paid=new Set(),before=p.stock[2]
 run(w,9600,()=>{
  for(const u of trucks){
   assert(paved(w,cell(u.x,u.y)))
   if(u.trade.phase==='back')paid.add(u.id)
  }
 })
 assert.equal(paid.size,24,JSON.stringify(trucks.map(u=>[u.x,u.y,u.trade.phase])))
 assert(p.stock[2]>=before+24*5*trucks[0].trade.value,'convoy stalled')
 assert.equal(w.roadCache.ends.size,2)
}
console.log('Pass: two-way convoy through bends, shared directions')
{
 const w=arena(),p=w.players[0]
 w.land.fill(0);w.terrain.fill(-9)
 const a=w.add(0,'port',80,90),b=w.add(1,'port',108,90)
 for(let y=0;y<99;y++)w.land[cell(95,y)]=1
 order(w,a,'go',b)
 const u=w.spawn(a,'cargo')
 w.recount()
 assert(w.orders(a).includes('cargo')&&types.port.train.includes('cargo'))
 let maxY=0
 let angle=u.angle
 // Container vessels crawl at under a third of their old speed.
 assert(run(w,3280,()=>{
  // They swing round gently instead of snapping from side to side.
  const turn=Math.abs(Math.atan2(Math.sin(u.angle-angle),Math.cos(u.angle-angle)));angle=u.angle
  assert(turn<.12,'the ship snapped round by '+turn.toFixed(2))
  assert(!w.land[cell(u.x,u.y)])
  maxY=Math.max(maxY,u.y)
  return u.trade.load
 }))
 assert(maxY>99&&p.stock[2]===5000)
 const load=u.trade.load
 assert(run(w,2880,()=>p.stock[2]>5000))
 assert.equal(p.stock[2],5000+load)
 assert.equal(p.stock[4],5000)
 b.hp=0
 run(w,5600)
 assert.equal(u.job,'idle')
 assert(w.gap(u,a)<1)
 assert.equal(p.stock[2],5000+load)
}
console.log('Pass: foreign dock and naval yard, peninsula, Steel only on return, missing partner recall')
{
 const w=arena(),[a,b]=depots(w),p=w.players[0]
 const q=lineQuote(w,0,'road',cell(a.x,a.y),cell(b.x,b.y),N)
 assert(q.valid&&q.route.length===16)
 for(let x=80;x<=110;x+=2)road(w,x,86)
 const u=w.spawn(a,'trade')
 w.recount();order(w,u,'go',b)
 const value=u.trade.value
 run(w,8)
 // A cut should use a connected bypass immediately. No added detour bonus.
 for(let x=88;x<=98;x+=2)road(w,x,88)
 w.ids[w.fields[cell(92,86)]].hp=0
 let bypass=false
 assert(run(w,1040,()=>{
  if(u.y>=88)bypass=true
  return p.stock[2]>5000
 }))
 assert(bypass&&p.stock[2]===5000+value)
 assert(run(w,1040,()=>u.trade.load))
 u.hp=0
 run(w,1040)
 assert.equal(p.stock[2],5000+value)
}
{
 const w=arena(),[a,b]=depots(w),p=w.players[0]
 for(let x=80;x<=110;x+=2)road(w,x,86)
 const u=w.spawn(a,'trade'),tank=w.add(0,'tank',94,87)
 w.recount();order(w,u,'go',b);order(w,tank,'stop')
 run(w,680)
 assert(u.x<94&&p.stock[2]===5000)
 order(w,tank,'go',{x:94,y:98.5})
 assert(run(w,1200,()=>p.stock[2]>5000))
 const stock=p.stock[2]
 assert(run(w,1040,()=>u.trade.load))
 a.hp=0
 run(w,400)
 assert.equal(p.stock[2],stock)
 assert.equal(u.job,'idle')
}
console.log('Pass: terminal trimming, equal pay for bypass, ambush, parked armor and loss of home')
// Real City start coast. The patrol boat near the Sunset Basin shipping
// lane used to trap both directions on the same waypoint for over a minute.
{
 const w=new World({players:[{civ:0},{civ:1}],city:true,map:2,seed:301})
 const [a,b]=w.owned.filter(u=>!u.i&&u.k==='port')
 const p=w.players[0],start=p.stock[2],ships=[]
 for(let tick=0;tick<4100;tick++){
  if(tick%375===0&&ships.length<6){
   const home=ships.length%2?b:a
   order(w,home,'go',home===a?b:a)
   const u=w.spawn(home,'cargo')
   if(u)ships.push(u)
   w.recount()
  }
  w.step()
  for(const u of ships)assert(!w.land[cell(u.x,u.y)])
 }
 assert.equal(ships.length,6)
 assert(p.stock[2]-start>=ships[0].trade.value*24,'maritime traffic locked behind a patrol boat')
}
console.log('Pass: opposing container services reroute around moored ships on Sunset Basin')
{
 // Trucks in both directions share a road that troops keep walking across.
 // Everyone waits their turn: nobody stands still for long.
 const w=arena(),[a,b]=depots(w)
 bend(w)
 order(w,a,'go',b)
 const trucks=[]
 for(let i=0;i<6;i++){
  let u
  assert(run(w,800,()=>u=w.spawn(a,'trade')))
  trucks.push(u);w.recount()
 }
 const walkers=Array.from({length:12},(_,i)=>w.add(0,i%3?'rifle':'tank',88+i,94))
 w.recount()
 const still=new Map(trucks.map(u=>[u,{x:u.x,y:u.y,n:0}]))
 let worst=0
 for(let t=0;t<1500;t++){
  if(t%150===0)walkers.forEach((u,i)=>order(w,u,'go',{x:88+i,y:t%300?94:104}))
  w.step()
  for(const [u,s] of still){
   if(Math.hypot(u.x-s.x,u.y-s.y)>.5){s.x=u.x;s.y=u.y;s.n=0}
   else worst=Math.max(worst,++s.n)
  }
 }
 assert(worst<150,`a truck stood still for ${worst/10} seconds`)
 assert(trucks.every(u=>w.ids[u.id]))
}
console.log('Pass: trucks give way to crossing traffic without jamming')
