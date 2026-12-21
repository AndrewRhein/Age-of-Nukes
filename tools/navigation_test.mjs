import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {regions} from '../engine/regions.mjs'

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
for(const mode of ['water','wall','assault']){
 const w=arena()
 for(let y=0;y<N;y++){
  if(mode==='water')w.land[cell(100,y)]=0
  else w.add(1,'wall',100.5,y+.5)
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
 for(let y=0;y<N;y++)wall.push(w.add(1,'wall',100.5,y+.5))
 const left=troops(w,24,60.5,6),right=troops(w,12,110.5,4)
 send(w,[...left,...right])
 run(w,10)
 assert.ok(left.every(u=>u.approach?.x<100))
 assert.ok(right.every(u=>!u.approach))
 for(let y=92;y<=99;y++)wall[y].hp=0
 run(w,430)
 assert.ok([...left,...right].every(u=>u.x>120&&u.job==='idle'))
}

// Gate and bridge completion change connectivity. Ships lose the same
// crossing when the bridge connects land. Demolition reverses both.
for(const kind of ['gate','bridge']){
 const w=arena(),j=cell(100,90)
 for(let y=0;y<N;y++){
  if(kind==='bridge')w.land[cell(100,y)]=0
  else if(y!==90)w.add(0,'wall',100.5,y+.5)
 }
 const site=w.add(0,kind,100.5,90.5,true),worker=w.add(0,'worker',99.5,90.5)
 const enemy=w.add(1,'worker',110.5,90.5),boat=w.add(0,'boat',100.5,99.5)
 const joins=(u,sea=false)=>{
  const {labels}=regions(w,u,N,sea)
  return sea?labels[j-N]===labels[j+N]:labels[j-1]===labels[j+1]
 }
 assert.ok(!joins(worker)&&!joins(enemy))
 if(kind==='bridge')assert.ok(joins(boat,true))
 site.build=1
 w.order(worker,site.x,site.y,site);w.recount();w.step()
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
