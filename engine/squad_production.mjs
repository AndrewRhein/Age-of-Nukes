import {types} from './roster.mjs'
import {exits} from './traffic.mjs'
import {squadWidth} from './formations.mjs'

// A paid order needs one assembly area. Use the ordinary local exit flood
// so a free rectangle behind a wall or across water is never enough.
function assembly(w,site,k,count,n){
 const depth=8,extent=Math.max(site.span||site.size,site.size)/2+depth+2
 const near=w.owned.filter(u=>!u.b&&!u.inside&&u.hp>0&&!types[u.k].air&&!types[u.k].buoy&&
  Math.abs(u.x-site.x)<=extent&&Math.abs(u.y-site.y)<=extent)
 // Mark occupied cell centers once, including units produced this tick.
 // The usual infantry clearance is .85 tiles, or 1.4 near armor.
 const occupied=new Set()
 for(const u of near){
  const r=types[u.k].armor?1.4:.85
  for(let y=Math.ceil(u.y-r-.5);y<=u.y+r-.5;y++)for(let x=Math.ceil(u.x-r-.5);x<=u.x+r-.5;x++){
   if((x+.5-u.x)**2+(y+.5-u.y)**2<r*r)occupied.add(x+y*n)
  }
 }
 const free=new Set()
 for(const j of exits(w,site,k,n,depth,near).cells){
  // Friendly gates can be crossed, but no soldier may spawn in the gate.
  if(!w.block[j]&&w.land[j]&&!occupied.has(j))free.add(j)
 }
 if(free.size<count)return null
 // Prefer five across and three deep for rifles, and two ranks for
 // specialists. Start at the nearest rank; a rally breaks ties.
 const width=squadWidth(k,count),half=Math.floor(width/2)
 const starts=[...free]
 if(site.rally){
  const distance=j=>(j%n+.5-site.rally.x)**2+(Math.floor(j/n)+.5-site.rally.y)**2
  starts.sort((a,b)=>distance(a)-distance(b))
 }
 let best=null,score=Infinity
 for(const j of starts){
  const x=j%n+.5-site.x,y=Math.floor(j/n)+.5-site.y
  const dx=Math.abs(x)>Math.abs(y)?Math.sign(x):0,dy=dx?0:Math.sign(y)
  const cost=x*x+y*y
  if(cost>=score)continue
  const cells=[]
  for(let i=0;i<count;i++){
   const tile=j+Math.floor(i/width)*(dx+n*dy)+(i%width-half)*(dy-n*dx)
   if(!free.has(tile))break
   cells.push(tile)
  }
  if(cells.length===count){best=cells;score=cost}
 }
 if(best)return best
 // Irregular ground can still fit one connected group. Limit the search
 // to a compact patch so a long corridor cannot string out the recruits.
 for(const j of starts){
  const cells=[j],seen=new Set(cells)
  for(let i=0;i<cells.length&&cells.length<count;i++){
   for(const step of [1,-1,n,-n]){
    const tile=cells[i]+step
    if(!free.has(tile)||seen.has(tile)||Math.abs(tile%n-j%n)>2||
       Math.abs(Math.floor(tile/n)-Math.floor(j/n))>2)continue
    cells.push(tile);seen.add(tile)
    if(cells.length===count)break
   }
  }
  if(cells.length===count)return cells
 }
 return null
}

// Opening groups and paid orders share occupancy and facing rules.
// Older saves may already have part of an order in the field. Keep
// their ID and only produce the members that have never spawned.
export function placeSquad(w,site,k,size,order={}){
 const n=w.n
 const cells=assembly(w,site,k,size-(order.made||0),n)
 if(!cells)return null
 const sq=order.sq??w.newSquad(),ids=[]
 if(order.made)for(const u of w.owned)if(u.i===site.i&&u.sq===sq&&u.hp>0){
  u.squadCapacity=size;ids.push(u.id)
 }
 const x=cells.reduce((sum,j)=>sum+j%n+.5,0)/cells.length
 const y=cells.reduce((sum,j)=>sum+Math.floor(j/n)+.5,0)/cells.length
 const heading=Math.atan2(y-site.y,x-site.x)
 for(const j of cells){
  const u=w.add(site.i,k,j%n+.5,Math.floor(j/n)+.5)
  u.home=site.id;u.sq=sq;u.squadCapacity=size;u.angle=heading
  ids.push(u.id)
 }
 return ids
}

// Trained squads carry their original size. Starting guards and authored
// partial groups record their smaller strength on the first recount. Sum
// by kind before rounding, preserving opening costs and individual units.
export function squadPopulation(soldiers,remember=false){
 if(!soldiers.length)return 0
 const totals=new Map(),seen=new Set()
 let initial
 for(const u of soldiers){
  let size=1
  if(u.sq){
   if(!u.squadCapacity&&remember){
    initial??=new Map()
    let group=initial.get(u.sq)
    if(!group)initial.set(u.sq,group=[])
    group.push(u)
   }
   if(u.squadCapacity){
    if(seen.has(u.sq))continue
    seen.add(u.sq)
    size=u.squadCapacity
   }
  }
  totals.set(u.k,(totals.get(u.k)||0)+size)
 }
 if(initial)for(const group of initial.values())for(const u of group)u.squadCapacity=group.length
 let pop=0
 for(const [k,count] of totals)pop+=Math.ceil(count*types[k].pop/types[k].squad)
 return pop
}
