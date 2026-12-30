// A small island town already possessing a working civilian port should
// not need eighteen workers and another port before feeding itself.
// Existing boat production, orders, fishing income and late island trade
// remain authoritative; no new placement or travel behavior.
import {price,types} from './roster.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'
import {localEconomicProfile,electiveReserve} from './economic_personality.mjs'

const MAX_EARLY=2
const allowed=(w,p)=>w.islands&&p.bot&&!p.dead&&!p.forfeit&&!p.god&&w.win===-1&&activeLocalPlaytestRoom(w.room)&&
 localEconomicProfile(w.room)&&w.room.civilianPlanner===1
const port=(w,p,a)=>a.k==='port'&&a.i===p.id&&a.hp>0&&!a.build&&!a.plan&&!a.ghost&&w.ids[a.id]===a&&w.orders(a).includes('fishing')
const available=(w,p,u)=>u.k==='fishing'&&u.i===p.id&&u.hp>0&&w.ids[u.id]===u&&!u.inside&&!u.support&&
 u.job==='idle'&&!u.braced&&!u.move&&!u.cargo&&!u.task&&!u.target&&!u.prev&&!u.project&&!u.route?.length&&!u.follow?.length&&!u.patrol&&!u.escort&&
 !(u.fled>w.tick)&&!u.defending&&
 u.x>=1&&u.x<w.n-1&&u.y>=1&&u.y<w.n-1&&!w.land[Math.floor(u.x)+Math.floor(u.y)*w.n]

export function earlyIslandFishing(w,p,m,s){
 if(!allowed(w,p)||p.stock[0]>=Math.max(80,(m.want?.[0]||380)*.35))return
 const ports=s.sites.filter(a=>port(w,p,a))
 if(!ports.length)return
 // A new unassigned boat can use its normal Fish command. Existing
 // explicit Stop, other orders and queues are never replaced.
 const idle=s.own.filter(u=>available(w,p,u))
 if(idle.length)w.command(p.id,{kind:'up',ids:idle.map(u=>u.id),what:'fish',x:0,y:0})
 // Actual occupied/reserved population and elective reserves are
 // independent of the short-term food need. Never grow beyond either.
 if(!Number.isFinite(m.limit)||p.used+p.pending+(types.fishing.pop||1)>Math.min(p.cap,m.limit))return
 let count=0
 for(const a of w.owned)if(a.i===p.id&&a.hp>0){
  if(a.k==='fishing')count++
  if(a.k==='port')count+=a.q.filter(q=>q.k==='fishing').length
  if(count>=MAX_EARLY)return
 }
 const cost=price(p,'fishing'),reserve=electiveReserve(m)
 if(cost.some((v,r)=>v&&p.stock[r]-v<reserve[r]))return
 // No rally is replaced; an already ordered or obstructed port is not
 // asked for another paid boat. One ordinary purchase per existing pulse.
 const a=ports.find(v=>!v.q.length&&!v.rally&&w.spawn(v,'fishing',true))
 if(!a)return
 const before=a.q.length
 w.command(p.id,{kind:'train',ids:[a.id],what:'fishing',x:0,y:0})
 if(a.q.length>before&&a.q.at(-1).k==='fishing')s.count.fishing=(s.count.fishing||0)+1
}
