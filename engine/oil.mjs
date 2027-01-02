import {earn as earnProsperity} from './prosperity.mjs'
import {oilRate,seepRate} from './gathering.mjs'
import {cell,N} from './sim.mjs'
import {price,canBuild,types} from './roster.mjs'
import {access} from './economy.mjs'
import {trait} from './doctrine.mjs'
import {REACH,nearest} from './barriers.mjs'
import {planReceipt,assignLineReceipts} from './plan_receipts.mjs'

export const OIL_STOCK=7200
const steps=()=>[1,N,-1,-N]
export const point=j=>({x:j%N+.5,y:Math.floor(j/N)+.5})
const at=(w,j)=>w.ids[w.fields[j]||w.block[j]]
const network=o=>o&&(o.k==='pipe'||o.k==='oil'||o.k==='refinery')
export function reserve(w,x,y,separation=13){
 if(x<3||y<3||x>N-4||y>N-4)return false
 const j=cell(x,y)
 for(const a of w.reserves.values())if(Math.hypot(x+.5-a.x,y+.5-a.y)<separation)return false
 // Each well holds 1.5 times what it did (was 4800), so pumps run 1.5x as long.
 const pad={...point(j),size:3,stock:OIL_STOCK,initialStock:OIL_STOCK}
 if(!w.site('home',pad))return false
 w.reserves.set(j,pad)
 w.footprint(pad,t=>w.oilLand[t]=j)
 return true
}
// Routing is identical for previews, AI and authoritative commands. Start and
// end buildings act as sockets on every edge. Never tunnel under a third site.
export function plan(w,i,start,end,limit=REACH){
 const valid=j=>Number.isInteger(j)&&j>0&&j<N*N&&w.land[j]
 if(!valid(start)||!valid(end))return []
 const a=at(w,start),b=at(w,end)
 for(const o of [a,b])if(o&&(!network(o)||o.i!==i))return []
 if(a&&a===b)return []
 const open=j=>valid(j)&&!w.oilLand[j]&&(!at(w,j)||at(w,j).k==='pipe'&&at(w,j).i===i)
 // A drag that ends on a tree or a rock runs to the free tile beside it.
 if(!a&&start!==end)start=nearest(open,start,N,end)
 if(!b&&start!==end)end=nearest(open,end,N,start)
 if(!a&&!open(start)||!b&&!open(end))return []
 const parent=new Map(),q=[],seed=j=>{q.push(j);parent.set(j,0)}
 if(a)w.footprint(a,seed)
 else seed(start)
 const dirs=steps()
 for(let h=0,depth=0,edge=q.length;h<q.length&&depth<=limit+1;h++){
  const j=q[h]
  if(j===end||b&&at(w,j)===b){
   const route=[]
   for(let t=j;t;t=parent.get(t))if(!at(w,t))route.push(t)
   return route.length<=limit?route.reverse():[]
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
export function quote(w,i,start,end,limit=REACH){
 const route=plan(w,i,start||end,end,limit),cost=price(w.players[i],'pipe').map(v=>v*route.length)
 return {route,cost,valid:!!route.length&&cost.every((v,r)=>w.players[i].stock[r]>=v)}
}
// A repair is one connected gap in the player's own former pipeline.
// Existing pipes, other structures and diagonal neighbors split the order.
// The UI and simulation use this same grouping, including the 60-tile cap.
// The HUD can supply a remembered occupancy grid. Orders and bots always
// use the authoritative map, including when a preview becomes outdated.
export function breaks(w,p,occupancy=w){
 if(!p.cuts.size)return []
 const pending=new Set()
 for(const j of p.cuts)if(w.land[j]&&!w.oilLand[j]&&!at(occupancy,j))pending.add(j)
 const groups=[],dirs=steps()
 for(const j of pending){
  pending.delete(j)
  const group=[j]
  for(let h=0;h<group.length&&group.length<60;h++){
   const v=group[h]
   for(const d of dirs){
    const k=v+d
    if(Math.abs(k%N-v%N)>1||!pending.delete(k))continue
    group.push(k)
    if(group.length===60)break
   }
  }
  groups.push(group)
 }
 return groups
}
export function repair(w,p,units,j,count,queue){
 const group=breaks(w,p).find(line=>line.includes(j))
 // Never spend more than the player saw on the preview, even if an
 // explosion joined two breaks while the command was in flight.
 if(!group||count!==group.length)return w.note(p.id,'Pipeline damage changed. Check the gap again.')
 const cost=price(p,'pipe').map(v=>v*count)
 install(w,p,units,group,cost,queue)
}
export function connect(w,p,units,start,end,queue){
 const {route,cost}=quote(w,p.id,start,end)
 if(!route.length)return w.note(p.id,'Choose a clear land route of up to '+REACH+' new sections')
 install(w,p,units,route,cost,queue)
}
function install(w,p,units,route,cost,queue){
 const workers=units.filter(u=>canBuild(u,types.pipe))
 if(!workers.length||!w.canSchedule(workers,queue))return
 if(cost.some((v,r)=>p.stock[r]<v))return w.note(p.id,'Insufficient supplies for this pipeline')
 const paid=planReceipt(p,cost)
 paid.forEach((v,r)=>{p.stock[r]-=v;if(p.record)p.record.spent+=v})
 const line=route.map(j=>{const {x,y}=point(j);return w.add(p.id,'pipe',x,y,true)})
 assignLineReceipts(line,paid)
 w.schedule(workers,line,queue)
}
// What a pump draws each second. A spent field still gives a quarter, for good.
export const draw=(p,pad)=>pad?Math.max(Math.min(oilRate(p),pad.stock),seepRate(p)):0
// One flood from all refineries. A pump must touch a completed pipe, or
// another pump that is on the line: pumps pass the flow on, so a string of
// them needs only one pipe back to the refinery. Loops, parallel lines and
// multiple refineries never multiply output.
export function refresh(w){
 if(!w.oilDirty)return
 w.oilDirty=false
 const q=[],dirs=steps(),refineries=[],pumps=[]
 // Preserve insertion order of the live network without walking the
 // entire owned list again for the two uncommon infrastructure types.
 for(const o of w.owned)if(network(o)){
  o.linked=false;o.mask=0
  if(o.k==='pipe'){
   const j=cell(o.x,o.y)
   for(let n=0;n<dirs.length;n++){
    const v=at(w,j+dirs[n]);if(network(v)&&v.i===o.i)o.mask|=1<<n
   }
  }else if(o.k==='refinery')refineries.push(o)
  else pumps.push(o)
 }
 const visit=(j,i,pipe)=>{
  const o=at(w,j)
  if(!o||o.i!==i||o.build||o.linked||o.hp<=0)return
  if(o.k==='pipe'){o.linked=true;q.push(j)}
  if(pipe&&o.k==='oil'){o.linked=true;w.footprint(o,t=>q.push(t))}
 }
 for(const r of refineries)if(!r.build&&r.hp>0)
  w.footprint(r,j=>{for(const d of dirs)visit(j+d,r.i,false)})
 for(let h=0;h<q.length;h++){
  const j=q[h],i=at(w,j).i
  for(const d of dirs)visit(j+d,i,true)
 }
 for(const p of w.players){p.flow=0;p.fresh=false}
 for(const o of pumps)if(o.linked){
  const p=w.players[o.i],pad=w.reserves.get(cell(o.x,o.y))
  p.flow=Math.round((p.flow+draw(p,pad)*(trait(p,'oil')||1))*10)/10
  if(pad?.stock)p.fresh=true
 }
}
export function pump(w){
 refresh(w)
 for(const o of w.owned)if(o.k==='oil'&&o.linked&&o.hp>0){
  const pad=w.reserves.get(cell(o.x,o.y))
  if(!pad)continue
  const p=w.players[o.i],rate=oilRate(p),before=pad.stock
  // Bonus oil and a slower drain come in fractions. Stock and field stay whole.
  p.oilCarry=(p.oilCarry||0)+Math.round(draw(p,pad)*(trait(p,'oil')||1)*10)
  const got=Math.floor(p.oilCarry/10)
  earnProsperity(w,p.id,got)
  w.results?.earn(p.id,3,got)
  p.stock[3]+=got;if(p.record)p.record.income+=got;p.oilCarry-=got*10
  if(!before)continue
  pad.wear=(pad.wear||0)+Math.round(rate*(trait(p,'drain')||1)*10)
  const lost=Math.min(Math.floor(pad.wear/10),before)
  pad.stock-=lost;pad.wear-=lost*10
  if(pad.stock<rate)w.oilDirty=true
  if(before>480&&pad.stock<=480||!pad.stock)w.note(o.i,pad.stock?'Oil field below 10%':'Oil field depleted. It still gives '+seepRate(p)+' oil/s')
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
  const line=plan(w,p.id,cell(x,y),cell(s.x,s.y),60)
  if(!line.length)throw Error('Opening pipeline blocked')
  for(const j of line){const v=point(j);w.add(p.id,'pipe',v.x,v.y)}
  return
 }
 throw Error('Missing opening refinery')
}
// Trace only the player's pre-existing network. Repair a gap on a
// path from a disconnected live pump to a working refinery. A bypass
// or a spent well needs no work. Multiple breaks take separate orders.
export function restoreSupply(w,p,sites,hands,safe){
 if(!p.cuts.size||!hands.length)return false
 const queue=[],parent=new Map(),groups=new Map(),dirs=steps()
 for(const pump of sites){
  if(pump.k!=='oil'||pump.linked||pump.build||!w.reserves.get(cell(pump.x,pump.y))?.stock)continue
  w.footprint(pump,j=>{parent.set(j,0);queue.push(j)})
 }
 if(!queue.length)return false
 for(const group of breaks(w,p))if(!safe||group.every(j=>safe(point(j)))){
  for(const j of group)groups.set(j,group)
 }
 if(!groups.size)return false
 for(let h=0;h<queue.length;h++)for(const d of dirs){
  const j=queue[h]+d
  if(parent.has(j)||Math.abs(j%N-queue[h]%N)>1)continue
  const o=at(w,j)
  if(!groups.has(j)&&(!o||o.i!==p.id||o.build||o.hp<=0||!['pipe','refinery'].includes(o.k)))continue
  parent.set(j,queue[h])
  if(!o||o.k==='pipe'&&!o.linked){queue.push(j);continue}
  for(let k=queue[h];k;k=parent.get(k)){
   const group=groups.get(k)
   if(!group)continue
   const pt=point(k)
   if(!price(p,'pipe').every((v,r)=>v*group.length<=p.stock[r]))break
   const sites=group.map(t=>({...point(t),size:1}))
   let chosen=null,best=Infinity
   for(const u of hands){
    const dist=(u.x-pt.x)**2+(u.y-pt.y)**2
    if(dist<best&&sites.every(s=>access(w,u,s))){best=dist;chosen=u}
   }
   if(!chosen)break
   w.command(p.id,{kind:'up',what:'patch',ids:[chosen.id],x:pt.x*100,y:pt.y*100,target:group.length})
   return chosen.job==='build'
  }
 }
 return false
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
   const q=quote(w,p.id,start,end,60)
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
   if(!plan(w,p.id,cell(o.x,o.y),cell(s.x,s.y),60).length)continue
   w.command(p.id,{kind:'build',ids:[builder.id],what:'refinery',x:s.x*100,y:s.y*100})
   return builder.job==='build'
  }
 }
 return false
}
