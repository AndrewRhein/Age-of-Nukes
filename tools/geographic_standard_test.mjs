// Real ordinary worlds and canonical geographic source, not authored rooms.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World,types,maps,nations,cell} from '../engine/sim.mjs'
import {mapEdge,startPoints,sizes} from '../engine/maps.mjs'
import {geographicMap,geographicResources,geographicHeight,GEOGRAPHIC_NAMES} from '../engine/geographic_maps.mjs'
import {encode as setupEncode,decode as setupDecode,parse} from '../engine/lobby.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {regions} from '../engine/regions.mjs'
const names=['caribbean','west-asia','gaul'],N=448
const seats=n=>Array.from({length:n},(_,i)=>({name:'P'+(i+1),civ:i%nations.length,color:i,team:i%2+1,bot:i>1}))
const base=(map,n,mode=0,size=0)=>({map,size,mode,seed:731,players:seats(n),pop:2000,resources:1,level:2,hard:true,era:mode===6?3:0,conquest:mode!==0,deathMatch:mode===6,victory:'conquest',minutes:30,reveal:0,speed:1})
const at=(x,y)=>x+y*N
assert.deepEqual(maps.slice(15),GEOGRAPHIC_NAMES)
let worlds=0
function checkWorld(w,n,map,doc){
 assert.equal(w.n,N);assert.equal(w.room.size,5);assert.equal(w.room.scenario,undefined,'ordinary match, not hidden scenario conversion')
 assert.equal(w.players.length,n);assert.equal(new Set(w.bases.map(x=>x.join(','))).size,n)
 assert.deepEqual(w.bases.map(x=>x.join(',')).sort(),doc.seats.slice(0,n).map(x=>x.start.join(',')).sort())
 for(const p of w.players){
  assert(p.hq?.hp>0&&p.pad&&p.hq.i===p.id)
  const u=w.owned.find(o=>o.i===p.id&&o.k==='worker');assert(u&&w.land[cell(u.x,u.y)])
  const labels=regions(w,u,N,false).labels,home=labels[cell(u.x,u.y)];assert(home)
  const stock=[0,0,0]
  for(const o of w.objs)if(o.i<0&&o.r>=0&&o.r<3&&Math.hypot(o.x-p.hq.x,o.y-p.hq.y)<31){
   const x=Math.floor(o.x),y=Math.floor(o.y)
   if([at(x+1,y),at(x-1,y),at(x,y+1),at(x,y-1)].some(j=>labels[j]===home))stock[o.r]++
  }
  assert(stock[0]>=4&&stock[1]>=15&&stock[2]>=4,'local reachable ordinary starter resources '+map+'/'+n+' '+stock)
 }
 for(const o of w.owned){
  const d=types[o.k]
  if(o.b){const cells=[];w.footprint(o,j=>cells.push(j));assert(cells.every(j=>w.land[j]),'ordinary opening building on land '+o.k)}
  else if(d?.sea)assert(!w.land[cell(o.x,o.y)],'opening naval unit in water')
  else if(!d?.air)assert(w.land[cell(o.x,o.y)],'ordinary opening unit on land '+o.k)
 }
 const byCell=new Map(w.objs.filter(o=>o.i<0&&o.r!==undefined).map(o=>[cell(o.x,o.y),o]))
 for(const [x,y,k,stock] of doc.resources){
  const o=k==='oil'?w.reserves.get(at(x,y)):byCell.get(at(x,y))
  assert(o,'Missing geographic cluster resource '+map+' '+x+','+y)
  assert.equal(o.initialStock,stock)
  if(k!=='oil')assert.equal(o.r,{food:0,timber:1,steel:2}[k])
 }
 assert.equal(doc.resources.length,1880)
 worlds++
}
for(let map=15;map<=17;map++){
 const doc=JSON.parse(readFileSync(new URL('../data/'+names[map-15]+'-12.json',import.meta.url)))
 const expected=new Float32Array(N*N).fill(3)
 for(const [x,y,len,k] of doc.terrain)expected.fill({land:3,water:-1,'deep-water':-3}[k],at(x,y),at(x+len,y))
 assert.equal(geographicResources(map).length,1880)
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++)assert.equal(geographicHeight(map,x+.5,y+.5),expected[at(x,y)])
 for(let size=0;size<sizes.length;size++)assert.equal(mapEdge(base(map,8,0,size)),N)
 for(let n=2;n<=12;n++){
  const w=new World(base(map,n))
  checkWorld(w,n,map,doc)
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++)assert.equal(w.terrain[at(x,y)],expected[at(x,y)])
  if(n===8){
   const a=clone(w),b=decode(encode(w));for(const q of [w,a,b])for(let t=0;t<12;t++)q.step()
   const digest=q=>[q.tick,q.random.state,q.room.map,q.n,q.bases,q.players.map(p=>[p.stock,p.used,p.cap]),q.objs.map(o=>[o.id,o.k,o.i,o.x,o.y,o.hp,o.stock,o.job])]
   assert.deepEqual(digest(a),digest(w));assert.deepEqual(digest(b),digest(w))
  }
 }
 for(const n of [2,8,12])for(const mode of [1,6])checkWorld(new World(base(map,n,mode)),n,map,doc)
 for(const n of [2,4,8,12]){
  const room={map,size:0,mode:0,level:1,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0,speed:1,cheats:false,seats:seats(n).map(({name,...s})=>s)}
  const code=setupEncode(room),parsed=parse(code)
  assert.equal(parsed.map,map);assert.equal(parsed.size,5);assert.equal(parsed.seats.length,n);assert.equal(setupDecode(code).size,5)
 }
 console.log('Pass:',maps[map], 'exact interior geography and clusters; ordinary 2–12 seats, Conquest/Death Match 2/8/12, fixed Colossal, save/clone')
}
console.log('Pass:',worlds,'actual ordinary geographic Worlds')

