import {oilRate} from './gathering.mjs'
import {cell,N} from './sim.mjs'
import {price,canBuild,types} from './roster.mjs'
import {access} from './economy.mjs'

const steps=()=>[1,N,-1,-N]
export const point=j=>({x:j%N+.5,y:Math.floor(j/N)+.5})
const at=(w,j)=>w.ids[w.fields[j]||w.block[j]]
const network=o=>o&&['pipe','oil','refinery'].includes(o.k)
export function reserve(w,x,y){
 const j=cell(x,y)
 for(const a of w.reserves.values())if(Math.hypot(x+.5-a.x,y+.5-a.y)<13)return false
 const pad={...point(j),size:3,stock:4800}
 if(!w.site('home',pad))return false
 w.reserves.set(j,pad)
 w.footprint(pad,t=>w.oilLand[t]=j)
 return true
}
// Routing is identical for previews, AI and authoritative commands. Start and
// end buildings act as sockets on every edge. Never tunnel under a third site.
export function plan(w,i,start,end){
 const valid=j=>Number.isInteger(j)&&j>0&&j<N*N&&w.land[j]
 if(!valid(start)||!valid(end))return []
 const a=at(w,start),b=at(w,end)
 for(const o of [a,b])if(o&&(!network(o)||o.i!==i))return []
 if(a&&a===b)return []
 const open=j=>valid(j)&&!w.oilLand[j]&&(!at(w,j)||at(w,j).k==='pipe'&&at(w,j).i===i)
 if(!a&&!open(start)||!b&&!open(end))return []
 const parent=new Map(),q=[],seed=j=>{q.push(j);parent.set(j,0)}
 if(a)w.footprint(a,seed)
 else seed(start)
 const dirs=steps()
 for(let h=0,depth=0,edge=q.length;h<q.length&&depth<=61;h++){
  const j=q[h]
  if(j===end||b&&at(w,j)===b){
   const route=[]
   for(let t=j;t;t=parent.get(t))if(!at(w,t))route.push(t)
   return route.length<=60?route.reverse():[]
  }
  for(const d of dirs){
   const k=j+d
   if(parent.has(k)||!(b&&at(w,k)===b)&&!open(k))continue
   parent.set(k,j);q.push(k)
  }
  if(h+1===edge){depth++;edge=q.length}
 }
 return []
}
export function quote(w,i,start,end){
 const route=plan(w,i,start||end,end),cost=price(w.players[i],'pipe').map(v=>v*route.length)
 return {route,cost,valid:!!route.length&&cost.every((v,r)=>w.players[i].stock[r]>=v)}
}
export function connect(w,p,units,start,end,queue){
 const {route,cost,valid}=quote(w,p.id,start,end)
 if(!valid)return w.note(p.id,route.length?'Insufficient supplies for this pipeline':'Choose a clear land route of up to 60 new sections')
 const workers=units.filter(u=>canBuild(u,types.pipe))
 if(!workers.length)return
 cost.forEach((v,r)=>p.stock[r]-=v)
 const line=route.map(j=>{const {x,y}=point(j);return w.add(p.id,'pipe',x,y,true)})
 for(const u of workers){
  w.clearRoute(u)
  if(queue&&u.job==='build'){(u.follow??=[]).push(...line.map(o=>o.id));continue}
  w.order(u,line[0].x,line[0].y,line[0])
  u.follow=line.slice(1).map(o=>o.id)
 }
}
// One flood from all refineries. A pump must touch at least one completed
// pipe. Loops, parallel lines and multiple refineries never multiply output.
export function refresh(w){
 if(!w.oilDirty)return
 w.oilDirty=false
 const q=[],dirs=steps()
 for(const o of w.owned)if(network(o)){
  o.linked=false;o.mask=0
  if(o.k==='pipe'){
   const j=cell(o.x,o.y)
   dirs.forEach((d,n)=>{const v=at(w,j+d);if(network(v)&&v.i===o.i)o.mask|=1<<n})
  }
 }
 const visit=(j,i,pipe)=>{
  const o=at(w,j)
  if(!o||o.i!==i||o.build||o.linked||o.hp<=0)return
  if(o.k==='pipe'){o.linked=true;q.push(j)}
  if(pipe&&o.k==='oil')o.linked=true
 }
 for(const r of w.owned)if(r.k==='refinery'&&!r.build&&r.hp>0)
  w.footprint(r,j=>{for(const d of dirs)visit(j+d,r.i,false)})
 for(let h=0;h<q.length;h++)for(const d of dirs)visit(q[h]+d,at(w,q[h]).i,true)
 for(const p of w.players)p.flow=0
 for(const o of w.owned)if(o.k==='oil'&&o.linked){
  w.players[o.i].flow+=Math.min(oilRate(w.players[o.i]),w.reserves.get(cell(o.x,o.y))?.stock||0)
 }
}
export function pump(w){
 refresh(w)
 for(const o of w.owned)if(o.k==='oil'&&o.linked&&o.hp>0){
  const pad=w.reserves.get(cell(o.x,o.y))
  if(!pad?.stock)continue
  const rate=oilRate(w.players[o.i]),before=pad.stock,n=Math.min(rate,before)
  pad.stock-=n;w.players[o.i].stock[3]+=n
  if(pad.stock<rate)w.oilDirty=true
  if(before>480&&pad.stock<=480||!pad.stock)w.note(o.i,pad.stock?'Oil field below 10%':'Oil field depleted')
 }
}
export function supplyBase(w,p){
 const pad=p.pad,{x,y}=pad
 if(!w.site('oil',pad))throw Error('Blocked opening oil field')
 w.add(p.id,'oil',x,y)
 for(let r=0;r<=12;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue
  const s=w.snap('refinery',x+6+dx,y+dy)
  if(!w.site('refinery',s))continue
  w.add(p.id,'refinery',s.x,s.y)
  const line=plan(w,p.id,cell(x,y),cell(s.x,s.y))
  if(!line.length)throw Error('Opening pipeline blocked')
  for(const j of line){const v=point(j);w.add(p.id,'pipe',v.x,v.y)}
  return
 }
 throw Error('Missing opening refinery')
}
export function maintain(w,p,mine,builder){
 const refineries=mine.filter(o=>o.k==='refinery'&&!o.build&&o.hp>0)
 const active=mine.filter(o=>o.k==='oil'&&!o.build&&o.hp>0&&w.reserves.get(cell(o.x,o.y))?.stock)
 if(active.some(o=>o.linked))return false
 const d=a=>Math.hypot(a.x-p.hq.x,a.y-p.hq.y)
 if(!active.length){
  const pads=[...w.reserves.values()].filter(a=>a.stock&&d(a)<=55&&w.site('oil',a)&&access(w,builder,a))
  const pad=pads.sort((a,b)=>d(a)-d(b))[0]
  if(!pad||!price(p,'oil').every((v,r)=>p.stock[r]>=v))return false
  w.command(p.id,{kind:'build',ids:[builder.id],what:'oil',x:pad.x*100,y:pad.y*100})
  return builder.job==='build'
 }
 // Choose the shortest affordable route among surviving pumps/refineries.
 // The first refinery may be too far away after the original field dries.
 let best=null,hasRoute=false
 for(const o of active){
  if(!access(w,builder,o))continue
  for(const r of refineries){
   if(!access(w,builder,r))continue
   const start=cell(o.x,o.y),end=cell(r.x,r.y)
   if(Math.hypot(o.x-r.x,o.y-r.y)>64)continue
   const q=quote(w,p.id,start,end)
   if(q.route.length)hasRoute=true
   if(q.valid&&(!best||q.route.length<best.length))best={start,end,length:q.route.length}
  }
 }
 if(best){
  connect(w,p,[builder],best.start,best.end,false)
  return builder.job==='build'
 }
 // A valid but unaffordable repair can wait for resources. If there is
 // no route at all, try a fresh local refinery next to the new pump.
 if(hasRoute||!price(p,'refinery').every((v,r)=>p.stock[r]>=v))return false
 for(const o of active){
  if(!access(w,builder,o))continue
  for(let radius=5;radius<=9;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue
   const s=w.snap('refinery',o.x+dx,o.y+dy)
   if(!w.site('refinery',s)||!access(w,builder,s))continue
   // Require a path to the proposed receiving footprint. Routing to its
   // empty center also guarantees an available end before construction.
   if(!plan(w,p.id,cell(o.x,o.y),cell(s.x,s.y)).length)continue
   w.command(p.id,{kind:'build',ids:[builder.id],what:'refinery',x:s.x*100,y:s.y*100})
   return builder.job==='build'
  }
 }
 return false
}
