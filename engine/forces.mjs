// What a computer player trains and researches. The army mix is a running
// answer to what its scouts have seen: every unit it could train is rated
// against that mix with the game's own damage rules, and the best value for
// the goods in store gets the biggest share.
import {types,price as paid} from './roster.mjs'
import {offered,spec,trait} from './doctrine.mjs'
import {requirement,tier,tierKey} from './rules.mjs'
import {available} from './airfields.mjs'
import {rating,worth,merge} from './counters.mjs'
import {expected,foes,armed} from './intel.mjs'
import {affordable} from './city.mjs'
import {governmentEraSite} from './government_centers.mjs'
import {SCHOLAR,scholarCrew,localEconomicProfile} from './economic_personality.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'

const guns=['arty','mlrs','mortar','superArty','tyulpan','dongfeng']
// Every commander has a taste. It leans the mix, it never replaces a counter.
export const styles=[
 {name:'balanced',nerve:1,raids:1,bias:()=>1},
 {name:'armor',nerve:1.08,raids:.8,bias:d=>d.armor&&!guns.includes(d.k)?1.14:1},
 {name:'infantry',nerve:1,raids:1.1,bias:d=>d.category==='Infantry'?1.13:1},
 {name:'gunner',nerve:.94,raids:.7,bias:d=>guns.includes(d.k)?1.25:1},
 {name:'airborne',nerve:1,raids:1.25,bias:d=>d.air?1.2:1},
 {name:'raider',nerve:.96,raids:1.6,bias:d=>d.speed>3.3&&!d.air?1.15:1}
]

