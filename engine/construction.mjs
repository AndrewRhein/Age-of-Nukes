// Reservations occupy the placement grid only. Turn a reservation into
// an obstacle atomically, after all ground units have cleared the site.
import {N,cell} from './sim.mjs'
import {types,canBuild} from './roster.mjs'
import {access,fieldOwner,patch,sourceFor} from './economy.mjs'

const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const covers=(o,v)=>Math.abs(o.x-v.x)<(o.span||o.size)/2&&Math.abs(o.y-v.y)<o.size/2

export function begin(w,u,o){
 const solid=o.k!=='field'&&!types[o.k].surface
 if(solid){
  // Builders can receive the order from inside the proposed building.
  // Walk them to a reachable perimeter cell before closing the footprint.
  if(covers(o,u)){
   const dx=(o.span||o.size)/2+.5,dy=o.size/2+.5
   const ring=[]
   for(let y=o.y-dy;y<=o.y+dy;y++)for(let x=o.x-dx;x<=o.x+dx;x++){
    if(Math.abs(o.x-x)<dx&&Math.abs(o.y-y)<dy)continue
    if(w.walkable(u,cell(x,y)))ring.push({x,y,id:-cell(x,y)})
   }
   for(const pt of ring.sort((a,b)=>distance(a,u)-distance(b,u))){
    if(w.moveTo(u,pt,.36))return false
   }
  }
  const blocker=w.owned.find(v=>!v.b&&!v.inside&&v.hp>0&&!types[v.k].air&&covers(o,v))
  if(blocker){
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
export function afterBuild(w,u,done){
 if(u.k!=='worker'||u.route.length||w.players[u.i].bot)return false
 const anchor=u.project||done
 const r={mine:2,lumber:1,farm:0,field:0}[done.k]
 if(r!==undefined){
  const options=done.k==='field'?[done]:patch(w,{x:done.x,y:done.y,r},9)
  if(done.k==='farm')for(const f of w.owned)if(f.k==='field'&&distance(f,done)<=81)options.push(f)
  const free=options.filter(v=>sourceFor(u,v,r)&&(v.k!=='field'||!fieldOwner(w,v)||fieldOwner(w,v)===u))
  free.sort((a,b)=>Number(b.k==='field')-Number(a.k==='field')||distance(a,done)-distance(b,done))
  const source=free.find(v=>access(w,u,v))
  if(source){
   w.order(u,source.x,source.y,source)
   return true
  }
 }
 // Leave other crews' queued instructions alone, including pipe routes.
 const sites=w.owned.filter(o=>o.i===u.i&&o.b&&o.build&&o.hp>0&&o.k!=='pipe'&&
  distance(o,anchor)<=64&&canBuild(u,types[o.k]))
 if(!sites.length)return false
 const reserved=new Set()
 for(const v of w.army)if(v.i===u.i&&v.hp>0){
  for(const order of v.route)for(const id of order.sites||[])reserved.add(id)
  for(const id of v.follow||[])reserved.add(id)
 }
 const next=sites.filter(o=>!reserved.has(o.id)&&access(w,u,o)).sort((a,b)=>distance(a,u)-distance(b,u))[0]
 if(!next)return false
 w.order(u,next.x,next.y,next)
 u.project=anchor
 return true
}
