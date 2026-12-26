import {types} from './roster.mjs'
import {spec,trait} from './doctrine.mjs'

// Auto-launch only at a contact inside the operator's own sight. A
// building's near wall can be in range while its center is still hidden.
// Direct orders can use spotters and intentionally concentrate fire.
export function droneTarget(w,u,radius){
 if(u.drone||u.cd)return null
 const claimed=w.players[u.i].droneLocks
 let best=null,priority=-1,nearest=Infinity
 for(const v of w.nearby(u,radius)){
  if(claimed?.has(v.id)||!w.can(u,v))continue
  const d=types[v.k]
  if(d.surface||d.buoy)continue
  const dx=v.x-u.x,distance=dx*dx+(v.y-u.y)**2
  if(distance>radius**2)continue
  // Also require the cell to be visible under recon's row scan.
  if(dx*dx+(Math.floor(v.y)+.5-u.y)**2>=radius**2)continue
  const rank=d.armor?3:d.damage?2:v.b?0:1
  if(rank>priority||rank===priority&&(distance<nearest||distance===nearest&&v.id<best.id)){
   best=v;priority=rank;nearest=distance
  }
 }
 return best
}

// One sortie per operator. Reserve the target immediately, including
// for another operator making a decision later in this same tick.
export function deploy(w,u,t){
 if(u.drone||u.cd||!w.can(u,t))return
 const v=w.add(u.i,'fpv',u.x,u.y)
 v.owner=u.id;v.lock=t.id;v.angle=u.angle;v.height=.8;v.life=60
 ;(w.players[u.i].droneLocks??=new Set()).add(t.id)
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
// A one-way drone or plane reaches its target. The blast lands on the spot,
// whatever is standing there by now.
export function detonate(w,u,t){
 const p=w.players[u.i],d=spec(p,u.k)
 w.shells.push({x:t.x,y:t.y,from:u.id,i:u.i,k:u.k,look:'bomber',power:d.damage*(p.tech.guns?1.25:1),splash:d.splash,bomb:true,due:w.tick+1})
 u.fired=w.tick;u.hp=0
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
const payload=[0,0,1800,1300,4000],REARM=600
// What another warhead costs this nation, and the ticks until it is ready.
export const warhead=p=>{
 const f=trait(p,'warhead')
 return {cost:payload.map(v=>v*(f?.cost||1)),wait:REARM*(f?.time||1)}
}
export function control(w,p,a,c,x,y){
 if(a.build||p.civ===2||a.cd)return
 if(a.spent){
  if(c.kind!=='up'||c.what!=='reloadSilo')return
  const {cost,wait}=warhead(p)
  if(!p.god&&cost.some((v,i)=>p.stock[i]<v))return w.note(p.id,'Insufficient supplies')
  if(!p.god)cost.forEach((v,i)=>p.stock[i]-=v)
  a.spent=false;a.cd=wait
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
 // Some governments answer to nobody.
 if(!trait(p,'defiant'))w.deadline??={i:p.id,end:w.tick+4800}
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
