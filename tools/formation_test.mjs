// Per-unit formations: each unit keeps the formation it was last given
// (Line by default), the most common one shapes a group move, choosing a
// formation re-forms the units where they stand, and a group marches at
// the pace of its slowest member.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {formations,common,slots} from '../engine/formations.mjs'
import {types} from '../engine/roster.mjs'

function arena(){
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:41})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 for(const p of w.players){p.hq.x=5;p.hq.y=5}
 w.recount();return w
}
const run=(w,n)=>{for(let i=0;i<n;i++)w.step()}
const mean=list=>({x:list.reduce((a,u)=>a+u.x,0)/list.length,y:list.reduce((a,u)=>a+u.y,0)/list.length})
const key=({x,y})=>[+x.toFixed(4),+y.toFixed(4)].join()

// The most common formation wins; ties go to the earlier button, so an
// untouched unit (Line) wins a tie.
assert.equal(common([{},{}]),'line')
assert.equal(common([{formation:'box'},{formation:'box'},{}]),'box')
assert.equal(common([{formation:'box'},{formation:'flank'},{},{formation:'flank'}]),'flank')
assert.equal(common([{formation:'box'},{}]),'line')
assert.equal(common([{formation:'staggered'},{formation:'box'}]),'box')
assert.equal(common([{formation:'bogus'}]),'line')
console.log('Pass: most common formation, Line by default and on ties')

// Choosing Box stores it on every selected unit and re-forms them on the
// spot: around the current centre, facing the group's heading.
{
 const w=arena()
 const g=Array.from({length:9},(_,i)=>{const u=w.add(0,'rifle',90+i*1.3,100+(i%2)*.4);u.angle=Math.PI/2;return u})
 assert(g.every(u=>!u.formation))
 const before=mean(g)
 w.command(0,{kind:'up',what:'box',ids:g.map(u=>u.id)})
 assert(g.every(u=>u.formation==='box'&&u.job==='move'))
 const want=slots(g,before,'box',1.04,u=>u,Math.PI/2)
 assert.deepEqual(g.map(u=>key(u.dest)).sort(),want.map(key).sort())
 run(w,120)
 assert(g.every(u=>u.job==='idle'))
 const after=mean(g)
 assert(Math.hypot(after.x-before.x,after.y-before.y)<.5,'re-formed away from where they stood')
 // Three ranks of three facing +y: three distinct rows across y.
 assert.equal(new Set(g.map(u=>Math.round(u.y))).size,3)
 assert(g.every(u=>Math.abs(Math.sin(u.angle)-1)<1e-6),'units face the formation heading')
 // They keep Box for the next move, which uses box slots.
 const c={kind:'go',what:'unit',ids:g.map(u=>u.id),x:12000,y:10000}
 const preview=w.markers(0,c)
 assert.deepEqual(preview.map(String).sort(),slots(g,{x:120,y:100},'box',1.04).map(s=>[+s.x.toFixed(4),+s.y.toFixed(4)].map(v=>Math.round(v*10000)/10000)).map(String).sort())
 w.command(0,c)
 run(w,260)
 assert(g.every(u=>u.formation==='box'&&u.job==='idle'))
}
console.log('Pass: Box re-forms on the spot, faces the heading and is kept for later moves')

// Mixed selection: the most common formation shapes the move; an order
// that names a formation (the AI) still uses that one; one unit just
// stores its formation without moving.
{
 const w=arena()
 const g=Array.from({length:6},(_,i)=>w.add(0,'rifle',80+i,90))
 w.command(0,{kind:'up',what:'staggered',ids:g.slice(0,4).map(u=>u.id)})
 run(w,60)
 assert.deepEqual(g.map(u=>u.formation||'line'),['staggered','staggered','staggered','staggered','line','line'])
 const c={kind:'go',what:'unit',ids:g.map(u=>u.id),x:11000,y:9000}
 const shaped=shape=>slots(g,{x:110,y:90},shape,1.04).map(key).sort()
 assert.deepEqual(w.positions(g,c,110,90).map(key).sort(),shaped('staggered'))
 assert.deepEqual(w.positions(g,{...c,what:'flank'},110,90).map(key).sort(),shaped('flank'))
 const lone=w.add(0,'tank',60.5,60.5)
 w.command(0,{kind:'up',what:'flank',ids:[lone.id]})
 assert.equal(lone.formation,'flank');assert.equal(lone.job,'idle')
 assert.deepEqual([lone.x,lone.y],[60.5,60.5])
}
console.log('Pass: mixed selections use the most common formation; named formations and single units')

