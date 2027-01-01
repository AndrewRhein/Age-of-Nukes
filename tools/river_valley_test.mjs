// River Valley: broad connected land, deterministic meander and three dry
// fords; inspect actual World starts, resources and preview bytes.
import assert from 'node:assert/strict'
import {World,maps,cell,types,N} from '../engine/sim.mjs'
import {RIVER_VALLEY,biomes,sizes,edges,mapEdge,startPoints,ringOrder,MAX_SEATS} from '../engine/maps.mjs'
import {encode,decode,parse,POPS,VICTORIES,MINUTES,roomCodeInfo} from '../engine/lobby.mjs'
import {regions} from '../engine/regions.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const seats=(n,team=()=>0)=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,color:i,team:team(i),bot:false}))
const map=RIVER_VALLEY
assert.equal(maps[map],'River Valley');assert.equal(maps.length,18);assert.equal(biomes[map],'temperate')
const shares=w=>{
 const out=w.players.map(()=>[0,0,0,0])
 const take=(x,y,r)=>{
  let best=-1,d=30
  for(const p of w.players){const e=Math.hypot(x-p.hq.x,y-p.hq.y);if(e<d){d=e;best=p.id}}
  if(best>=0)out[best][r]++
 }
 for(const o of w.objs)if(o.i===-1)take(o.x,o.y,o.r)
 for(const a of w.reserves.values())take(a.x,a.y,3)
 return out
}
let minLand=1,maxLand=0,minGap=Infinity,openings=0,minResources=[Infinity,Infinity,Infinity,Infinity]
function checkWorld(w,tag){
 const n=w.n,mid=n/2,hqs=w.players.map(p=>p.hq)
 const land=w.land.reduce((a,b)=>a+b,0)/w.land.length
 minLand=Math.min(minLand,land);maxLand=Math.max(maxLand,land)
 assert(land>.79&&land<.87,tag+' broad but distinct land '+land)
 for(const run of w.cliffs)for(const [x,y] of run)assert(w.block[cell(x,y)]===-1&&hqs.every(h=>Math.hypot(h.x-x,h.y-y)>=27),tag+' cliff inside city terrain')
 const worker=w.owned.find(o=>o.i===0&&o.k==='worker')
 const {labels}=regions(w,worker,n,false),home=labels[cell(hqs[0].x+3,hqs[0].y+3)]
 assert(home>0,tag+' no starting ground region')
 for(let i=0;i<hqs.length;i++){
  const h=hqs[i]
  assert(h.hp>0&&h.x>18&&h.y>18&&h.x<n-18&&h.y<n-18,tag+' start '+i)
  assert.equal(labels[cell(h.x+3,h.y+3)],home,tag+' disconnected start '+i)
  for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++)assert(w.land[cell(h.x+dx,h.y+dy)],tag+' no open city core')
  for(let j=0;j<i;j++){
   const d=Math.hypot(h.x-hqs[j].x,h.y-hqs[j].y)
   minGap=Math.min(minGap,d);assert(d>=30,tag+' overlapping starts '+d)
  }
  assert(w.active.some(u=>u.i===i&&u.k==='president'&&u.hp>0),tag+' missing hero')
 }
 for(const a of w.owned)if(a.b&&!types[a.k].sea&&a.hp>0)w.footprint(a,j=>assert(w.land[j],tag+' opening building in water: '+a.k))
 const counts=shares(w)
 for(let r=0;r<4;r++){
  const v=counts.map(row=>row[r]),lo=Math.min(...v),hi=Math.max(...v)
  minResources[r]=Math.min(minResources[r],lo)
  assert(lo>=[8,40,8,1][r],tag+' missing resources '+r+': '+v)
  assert(hi-lo<=Math.max(r===3?2:3,Math.ceil(hi*.12)),tag+' uneven resources '+r+': '+v)
 }
 // Three natural stretches wide enough for a broad moving group. Check
 // rows in a full eleven-tile band around each ford, even on Small.
 for(const v of [-60,0,60]){
  const y=Math.round(mid+v*n/208)
  for(let dy=-5;dy<=5;dy++)for(let dx=-Math.floor(18*n/208);dx<=Math.floor(18*n/208);dx++)
   assert(w.land[(y+dy)*n+mid+dx],tag+' narrowing ford '+v)
 }
 openings++
}
// Every seat count and size, not just representative endpoints.
for(let size=0;size<sizes.length;size++)for(let count=2;count<=MAX_SEATS;count++){
 const r={players:seats(count),map,seed:372+count*31+size,size}
 checkWorld(new World(r),count+' / '+sizes[size])
}
// Twelve-player Conquest openings on all sizes, with six paired teams.
for(let size=0;size<sizes.length;size++){
 const room={players:seats(12,i=>Math.floor(i/2)+1),map,seed:4100+map*13+size,size,conquest:true}
 const w=new World(room)
 checkWorld(w,'Conquest / '+sizes[size])
 const order=ringOrder(room)
 for(let i=0;i<12;i+=2)assert.equal(Math.floor(order[i]/2),Math.floor(order[i+1]/2),'teammates stay adjacent in normal ring')
}
// Boundary seed values and nonconsecutive teammate IDs use the same
// ring ordering as every other land map, even on the crowded Small size.
for(const seed of [0,2147483646]){
 const room={players:seats(12,i=>i%6+1),map,seed,size:0}
 const w=new World(room)
 checkWorld(w,'Team ring boundary seed '+seed)
 for(const p of w.players){
  const mate=w.players.find(q=>q.id!==p.id&&w.allied(p.id,q.id))
  const d=Math.hypot(p.hq.x-mate.hq.x,p.hq.y-mate.hq.y)
  for(const rival of w.players)if(!w.allied(p.id,rival.id))
   assert(d<=Math.hypot(p.hq.x-rival.hq.x,p.hq.y-rival.hq.y)*1.12+1,'teammates remain adjacent')
 }
}
console.log('Pass: '+openings+' River Valley openings, land '+(100*minLand).toFixed(1)+'–'+(100*maxLand).toFixed(1)+'%, minimum spacing '+minGap.toFixed(1)+' tiles, nearby minima '+minResources.join('/'))
// Deterministic meander, visible water between the fords, and ordinary
// two/four-seat start placement. Opposing banks mirror 180 degrees.
const room={players:seats(4),map,size:2,seed:731}
const a=new World(room),b=new World(room),other=new World({...room,seed:732}),n=a.n,mid=n/2
assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.bases,b.bases)
assert.deepEqual(a.objs.map(o=>[o.id,o.k,o.x,o.y]),b.objs.map(o=>[o.id,o.k,o.x,o.y]))
assert.notDeepEqual(a.terrain,other.terrain,'seed changes the meander')
for(const v of [-80,-30,30,80]){
 const y=Math.round(mid+v*n/208)
 let water=0
 for(let x=mid-Math.floor(30*n/208);x<=mid+Math.floor(30*n/208);x++)if(!a.land[y*n+x])water++
 assert(water>=Math.floor(10*n/208),'water between fords '+v)
}
for(let y=0;y<n;y++)for(let x=0;x<n;x++)assert.equal(a.land[y*n+x],a.land[(n-1-y)*n+n-1-x],'opposite banks must mirror')
// Expanded mixed-radix header must stay below the six-digit payload.
const combinations=BigInt(biomes.length)*6n*7n*3n*4n*4n*BigInt(POPS.length)*BigInt(VICTORIES.length)*BigInt(MINUTES.length)*3n*2n*2n*12n*16n
assert.equal(combinations,20065812480n);assert.equal(Number(combinations),roomCodeInfo.optionCount);assert(combinations<62n**6n)
for(let count=2;count<=12;count++){
 const setup={map,size:5,mode:9,level:2,resources:3,era:3,pop:2000,victory:'prosperity',minutes:90,reveal:2,speed:2,cheats:true,seats:Array.from({length:count},(_,i)=>({civ:i%4,team:6,color:11-i,bot:false}))}
 const code=encode(setup)
 assert.equal(code[0],'A');assert.equal(code.length,12+roomCodeInfo.seatWidths[count])
 assert.deepEqual(parse(code),setup);assert.equal(decode('5'+code.slice(1)),null);assert.equal(decode('6'+code.slice(1)),null);assert.equal(decode('7'+code.slice(1)),null)
}
console.log('Pass: seeded mirrored river, water and three natural crossings, 18-map header '+combinations+' < '+62n**6n+', 2–12-seat roundtrips')

// Actual bridge sends the same terrain bytes and start markers as World.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'token'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=p=>socket.write(JSON.stringify(p)+'\n')
async function until(test){
 const end=Date.now()+20000
 for(;;){
  while(inbox.length){const p=inbox.shift();if(p.error)throw Error(p.error);if(test(p))return p}
  if(Date.now()>end)throw Error('Timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
try{
 await until(p=>p.token==='token')
 for(const [count,size,seed] of [[2,0,123],[12,5,246]]){
  const players=seats(count)
  send({op:'preview',map,size,count,seed,teams:players.map(p=>p.team)})
  const p=await until(p=>p.preview)
  send({op:'solo',name:'River Valley',civ:0,map,size,count,seed,seats:players,level:0})
  const w=await until(p=>p.init)
  assert.equal(p.map,map);assert.equal(w.map,map)
  assert.equal(p.seed,w.seed);assert.equal(p.n,w.n)
  assert.equal(p.preview,w.terrain,'preview bytes match actual seeded terrain')
  assert.deepEqual(p.bases,startPoints({map,size,seed,players}))
  assert.equal(w.players.length,count)
 }
 console.log('Pass: actual seeded Small and Colossal preview/World byte identity')
}finally{socket.destroy();server.close();child.kill()}
