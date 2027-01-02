// The computer player. It looks, plans and gives orders once every two
// seconds of match time, and every order uses the same command path, prices
// and fog of war as a person's. The parts:
//  intel.mjs     what this side has seen, and safe routes past it
//  city.mjs      workers, building, new towns, oil, trade and the market
//  forces.mjs    training and research, picked to counter what it has seen
//  counters.mjs  what beats what, from the shared unit stats
//  warfare.mjs   the main army, defense, raids, landings and air strikes
import {types,queueMembers} from './roster.mjs'
import {aiTarget,localHandicaps} from './handicaps.mjs'
import {blastRadius} from './strategic.mjs'
import {regions} from './regions.mjs'
import {observe,armed,gap} from './intel.mjs'
import {runCity} from './city.mjs'
import {economyFor,MERCHANT} from './economic_personality.mjs'
import {raiseForces,styles} from './forces.mjs'
import {runWar,staging} from './warfare.mjs'

const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2

// Computer players stop growing well under the match limit, so a lobby full
// of them stays inside the simulation's time budget.
export function ceiling(w,p){
 const explicit=p?.bot&&w.room&&localHandicaps(w.room)&&Array.isArray(w.room.aiTargets)?aiTarget(w.room.aiTargets[p.id]):0
 if(explicit)return Math.min(w.pop??500,explicit)
 const bots=w.players.filter(p=>p.bot).length
 return Math.min(w.pop??500,bots<=2?500:bots<=4?400:bots<=6?300:bots<=8?240:bots<=10?200:170)
}

// Public warnings are available to every commander. Keep evacuees
// out of the work and attack pools until the threat has passed.
function disperse(w,p,own){
 if(!w.strikes.length)return own
 const width=Math.sqrt(w.land.length),reserved=new Set()
 const cell=a=>Math.floor(a.x)+Math.floor(a.y)*width
 const clear=a=>w.strikes.every(s=>sq(s,a)>(blastRadius+1.5)**2)
 for(const u of own)if(u.evading&&u.job==='move'&&u.dest)reserved.add(cell(u.dest))
 return own.filter(u=>{
  const d=types[u.k]
  if(u.b||d.air||u.depth==='submerged')return true
  const danger=w.strikes.find(s=>sq(u,s)<(blastRadius+1)**2)
  if(!danger)return !w.strikes.some(s=>u.evading===s.end)
  const {labels}=regions(w,u,width,d.sea)
  const region=labels[cell(u)]
  if(u.job==='move'&&u.dest&&clear(u.dest)&&labels[cell(u.dest)]===region){
   u.evading=danger.end
   return false
  }
  const angle=sq(u,danger)<2?u.id*2.4:Math.atan2(u.y-danger.y,u.x-danger.x)
  for(let j=0;j<120;j++){
   const a=angle+((j%2?1:-1)*Math.ceil(j%24/2))*Math.PI/12
   const r=blastRadius+3+Math.floor(j/24)*2
   const x=Math.floor(danger.x+Math.cos(a)*r),y=Math.floor(danger.y+Math.sin(a)*r)
   const cell=x+y*width
   if(x<1||y<1||x>=width-1||y>=width-1||reserved.has(cell)||!labels[cell]||region&&labels[cell]!==region)continue
   if(!clear({x:x+.5,y:y+.5}))continue
   reserved.add(cell)
   w.command(p.id,{kind:'go',ids:[u.id],what:'line',x:x*100+50,y:y*100+50})
   u.evading=danger.end
   break
  }
  return false
 })
}

// Only commit the long reload to a contact actually spotted by our team.
// Let the operator move with the wave again while reloading.
function droneOrders(w,p,m,own){
 let claimed
 for(const u of own){
  if(u.k!=='operator')continue
  if(u.job==='attack'&&(u.drone||u.cd))w.idle(u)
  if(u.drone||u.cd||w.room.peace)continue
  if(!claimed){
   claimed=new Set()
   for(const v of w.active)if(v.k==='fpv'&&v.hp>0&&w.allied(v.i,p.id))claimed.add(v.lock)
  }
  let best=null,score=-Infinity
  for(const e of m.sighted){
   const v=w.ids[e.id],d=types[e.k]
   if(!v||claimed.has(e.id)||d.peaceful||!w.can(u,v)||w.gap(u,v)>types.operator.range)continue
   const rank=(['mlrs','arty','tank','heavyTank','sam'].includes(v.k)?5:d.armor?4:v.b?2:1)-gap(u,v)*.025
   if(rank<=score)continue
   best=v;score=rank
  }
  if(best){
   claimed.add(best.id)
   w.command(p.id,{kind:'go',ids:[u.id],what:'line',target:best.id,x:best.x*100,y:best.y*100})
  }
 }
}


// One lasting plan per seat. Veteran commanders think bigger and react
// faster. They get no extra goods and no extra sight.
// QA fixed macro-plan overlay. Reuse an existing civilian profile only;
// do not enable any local-only rules, modifiers, extra queries or options.
function fixedConquestEconomy(w,p,m){
 const r=w.room||{},allowed=w.win===-1&&!!p.bot&&!p.dead&&!p.forfeit&&!p.god&&r.mode===1&&r.conquest===true&&r.hard===true&&!r.peace&&
  !r.scenario&&!r.authored&&!r.front&&!r.city&&!r.stress&&!r.regicide&&!r.deathMatch&&
  (r.victory==null||['conquest','hq','time','prosperity'].includes(r.victory))
 if(allowed){m.conquestProfile=MERCHANT;m.economy=MERCHANT}
 else if(m.conquestProfile===MERCHANT){if(m.economy===MERCHANT)delete m.economy;delete m.conquestProfile}
}

