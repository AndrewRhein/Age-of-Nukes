// A bounded local housing block uses only ordinary civilian foundations.
// One-tile lanes keep the inner sites accessible. Geometry is pure and
// shared by the authoritative order and detached placement preview.
import {types,price} from './roster.mjs'
import {requirement} from './rules.mjs'
import {planReceipt} from './plan_receipts.mjs'
export const HOUSING_MAX=16
export const housingKind=k=>k==='home'||k==='flats'
export const housingPlanner=room=>!!room&&!room.code&&!room.watch&&!room.city&&!room.front&&!room.stress&&!room.deathMatch&&!room.conquest&&!room.regicide&&
 (room.mode==null||room.mode===0)&&['conquest','hq','time','prosperity'].includes(room.victory??'conquest')
export function housingQuote(view,k,anchor,x,y,n,p){
 const empty=reason=>({valid:false,reason,spots:[],count:0,cost:[]})
 if(!housingKind(k)||!Number.isInteger(anchor)||anchor<1||anchor>n*n||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>n||y<0||y>n)return empty('invalid')
 const d=types[k],pitch=d.size+1,tile=anchor-1
 const start=view.snap(k,tile%n,Math.floor(tile/n)),end=view.snap(k,x,y)
 const dx=end.x-start.x,dy=end.y-start.y
 const cols=1+Math.floor(Math.abs(dx)/pitch),rows=1+Math.floor(Math.abs(dy)/pitch),count=cols*rows
 if(count>HOUSING_MAX)return {...empty('overflow'),count}
 const spots=[]
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const spot=view.snap(k,start.x+Math.sign(dx)*pitch*col,start.y+Math.sign(dy)*pitch*row)
  spots.push({x:spot.x,y:spot.y,valid:view.site(k,spot,p.id)})
 }
 const cost=price(p,k).map(v=>p.god?0:v*count)
 const reason=spots.some(v=>!v.valid)?'blocked':cost.some((v,r)=>v>p.stock[r])?'supplies':''
 return {valid:!reason,reason,spots,count,cost}
}
export function buildHousing(w,p,builders,k,c,n){
 if(!housingPlanner(w.room)||p.id!==0||p.bot||!housingKind(k))return
 if(!Number.isSafeInteger(c.x)||!Number.isSafeInteger(c.y)||c.x<0||c.y<0||c.x>n*100||c.y>n*100)return
 if(requirement(p,types[k],types)||!builders.length||!w.canSchedule(builders,c.queue))return
 const quote=housingQuote(w,k,c.target,c.x/100,c.y/100,n,p)
 if(!quote.valid){w.note(p.id,{overflow:'Housing block limit is 16 sites.',blocked:'Housing block obstructed. No sites purchased.',supplies:'Insufficient supplies for housing block.'}[quote.reason]||'Invalid housing block.');return}
 const paid=planReceipt(p,price(p,k))
 const sites=quote.spots.map(({x,y})=>{
  // The preflight verified the complete charge and all separated lots.
  w.pay(p,k)
  const site=w.add(p.id,k,x,y,true);site.planPaid=paid.slice();return site
 })
 w.schedule(builders,sites,c.queue)
}
