import {damage} from './dispatch.mjs'
import {types,foot,excludedFlyingPlane} from './roster.mjs'
import {spec,label} from './doctrine.mjs'
import {AIR_DEFENSE,DRONES,struck} from './specialties.mjs'
import {beginReaction} from './dome_surge.mjs'

// How much harder one kind of weapon hits one kind of target. Direct fire
// uses this for every round. Computer players read the same numbers.
// Share of a tank round's power that reaches each soldier in its blast.
export const BLAST=.6
// A squad stands tighter than loose soldiers, so more of it is in each
// blast. Each squad soldier takes less, which keeps a tank's toll on a
// whole squad where it was when squads stood wider.
export const SQUAD_BLAST=.9
export const PLANE_DEFENSE={sam:5,samSite:3.5,aa:3,flak:4}
// Damage factor of a national unit against a class of target.
export function versus(d,v){
 const f=d.versus
 if(!f)return 1
 return (v.b?f.b??1:v.sea?f.sea??1:v.air?(DRONES.has(v.k)?f.drone:undefined)??f.air??1:foot(v)?f.foot??1:v.armor?f.armor??1:1)*(AIR_DEFENSE.has(v.k)?f.airDefense??1:1)
}
export function advantage(k,against){
 const d=types[k],v=types[against]
 let f=1
 if(k==='rocket')f*=v.b||v.armor?2:.6
 if(d.melee&&(v.b||v.armor||v.sea))f*=.3
 // Raised from 2.5 when vehicles got slower guns and dearer (Dec 27), so
 // anti-aircraft guns still beat helicopters for their price.
 if(k==='aa'&&v.air)f*=4.2
 // Against planes: a SAM brings down about two bombers that fly through its
 // reach, an anti-aircraft gun about one (tools/airdefense_test.mjs).
 if(v.air&&v.facility==='airport')f*=PLANE_DEFENSE[k]||1
 // Planes tear helicopters apart.
 if(v.rotor&&d.air&&d.facility==='airport')f*=2
 if(k==='rifle'&&(v.armor||v.b))f*=.55
 if(k==='sniper'&&v.armor)f*=.3
 // Ground vehicle resilience is an explicit fictional class relationship.
 // Dedicated counter/support squads keep their existing role multipliers.
 if(v.category==='Vehicles'&&d.category==='Infantry'&&!['rocket','manpad','mortar','operator','flamer'].includes(k))f*=.18
 if(d.against==='foot'&&foot({k:against})||d.against==='armor'&&v.armor)f*=1.8
 // Distinct abstract RTS counter profile for dedicated static infantry defense.
 // Preserve all other target classes and existing game attack mechanics.
 if(v.armor&&d.armoredTargetMultiplier!=null)f*=d.armoredTargetMultiplier
 if(d.flame)f*=v.b?2:v.armor?.4:1
 return f*versus(d,v)
}

// Indirect fire commits to a point. Movement after launch matters and a
// round already in flight survives the loss of its firing unit.
export const indirect=k=>k==='arty'||k==='mlrs'||k==='mortar'||k==='superArty'||!!types[k]?.indirect
export function launch(w,u,target,power,round=0){
 const rocket=u.k==='mlrs'
 const cross=round===0?0:round===1?-.76:.76
 const angle=u.turret??u.angle
 const x=target.x-Math.sin(angle)*cross,y=target.y+Math.cos(angle)*cross
 const range=Math.hypot(x-u.x,y-u.y)
 const flight=types[u.k].ballistic?Math.min(26,Math.round(10+range*.35)):Math.min(13,Math.round((rocket?3:4)+range*(rocket?.44:.62)))
 const k=u.k
 w.shells.push({x,y,from:u.id,i:u.i,k,power:rocket?power/3:power,splash:spec(w.players[u.i],k).splash,due:w.tick+flight})
 w.fx.push({from:u.id,k,x:u.x,y:u.y,tx:x,ty:y,t:w.tick,angle,seat:u.i,flight,round})
 u.fired=w.tick
 if(rocket&&round<2)u.volley={x:target.x,y:target.y,power,round:round+1,next:w.tick+2}
 else u.volley=null
}
// Direct fire. Speeds in tiles per second, one per kind of round. The client
// draws the same rounds (LOOKS in projectiles.gd) and is told the travel time,
// so the damage lands on the tick the round arrives.
const SPEED={sabot:42,naval:40,autocannon:38,bullet:34,rpg:15,agm:21,aam:27,sam:20,torpedo:7,flame:8,flame_heavy:9,beam:1e4,rail:220}
const GUNS={flamer:'flame',flameTank:'flame_heavy',sub:'torpedo',rocket:'rpg',strikeDrone:'agm'}
for(const k of ['tank','lightTank','heavyTank','superTank','destroyer','atGun'])GUNS[k]='sabot'
for(const k of ['sam','samSite','manpad'])GUNS[k]='sam'
for(const k of ['bradley','lav','aa','flak','humvee','boat','fort'])GUNS[k]='autocannon'
const SHIPS=new Set(['ship','frigate','cruiser','battleship','corvette','coastal'])
for(const [k,r] of Object.entries({fiberMissile:'agm',shoreMissile:'agm',carrierKiller:'sam',etendard:'agm',rpgBike:'rpg',fuelCellSub:'torpedo',skyranger:'autocannon',
 wiesel:'autocannon',jackal:'autocannon',swarmBoat:'rpg',flyingBoat:'rpg',gunship:'sabot',dragonfire:'beam',ironBeam:'beam',railgunShip:'rail',ekranoplan:'agm',mistral:'autocannon'}))GUNS[k]=r
