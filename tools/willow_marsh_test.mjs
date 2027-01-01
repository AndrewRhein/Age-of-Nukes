// Willow Marsh: broad connected mainland, deterministic coastal estuaries and dry
// central meadow; inspect actual World starts, resources and preview bytes.
import assert from 'node:assert/strict'
import {World,maps,cell,types,N} from '../engine/sim.mjs'
import {WILLOW_MARSH,biomes,sizes,edges,mapEdge,startPoints,ringOrder,MAX_SEATS} from '../engine/maps.mjs'
import {encode,decode,parse,POPS,VICTORIES,MINUTES,roomCodeInfo} from '../engine/lobby.mjs'
import {clone} from '../engine/clone.mjs'
import {encode as save,decode as load} from '../engine/save.mjs'
import {regions} from '../engine/regions.mjs'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const seats=(n,team=()=>0)=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,color:i,team:team(i),bot:false}))
const map=WILLOW_MARSH
assert.equal(maps[map],'Willow Marsh');assert.equal(maps.length,18);assert.equal(biomes[map],'temperate')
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
 assert(land>.77&&land<.94,tag+' broad but distinct land '+land)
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
 // The four inlets terminate outside a generously clear city-sized
 // meadow. Test the real terrain grid, not an analytic map drawing.
 const radius=Math.floor(28*n/208)
 for(let y=mid-radius;y<mid+radius;y++)for(let x=mid-radius;x<mid+radius;x++)
  if(Math.hypot(x+.5-mid,y+.5-mid)<radius)assert(w.land[y*n+x],tag+' central meadow narrowed')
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
// Extra release sweep across arbitrary legal seeds and both size endpoints.
// The desktop gate already checks 74 configurations; this opt-in stress
// pass is useful before a map generator is shipped or significantly edited.
if(process.env.AON_WILLOW_SEED_STRESS)for(const seed of [1,2,17,99,731,65537,900123,2147483645])for(const size of [0,5])for(const count of [2,4,12])
 checkWorld(new World({players:seats(count),map,size,seed}),'Stress '+seed+' / '+sizes[size]+' / '+count)
console.log('Pass: '+openings+' Willow Marsh openings, land '+(100*minLand).toFixed(1)+'–'+(100*maxLand).toFixed(1)+'%, minimum spacing '+minGap.toFixed(1)+' tiles, nearby minima '+minResources.join('/'))
// Actual generated terrain is deterministic for identical inputs and
// genuinely changes with the seed. Four-seat maps have quarter symmetry.
const room={players:seats(4),map,size:2,seed:731}
const a=new World(room),b=new World(room),other=new World({...room,seed:732}),n=a.n,mid=n/2
assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.bases,b.bases)
assert.deepEqual(a.objs.filter(o=>o.i===-1).map(o=>[o.k,o.r,o.x,o.y]),b.objs.filter(o=>o.i===-1).map(o=>[o.k,o.r,o.x,o.y]))
assert.notDeepEqual(a.terrain,other.terrain,'seed changes the estuaries')
// Save and clone the actual new-map World, including stable map identity,
// exact terrain bytes, starts and neutral resource graph.
for(const copy of [clone(a),load(save(clone(a)))]){
 assert(copy instanceof World);assert.equal(copy.room.map,map);assert.equal(copy.room.seed,room.seed)
 assert.deepEqual(copy.terrain,a.terrain);assert.deepEqual(copy.land,a.land);assert.deepEqual(copy.bases,a.bases)
 assert.deepEqual(copy.objs.filter(o=>o.i===-1).map(o=>[o.id,o.k,o.r,o.x,o.y]),a.objs.filter(o=>o.i===-1).map(o=>[o.id,o.k,o.r,o.x,o.y]))
 assert.deepEqual([...copy.reserves.values()], [...a.reserves.values()])
}

for(let y=0;y<n;y++)for(let x=0;x<n;x++)assert.equal(a.land[y*n+x],a.land[x*n+n-1-y],'quarter-turn land symmetry')
// A cardinal flood from the sea reaches each of the four inland arms.
// The middle meadow remains dry and no arm is just a detached pond.
for(const w of [a,other]){
 const seen=new Uint8Array(n*n),queue=[]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if((x===0||y===0||x===n-1||y===n-1)&&!w.land[y*n+x]){const j=y*n+x;seen[j]=1;queue.push(j)}
 for(let t=0;t<queue.length;t++){
  const j=queue[t],x=j%n,y=j/n|0
  for(const k of [x>0?j-1:-1,x<n-1?j+1:-1,y>0?j-n:-1,y<n-1?j+n:-1])if(k>=0&&!seen[k]&&!w.land[k]){seen[k]=1;queue.push(k)}
 }
 const arm=[0,0,0,0]
 for(const j of queue){const u=j%n+.5-mid,v=(j/n|0)+.5-mid,r=Math.hypot(u,v)*208/n
  if(r<45&&r>32){const k=Math.abs(u)>=Math.abs(v)?(u<0?0:2):(v<0?1:3);arm[k]++}
 }
 assert(arm.every(q=>q>4),'all four arms connect to the sea: '+arm)
}
// Expanded mixed-radix header must stay below the six-digit payload.
const combinations=BigInt(biomes.length)*6n*7n*3n*4n*4n*BigInt(POPS.length)*BigInt(VICTORIES.length)*BigInt(MINUTES.length)*3n*2n*2n*12n*16n
assert.equal(combinations,20065812480n);assert.equal(Number(combinations),roomCodeInfo.optionCount);assert(combinations<62n**6n)
for(let count=2;count<=12;count++){
 const setup={map,size:5,mode:9,level:2,resources:3,era:3,pop:2000,victory:'prosperity',minutes:90,reveal:2,speed:2,cheats:true,seats:Array.from({length:count},(_,i)=>({civ:i%4,team:6,color:11-i,bot:false}))}
 const code=encode(setup)
 assert.equal(code[0],'A');assert.equal(code.length,12+roomCodeInfo.seatWidths[count])
 assert.deepEqual(parse(code),setup);assert.equal(decode('5'+code.slice(1)),null);assert.equal(decode('6'+code.slice(1)),null);assert.equal(decode('7'+code.slice(1)),null)
}
console.log('Pass: seeded quarter-symmetric sea-connected marsh arms and dry meadow, 18-map header '+combinations+' < '+62n**6n+', 2–12-seat roundtrips')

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
  send({op:'solo',name:'Willow Marsh',civ:0,map,size,count,seed,seats:players,level:0})
  const w=await until(p=>p.init)
  assert.equal(p.map,map);assert.equal(w.map,map)
  assert.equal(p.seed,w.seed);assert.equal(p.n,w.n)
  assert.equal(p.preview,w.terrain,'preview bytes match actual seeded terrain')
  assert.deepEqual(p.bases,startPoints({map,size,seed,players}))
  assert.equal(w.players.length,count)
 }
 console.log('Pass: actual seeded Small and Colossal preview/World byte identity')
}finally{socket.destroy();server.close();child.kill()}
