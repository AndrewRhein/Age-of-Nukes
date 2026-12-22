// The same connectivity rules as movement, including hostile gates and
// units holding chokepoints. A worker needs one reachable working cell,
// not a path into the center of an occupied building or resource node.
import {regions} from './regions.mjs'
import {types} from './roster.mjs'
import {N,cell} from './sim.mjs'

export function access(w,u,o){
 const {labels}=regions(w,u,N,false)
 const id=labels[cell(u.x,u.y)]
 if(!id)return false
 const half=o.size/2,wide=(o.span||o.size)/2
 for(let y=Math.max(0,Math.floor(o.y-half-.8));y<Math.min(N,Math.ceil(o.y+half+.8));y++){
  for(let x=Math.max(0,Math.floor(o.x-wide-.8));x<Math.min(N,Math.ceil(o.x+wide+.8));x++){
   if(labels[x+y*N]!==id)continue
   const dx=Math.max(0,Math.abs(x+.5-o.x)-wide),dy=Math.max(0,Math.abs(y+.5-o.y)-half)
   if(dx*dx+dy*dy<=.8**2)return true
  }
 }
 return false
}
export const sourceFor=(u,o,r=u.resource)=>o?.hp>0&&o.r===r&&o.stock>0&&!o.build&&(o.i<0||o.i===u.i)
export const dropFor=(u,o,r=u.carry)=>o?.hp>0&&o.i===u.i&&!o.build&&(o.k==='hq'||types[o.k].drop?.includes(r))

function closest(w,u,list,test,exclude){
 let best=null,score=Infinity
 for(const o of list){
  if(o===exclude||!test(u,o))continue
  const rank=(o.x-u.x)**2+(o.y-u.y)**2
  if(rank>=score||!access(w,u,o))continue
  best=o;score=rank
 }
 return best
}
export function nearestDrop(w,u,exclude){
 return closest(w,u,w.owned,dropFor,exclude)
}
export function deliver(w,u,exclude){
 const drop=nearestDrop(w,u,exclude)
 w.idle(u)
 if(!drop){u.job='blocked';u.waitDrop=w.tick+20+u.id%10;u.retryLayout=w.layout;return false}
 u.job='return';u.target=drop.id
 return true
}

// A job stays anchored to the original click. Clearing a forest cannot
// gradually pull a crew across the map. Fields have their own explicit job.
export function assignment(o){
 return {x:o.x,y:o.y,r:o.r,field:o.k==='field'?o.id:0}
}
export function patch(w,task,radius=12){
 if(task.field)return [w.ids[task.field]].filter(Boolean)
 const result=[]
 for(let y=Math.max(0,Math.floor(task.y-radius));y<=Math.min(N-1,Math.floor(task.y+radius));y++)
  for(let x=Math.max(0,Math.floor(task.x-radius));x<=Math.min(N-1,Math.floor(task.x+radius));x++){
   const o=w.ids[w.block[x+y*N]]
   if(o?.i===-1&&o.r===task.r&&o.hp>0&&o.stock>0&&(o.x-task.x)**2+(o.y-task.y)**2<=radius**2)result.push(o)
  }
 return result
}

// Group clicks spread between nearby accessible nodes. A single worker
// always starts on the exact target. A shift order keeps the queued target.
export function distribute(w,units,o){
 if(o?.i!==-1||o.r===undefined)return
 const crew=units.filter(u=>u.k==='worker')
 if(crew.length<2)return
 const task=assignment(o),nodes=patch(w,task,5)
 const selected=new Set(crew),claims=new Map(),plan=new Map()
 for(const u of w.army)if(u.i===crew[0].i&&u.k==='worker'&&u.task&&!selected.has(u))claims.set(u.source,(claims.get(u.source)||0)+1)
 for(const u of crew){
  let best=o,score=Infinity
  for(const v of nodes){
   const rank=(v.x-o.x)**2+(v.y-o.y)**2+9*(claims.get(v.id)||0)
   if(rank<score&&access(w,u,v)){score=rank;best=v}
  }
  claims.set(best.id,(claims.get(best.id)||0)+1);plan.set(u.id,best)
 }
 return plan
}

export function resumeGather(w,u,exclude){
 w.idle(u)
 if(u.route.length){
  const next=u.route[0]
  if(!next.sites&&!next.repair)u.task=null
  return
 }
 if(u.cargo){deliver(w,u);return}
 if(!u.task)return
 let o=w.ids[u.source]
 if(o===exclude||!sourceFor(u,o)||!access(w,u,o)){
  const list=patch(w,u.task)
  o=closest(w,u,list,sourceFor,exclude)
  if(!o){
   if(list.some(v=>sourceFor(u,v))){
    u.job='blocked';u.retryAt=w.tick+20+u.id%10;u.retryLayout=w.layout
   }else u.task=null
   return
  }
 }
 u.job='gather';u.source=o.id;u.target=o.id;u.dest={x:o.x,y:o.y}
}

// A route only begins on the player's order. Visit both real buildings
// before earning anything, even if the vehicle was moved away from home.
export function startTrade(w,u,end){
 const site=u.k==='trade'?'market':'dock'
 if(end.k!==site||end.i!==u.i||end.build)return false
 let start=w.ids[u.home]
 const valid=a=>a.i===u.i&&a.k===site&&!a.build&&a.hp>0&&a!==end
 if(!start||!valid(start))start=w.near(u,valid)
 if(!start)return false
 u.trade=[start.id,end.id];u.job='trade';u.target=start.id;u.lastVisit=null
 return true
}
export function tradeStep(w,u){
 const [a,b]=u.trade.map(id=>w.ids[id])
 if(!a||!b||a.hp<=0||b.hp<=0){w.idle(u);return}
 const dest=w.ids[u.target]
 if(w.gap(u,dest)<=1.09){
  if(u.lastVisit){
   const haul=Math.hypot(u.x-u.lastVisit.x,u.y-u.lastVisit.y)
   if(haul<1){w.idle(u);return}
   w.players[u.i].stock[u.k==='cargo'?4:2]+=Math.ceil(Math.min(haul,Math.hypot(a.x-b.x,a.y-b.y))*.8)
  }
  u.lastVisit={x:u.x,y:u.y};u.retryAt=0;u.target=dest===a?b.id:a.id;u.path=null
  return
 }
 if(u.retryAt>w.tick&&u.retryLayout===w.layout)return
 if(!w.moveTo(u,dest,.8)){u.retryAt=w.tick+20+u.id%10;u.retryLayout=w.layout;u.path=null}
}