export function round(k,air,tick){
 if(SHIPS.has(k))return air?'aam':'naval'
 if(k==='daring')return air?'aam':'naval'
 if(k==='fighter'||k==='jet'||k==='growler'||k==='harrier')return air?'aam':'agm'
 if(k==='apache')return air?'aam':tick%2===0?'agm':'autocannon'
 if(k==='cas')return tick%3?'autocannon':'agm'
 if(k==='carrier')return air&&tick%2===0?'aam':'autocannon'
 return GUNS[k]||'bullet'
}
// Ticks from the muzzle to the target, at least one.
export function travelTicks(k,air,tick,distance,rush=1){
 if(k==='missileSub')return Math.round(Math.max(7,Math.min(14,6+distance*.4)))
 return Math.max(1,Math.min(16,Math.ceil(distance/(SPEED[round(k,air,tick)]*rush)*10)))
}
export function shoot(w,u,t,power){
 const air=!!types[t.k].air&&!t.landed
 const travel=travelTicks(u.k,air,w.tick,w.gap(u,t),spec(w.players[u.i],u.k).rush)
 w.hits.push({due:w.tick+travel,u,i:u.i,k:u.k,target:t,power})
 return travel
}
// Fortress bursts affect a cluster at the impact altitude. Parked planes
// and surfaced submarines are surface targets.
const layer=u=>u.depth==='submerged'?-1:types[u.k].air&&!u.landed?1:0
// One round arrives. It follows its target there, and is wasted if the target
// fell, dived or climbed aboard a transport first. A blast still goes off at
// the spot. A round already on its way survives the loss of its gun.
export function land(w,h){
 const {u,target:t,power}=h,d=spec(w.players[h.i],h.k)
 // Reuse the authored game fall/recover sequence for infantry surviving a
 // hit by the existing armored breakthrough classes. Already recovering
 // members finish that sequence before another hit can trigger it.
 const knock=['lightTank','tank','heavyTank','superTank','destroyer'].includes(h.k)
 const hurt=(v,amount)=>{
  if(w.players[v.i].tech.armorTech&&types[v.k].armor&&!d.pierce)amount*=.8
  const before=v.hp
  damage(w,v,amount,h.i,u.id)
  if(d.slow)struck(w,v,h.k)
  if(knock&&v.hp>0&&v.hp<before&&types[v.k].squad>1&&w.hostile(h.i,v.i))
   beginReaction(w,v,v===t?u.x:t.x,v===t?u.y:t.y,{duration:16,steps:4,stride:.45})
 }
 if(d.splash)for(const v of w.nearby(t,d.splash)){
  if(v===t||v.hp<=0||Math.hypot(t.x-v.x,t.y-v.y)>=d.splash||!w.can(u,v))continue
  if(h.k==='fort'&&layer(v)!==layer(t))continue
  hurt(v,power*.38)
 }
 // A tank's high-explosive round throws soldiers around it off their feet:
 // full blast at the burst, half at the edge. Vehicles and buildings shrug it off.
 if(d.blast&&layer(t)===0)for(const v of w.nearby(t,d.blast)){
  if(v===t||v.hp<=0||v.inside||!foot(v))continue
  const r=Math.hypot(t.x-v.x,t.y-v.y)
  if(r<d.blast&&w.can(u,v))hurt(v,power*BLAST*(v.sq?SQUAD_BLAST:1)*(1-.5*r/d.blast))
 }
 // A direct shot fired at a parked aircraft cannot follow it into flight
 // if the shooter is not permitted that target class.
 if(t.hp<=0||t.inside||excludedFlyingPlane(d,types[t.k],t.landed))return
 if(t.i===h.i&&t.k==='worker'&&!t.riot?.open)return
 hurt(t,power)
 if(h.k==='missileSub')w.fx.push({k:h.k,t:w.tick,x:t.x,y:t.y,impact:true})
 const p=w.players[h.i]
 if(t.b&&(!p.lastNote||w.tick-p.lastNote>100)){w.note(t.i,label(p.civ,t.k)+' under attack!');p.lastNote=w.tick}
}
export function arrive(w){
 if(!w.hits.length)return
 let keep=0
 for(const h of w.hits){
  if(h.due>w.tick)w.hits[keep++]=h
  else land(w,h)
 }
 w.hits.length=keep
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
   if((s.k==='arty'||s.k==='superArty'||s.bomb)&&v.b)amount*=1.45
   // Artillery does 20% less to buildings than it did.
   if((s.k==='arty'||s.k==='mlrs'||s.k==='superArty')&&v.b)amount*=.8
   if(types[s.k].versus)amount*=versus(types[s.k],types[v.k])
   if(types[v.k].armor&&p.tech.armorTech)amount*=.8
   damage(w,v,amount,s.i,s.from,s.god)
   if(v.b&&(!p.lastNote||w.tick-p.lastNote>100)){
    p.lastNote=w.tick;w.note(v.i,label(p.civ,v.k)+' under bombardment')
   }
  }
  w.fx.push({k:s.look||s.k,t:w.tick,x:s.x,y:s.y,impact:true})
 }
 w.shells.length=keep
}
