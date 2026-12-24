import {types} from './roster.mjs'

// An operator controls one sortie. Only an explicit attack can spend it.
export function deploy(w,u,t){
 if(u.drone||u.cd||!w.can(u,t))return
 const v=w.add(u.i,'fpv',u.x,u.y)
 v.owner=u.id;v.lock=t.id;v.angle=u.angle;v.height=.8;v.life=60
 v.power=types.operator.damage*(w.players[u.i].tech.guns?1.25:1)
 u.drone=v.id;u.fired=w.tick
}
export function fly(w,v){
 const owner=w.ids[v.owner],t=w.ids[v.lock]
 if(!owner||owner.hp<=0||owner.inside||!t||!w.can(owner,t)||--v.life<=0){v.hp=0;return}
 const r=w.gap(v,t)
 v.angle=Math.atan2(t.y-v.y,t.x-v.x)
 v.height=Math.min(1.65,v.height+.3,.36+r*.55)
 if(r<=.72){
  t.hp-=v.power;t.hit=w.tick;t.attacker=owner.id
  v.hp=0;v.landed=true
  return
 }
 v.move=true
 const step=types.fpv.speed/10
 v.x+=Math.cos(v.angle)*step;v.y+=Math.sin(v.angle)*step
}
export function reload(w,v){
 const u=w.ids[v.owner]
 if(u?.drone===v.id){u.drone=0;u.cd=types.operator.delay}
}

export function announce(w,text){
 w.warning={text,end:w.tick+90}
 w.alerts=(w.alerts||[]).filter(a=>a.end>w.tick).slice(-3)
 w.alerts.push(w.warning)
 w.note(-1,text)
}
export const blastRadius=16
const payload=[0,0,1800,1300,4000]
export function control(w,p,a,c,x,y){
 if(a.build||p.civ===2||a.cd)return
 if(a.spent){
  if(c.kind!=='up'||c.what!=='reloadSilo')return
  if(payload.some((cost,i)=>p.stock[i]<cost))return w.note(p.id,'Insufficient supplies')
  payload.forEach((cost,i)=>p.stock[i]-=cost)
  a.spent=false;a.cd=600
  return
 }
 if(c.kind==='go'&&String(c.what).endsWith(' designate')&&Number.isFinite(x+y)){
  a.aim={x,y,radius:blastRadius};return
 }
 if(c.kind!=='up'||!a.aim)return
 if(c.what==='disarm'){delete a.aim;return}
 if(c.what!=='confirmStrike'||x!==a.aim.x||y!==a.aim.y)return
 delete a.aim
 a.spent=true;a.started=w.tick;a.cd=150
 w.strikes.push({i:p.id,from:a.id,x,y,radius:blastRadius,lift:w.tick+50,end:w.tick+150})
 w.deadline??={i:p.id,end:w.tick+4800}
 announce(w,p.name+' initiated a nuclear launch! Disperse or destroy the silo now.')
}
function impact(w,s){
 const defenses=w.active.filter(u=>u.k==='samSite'&&!w.allied(u.i,s.i)&&!u.build&&u.hp>0&&Math.hypot(u.x-s.x,u.y-s.y)<=12)
 if(new Set(defenses.map(a=>a.i)).size<defenses.length){
  announce(w,'Nuclear missile intercepted by paired SAM batteries.')
  return
 }
 announce(w,'Nuclear detonation at '+Math.floor(s.x)+', '+Math.floor(s.y))
 for(const v of w.active){
  if(v.hp<=0||v.plan||v.depth==='submerged')continue
  const r=w.gap(s,v)
  if(r>=blastRadius)continue
  v.hp-=Math.min(1,(blastRadius-r)/10)*4200
  v.hit=w.tick;v.attacker=s.from
 }
 // The fireball burns forests and fruit bushes in the blast radius. Steel
 // deposits and oil fields survive. Felled nodes leave the map this tick and
 // every client drops them, as with an exhausted tree.
 for(const o of w.objs)if(o.i<0&&o.hp>0&&(o.r===0||o.r===1)&&Math.hypot(o.x-s.x,o.y-s.y)<blastRadius)o.hp=0
 // The target was public throughout the countdown. Send only the confirmed
 // detonation, independent of how many units were caught in it.
 w.fx.push({k:'silo',nuclear:true,t:w.tick,x:s.x,y:s.y,radius:blastRadius})
}
export function tick(w){
 const d=w.deadline
 if(d&&w.tick===d.end&&!w.players[d.i].dead){
  w.players[d.i].forfeit='removed from power'
  announce(w,w.players[d.i].name+' removed from power after first use.')
 }
 if(w.strikes.length)w.strikes=w.strikes.filter(s=>{
  if(w.tick<=s.lift&&!(w.ids[s.from]?.hp>0)){
   announce(w,'Nuclear launch stopped. Silo destroyed.')
   return false
  }
  if(w.tick<s.end)return true
  impact(w,s)
  return false
 })
}