// A destination at the boundary should move the whole formation inward.
// Preview, immediate and Shift-queued orders must share the same ranks.
for(const [x,y,queue] of [[1,1,false],[207,1,true],[207,207,false],[1,207,true]]){
 const w=arena()
 const g=Array.from({length:25},(_,i)=>w.add(0,'rifle',28+i%5*1.04,28+Math.floor(i/5)*1.04))
 const ids=g.map(u=>u.id)
 w.recount()
 if(queue){
  w.command(0,{kind:'go',what:'box',ids,x:3800,y:3800})
  w.command(0,{kind:'go',what:'box',ids,x:4800,y:4300,queue:true})
 }
 const c={kind:'go',what:'box',ids,x:x*100,y:y*100,queue}
 const origin=u=>queue?u.route.at(-1):u
 const raw=slots(g,{x,y},'box',1.04,origin)
 const preview=w.markers(0,c)
 assert.equal(new Set(preview.map(String)).size,g.length,'destination slots pile up in a corner')
 const heading=raw.heading
 w.command(0,c)
 const orders=g.map(u=>queue?u.route.at(-1):u.dest)
 assert.deepEqual(orders.map(key).sort(),preview.map(String).sort())
 const rawById=new Map(raw.map(p=>[p.unit.id,p]))
 const shift={x:orders[0].x-rawById.get(g[0].id).x,y:orders[0].y-rawById.get(g[0].id).y}
 for(const [i,order] of orders.entries()){
  const want=rawById.get(g[i].id)
  assert(order.x>=1&&order.x<=207&&order.y>=1&&order.y<=207)
  assert(Math.abs(order.x-want.x-shift.x)<1e-9&&Math.abs(order.y-want.y-shift.y)<1e-9,'corner changed formation spacing')
  const march=queue?order.march:g[i].march
  const face=queue?order.facing:g[i].facing
  assert(Math.abs(march.x-x-shift.x)<1e-9&&Math.abs(march.y-y-shift.y)<1e-9)
  assert(Math.abs(face-heading)<1e-9)
 }
 if(x===1&&y===1){
  run(w,340)
  assert(g.every(u=>u.job==='idle'&&Math.hypot(u.x-u.dest.x,u.y-u.dest.y)<2),'troops failed to settle near their corner slots')
  const gap=Math.min(...g.flatMap((u,i)=>g.slice(i+1).map(a=>Math.hypot(a.x-u.x,a.y-u.y))))
  assert(gap>.34,'troops overlapped at the map corner')
 }
}
console.log('Pass: corner moves and queued previews preserve facing, spacing and the shared route goal')

// A wide 2,000-unit formation can exceed the playable square. Fit it
// uniformly so rows and columns still have distinct destination slots.
{
 const w=arena()
 const g=Array.from({length:2000},(_,i)=>w.add(0,'tank',60+i%40*2,40+Math.floor(i/40)*2))
 const raw=slots(g,{x:144,y:198},'staggered',w.spacing(g),u=>u,Math.PI/2)
 const plan=w.positions(g,{what:'staggered'},144,198,Math.PI/2)
 assert.equal(new Set(plan.map(key)).size,g.length)
 assert(plan.every(s=>s.x>=1&&s.x<=207&&s.y>=1&&s.y<=207))
 const width=list=>Math.max(...list.map(p=>p.x))-Math.min(...list.map(p=>p.x))
 const depth=list=>Math.max(...list.map(p=>p.y))-Math.min(...list.map(p=>p.y))
 assert(width(raw)>206&&Math.abs(width(plan)-206)<1e-9)
 assert(Math.abs(width(plan)/width(raw)-depth(plan)/depth(raw))<1e-9)
}
console.log('Pass: 2,000-unit formations fit the map without repeated slots')

// A group marches at its slowest member's pace. Without it the humvees
// arrived long before the artillery; now the group arrives together.
{
 const w=arena(),kinds=['humvee','rifle','arty','tank','rifle','humvee','arty','rifle']
 const g=kinds.map((k,i)=>w.add(0,k,60+(i%4)*2,90+(i/4|0)*2.6))
 w.recount()
 w.command(0,{kind:'go',what:'unit',ids:g.map(u=>u.id),x:10000,y:9000})
 const arrive=new Map()
 let worst=0
 for(let t=0;t<700&&arrive.size<g.length;t++){
  w.step()
  for(const u of g)if(u.job==='idle'&&!arrive.has(u.id))arrive.set(u.id,t)
  if(g.every(u=>u.job!=='idle')){
   const left=g.map(u=>Math.hypot(u.dest.x-u.x,u.dest.y-u.y))
   worst=Math.max(worst,Math.max(...left)-Math.min(...left))
  }
 }
 assert.equal(arrive.size,g.length)
 const times=[...arrive.values()]
 assert(Math.max(...times)-Math.min(...times)<40,'arrivals spread over '+(Math.max(...times)-Math.min(...times))+' ticks')
 assert(worst<5,'group stretched to '+worst.toFixed(2)+' tiles')
 assert(types.humvee.speed>2*types.arty.speed)
}
console.log('Pass: a mixed-speed group marches together and arrives together')
