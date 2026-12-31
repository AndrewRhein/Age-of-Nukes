import {sight,types} from './roster.mjs'
import {trait} from './doctrine.mjs'

const DIVE=300, RECHARGE=150, REVEAL=1200
export function init(u){
 u.depth='surface';u.airLeft=DIVE;u.charge=0;u.forced=false
}
// Within this many tiles of the shoreline the water is too shallow to dive,
// so submarines never sail there. The lighter water on the map shows it.
export const SHALLOW=3
export function shallow(w,u){
 const n=Math.sqrt(w.terrain.length)
 return w.terrain[Math.floor(u.x)+n*Math.floor(u.y)]>-SHALLOW
}
// Why Dive is unavailable right now, or an empty string.
export function diveBlock(w,u){
 if(u.depth==='submerged')return 'Already submerged'
 if(u.charge>0)return 'Recharging air. Ready in '+Math.ceil(u.charge/10)+' s'
 if(shallow(w,u))return 'Water too shallow to dive. Move away from the shore'
 return ''
}
export function request(u,dive,w){
 if(dive){
  if(w?diveBlock(w,u):u.charge>0||u.depth==='submerged')return
  u.depth='submerged';u.forced=true
 }else if(u.depth==='submerged')surface(u)
}
function surface(u){
 u.depth='surface'
 u.charge=Math.max(30,Math.ceil((DIVE-u.airLeft)*RECHARGE/DIVE))
 u.forced=false
}
export function tick(u,w){
 if(u.depth==='submerged'){
  // A nuclear boat makes its own air and stays down until it is told to surface.
  if(types[u.k].quiet||w&&trait(w.players[u.i],'nuclear')){
   if(w&&shallow(w,u))surface(u)
   return
  }
  if(--u.airLeft<=0||(!u.forced&&u.quiet>=30)||w&&shallow(w,u))surface(u)
  else u.quiet=(u.quiet||0)+1
 }else if(u.charge>0){
  u.charge--
  u.airLeft=u.charge?Math.min(DIVE,u.airLeft+2):DIVE
 }
}
export function engage(u,w){
 if(u.charge)return false
 // In shallow water the boat fires from the surface.
 if(w&&u.depth!=='submerged'&&shallow(w,u))return true
 u.depth='submerged';u.quiet=0
 return true
}
export function ping(w,u){
 w.contacts.set(u.id,{i:u.i,x:u.x,y:u.y,until:w.tick+REVEAL})
}
// Observation does not grant a weapon. Escorts need sonar to hit submerged
// contacts. A radar station or mobile radar can report the contact.
export function detected(w,u,seat){
 if(w.allied(u.i,seat)||u.depth!=='submerged'||w.tick-(u.fired??-Infinity)<REVEAL)return true
 const quiet=types[u.k].quiet
 for(const p of w.players)if(w.allied(p.id,seat))for(const a of w.detectors[p.id]){
  if(a.hp<=0||a.inside||a.build)continue
  const range=quiet?Math.min(quiet,sight(a,p)):sight(a,p)
  if((a.x-u.x)**2+(a.y-u.y)**2<=range*range)return true
 }
 return false
}
export function report(w,u,seat){
 const own=u.i===seat
 return {submerged:u.depth==='submerged',track:detected(w,u,seat),
  ...(own?{air:u.airLeft,charge:u.charge,exposed:Math.max(0,(u.fired??-REVEAL)+REVEAL-w.tick),dive:diveBlock(w,u),nuclear:!!types[u.k].quiet||!!trait(w.players[u.i],'nuclear')}:{})}
}
export function echoes(w,seat,visible){
 const result=[]
 for(const [id,p] of w.contacts)if(!w.allied(p.i,seat)&&p.until>w.tick&&!visible.has(id))
  result.push([p.x,p.y,p.i,p.until-w.tick])
 return result
}
