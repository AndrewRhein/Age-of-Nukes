// Alpine Pass: actual existing cliff collision, wide open passes, snowy
// resource palette and fair deterministic 2–12-seat openings.
import assert from 'node:assert/strict'
import {World,maps,cell,types} from '../engine/sim.mjs'
import {ALPINE_PASS,alpinePlan,alpinePassClear,biomes,pine,sizes,startPoints,ringOrder,MAX_SEATS} from '../engine/maps.mjs'
import {encode,decode,parse,POPS,VICTORIES,MINUTES,roomCodeInfo} from '../engine/lobby.mjs'
import {regions} from '../engine/regions.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const map=ALPINE_PASS
const seats=(n,team=()=>0)=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,color:i,team:team(i),bot:false}))
assert.equal(map,13);assert.equal(maps[map],'Alpine Pass');assert.equal(maps.length,18)
assert.equal(biomes.length,maps.length);assert.equal(biomes[map],'temperate');assert(pine(map)&&pine(1)&&!pine(12))
function supplies(w){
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
let minLand=1,maxLand=0,minGap=Infinity,openings=0,shoulders=0,minResources=[Infinity,Infinity,Infinity,Infinity]
function checkWorld(w,tag){
 const n=w.n,mid=n/2,hqs=w.players.map(p=>p.hq),plan=alpinePlan(w.room,w.bases,n)
 const land=w.land.reduce((a,b)=>a+b,0)/w.land.length
 minLand=Math.min(minLand,land);maxLand=Math.max(maxLand,land)
 assert(land>.87&&land<.94,tag+' broad highlands '+land)
 assert.deepEqual(w.cliffs,plan.ridges,tag+' installed ridge plan')
 assert([4,8].includes(w.cliffs.length),tag+' primary/optional symmetric ridges')
 if(plan.outer)shoulders++
 const worker=w.owned.find(o=>o.i===0&&o.k==='worker')
 const {labels}=regions(w,worker,n,false),home=labels[cell(hqs[0].x+3,hqs[0].y+3)]
 assert(home>0,tag+' missing ground region')
 const ridgeCells=new Set()
 for(const run of w.cliffs){
  assert(run.length>=16,tag+' ridge fragment too short')
  for(let k=0;k<run.length;k++){
   const [x,y]=run[k],j=cell(x,y)
   assert(w.land[j]&&w.block[j]===-1&&!w.oilLand[j]&&!w.walkable(worker,j),tag+' nonblocking or overwritten cliff')
   assert(!w.site('home',{x,y,size:2}),tag+' site placed over cliff')
   assert(!ridgeCells.has(j),tag+' overlapping ridge')
   ridgeCells.add(j)
   assert(hqs.every(h=>Math.hypot(h.x-x,h.y-y)>=28),tag+' cliff inside city apron')
   if(k)assert.equal(Math.abs(x-run[k-1][0])+Math.abs(y-run[k-1][1]),1,tag+' discontinuous ridge')
  }
 }
 // Central city plateau and every primary pass are roomy, even after
 // normal resources, oil pads, wildlife and starting buildings are placed.
 const s=plan.scale,width=Math.max(8,9*s)-2
 for(let k=0;k<4;k++){
  const a=plan.angle+Math.PI/4+k*Math.PI/2
  for(let d=26*s;d<=43*s;d++)for(let v=-Math.floor(width);v<=Math.floor(width);v++){
   const x=mid+Math.cos(a)*d-Math.sin(a)*v,y=mid+Math.sin(a)*d+Math.cos(a)*v,j=cell(x,y)
   assert(w.land[j]&&!w.block[j]&&!w.oilLand[j]&&labels[j]===home,tag+' narrowing pass '+k+' '+d+' '+v)
  }
 }
 for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++)assert(w.land[(mid+dy)*n+mid+dx]&&w.block[(mid+dy)*n+mid+dx]!==-1,tag+' central plateau')
 for(let i=0;i<hqs.length;i++){
  const h=hqs[i]
  assert(h.hp>0&&h.x>18&&h.y>18&&h.x<n-18&&h.y<n-18,tag+' start '+i)
  assert.equal(labels[cell(h.x+3,h.y+3)],home,tag+' disconnected start '+i)
  for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++)assert(w.land[cell(h.x+dx,h.y+dy)],tag+' dry city core')
  for(let j=0;j<i;j++){
   const d=Math.hypot(h.x-hqs[j].x,h.y-hqs[j].y)
   minGap=Math.min(minGap,d);assert(d>=30,tag+' overlapping starts '+d)
  }
  assert(w.active.some(u=>u.i===i&&u.k==='president'&&u.hp>0),tag+' missing opening hero')
 }
 for(const a of w.owned)if(a.b&&!types[a.k].sea&&a.hp>0)w.footprint(a,j=>assert(w.land[j]&&w.block[j]!==-1,tag+' invalid opening building '+a.k))
 const counts=supplies(w)
 for(let r=0;r<4;r++){
  const v=counts.map(row=>row[r]),lo=Math.min(...v),hi=Math.max(...v)
  minResources[r]=Math.min(minResources[r],lo)
  assert(lo>=[8,40,8,1][r],tag+' missing nearby resources '+r+': '+v)
  assert(hi-lo<=Math.max(r===3?2:3,Math.ceil(hi*.12)),tag+' uneven resources '+r+': '+v)
 }
 assert(w.objs.filter(o=>o.i===-1&&o.r===1).every(o=>o.sprite>=4&&o.sprite<=6),tag+' pine palette')
 openings++
}
for(let size=0;size<sizes.length;size++)for(let count=2;count<=MAX_SEATS;count++)
 checkWorld(new World({players:seats(count),map,seed:372+count*31+size,size}),count+' / '+sizes[size])
