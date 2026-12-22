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
export function nearestSource(w,u,exclude){
 return closest(w,u,w.objs,sourceFor,exclude)
}
export function nearestDrop(w,u,exclude){
 return closest(w,u,w.owned,dropFor,exclude)
}
export function deliver(w,u,exclude){
 const drop=nearestDrop(w,u,exclude)
 w.idle(u)
 if(!drop){u.waitDrop=w.tick+20+u.id%10;return false}
 u.job='return';u.target=drop.id
 return true
}
