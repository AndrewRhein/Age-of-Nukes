import {types} from './roster.mjs'

// Indirect fire commits to a point. Movement after launch matters and a
// round already in flight survives the loss of its firing unit.
export const indirect=k=>k==='arty'||k==='mlrs'||k==='mortar'
export function launch(w,u,target,power,round=0){
 const rocket=u.k==='mlrs'
 const cross=round===0?0:round===1?-.76:.76
 const angle=u.turret??u.angle
 const x=target.x-Math.sin(angle)*cross,y=target.y+Math.cos(angle)*cross
 const range=Math.hypot(x-u.x,y-u.y)
 const flight=Math.min(13,Math.round((rocket?3:4)+range*(rocket?.44:.62)))
 const k=u.k
 w.shells.push({x,y,from:u.id,i:u.i,k,power:rocket?power/3:power,due:w.tick+flight})
 w.fx.push({from:u.id,k,x:u.x,y:u.y,tx:x,ty:y,t:w.tick,angle,seat:u.i,flight,round})
 u.fired=w.tick
 if(rocket&&round<2)u.volley={x:target.x,y:target.y,power,round:round+1,next:w.tick+2}
 else u.volley=null
}
// Shells and bombs still land on the firer's own troops, never on an ally's.
export function resolve(w){
 if(!w.shells.length)return
 let keep=0
 for(const s of w.shells){
  if(s.due>w.tick){w.shells[keep++]=s;continue}
  const radius=s.splash??types[s.k].splash
  for(const v of w.nearby(s,radius)){
   if(v.hp<=0||v.plan||v.depth==='submerged'||v.inside||w.allied(v.i,s.i)&&(s.k==='mortar'||v.i!==s.i)||v.i<0||types[v.k].air&&!v.landed)continue
   const r=w.gap(s,v)
   if(r>=radius)continue
   const p=w.players[v.i]
   let amount=s.power*(r<=.47?1:.38)
   if((s.k==='arty'||s.bomb)&&v.b)amount*=1.45
   if(types[v.k].armor&&p.tech.armorTech)amount*=.8
   v.hp-=amount;v.hit=w.tick;v.attacker=s.from
   if(v.b&&(!p.lastNote||w.tick-p.lastNote>100)){
    p.lastNote=w.tick;w.note(v.i,types[v.k].name+' under bombardment')
   }
  }
  w.fx.push({k:s.k,t:w.tick,x:s.x,y:s.y,impact:true})
 }
 w.shells.length=keep
}
