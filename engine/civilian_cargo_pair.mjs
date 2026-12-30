// Existing civilian container terminals and ordinary cargo orders only.
// Optional local city planning can avoid paying for an unreachable water
// pair; no sailing, movement, delivery, terminal construction or pricing
// rule is changed.
import {regions} from './regions.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'
import {localEconomicProfile} from './economic_personality.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const complete=a=>a?.hp>0&&!a.build&&a.k==='port'
const owned=(w,p,a)=>complete(a)&&a.i===p.id&&!a.plan&&!a.ghost&&w.ids[a.id]===a
const available=(w,p,u)=>u.k==='cargo'&&u.i===p.id&&u.hp>0&&w.ids[u.id]===u&&u.job==='idle'&&!u.braced&&!u.move&&
 !u.cargo&&!u.trade&&!u.abilityOrder&&!u.route?.length&&!u.follow?.length&&!u.task&&!u.target&&!u.prev&&!u.escort&&!u.patrol&&!u.project&&
 !u.inside&&!u.support&&!u.defending&&!(u.fled>w.tick)
const enabled=(w,p)=>w.islands&&p.bot&&!p.dead&&!p.forfeit&&!p.god&&w.win===-1&&activeLocalPlaytestRoom(w.room)&&
 localEconomicProfile(w.room)&&w.room.civilianPlanner===1

// Lazy query, at most one existing water-component map per city decision.
// The projected wrapper shares the immutable live terrain and blocker
// arrays, but never writes the authoritative World's derived region cache.
export function civilianCargoPlanner(w,p,ends,dock,other){
 if(!enabled(w,p)||!owned(w,p,dock)||!owned(w,p,other))return null
 let labels=null
 const components=new Map(),ports=ends.filter(a=>owned(w,p,a))
 function map(){
  if(labels)return labels
  const probe=Object.create(w);probe.regions={...w.regions}
  labels=regions(probe,{k:'cargo',i:p.id},w.n,true).labels
  return labels
 }
 function contacts(a){
  if(components.has(a.id))return components.get(a.id)
  const result=new Set(),n=w.n,grid=map(),half=a.size/2,wide=(a.span||a.size)/2
  // Match the ordinary cargo approach's .8 working-cell reach, not
  // merely a center label or a geometrically nearby disconnected shore.
  for(let y=Math.max(0,Math.floor(a.y-half-.8));y<Math.min(n,Math.ceil(a.y+half+.8));y++)
   for(let x=Math.max(0,Math.floor(a.x-wide-.8));x<Math.min(n,Math.ceil(a.x+wide+.8));x++){
    const id=grid[x+y*n]
    if(id&&w.gap({x:x+.5,y:y+.5},a)<=.8)result.add(id)
   }
  components.set(a.id,result)
  return result
 }
 const common=(a,b)=>[...contacts(a)].filter(id=>contacts(b).has(id))
 // Exact ordinary startTrade home selection; preview only. Existing
 // civilian order remains authoritative and is never overwritten in place.
 function normalHome(u,end){
  const valid=a=>complete(a)&&a.i===u.i&&a!==end
  let start=w.ids[u.home]
  if(!valid(start))start=w.near(u,valid)
  return start&&owned(w,p,start)&&distance(start,end)>=8?start:null
 }
 function reachable(u,end,alternate=false){
  if(!owned(w,p,end))return null
  const home=normalHome(u,end)
  if(!home)return null
  const id=map()[Math.floor(u.x)+Math.floor(u.y)*w.n]
  if(!id)return null
  const together=common(home,end)
  // A live vessel's own water component disambiguates the old route.
  // A newly chosen alternate must have exactly one common component.
  return together.includes(id)&&(!alternate||together.length===1)?{end,range:distance(home,end)}:null
 }
 return {
  destination(u){
   if(!available(w,p,u))return null
   if(reachable(u,other))return other
   // A stable long ordinary route among existing owned terminals only.
   // No home ID change or command if a vessel cannot reach a legal pair.
   const choices=ports.filter(a=>a!==other).map(a=>reachable(u,a,true)).filter(Boolean)
   choices.sort((a,b)=>b.range-a.range||a.end.id-b.end.id)
   return choices[0]?.end||null
  },
  productionChoice(){
   // Any connected old pair retains precisely its old producer/order.
   // A new paid alternate is justified only by genuine disconnected
   // water, never by a speculative preference or a different price.
   if(common(dock,other).length)return {port:dock,fallback:false}
   // Keep the old one-producer queue cadence: do not hop to a second
   // alternative while any actual own cargo purchase remains pending.
   if(ports.some(a=>a.q.some(q=>q.k==='cargo')))return null
   const choices=[]
   for(const a of ports){
    if(a.q.length||a.rally||!w.orders(a).includes('cargo')||contacts(a).size!==1)continue
    const partners=ports.filter(b=>b!==a&&distance(a,b)>=8&&contacts(b).size===1&&common(a,b).length===1)
    if(!partners.length)continue
    partners.sort((x,y)=>distance(a,y)-distance(a,x)||x.id-y.id)
    choices.push({a,b:partners[0]})
   }
   choices.sort((x,y)=>distance(y.a,p.hq||y.a)-distance(x.a,p.hq||x.a)||distance(y.a,y.b)-distance(x.a,x.b)||x.a.id-y.a.id||x.b.id-y.b.id)
   return choices.length?{port:choices[0].a,fallback:true}:null
  }
 }
}
