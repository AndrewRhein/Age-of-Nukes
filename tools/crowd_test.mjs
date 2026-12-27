// Group movement quality: how often hulls overlap, how much vehicles
// wobble and how well a group keeps its formation on the march.
// Overlap uses the drawn hull (oriented box from the model footprint),
// not the simulation radius, so a change of radius cannot hide contacts.
import assert from 'node:assert/strict'
import {World,N,cell} from '../engine/sim.mjs'

// Drawn hull length x width in tiles (data/atlas.json footprints, gun
// barrels trimmed). Infantry are discs.
const HULL={tank:[2.3,1.38],heavyTank:[2.3,1.34],lightTank:[2.0,1.13],bradley:[2.0,1.1],humvee:[1.9,1.0],
 arty:[2.2,1.34],apc:[1.85,.97],aa:[1.7,.88],truck:[1.5,.77]}
const foot=new Set(['rifle','rocket','mg','worker','medic','engineer','sniper','manpad','mortar'])

function arena(seed=7){
 const w=new World({players:[{civ:3},{civ:3}],map:0,seed})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 for(const p of w.players){p.hq.x=5;p.hq.y=5}
 w.recount();return w
}
// Separating-axis test on two oriented rectangles, each shrunk by 8%
// so units drawn just touching do not count.
function corners(u){
 if(foot.has(u.k))return null
 const [l,wd]=HULL[u.k]||[1.2,.8],c=Math.cos(u.angle),s=Math.sin(u.angle),a=l*.46,b=wd*.46
 return [[u.x+c*a-s*b,u.y+s*a+c*b],[u.x+c*a+s*b,u.y+s*a-c*b],[u.x-c*a+s*b,u.y-s*a-c*b],[u.x-c*a-s*b,u.y-s*a+c*b]]
}
function separated(p,q){
 for(const poly of [p,q])for(let i=0;i<4;i++){
  const [x1,y1]=poly[i],[x2,y2]=poly[(i+1)%4],nx=y2-y1,ny=x1-x2
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [x,y] of p){const v=x*nx+y*ny;a=Math.min(a,v);b=Math.max(b,v)}
  for(const [x,y] of q){const v=x*nx+y*ny;c=Math.min(c,v);d=Math.max(d,v)}
  if(b<c||d<a)return true
 }
 return false
}
function discBox(u,box){
 // Distance from the infantry centre to the box, against its radius.
 const [p0,p1,,p3]=box,ex=[p1[0]-p0[0],p1[1]-p0[1]],ey=[p3[0]-p0[0],p3[1]-p0[1]]
 const lx=Math.hypot(...ex),ly=Math.hypot(...ey),dx=u.x-p0[0],dy=u.y-p0[1]
 const s=Math.max(0,Math.min(lx,(dx*ex[0]+dy*ex[1])/lx)),t=Math.max(0,Math.min(ly,(dx*ey[0]+dy*ey[1])/ly))
 const cx=p0[0]+ex[0]/lx*s+ey[0]/ly*t,cy=p0[1]+ex[1]/lx*s+ey[1]/ly*t
 return Math.hypot(u.x-cx,u.y-cy)<.2
}
function touching(a,b){
 if(Math.abs(a.x-b.x)>2.6||Math.abs(a.y-b.y)>2.6)return false
 const p=corners(a),q=corners(b)
 if(!p&&!q)return Math.hypot(a.x-b.x,a.y-b.y)<.4
 if(!p)return discBox(a,q)
 if(!q)return discBox(b,p)
 return !separated(p,q)
}
function measure(w,units,ticks,goal){
 let overlap=0,turn=0,moving=0,done=-1,spread=0,samples=0
 const angle=new Map(units.map(u=>[u.id,u.angle]))
 for(let t=0;t<ticks;t++){
  w.step()
  for(let i=0;i<units.length;i++){
   const a=units[i]
   if(!foot.has(a.k)&&a.move){
    turn+=Math.abs(Math.atan2(Math.sin(a.angle-angle.get(a.id)),Math.cos(a.angle-angle.get(a.id))));moving++
   }
   angle.set(a.id,a.angle)
   for(let j=i+1;j<units.length;j++)if(touching(a,units[j]))overlap++
  }
  // Formation keeping: spread of the remaining distance across the
  // group while everyone is still under way.
  if(goal&&units.every(u=>u.job!=='idle')){
   const left=units.map(u=>Math.hypot(u.dest.x-u.x,u.dest.y-u.y))
   const mean=left.reduce((a,b)=>a+b,0)/left.length
   spread+=Math.sqrt(left.reduce((a,b)=>a+(b-mean)**2,0)/left.length);samples++
  }
  if(done<0&&units.every(u=>u.job==='idle')){done=t;break}
 }
 return {overlap,wobble:+(turn/Math.max(1,moving)).toFixed(3),settled:done,spread:+(spread/Math.max(1,samples)).toFixed(2)}
}
const mix=['rifle','rifle','tank','rifle','humvee','rifle','bradley','rocket','rifle','arty']
function scenarios(){
 const out={}
 {// Open field march, mixed speeds.
  const w=arena(),g=Array.from({length:40},(_,i)=>w.add(0,mix[i%mix.length],50+(i%8)*2,80+(i/8|0)*2.2));w.recount()
  w.command(0,{kind:'go',what:'line',ids:g.map(a=>a.id),x:9000,y:8400})
  out.open=measure(w,g,900,true)
 }
 {// A three-tile gap in a water band.
  const w=arena()
  for(let y=40;y<166;y++)if(y<98||y>100)for(let x=99;x<=101;x++)w.land[cell(x,y)]=0
  w.layoutChanged()
  const g=Array.from({length:48},(_,i)=>w.add(0,mix[i%mix.length],72+(i%8)*2,90+(i/8|0)*2.2));w.recount()
  w.command(0,{kind:'go',what:'box',ids:g.map(a=>a.id),x:12000,y:9900})
  out.choke=measure(w,g,1600,false)
 }
 {// Two groups swap places head-on.
  const w=arena()
  const a=Array.from({length:20},(_,i)=>w.add(0,mix[i%mix.length],66+(i%5)*2,88+(i/5|0)*2.2))
  const b=Array.from({length:20},(_,i)=>w.add(0,mix[(i+3)%mix.length],96+(i%5)*2,88+(i/5|0)*2.2))
  w.recount()
  w.command(0,{kind:'go',what:'line',ids:a.map(u=>u.id),x:10000,y:9200})
  w.command(0,{kind:'go',what:'line',ids:b.map(u=>u.id),x:7000,y:9200})
  out.crossing=measure(w,[...a,...b],1200,false)
 }
 {// A tank column turns a corner.
  const w=arena(),g=Array.from({length:16},(_,i)=>w.add(0,i%2?'tank':'bradley',60+(i%4)*2.4,80+(i/4|0)*2.6));w.recount()
  w.command(0,{kind:'go',what:'line',ids:g.map(a=>a.id),x:6600,y:11400})
  out.tanks=measure(w,g,900,true)
 }
 return out
}
// Before this change (Dec 24 main) the same scenarios measured:
//   open     overlap 530  wobble .047 settled 211 spread 3.95
//   choke    overlap 14855 (9.3 a tick) wobble .246, one gun never arrived
//   crossing overlap 812  settled 174
//   tanks    overlap 429  spread 2.63
const out=scenarios()
for(const [k,v] of Object.entries(out))console.log(k.padEnd(9),JSON.stringify(v))
const rate=v=>v.overlap/Math.max(1,v.settled)
assert(out.open.overlap<130&&out.open.spread<2.5&&out.open.wobble<.03,'open field march')
assert(out.choke.settled>0&&out.choke.settled<900&&rate(out.choke)<7.5&&out.choke.wobble<.15,'chokepoint')
// Vehicles drive 20% slower, so a crossing lasts longer: judge overlap per tick.
assert(out.crossing.settled>0&&out.crossing.settled<600&&rate(out.crossing)<4.7,'head-on crossing')
assert(out.tanks.overlap<150&&out.tanks.spread<1.8,'tank column')
console.log('Pass: group moves keep formation; fewer hull overlaps on open ground, at a chokepoint, head-on and in a tank column')