for(let size=0;size<sizes.length;size++){
 const room={players:seats(12,i=>Math.floor(i/2)+1),map,seed:4100+map*13+size,size,conquest:true}
 checkWorld(new World(room),'Conquest / '+sizes[size])
 const order=ringOrder(room)
 for(let i=0;i<12;i+=2)assert.equal(Math.floor(order[i]/2),Math.floor(order[i+1]/2),'teammates stay adjacent')
}
for(const seed of [0,2147483646]){
 const room={players:seats(12,i=>i%6+1),map,seed,size:0}
 const w=new World(room)
 checkWorld(w,'Team ring boundary seed '+seed)
 for(const p of w.players){
  const mate=w.players.find(q=>q.id!==p.id&&w.allied(p.id,q.id))
  const d=Math.hypot(p.hq.x-mate.hq.x,p.hq.y-mate.hq.y)
  for(const rival of w.players)if(!w.allied(p.id,rival.id))assert(d<=Math.hypot(p.hq.x-rival.hq.x,p.hq.y-rival.hq.y)*1.12+1,'teammates adjacent')
 }
}
assert(shoulders>0,'outer ridges on roomier maps')
console.log('Pass: '+openings+' Alpine Pass openings, '+shoulders+' with outer contours, land '+(100*minLand).toFixed(1)+'–'+(100*maxLand).toFixed(1)+'%, minimum spacing '+minGap.toFixed(1)+' tiles, nearby minima '+minResources.join('/'))
const room={players:seats(4),map,size:2,seed:731}
const a=new World(room),b=new World(room),other=new World({...room,seed:732}),n=a.n
assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.cliffs,b.cliffs);assert.deepEqual(a.bases,b.bases)
assert.deepEqual(a.objs.map(o=>[o.id,o.k,o.x,o.y]),b.objs.map(o=>[o.id,o.k,o.x,o.y]))
assert.deepEqual([...a.reserves],[...b.reserves])
assert.notDeepEqual(a.terrain,other.terrain);assert.notDeepEqual(a.cliffs,other.cliffs)
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 assert.equal(a.land[y*n+x],a.land[x*n+n-1-y],'quarter-symmetric terrain')
 assert.equal(a.block[y*n+x]===-1,a.block[x*n+n-1-y]===-1,'quarter-symmetric cliff cells')
}
const combinations=BigInt(biomes.length)*6n*7n*3n*4n*4n*BigInt(POPS.length)*BigInt(VICTORIES.length)*BigInt(MINUTES.length)*3n*2n*2n*12n*16n
assert.equal(combinations,20065812480n);assert.equal(Number(combinations),roomCodeInfo.optionCount);assert(combinations<62n**6n)
assert.equal(roomCodeInfo.headerDigits,7);assert.equal(roomCodeInfo.ruleDigit,10)
for(let count=2;count<=12;count++){
 const setup={map,size:5,mode:9,level:2,resources:3,era:3,pop:2000,victory:'prosperity',minutes:90,reveal:2,speed:2,cheats:true,seats:Array.from({length:count},(_,i)=>({civ:i%4,team:6,color:11-i,bot:false}))}
 const code=encode(setup);assert.equal(code[0],'A');assert.deepEqual(parse(code),setup)
 assert.equal(decode('7'+code.slice(1)),null);assert.equal(code.length,12+roomCodeInfo.seatWidths[count])
}
console.log('Pass: quarter-symmetric seeded terrain and cliffs, 18-map header '+combinations+' < '+62n**6n+', 2–12-seat roundtrips')

// Real local bridge: same seed, start markers, exact terrain and every
// rendered cliff cell in preview and initialized solo/watch match.
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'alpine'],{stdio:'inherit'})
const [socket]=await once(server,'connection')
const inbox=[];let wake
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
 await until(p=>p.token==='alpine')
 for(const [count,size,seed,watch] of [[2,0,123,false],[12,5,246,true]]){
  const players=seats(count)
  send({op:'preview',map,size,count,seed,teams:players.map(p=>p.team)})
  const p=await until(p=>p.preview)
  send({op:'solo',name:'Alpine Pass',civ:0,map,size,count,seed,seats:players,level:0,watch})
  const w=await until(p=>p.init)
  assert.equal(p.map,map);assert.equal(w.map,map);assert.equal(p.seed,w.seed);assert.equal(p.n,w.n)
  assert.equal(p.preview,w.terrain,'preview terrain matches actual seeded World')
  assert.deepEqual(p.cliffs,w.cliffs,'preview cliff cells match actual collision')
  assert.deepEqual(p.bases,startPoints({map,size,seed,players}));assert.equal(w.players.length,count);assert.equal(w.watch,watch)
 }
 console.log('Pass: actual Small and Colossal seeded solo/watch preview terrain and cliff identity')
}finally{socket.destroy();server.close();child.kill()}