// The ordinary Gaul game uses actual player-built bridges across native narrow water.
const meta=JSON.parse(readFileSync(new URL("../data/gaul-geography.json",import.meta.url)))
const bridgeWorld=new World({...base(17,4),peace:true,hard:false,players:seats(4).map(p=>({...p,bot:false}))}),builder=bridgeWorld.spawn(bridgeWorld.players[0].hq,'worker')
assert(builder)
const wetMask=new Uint8Array(N*N)
for(const [x,y,len] of meta.rivers.waterRuns)for(let i=0;i<len;i++)wetMask[x+i+y*N]=1
let choice=null;const seen=new Set()
for(let j=0;j<wetMask.length&&!choice;j++)if(wetMask[j]){
 const x=j%N,y=Math.floor(j/N),spot=bridgeWorld.snap('bridge',x+.5,y+.5),key=spot.x+','+spot.y
 if(seen.has(key))continue;seen.add(key)
 if(!bridgeWorld.site('bridge',spot,0))continue
 const covered=[];bridgeWorld.footprint(spot,k=>covered.push(k))
 if(!covered.some(k=>wetMask[k]))continue
 const left=Math.floor(spot.x-spot.size/2),top=Math.floor(spot.y-spot.size/2)
 // Two opposing banks on a straight 2×2 bridge deck.
 for(const horizontal of [true,false]){
  if(choice)break
  for(let i=0;i<2;i++){
   const a=horizontal?[left-1,top+i]:[left+i,top-1]
   const b=horizontal?[left+2,top+i]:[left+i,top+2]
   const ai=at(...a),bi=at(...b)
   if(!bridgeWorld.land[ai]||!bridgeWorld.land[bi])continue
   const mid=horizontal?[at(left,top+i),at(left+1,top+i)]:[at(left+i,top),at(left+i,top+1)]
   if(!mid.some(k=>wetMask[k]))continue
   builder.x=a[0]+.5;builder.y=a[1]+.5
   if(!bridgeWorld.walkable(builder,ai)||!bridgeWorld.walkable(builder,bi))continue
   const before=bridgeWorld.route(builder,{x:b[0]+.5,y:b[1]+.5},.1,false)
   const reached=before.length>0&&before[0]===bi
   if(reached&&before.length<15)continue
   choice={spot,a,b,before:reached?before.length:null,covered}
   break
  }
 }
}
assert(choice,"No legal existing bridge site across a genuinely separating/detouring channel")
const {spot,a,b,covered}=choice,player=bridgeWorld.players[0],stockBefore=player.stock.slice()
builder.x=a[0]+.5;builder.y=a[1]+.5;builder.path=null
bridgeWorld.command(0,{kind:'build',what:'bridge',ids:[builder.id],x:Math.round(spot.x*100),y:Math.round(spot.y*100),target:0,queue:false})
const bridge=bridgeWorld.objs.find(o=>o.k==='bridge'&&o.i===0&&o.x===spot.x&&o.y===spot.y)
assert(bridge&&bridge.build>0,"Actual normal paid bridge command rejected")
const cost=stockBefore.map((v,i)=>v-player.stock[i]);assert(cost.some(v=>v>0),"Bridge did not incur actual resource payment")
let ticks=0
while(bridge.build&&ticks<1600){bridgeWorld.step();ticks++}
assert.equal(bridge.build,0,"Worker did not complete the ordinary paid bridge")
builder.x=a[0]+.5;builder.y=a[1]+.5;builder.path=null;builder.fallback=undefined
const after=bridgeWorld.route(builder,{x:b[0]+.5,y:b[1]+.5},.1,true)
assert(after.length<=7&&after[0]===at(...b)&&after.some(j=>covered.includes(j)&&wetMask[j]),"Completed player bridge did not provide short actual worker route across wet channel")
const bridgeEvidence={beforePathCells:choice.before,afterPathCells:after.length,paid:cost,constructionTicks:ticks,actualCompleted:true}
console.log("Pass: ordinary paid bridge across real Gaul channel",JSON.stringify(bridgeEvidence))
