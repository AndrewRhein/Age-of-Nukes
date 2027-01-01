// Cliffs on every natural land map: where they are, that they are fair, and
// that they block only the ground.
import assert from 'node:assert/strict'
import {World,maps,cell,types} from '../engine/sim.mjs'
import {sizes} from '../engine/maps.mjs'
import {cliffMap} from '../engine/cliffs.mjs'
import {regions} from '../engine/regions.mjs'
import {encode as save,decode as load} from '../engine/save.mjs'
const seats=n=>Array.from({length:n},(_,i)=>({name:'Seat '+i,civ:i%4,color:i,team:0,bot:false}))
const world=(map,size,count,seed=90+map*7+size)=>new World({players:seats(count),map,size,seed},true)
const on=maps.map((_,m)=>m).filter(cliffMap)
assert.deepEqual(on,[0,1,2,3,4,5,8,9,10,12,14])
for(const map of [6,7,11,15,16,17])assert(!world(map,0,2).cliffs.length,maps[map]+' has no cliffs')
for(const map of on){
 const counts=[]
 for(const [size,count] of [[0,2],[0,4],[0,8],[2,2],[2,4],[2,8],[5,+process.env.AON_CLIFFS_SEATS||8]]){
  const w=world(map,size,count),n=w.n,tag=maps[map]+' / '+sizes[size]+' / '+count,rock=new Set()
  assert(w.cliffs.length>=2,tag+' has cliffs')
  for(const run of w.cliffs){
   assert(run.length>=8,tag+' short wall')
   run.forEach(([x,y],k)=>{
    const j=cell(x,y)
    assert(w.land[j]&&w.block[j]===-1&&!w.oilLand[j]&&!w.fields[j],tag+' wall ground')
    assert(w.bases.every(([a,b])=>Math.hypot(x-a,y-b)>=28),tag+' wall in a start')
    if(k)assert.equal(Math.abs(x-run[k-1][0])+Math.abs(y-run[k-1][1]),1,tag+' broken wall')
    rock.add(j)
   })
  }
  // Every tile has its partner across the centre: exactly on the quarter
  // layouts, within a tile after rounding on a ring. Odd copies never occur.
  for(const j of rock){
   const x=j%n,y=j/n|0,a=n-1-x,b=n-1-y
   let pair=false
   for(let v=-1;v<=1&&!pair;v++)for(let u=-1;u<=1&&!pair;u++)if(count===8||!u&&!v)pair=rock.has((b+v)*n+a+u)
   assert(pair,tag+' lopsided wall at '+x+','+y)
  }
  // Passes: two walls never come closer than five open tiles.
  w.cliffs.forEach((run,i)=>{
   const own=new Set(run.map(([x,y])=>cell(x,y)))
   for(const [x,y] of run)for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){const j=cell(x+u,y+v);assert(!rock.has(j)||own.has(j),tag+' narrow pass '+i)}
  })
  // With the walls gone, no further ground or supply would be reachable.
  const worker=w.owned.find(o=>o.i===0&&o.k==='worker')
  const label=()=>{const {labels}=regions(w,worker,n,false);return labels.slice()}
  const shut=label(),h=w.players[0].hq,home=cell(h.x+3,h.y+3)
  for(const p of w.players)assert.equal(shut[cell(p.hq.x+3,p.hq.y+3)],shut[home],tag+' start cut off')
  for(const j of rock)w.block[j]=0
  w.layoutChanged()
  const clear=label()
  for(let j=0;j<clear.length;j++)if(clear[j]===clear[home]&&!rock.has(j))assert.equal(shut[j],shut[home],tag+' ground cut off')
  counts.push(w.cliffs.length)
 }
 const a=world(map,2,4),b=world(map,2,4),c=world(map,2,4,5551)
 assert.deepEqual(a.cliffs,b.cliffs);assert.notDeepEqual(a.cliffs,c.cliffs)
 assert.deepEqual(load(save(a)).cliffs,a.cliffs)
 console.log(maps[map].padEnd(15)+' walls, Small then Large x 2,4,8 seats, Colossal x 8: '+counts.join(' '))
}
// Ground units go round, planes go over, guns fire over, nothing builds on it.
for(const map of [3,12,8]){
 const w=world(map,2,2),run=w.cliffs.find(r=>r.length>=10),m=run.length>>1
 const [x,y]=run[m],[px,py]=run[m-1]
 const dx=y-py,dy=px-x
 const open=(k,d)=>{for(;d<9;d++){const j=cell(x+dx*d,y+dy*d),e=cell(x-dx*d,y-dy*d);if(w.walkable({k,i:0},j)&&w.walkable({k,i:0},e))return d}}
 const d=open('tank',2)
 assert(d,'open ground by a wall')
 const tank=w.add(0,'tank',x+dx*d,y+dy*d),plane=w.add(0,'hind',x+dx*d,y+dy*d)
 w.recount()
 const to={x:x-dx*d,y:y-dy*d}
 for(const u of [tank,plane])w.command(0,{kind:'go',ids:[u.id],x:Math.round(to.x*100),y:Math.round(to.y*100)})
 let over=false
 for(let t=0;t<500&&Math.hypot(tank.x-to.x,tank.y-to.y)>1;t++){
  w.step()
  over||=w.block[cell(plane.x,plane.y)]===-1
  assert.notEqual(w.block[cell(tank.x,tank.y)],-1,'tank drove over a cliff')
 }
 assert(Math.hypot(tank.x-to.x,tank.y-to.y)<=1,maps[map]+': tank found no way round')
 assert(over&&Math.hypot(plane.x-to.x,plane.y-to.y)<3,'gunship did not fly straight over')
 for(const k of ['home','wall','bunker'])assert(!w.site(k,{x,y,size:types[k].size},0),k+' built on a cliff')
 const guard=w.add(0,'guard',x+dx*2,y+dy*2),foe=w.add(1,'rifle',x-dx*2,y-dy*2)
 w.recount();w.step()
 assert(w.fx.some(f=>f.from===guard.id&&f.to===foe.id),'no fire across a cliff')
}
console.log('Pass: cliffs are symmetric, leave every start and supply reachable, turn vehicles aside, and let planes and fire across')