export function raiseForces(w,p,m,s){
 const queued=new Set(s.own.flatMap(u=>u.q.map(v=>v.k))),n=k=>s.count[k]||0
 const under=m.threats.length>2
 const hold=under?null:m.hold
 const workerExitGuard=p.bot&&!p.dead&&!p.forfeit&&!p.god&&w.win===-1&&activeLocalPlaytestRoom(w.room)&&localEconomicProfile(w.room)&&w.room.civilianPlanner===1
 function train(a,k,reserve=hold,depth=0){
  if(!a||a.hp<=0||a.build||a.q.length>depth)return false
  const d=types[k]
  if(!d||requirement(p,d,types)||!affordable(p,k,reserve))return false
  if(d.tech&&(p.tech[k]||queued.has(k)))return false
  // Soldiers leave room for the workers and trucks that pay for them.
  // With a trade road planned, a few places wait for its trucks.
  const held=d.damage&&k!=='worker'&&!under?Math.min(10,Math.max(0,(m.crew||0)-n('worker')))*(s.age>6)+Math.max(m.trade&&!n('trade')?4:0,(m.haul||0)-n('trade')):0
  if(!d.tech&&(p.used+p.pending+(d.pop||1)+held>p.cap||p.used+p.pending+(d.pop||1)+held>m.limit))return false
  // The opted-in civilian workforce may skip a hall that cannot
  // currently produce a worker. Reuse the existing pure normal exit
  // probe, only after ordinary target, queue, cost and population checks.
  // Paid prior orders and every other training path remain unchanged.
  if(k==='worker'&&workerExitGuard&&(!w.orders(a).includes(k)||w.limitReason(p,k)||!w.spawn(a,k,true)))return false
  const before=a.q.length
  w.command(p.id,{kind:'train',ids:[a.id],what:k,x:0,y:0})
  if(a.q.length===before)return false
  queued.add(k);s.count[k]=n(k)+(d.specialistSquad?d.squad:1)
  return true
 }
 const ready=s.sites.filter(a=>!a.build&&!a.ghost&&a.hp>0)
 const halls=ready.filter(a=>a.k==='hq'||a.k==='townCenter')
 // ---- Workers and epochs
 const crew=m.crew=Math.min(m.keen?84:58,Math.floor(m.limit*(m.keen?.4:.36)))
 // A full treasury needs soldiers more than another farmhand.
 const glut=p.used>m.limit*.8&&[0,1,2].every(r=>p.stock[r]>m.want[r]*3)
 if(m.hold===types.ind.cost)train(governmentEraSite(w,p),'ind',null,1)
 else if(m.hold===types.avi.cost)train(governmentEraSite(w,p),'avi',null,1)
 for(const a of halls)if(n('worker')<(glut?crew*.7:crew)&&!(under&&s.workers.length>16))
  train(a,'worker',n('worker')<(m.economy===SCHOLAR&&m.studyGoal?scholarCrew(m):p.era?26:14)?null:m.hold,m.keen&&p.stock[0]>200?1:0)
 // ---- Research, one purchase at a time, once the basics are covered
 if(w.tick>=(m.studyAt||0)&&s.workers.length>=16&&!under){
  if(m.studyGoal){
   // The city's reserve is for this purchase, not a second copy of its cost.
   const k=m.studyGoal,d=types[k]
   const site=ready.find(a=>a.k===d.facility&&!a.q.length)
   if((m.economy!==SCHOLAR||m.hold?.every((v,r)=>p.stock[r]>=v))&&train(site,k,null)){m.studyAt=w.tick+(m.keen?40:90);m.studyGoal=null;m.hold=null;if(m.studyPlan?.key===k)delete m.studyPlan}
  }else study(w,p,m,s,ready,train,n)
 }

 // ---- Eyes and helpers
 const camp=ready.find(a=>a.k==='camp'&&!a.q.length),academy=ready.find(a=>a.k==='academy'&&!a.q.length)
 const garage=ready.find(a=>a.k==='garage'&&!a.q.length),pad=ready.find(a=>a.k==='heliport'&&!a.q.length)
 const foot=s.army.filter(u=>types[u.k].category==='Infantry').length,armor=s.army.filter(u=>types[u.k].armor).length
 if(!w.room.peace){
  if(n('dog')<(m.keen?2:1)&&w.tick>=(m.dogAt||900)&&s.workers.length>=11){if(train(ready.find(a=>a.k==='townCenter'&&!a.q.length),'dog'))m.dogAt=w.tick+(m.keen?500:900)}
 }
 // One-way drones are saved up for a strike of their own (warfare.mjs).
 if(offered(p.civ,'shahed')&&p.era===2&&!w.room.peace&&n('shahed')<(m.keen?8:5)&&p.stock[2]>350)train(ready.find(a=>a.k==='heliport'&&!a.q.length),'shahed')
 if(p.era===2&&p.tech.sensors&&n('operator')+types.operator.squad<=(m.keen?5:3)&&p.stock[0]>450)train(academy,'operator')
 if(p.era&&n('medic')+types.medic.squad<=Math.min(4,Math.floor(foot/18)))train(academy,'medic')
 if(p.era&&n('recovery')<Math.min(3,Math.floor(armor/10)))train(garage,'recovery')
 if(p.era&&!w.room.peace&&n('lift')<(w.islands?m.keen?4:3:m.style.raids>1.2?2:1)&&s.army.length>24)train(pad,'lift')
 if(w.islands){navy(w,p,m,s,ready,train,n,foot)}

 // ---- Fighting troops
 const mix=expected(w,m,p)
 // City buildings count a little, so the army can also break a town.
 const targets=merge(mix,new Map([['flats',1],['guard',1]]))
 const scarce=[0,1,2,3,4].map(r=>Math.max(.12,Math.min(2,Math.sqrt(((m.want[r]??(r===3?350:400))+200)/(p.stock[r]+200))*(p.stock[r]>(m.want[r]??400)*4?.4:1))))
 // Near the population limit every place has to go to a better unit.
 const crowd=p.used/m.limit,seat=crowd>.85?80:crowd>.6?45:22
 // Per soldier: one order of a squad brings several.
 const price=k=>(paid(p,k).reduce((t,v,r)=>t+v*[1,1,1.4,2,1][r]*scarce[r],0)+(types[k].pop||1)*seat)/(types[k].squad||1)
 const options=new Map()
 for(const a of ready)for(const k of spec(p,a.k).train){
  const d=types[k]
  if(options.has(k)||d.tech||!d.damage||d.civilian||d.sea||d.sub||['scout','engineer','operator','strikeDrone'].includes(k)||d.oneWay||!offered(p.civ,k)||requirement(p,d,types)||w.limitReason(p,k))continue
  // Scouts and carriers with a gun are not line units.
  // A landship or gunship that also carries (`like`) fights in the line.
  if(d.carry>=8&&!d.like||d.vision>=18&&d.damage<20)continue
  if((k==='bomber'||k==='heavyBomber')&&w.tick<(w.room.conquest?1200:4200))continue
  // Craft carry foot soldiers only, so an island army is mostly infantry
  // and aircraft, with fewer places left for troops that cannot cross.
  options.set(k,rating(k,targets,price)*m.style.bias(d)*(w.islands&&!d.air&&d.category!=='Infantry'?.72:1))
 }
 if(!options.size)return
 const top=Math.max(...options.values()),plan=new Map()
 let sum=0
 for(const [k,v] of options)if(v>top*.5){const share=Math.pow(v/top,3.2);plan.set(k,share);sum+=share}
 // Never rest on one kind: a cap keeps a mixed force that is hard to counter.
 for(const [k,v] of plan)plan.set(k,Math.min(.4,v/sum))
 // Some answer to aircraft always travels with the army, more once seen.
 const air=foes(m,e=>types[e.k].air&&armed(e)).length
 if(p.era)for(const k of ['aa','manpad','sam'])if(options.has(k))plan.set(k,Math.max(plan.get(k)||0,air?Math.min(.16,.05+air*.015):.035))
 // A stronger fictional vehicle roster can dominate the general budget
 // rating and eliminate even the best infantry specialist. As with the
 // existing air-counter floor, retain a small bounded option only after
 // scouting a substantial, dominant game class. Existing prices, legality,
 // queues, population and profitable mixed vehicle choices still apply.
 const knownFoot=foes(m,e=>!e.b&&armed(e)&&types[e.k].category==='Infantry').length
 const knownArmor=foes(m,e=>!e.b&&armed(e)&&types[e.k].armor).length
 for(const [k,count,other] of [['flamer',knownFoot,knownArmor],['rocket',knownArmor,knownFoot]])
  if(count>=4&&count>other*2&&count>air&&options.has(k))plan.set(k,Math.max(plan.get(k)||0,Math.min(.10,.035+count*.0015)))
 // Hand-to-hand troops: a few early, more against massed infantry, and never
 // a whole army of them. They die on the way to anything with a long gun.
 const melee=[...options.keys()].filter(k=>types[k].melee&&!types[k].breach).sort((a,b)=>options.get(b)-options.get(a)||(a<b?-1:1))
 const close=knownFoot>=8&&knownFoot>knownArmor*2?.16:p.era<1?.1:.05
 let hand=0
 for(const k of melee){const v=Math.min(plan.get(k)||0,close);plan.delete(k);if(v&&hand<close){plan.set(k,Math.min(v,close-hand));hand+=v}}
 if(melee.length&&hand<close*.5)plan.set(melee[0],close*.6)
 // Breachers open walls and buildings. A town worth taking needs a few.
 const walls=foes(m,e=>e.b&&!types[e.k].surface).length
 const pick=[...options.keys()].filter(k=>types[k].melee&&types[k].breach).sort((a,b)=>types[b].breach-types[a].breach)
 for(const k of pick)plan.set(k,Math.min(.1,Math.max(Math.min(plan.get(k)||0,.07),walls>=6?.06:.025)))
 // A nation's own specialty always has a place in its army.
 const national=new Set(trait(p,'units')||[])
 for(const k of national)if(options.has(k)&&!types[k].melee)plan.set(k,Math.max(plan.get(k)||0,.06))
 const own=[...national].find(k=>options.has(k)&&types[k].melee)
 if(own)plan.set(own,Math.max(plan.get(own)||0,.05))
 m.plan=plan
 let value=500
 for(const u of s.army)value+=worth(u.k)
 const owed=k=>(plan.get(k)||0)*value-n(k)*worth(k)
 const strength=s.army.reduce((t,u)=>t+(types[u.k].pop||1)/(types[u.k].squad||1),0),enemy=foes(m,e=>armed(e)&&!e.b).length
 // Early on an army only has to be big enough. Growth comes first.
 const quota=w.room.conquest?Infinity:Math.max(6+(s.age-1.5)*(m.keen?9:7),enemy*1.15+6)
 if(strength>quota&&p.stock[0]<900&&s.workers.length<crew*.9&&!under)return
 for(const a of ready){
  const list=spec(p,a.k).train.filter(k=>plan.has(k)&&!types[k].sea)
  if(w.islands&&!['airport','heliport'].includes(a.k)&&strength>m.limit*.45&&!under)continue
  if(!list.length||a.k==='airport'&&available(a)<1)continue
  const deep=s.age>8&&p.stock[a.k==='camp'||a.k==='academy'?0:2]>1500?2:0
  // The first of a nation's own kind goes to the head of the line.
  const turn=k=>national.has(k)&&!n(k)?99:owed(k)/worth(k)
  list.sort((x,y)=>turn(y)-turn(x))
  for(const k of list.slice(0,3)){
   if(owed(k)<=0&&p.stock[0]<700)break
   // Spare food buys guns, never a mob with clubs.
   if(types[k].melee&&owed(k)<=0)continue
   // Pocket change for a rifleman never holds up a refinery.
   const reserve=hold&&(paid(p,k)[4]||0)<=12?[...hold.slice(0,4),0]:hold
   if(train(a,k,reserve,deep))break
  }
  // A barracks with spare food keeps the ranks full.
  // A rifle squad takes 10 population at once, so it waits for room to spare.
  const spare=p.cap-p.used-p.pending
  if(a.k==='camp'&&!a.q.length&&p.stock[0]>Math.max(420,(hold?.[0]||0)+200)&&!m.plan.get('rifle'))train(a,options.get('mg')>options.get('rifle')&&spare>2||spare<types.rifle.pop+12?'mg':'rifle')
 }
}

