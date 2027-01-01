// Neutral life is independent of player seats and of the resource generator's RNG.
import {types,sight} from './roster.mjs'
import {wildlifeEnabled} from './match_options.mjs'
import {attackCooldown,startAttackCooldown} from './hero_melee.mjs'
import {alpinePassClear} from './maps.mjs'
import {damage} from './dispatch.mjs'
import {drop,bombStep} from './airfields.mjs'
import {strikeBlocked,STRIKE_COOLDOWN} from './hero_power_status.mjs'
import {deliver,resumeGather,REACH,setGatherSource} from './economy.mjs'
import {observe} from './recon.mjs'
const distance=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y)
const step=(u,angle,d)=>({x:u.x+Math.cos(angle)*d,y:u.y+Math.sin(angle)*d})
const open=(w,x,y)=>x>=1&&y>=1&&x<w.n-1&&y<w.n-1&&w.free(Math.floor(x),Math.floor(y))
// Animals never cut a diagonal between blocked tiles, even at a sprint.
function canStep(w,v,p){
 if(!open(w,p.x,p.y))return false
 return Math.floor(v.x)===Math.floor(p.x)||Math.floor(v.y)===Math.floor(p.y)||
  open(w,v.x,p.y)&&open(w,p.x,v.y)
}
const exits=[[1,0],[0,1],[-1,0],[0,-1]]
// A killed animal provides a limited ordinary Food reserve, never a cash
// reward or instant supplies. Caves are structures, not food.
export const CARCASS_FOOD=Object.freeze({wolf:45,horse:100,cow:140,bear:180,boar:90,sheep:80})
// Each den breeds one kind of animal, keeps that many near it until it is
// destroyed, and pays whoever clears it.
export const DENS=Object.freeze({
 cave:{beast:'wolf',name:'Wolf cave',hp:550,keep:3,guards:2,reward:175},
 bearDen:{beast:'bear',name:'Bear den',hp:800,keep:2,guards:1,reward:300},
 boarDen:{beast:'boar',name:'Boar wallow',hp:450,keep:3,guards:2,reward:200},
})
// Animals that defend their den: how far they notice intruders, how fast
// they close in, and how hard they bite.
export const HUNTERS=Object.freeze({
 wolf:{notice:7,speed:.31,bite:9},
 bear:{notice:6,speed:.27,bite:22},
 boar:{notice:5,speed:.34,bite:12},
})
export const isDen=k=>!!DENS[k]
export const carcass=(w,id)=>wildlifeEnabled(w.room)?w.carcasses?.find(v=>v.id===id&&v.food>0):undefined
export function visibleWildlife(w,vis){
 if(!wildlifeEnabled(w.room))return []
 const visible=v=>vis[Math.floor(v.y)*w.n+Math.floor(v.x)]===255
 return [...(w.wild||[]).filter(v=>v.hp>0&&visible(v)),...(w.carcasses||[]).filter(v=>v.food>0&&visible(v))]
}
function leaveCarcass(w,v){
 const food=CARCASS_FOOD[v.k]
 if(!food||carcass(w,v.id))return
 // Keep the wildlife identifier in its own namespace. No ordinary
 // resource ID, map block, new RNG draw or unit footprint is introduced.
 ;(w.carcasses??=[]).push({id:v.id,k:v.k,x:v.x,y:v.y,angle:v.angle,hp:0,max:v.max,move:false,food})
}
export function harvestOrder(w,p,units,id){
 const v=carcass(w,id)
 if(!v)return false
 const workers=units.filter(u=>u.k==='worker'&&u.i===p.id&&u.hp>0&&!u.inside)
 if(!workers.length)return false
 if(!p.god&&w.room.reveal!==2){
  const vis=new Uint8Array(w.n*w.n)
  observe(w,p,vis)
  if(vis[Math.floor(v.y)*w.n+Math.floor(v.x)]!==255)return false
 }
 for(const u of workers){
  w.clearRoute(u);w.idle(u);u.braced=false;u.follow=[];setGatherSource(w,u,0);u.resource=0
  u.task={x:v.x,y:v.y,r:0,carcass:v.id}
  resumeGather(w,u)
 }
 return true
}
export function harvest(w,u,labor,ticks,capacity){
 if(u.cargo){deliver(w,u);return}
 const v=carcass(w,u.task?.carcass)
 if(!v){u.task=null;setGatherSource(w,u,0);w.idle(u);return}
 const free=(x,y)=>w.walkable(u,x+y*w.n)
 const tileFree=free(Math.floor(v.x),Math.floor(v.y))
 if(!tileFree||distance(u,v)>REACH||!w.meleeLane(u,v,free)){
  // The corpse is not a solid node. Approach its actual point with a
  // disjoint route key, and wait for a blocked approach rather than
  // reaching through a gate/foundation or consuming resources.
  const target={id:'wild-food:'+v.id,x:v.x,y:v.y}
  if(tileFree&&w.moveTo(u,target,REACH))return
  w.idle(u);u.job='blocked';u.retryAt=w.tick+20+u.id%10;u.retryLayout=w.layout
  return
 }
 u.angle=Math.atan2(v.y-u.y,v.x-u.x)
 u.busy+=labor()
 if(u.busy<ticks)return
 u.cargo=Math.min(v.food,capacity);u.carry=0;v.food-=u.cargo
 if(v.food<=0)w.carcasses=w.carcasses.filter(o=>o!==v)
 // Use the existing loaded-worker return, real deposit acceptance and
 // delivery accounting; collecting the food does not credit stock.
 deliver(w,u)
}
function spawn(w,k,x,y,home=0){
 const hp={wolf:75,cow:95,horse:120,bear:260,boar:120,sheep:60}[k]??DENS[k]?.hp
 const v={id:++w.wildId,k,x,y,hp,max:hp,home,angle:0,move:false,next:0}
 w.wild.push(v)
 return v
}
// Deterministic planned ridges use the same sentinel as existing cliff runs.
export function installRidges(w,runs){
 w.cliffs=runs
 if(!runs.length)return
 w.ids[-1]={id:-1,k:'cliff',i:-1}
 for(const run of runs)for(const [x,y] of run)w.block[Math.floor(y)*w.n+Math.floor(x)]=-1
 w.layoutChanged()
}
export function populate(w,alpine=null){
 w.wild=[];w.carcasses=[];w.cliffs??=[];w.wildId=0
 if(w.room.stress||w.room.front||w.room.city)return
 let state=w.room.seed|0
 const random=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
 const sample=()=>Math.floor((.1+.8*random())*w.n)+.5
 const safe=(x,y)=>w.bases.every(([a,b])=>Math.hypot(x-a,y-b)>28)&&!alpinePassClear(alpine,x,y,w.n)
 // A clear apron leaves a route around both ends. Never join two banks,
 // block an oil pad or change ground height, visibility or firing range.
 // Heartland is deliberately open building country rather than ridge country.
 if(w.room.map>=8&&w.room.map<=10){
  w.ids[-1]={id:-1,k:'cliff',i:-1}
  const free=(x,y)=>safe(x,y)&&open(w,x,y)
  for(let attempt=0,count=0;attempt<300&&count<w.n/23;attempt++){
   let x=sample(),y=sample(),dir=random()*4|0
   const run=[],len=10+Math.floor(random()*13)
   for(let j=0;j<len;j++){
    if(j===6||j===14)dir=(dir+(random()<.5?1:3))%4
    x+=[1,0,-1,0][dir];y+=[0,1,0,-1][dir]
    if(![-2,-1,0,1,2].every(a=>[-2,-1,0,1,2].every(b=>free(x+a,y+b))))break
    run.push([x,y])
   }
   if(run.length<9)continue
   for(const [x,y] of run)w.block[Math.floor(y)*w.n+Math.floor(x)]=-1
   w.cliffs.push(run);count++
  }
  w.layoutChanged()
 }
 if(!wildlifeEnabled(w.room))return
 for(let j=0;j<Math.ceil(w.n/30);j++){
  for(let a=0;a<120;a++){
   const x=sample(),y=sample()
   if(!safe(x,y)||w.wild.some(v=>distance(v,{x,y})<15)||![-2,-1,0,1,2].every(i=>[-2,-1,0,1,2].every(b=>open(w,x+i,y+b))))continue
   if(j%3===0){
    makeDen(w,'cave',x,y)
   }else herd(w,j%3===1?'horse':(j/3|0)%2?'sheep':'cow',x,y)
   break
  }
 }
 // Bear dens and boar wallows come after, further from every base, so the
 // wolf caves and herds above keep their places on every map.
 const far=(x,y)=>w.bases.every(([a,b])=>Math.hypot(x-a,y-b)>40)&&safe(x,y)
 for(let j=0;j<2*Math.ceil(w.n/100);j++){
  for(let a=0;a<160;a++){
   const x=sample(),y=sample()
   if(!far(x,y)||w.wild.some(v=>distance(v,{x,y})<15)||![-2,-1,0,1,2].every(i=>[-2,-1,0,1,2].every(b=>open(w,x+i,y+b))))continue
   makeDen(w,j%2?'boarDen':'bearDen',x,y)
   break
  }
 }
}
function makeDen(w,kind,x,y){
 const plan=DENS[kind],den=spawn(w,kind,x,y)
 den.next=300
 w.ids[-2]={id:-2,k:'cave',i:-1}
 w.block[Math.floor(y)*w.n+Math.floor(x)]=-2
 w.layoutChanged()
 for(const s of plan.guards>1?[-1,1]:[0])spawn(w,plan.beast,x+s,y+1,den.id)
}
export function wildlife(w){
 if(!wildlifeEnabled(w.room)||!w.wild?.length)return
 const living=w.wild=w.wild.filter(v=>v.hp>0)
 for(const v of living){
  const nest=DENS[v.k]
  if(nest){
   if(v.next<=w.tick){
    v.next=w.tick+300
    if(living.filter(a=>a.home===v.id&&a.hp>0).length<nest.keep){
     // A single foundation at the usual exit shouldn't seal a cave.
     for(const [dx,dy] of exits){
      const x=v.x+dx,y=v.y+dy
      if(!open(w,x,y))continue
      spawn(w,nest.beast,x,y,v.id)
      break
     }
    }
   }
   continue
  }
  const hunter=HUNTERS[v.k],wolf=!!hunter,den=wolf&&living.find(a=>a.id===v.home)
  let near=null,best=wolf?hunter.notice:3.5
  for(const a of w.nearby(v,7)){
   if(a.i<0||a.b||a.hp<=0||a.inside||types[a.k].air||types[a.k].sea||den&&distance(a,den)>9)continue
   const d=distance(v,a)
   if(d<best){near=a;best=d}
  }
  v.move=false
  if(den&&distance(v,den)>9)near=null
  if(near&&wolf){
   // Defenders can shoot back, without abandoning a march or work order.
   for(const a of w.nearby(v,6)){
    const d=types[a.k]
    if(a.hp<=0||a.inside||a.build||a.job!=='idle'||a.stance==='passive'||a.foe||attackCooldown(w,a)||!d.damage||d.only||d.air||d.sea||d.oneWay||a.k==='operator')continue
    if(distance(a,v)>(d.melee?w.meleeReach(a,v,a.radius+.47):d.range))continue
    strike(w,a,d,v)
    if(v.hp<=0)break
   }
   if(v.hp<=0)continue
  }
  if(near){
   v.angle=Math.atan2(near.y-v.y,near.x-v.x)+(wolf?0:Math.PI)
   if(wolf&&best<near.radius+.48&&w.meleeLane(v,near,(x,y)=>w.free(x,y))){
    if(v.next<=w.tick){damage(w,near,hunter.bite,-1,0);v.next=w.tick+12}
    continue
   }
  }else if(den&&distance(v,den)>3)v.angle=Math.atan2(den.y-v.y,den.x-v.x)
  else{
   const phase=w.tick+v.id*29
   if(phase%94>=32)continue
   if(phase%94===0)v.angle=phase*1.173
  }
  if(!near)graze(v)
  const p=step(v,v.angle,near?(wolf?hunter.speed:.26):.07)
  if(canStep(w,v,p)){Object.assign(v,p);v.move=true}
  else v.angle+=2.2
 }
}
// Cows and sheep keep to the pasture where the herd was placed, so they stay
// easy to find for food. Wild horses roam freely. Every herd has three
// animals, so adding sheep leaves the numbering, and so the movement, of
// every other wild animal as it was.
const PASTURE=6
function herd(w,k,x,y){
 for(const s of [-1,0,1]){
  const v=spawn(w,k,x+s,y+s)
  if(k!=='horse')v.pasture={x,y}
 }
}
function graze(v){
 if(v.pasture&&distance(v,v.pasture)>PASTURE)v.angle=Math.atan2(v.pasture.y-v.y,v.pasture.x-v.x)
}
export function hunt(w,u,d){
 const v=w.wild.find(v=>v.id===u.quarry&&v.hp>0)
 if(!v||distance(u,v)>sight(u,w.players[u.i])+1)return w.idle(u)
 const r=d.melee?w.meleeReach(u,v,u.radius+(DENS[v.k]?.79:.47)):d.range
 if(distance(u,v)>r){
  if(u.repath>w.tick+8)u.repath=w.tick+8
  return d.melee?w.approachMelee(u,v,r):w.moveTo(u,v,r)
 }
 strike(w,u,d,v)
}
function strike(w,u,d,v){
 if(attackCooldown(w,u))return
 startAttackCooldown(w,u,d.delay)
 const angle=Math.atan2(v.y-u.y,v.x-u.x)
 if(u.turret!=null)u.turret=angle
 else u.angle=angle
 u.fired=w.tick
 v.hp-=d.damage
 w.fx.push({from:u.id,k:u.k,x:u.x,y:u.y,tx:v.x,ty:v.y,seat:u.i,angle,t:w.tick,melee:!!d.melee})
 const den=DENS[v.k]
 if(v.hp<=0&&!den)leaveCarcass(w,v)
 if(v.hp<=0&&den){
  const index=Math.floor(v.y)*w.n+Math.floor(v.x)
  if(w.block[index]===-2){w.block[index]=0;w.layoutChanged()}
  w.players[u.i].stock[4]+=den.reward
  w.note(u.i,den.name+' cleared. Recovered '+den.reward+' money.')
 }
}
export function callStrike(w,a,x,y){
 const p=w.players[a.i]
 const blocked=strikeBlocked(w,p,a)
 if(blocked){w.note(a.i,blocked);return false}
 if(!Number.isFinite(x+y)||distance(a,{x,y})>sight(a,p)){w.note(a.i,'Choose a target inside the hero’s sight when the bombers are ready.');return false}
 // The sortie belongs to this player even if the hero is lost mid-flight.
 a.cd=STRIKE_COOLDOWN
 p.strikeReady=w.tick+a.cd
 const heading=Math.atan2(y-w.n/2,x-w.n/2)
 const start=step({x,y},heading,-19)
 for(const flank of [-1,1]){
  const pos=step(start,heading+Math.PI/2,flank*1.1)
  const u=w.add(a.i,'heavyBomber',pos.x,pos.y)
  u.skyTick=w.tick
  u.angle=heading;u.support={x,y,heading,left:19,...p.god?{god:true}:{}}
 }
 return true
}
export function flyStrike(w,u,d){
 const s=u.support
 u.angle=s.heading;u.move=true
 const p=step(u,s.heading,d.speed/10)
 s.left-=d.speed/10
 if(!s.released&&s.left<=4){
  drop(w,u,s,d.damage);s.released=true
 }else bombStep(w,u)
 if(!u.stick&&(s.left< -22||!inside(w,p))){
  u.replaced=u.departed=true;u.hp=0
 }else if(inside(w,p))Object.assign(u,p)
}
const inside=(w,p)=>p.x>=.1&&p.y>=.1&&p.x<w.n-.1&&p.y<w.n-.1
