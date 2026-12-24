// Reservations occupy the placement grid only. Turn a reservation into
// an obstacle atomically, after all ground units have cleared the site.
import {N,cell} from './sim.mjs'
import {types,canBuild} from './roster.mjs'
import {access,fieldOwner,patch,sourceFor} from './economy.mjs'

const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const covers=(o,v)=>Math.abs(o.x-v.x)<(o.span||o.size)/2&&Math.abs(o.y-v.y)<o.size/2

// Distance to the four strips directly alongside the footprint. A tile
// center is half a tile from its face. Diagonal cells never touch a face.
export function buildDistance(o,x,y){
 const dx=Math.abs(x-o.x)-(o.span||o.size)/2,dy=Math.abs(y-o.y)-o.size/2
 return Math.min(Math.max(0,-dx,dx-.5,dy),Math.max(0,-dy,dy-.5,dx))
}

export function begin(w,u,o){
 const solid=o.k!=='field'&&!types[o.k].surface
 if(solid){
  // Builders can receive the order from inside the proposed building.
  // Walk them to a reachable perimeter cell before closing the footprint.
  // Two crew members can be standing on each other's unfinished
  // panels. Clear the one underfoot before waiting for the next one.
  const under=w.ids[w.block[cell(u.x,u.y)]]
  const ownLine=under?.plan&&under.i===u.i&&u.follow?.includes(under.id)&&
   (under.k==='wall'||under.k==='reinforced')
  if(covers(o,u)||ownLine){
   const site=ownLine?under:o
   const dx=(site.span||site.size)/2+.5,dy=site.size/2+.5
   const ring=[]
   for(let y=site.y-dy;y<=site.y+dy;y++)for(let x=site.x-dx;x<=site.x+dx;x++){
    if(Math.abs(site.x-x)<dx&&Math.abs(site.y-y)<dy)continue
    const j=cell(x,y)
    if(w.walkable(u,j))ring.push({x,y,id:-j,score:distance({x,y},u)+(w.block[j]?1000:0)})
   }
   for(const pt of ring.sort((a,b)=>a.score-b.score)){
    if(w.moveTo(u,pt,.36))return false
   }
  }
  if(buildDistance(o,u.x,u.y)>0)return false
  const blocker=w.owned.find(v=>!v.b&&!v.inside&&v.hp>0&&!types[v.k].air&&covers(o,v))
  if(blocker){
   if(blocker.i===u.i&&blocker.job==='build'&&blocker.target===o.id&&blocker!==u){
    // Back away to let the builder inside exit. Only members of the
    // same active crew yield, using normal movement and collision rules.
    const dx=u.x-o.x,dy=u.y-o.y
    const x=Math.floor(u.x)+.5+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0)
    const y=Math.floor(u.y)+.5+(Math.abs(dx)<=Math.abs(dy)?Math.sign(dy):0)
    const j=cell(x,y)
    if(w.walkable(u,j)&&!w.block[j])w.moveTo(u,{x,y,id:-j},.36)
    if(w.gap(u,o)>1.09){u.retryAt=w.tick+7;u.retryLayout=w.layout}
    return false
   }
   if(!(o.warning>w.tick)){
    w.note(o.i,'Clear the '+types[o.k].name+' site to start construction.')
    o.warning=w.tick+50
   }
   u.retryAt=w.tick+5;u.retryLayout=w.layout;u.path=null
   return false
  }
  if(o.k==='gate'&&o.span)w.footprint(o,j=>{
   const panel=w.ids[w.block[j]]
   if(panel&&panel!==o){panel.replaced=true;panel.hp=0}
   if(w.fields[j]===o.id)w.fields[j]=0
   w.block[j]=o.id
  })
  w.layoutChanged()
 }
 o.plan=false
 return true
}

// Only a completed construction order can start another job. Bound the
// chain to the original site so it cannot walk across the map indefinitely.
// A drop-off sends its builder to the resource it accepts. Any other
// building sends them to a nearby unfinished friendly site, or nowhere:
// the caller leaves them idle instead of resuming an unrelated job.
export const HARVEST_RADIUS=9,HELP_RADIUS=10
export function accepts(k){
 if(k==='field')return [0]
 if(k==='hq')return [0,1,2]
 return types[k]?.drop||[]
}
function harvest(w,u,done){
 const list=accepts(done.k)
 if(!list.length)return null
 const options=done.k==='field'?[done]:list.flatMap(r=>patch(w,{x:done.x,y:done.y,r},HARVEST_RADIUS))
 if(done.k!=='field'&&list.includes(0))
  for(const f of w.owned)if(f.k==='field'&&f.i===u.i&&distance(f,done)<=HARVEST_RADIUS**2)options.push(f)
 const free=options.filter(v=>sourceFor(u,v,v.r)&&(v.k!=='field'||!fieldOwner(w,v)||fieldOwner(w,v)===u))
 // Barns fill their own plots first. Mixed drop-offs take the nearest work.
 const farm=done.k==='farm'||done.k==='field'
 free.sort((a,b)=>farm&&Number(b.k==='field')-Number(a.k==='field')||distance(a,done)-distance(b,done))
 return free.find(v=>access(w,u,v))||null
}
export function afterBuild(w,u,done){
 if(u.k!=='worker'||u.route.length||w.players[u.i].bot)return false
 const anchor=u.project||done
 const source=harvest(w,u,done)
 if(source){
  w.order(u,source.x,source.y,source)
  return true
 }
 // Leave other crews' queued instructions alone, including pipe routes.
 const sites=w.owned.filter(o=>o.i===u.i&&o.b&&o.build&&o.hp>0&&o.k!=='pipe'&&
  distance(o,anchor)<=HELP_RADIUS**2&&canBuild(u,types[o.k]))
 if(!sites.length)return false
 const reserved=new Set()
 for(const v of w.army)if(v.i===u.i&&v.hp>0){
  for(const order of v.route)for(const id of order.sites||[])reserved.add(id)
  for(const id of v.follow||[])reserved.add(id)
 }
 const next=sites.filter(o=>!reserved.has(o.id)&&access(w,u,o,buildDistance)).sort((a,b)=>distance(a,u)-distance(b,u))[0]
 if(!next)return false
 w.order(u,next.x,next.y,next)
 u.project=anchor
 return true
}