function study(w,p,m,s,ready,train,n){
 const spare=k=>paid(p,k).every((v,r)=>!v||p.stock[r]-v>=(m.hold?.[r]||0)+(m.want[r]??250)*.2)
 const list=[]
 for(const a of ready){
  if(a.q.length&&!['camp','mill'].includes(a.k))continue
  for(const k of types[a.k].train){
   const d=types[k]
   if(!d.tech||p.tech[k]||requirement(p,d,types))continue
   let v=0
   if(d.program){
    const crew=d.resource===3?(p.fresh?14:0):s.workers.filter(u=>u.resource===d.resource&&['gather','return'].includes(u.job)).length
    v=crew/11
   }else if(d.line){
    if(d.tier!==tier(p,d.line)+1||tierKey(d.line,d.tier)!==k)continue
    v=(n(d.line)*worth(d.line)+(m.plan?.get(d.line)||0)*700)/1000
   }else v={tools:s.workers.length/13,guns:s.army.length/12,armorTech:s.army.filter(u=>types[u.k].armor).length/9,sensors:p.used>50?1.3:.3}[k]||0
   if(v>.75)list.push({a,k,v:v/Math.sqrt(worth(k)/300)})
  }
 }
 list.sort((x,y)=>y.v-x.v)
 for(const {a,k} of list.slice(0,4))if(spare(k)&&train(a,k,m.hold,1)){m.studyAt=w.tick+(m.keen?40:90);return}
}

