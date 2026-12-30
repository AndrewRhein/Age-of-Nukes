import {healWithFeedback} from './unit_effect_feedback.mjs'
// Original fictional RTS spellbook. All measures are game ticks, tiles and HP;
// no physical simulation or real-world weapon parameters. The existing art
// only renders accepted orders; gameplay and the shared clock live here.
import {localInvoker} from './invocation.mjs'
import {types,sight} from './roster.mjs'
import {damage} from './dispatch.mjs'
import {observe} from './recon.mjs'

export const COOLDOWN=150,RANGE=12,MAX_CASTS=12
const radial=(name,amount,radius,delay,duration,pulses=[delay])=>({name,amount,radius,pulses,duration,shape:'circle'})
const directional=(name,amount,shape,width,reach,delay,duration)=>({name,amount,shape,width,reach,pulses:[delay],duration})
export const SPELLS=Object.freeze({
 fireball:radial('Fireball',32,2.2,12,70),
 azureComet:radial('Azure Comet',40,2.4,13,30),
 violetOrb:radial('Violet Orb',32,2.4,16,30),
 sunLance:directional('Sun Lance',35,'line',.65,0,2,16),
 emberFan:directional('Ember Fan',26,'fan',.46,5.9,15,26),
 dawnWave:radial('Dawn Wave',28,4,14,25),
 stormArc:directional('Storm Arc',28,'line',.55,0,2,15),
 cinderBloom:radial('Cinder Bloom',34,3.3,7,45),
 voidCollapse:radial('Void Collapse',30,3.5,13,27),
 verdantMend:{...radial('Verdant Mend',0,1.85,10,41),heal:.30},
 sanctuaryVeil:{...radial('Sanctuary Veil',0,1.8,4,40),shield:40},
 earthwake:radial('Earthwake',32,3.8,18,36),
 brimstoneRain:radial('Brimstone Rain',12,2.8,12,50,[12,20,26]),
 frostNova:radial('Frost Nova',30,3.25,13,32),
 shadowMist:radial('Shadow Mist',8,2.8,10,45,[10,25,40]),
 tideSurge:directional('Tide Surge',28,'fan',.46,7.1,18,30)
})
export const isOrder=k=>typeof k==='string'&&k.startsWith('testVfx_')&&Object.hasOwn(SPELLS,k.slice(8))
export const owner=(w,p,u)=>localInvoker(w,p)&&!w.room.scenario&&u?.k==='prophet'&&u.i===p.id&&u.hp>0&&!u.inside&&!u.plan&&!u.build&&!p.dead&&!p.forfeit&&w.win===-1
export const count=w=>(w.prophetEvents?.length||0)+(w.surgeEvents?.length||0)
export const eventId=(w,u)=>'prophet:'+u.id+':'+(w.prophetSerial=(w.prophetSerial||0)+1)
export const cooldown=(w,p,u)=>p.god?0:Math.max(0,(u.surgeReady??0)-w.tick)
export const startCooldown=(w,u)=>{u.surgeReady=w.tick+COOLDOWN}
export function blocked(w,p,u){
 if(!owner(w,p,u))return 'Select your living Prophet in Standard Solo.'
 if(u.surgeCast)return 'Charging Dome Surge.'
 if(u.surgeReaction?.end>w.tick)return 'Recovering from a surge.'
 if(cooldown(w,p,u))return 'Spellbook ready in '+Math.ceil(cooldown(w,p,u)/10)+'s.'
 if(count(w)>=MAX_CASTS)return 'Spell effects limit reached; wait for an earlier effect to finish.'
 return ''
}
const point=(w,u,c)=>{
 if(!Number.isSafeInteger(c.x)||!Number.isSafeInteger(c.y))return null
 const x=c.x/100,y=c.y/100
 if(x<1||y<1||x>=w.n-1||y>=w.n-1||Math.hypot(x-u.x,y-u.y)>Math.min(RANGE,sight(u,w.players[u.i])))return null
 if(!w.players[u.i].god&&w.room.reveal!==2){
  const vis=new Uint8Array(w.n*w.n)
  observe(w,w.players[u.i],vis)
  if(!vis[Math.floor(x)+w.n*Math.floor(y)])return null
 }
 return {x,y}
}
export function cast(w,p,u,k,c){
 if(!owner(w,p,u)||!isOrder(k))return false
 const why=blocked(w,p,u)
 if(why){w.note(p.id,why);return false}
 const target=point(w,u,c)
 if(!target){w.note(p.id,'Choose visible ground within the Prophet’s sight.');return false}
 const kind=k.slice(8),spell=SPELLS[kind]
 ;(w.prophetEvents??=[]).push({id:eventId(w,u),caster:u.id,seat:p.id,kind,x:target.x,y:target.y,fromX:u.x,fromY:u.y,start:w.tick,end:w.tick+spell.duration+2,...p.god?{god:true}:{}})
 startCooldown(w,u)
 w.note(p.id,spell.name+' released.')
 return true
}
export function publicEvents(w,p){
 if(!localInvoker(w,p)||w.room.scenario)return []
 return (w.prophetEvents??[]).filter(e=>e.seat===p.id)
}
function inArea(o,e,d){
 if(d.shape==='circle')return (o.x-e.x)**2+(o.y-e.y)**2<=d.radius*d.radius
 let dx=e.x-e.fromX,dy=e.y-e.fromY,len=Math.hypot(dx,dy)
 if(len<.001){dx=1;dy=0;len=1}
 const fx=dx/len,fy=dy/len,x=o.x-e.fromX,y=o.y-e.fromY,along=x*fx+y*fy,lateral=Math.abs(x*fy-y*fx)
 if(along<0||along>(d.reach||Math.hypot(e.x-e.fromX,e.y-e.fromY)))return false
 return lateral<=(d.shape==='fan'?Math.max(.35,along*d.width):d.width)
}
const living=o=>o.i>=0&&o.hp>0&&!o.inside&&!o.plan&&!o.build&&!types[o.k].transient
function affect(w,e,d){
 for(const o of w.owned){
  if(!living(o)||!inArea(o,e,d))continue
  if(d.heal||d.shield){
   if(o.b||!w.allied(e.seat,o.i))continue
   if(d.heal)healWithFeedback(w,o,o.max*d.heal)
   if(d.shield)o.battleShield=Math.max(o.battleShield||0,w.tick+d.shield)
  }else if(w.hostile(e.seat,o.i)&&(!types[o.k].air||o.landed)&&(!types[o.k].sea||e.kind==='tideSurge'&&!types[o.k].sub)){
   damage(w,o,d.amount*(o.b?.5:1),e.seat,e.caster,e.god)
  }
 }
}
export function advance(w){
 if(!w.prophetEvents?.length)return
 if(!localInvoker(w,w.players[0])||w.room.scenario){delete w.prophetEvents;return}
 for(const e of w.prophetEvents){
  const d=SPELLS[e.kind]
  if(d&&w.win===-1&&d.pulses.includes(w.tick-e.start))affect(w,e,d)
 }
 w.prophetEvents=w.prophetEvents.filter(e=>w.tick<e.end)
 if(!w.prophetEvents.length)delete w.prophetEvents
}