function mind(w,p){
 const keen=!!w.room.hard,hash=Math.abs(Math.imul((w.room.seed|0)+p.id*7919+13,2654435761))>>>8
 const style=styles[hash%styles.length],quick=!!w.room.conquest||(w.room.era|0)>0
 const early=quick?.6:1
 const m={keen,style,limit:ceiling(w,p),known:new Map(),visited:{},scouted:{},taken:new Set(),missions:[],op:null,
  events:[],strength:0,threats:[],sighted:[],sources:[[],[],[]],deposits:[],want:[380,330,220],hold:null,busy:new Set(),home:[],
  towns:[{x:p.origin.x,y:p.origin.y,open:true}],stageAt:0,
  raidAt:Math.floor((keen?2300:3900)*early*(.85+(hash>>4)%7*.05)),strikeAt:0}
 const economy=economyFor(w.room,p)
 if(economy)m.economy=economy
 p.next=Math.floor((keen?2700:4500)*early/style.nerve)
 const rivals=w.players.filter(q=>!w.allied(q.id,p.id)),mean=k=>rivals.reduce((n,q)=>n+q.origin[k],0)/(rivals.length||1)
 // Face the closest rival. Behind that is where the quiet suburbs go.
 const near=rivals.reduce((a,b)=>!a||gap(b.origin,p.origin)<gap(a.origin,p.origin)?b:a,null)
 m.facing=near?Math.atan2(near.origin.y*.6+mean('y')*.4-p.origin.y,near.origin.x*.6+mean('x')*.4-p.origin.x):0
 m.radius=Math.max(20,Math.min(36,near?gap(near.origin,p.origin)*.42:36))
 m.rivalLand=landTest(w,p,m)
 return m
}
// Ground that belongs to a rival by its start or by what has been seen.
// A saved match builds it again (engine/save.mjs).
export function landTest(w,p,m){
 const rivals=w.players.filter(q=>!w.allied(q.id,p.id))
 return a=>{
  const own=gap(a,p.origin)
  for(const q of rivals)if(!q.dead&&gap(a,q.origin)<Math.min(own*.95,60))return true
  for(const e of m.known.values())if(e.b&&gap(a,e)<20)return true
  return false
 }
}

export function commandBase(w,p){
 p.respond??=0
 const m=p.mind??=mind(w,p)
 fixedConquestEconomy(w,p,m)
 const own=w.active.filter(u=>u.i===p.id&&u.hp>0)
 if(!w.room.peace)observe(w,p,m)
 m.siloWarning=p.siloWarning
 const ready=disperse(w,p,own)
 const sites=own.filter(u=>u.b),workers=ready.filter(u=>u.k==='worker'),count={},done={}
 const hangared=[]
 for(const b of w.airfields)if(b.i===p.id&&b.hp>0)for(const id of b.berths||[]){
  const u=w.ids[id]
  if(u?.inside===b.id&&u.hp>0){hangared.push(u);count[u.k]=(count[u.k]||0)+1}
 }
 for(const a of own){
  count[a.k]=(count[a.k]||0)+1
  if(a.b&&!a.build)done[a.k]=(done[a.k]||0)+1
  for(const q of a.q)count[q.k]=(count[q.k]||0)+(types[q.k].specialistSquad?queueMembers(q):1)
 }
 // Anything armed that has come close to our people or our buildings.
 const homes=sites.filter(a=>!types[a.k].surface&&!a.plan)
 // A neighbor's guards standing in their own town are not an attack on ours
 // until they open fire.
 const close=(list,e,r)=>{
  let d=r
  for(const a of list)d=Math.min(d,gap(a,e))
  return d
 }
 const hurt=own.filter(a=>(a.b||a.k==='worker')&&w.tick-(a.hit??-100)<=30)
 const knownSites=new Map()
 m.threats=m.sighted.filter(e=>{
  if(!armed(e)||e.b)return false
  const reach=types[e.k].range>9?19:15,near=close(homes,e,reach)
  if(near>=reach&&close(workers,e,8)>=8)return false
  if(hurt.length&&close(hurt,e,types[e.k].range+4)<types[e.k].range+4)return true
  // The same army can contribute hundreds of contacts. Get its known
  // buildings once per decision, only when the comparison is needed.
  let theirs=knownSites.get(e.i)
  if(!theirs){
   theirs=[]
   for(const v of m.known.values())if(v.b&&v.i===e.i)theirs.push(v)
   knownSites.set(e.i,theirs)
  }
  return close(theirs,e,30)>near+3
 })
 const s={own,hangared,sites,workers,count,done,hired:new Set(),
  // Leave the Regicide tank on guard. It can still evade a strike.
  army:own.filter(u=>u.id!==p.commandTank&&!u.b&&types[u.k].damage&&!types[u.k].civilian&&!types[u.k].sea&&!types[u.k].transient),
  city:sites.filter(a=>!types[a.k].surface&&a.k!=='field').length,
  drops:sites.filter(a=>!a.build&&(a.k==='hq'||types[a.k].drop)).length,
  hands:workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job)&&!(u.fled>w.tick)),
  // Minutes of development. Conquest starts with a grown city.
  age:w.tick/600+(w.room.conquest?5:(w.room.era|0)*2)}
 // A displaced crew may hold loads with no drop-off left to take them.
 if(!s.hands.length&&!p.sites.hq)s.hands.push(...workers.filter(u=>u.job==='blocked'))
 m.strength=s.army.length
 staging(w,p,m,s)
 runCity(w,p,m,s)
 raiseForces(w,p,m,s)
 droneOrders(w,p,m,ready)
 runWar(w,p,m,s)
}