function navy(w,p,m,s,ready,train,n,foot){
 const known=foes(m,e=>types[e.k].sea&&armed(e)),mix=new Map([['boat',1],['frigate',1],['ship',1],['guard',1]])
 for(const e of known)mix.set(e.k,(mix.get(e.k)||0)+1)
 const fleet=s.own.filter(u=>types[u.k].sea&&types[u.k].damage).length
 const most=Math.min(m.keen?30:22,3+s.age*(m.keen?1.8:1.4)),yard=ready.filter(a=>['port','shipyard'].includes(a.k)&&a.q.length<(p.stock[2]>1500?2:1)),deep=p.stock[2]>1500?1:0
 for(const a of yard){
  if(a.k==='port'&&!w.room.peace&&fleet>=2&&n('landing')<Math.min(m.keen?11:8,2+s.age*.55)&&n('landing')*13<foot+8){if(train(a,'landing',m.hold,deep))continue}
  if(fleet>=most)continue
  const list=types[a.k].train.filter(k=>types[k].sea&&types[k].damage&&!requirement(p,types[k],types))
   .map(k=>[rating(k,mix)*(1-.09*n(k)),k]).sort((x,y)=>y[0]-x[0])
  for(const [,k] of list.slice(0,3))if(train(a,k,m.hold,deep))break
 }
}
