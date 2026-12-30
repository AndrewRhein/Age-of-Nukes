// Fictional civilian leadership, shared by every hero model. Experience is
// earned from resources that actually reach a drop-off beside a resting hero;
// it remains with the player's hero identity when a replacement is trained.
const thresholds=Object.freeze([0,75,225,450])
const recovery=Object.freeze([.5,1,1.5,2])
const stewardship=Object.freeze([0,5,10,15])
const RADIUS=7,MAX_WORKERS=6,QUIET_TICKS=50,PULSE=10
const close=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2<=RADIUS**2
const rested=(w,u)=>w.tick-(u.hit??-Infinity)>=QUIET_TICKS

export function leadership(p){
 const xp=Math.min(thresholds.at(-1),Math.max(0,p.heroXp||0))
 let i=thresholds.length-1
 while(xp<thresholds[i])i--
 return {level:i+1,xp,from:thresholds[i],next:thresholds[i+1]??0,rate:recovery[i],stewardship:stewardship[i],radius:RADIUS,maxWorkers:MAX_WORKERS}
}

export function mentoring(w,hero){
 return !!hero&&hero.k==='president'&&hero.hp>0&&!hero.inside&&!w.players[hero.i].dead&&hero.job==='idle'&&!hero.move&&w.tick-(hero.fired??-Infinity)>=QUIET_TICKS&&rested(w,hero)
}

// Called immediately before a genuine delivery empties the worker's cargo.
// Return the unlocked Food/Timber stewardship bonus, using the rank before
// this trip's XP. Bonus resources never themselves generate XP or commission.
// Market sales, gifts, oil flow and cancelled orders cannot generate XP.
// Partial resource piles contribute proportionally instead of rewarding the
// number of trips. No simulation RNG is consumed.
// Active membership is a snapshot replaced on each recount. Keep only
// hero references in that same order; eligibility, ownership and distance
// are still checked against the live object for every delivery. The index
// is derived, so clones and older saves can rebuild it on demand.
const activeHeroes=new WeakMap()
export function indexActiveHeroes(active,heroes){activeHeroes.set(active,heroes)}
function heroesIn(active){
 let heroes=activeHeroes.get(active)
 if(!heroes){heroes=active.filter(u=>u.k==='president');indexActiveHeroes(active,heroes)}
 return heroes
}

export function mentorDelivery(w,worker){
 const p=w.players[worker.i]
 if(worker.k!=='worker'||worker.job!=='return'||worker.hp<=0||worker.inside||!(worker.cargo>0)||!p||p.dead)return 0
 if(p.heroXp>=thresholds.at(-1)&&worker.carry!==0&&worker.carry!==1)return 0
 const hero=heroesIn(w.active).find(u=>u.i===worker.i&&mentoring(w,u)&&close(u,worker))
 if(!hero)return 0
 const bonus=worker.carry===0||worker.carry===1?worker.cargo*leadership(p).stewardship/100:0
 p.heroXp=Math.min(thresholds.at(-1),(p.heroXp||0)+worker.cargo)
 return bonus
}

// Once per game second, group the few wounded workers by seat in one pass.
// When more than six need care, help the lowest health fraction first, then
// the lowest stable ID. Never stack with hospital care on the same tick.
// Only workers recover, not heroes or combat units or allied players' workers.
export function mentorPulse(w){
 if(w.tick%PULSE)return
 const leaders=new Map(),patients=new Map()
 for(const u of w.active){
  if(mentoring(w,u))leaders.set(u.i,u)
  else if(u.k==='worker'&&u.hp>0&&u.hp<u.max&&!u.inside&&!u.defending&&u.treated!==w.tick&&rested(w,u)){
   if(!patients.has(u.i))patients.set(u.i,[])
   patients.get(u.i).push(u)
  }
 }
 for(const [seat,hero] of leaders){
  const list=patients.get(seat)?.filter(u=>close(hero,u))
  if(!list?.length)continue
  list.sort((a,b)=>a.hp/a.max-b.hp/b.max||a.id-b.id)
  const rate=leadership(w.players[seat]).rate
  for(const u of list.slice(0,MAX_WORKERS)){
   u.hp=Math.min(u.max,u.hp+rate)
   u.treated=w.tick
  }
 }
}

// Community Workday is a voluntary, temporary civic construction boost.
// No new orders, resources, structures, repair ticks or unit movement.
// Keep this list narrow: armed government buildings are intentionally excluded.
const WORKDAY_SITES=new Set(['home','flats','office','farm','field','lumber','mine','market','university','oil','refinery'])
const WORKDAY_DURATION=200,WORKDAY_COOLDOWN=1500,WORKDAY_RATE=1.5
const workdayRemaining=(w,p,h)=>h?.hp>0&&p.workday?.hero===h.id?Math.max(0,p.workday.until-w.tick):0

function workdayBlocked(w,p,hero){
 if(!hero||hero.k!=='president'||hero.i!==p.id||hero.hp<=0||hero.inside||p.dead||p.forfeit)return 'Select your own field hero.'
 if(!p.god&&leadership(p).level<2)return 'Leadership level 2 required.'
 if(workdayRemaining(w,p,hero))return 'Community Workday is already underway.'
 const cooldown=p.god?0:Math.max(0,(p.workday?.ready||0)-w.tick)
 if(cooldown)return 'Ready in '+Math.ceil(cooldown/10)+' seconds.'
 if(!mentoring(w,hero))return 'Stop and stay safe for five seconds.'
 return ''
}

export function workdayStatus(w,p,hero){
 const remaining=workdayRemaining(w,p,hero)
 return {remaining,cooldown:p.god?0:Math.max(0,(p.workday?.ready||0)-w.tick),
  active:!!remaining&&mentoring(w,hero),blocked:workdayBlocked(w,p,hero)}
}

export function startWorkday(w,p,hero){
 const blocked=workdayBlocked(w,p,hero)
 if(blocked){w.note(p.id,blocked);return false}
 p.workday={hero:hero.id,until:w.tick+WORKDAY_DURATION,ready:w.tick+WORKDAY_COOLDOWN}
 w.note(p.id,'Community Workday: nearby civilian construction +50% for 20 seconds.')
 return true
}

// Called only AFTER the real labor engine confirms this worker can build.
// Store absolute game ticks and the original hero ID on the player: replays,
// saves and replacement heroes cannot restart or duplicate the power.
export function workdayLabor(w,p,worker,site){
 const day=p.workday
 if(!day||day.until<=w.tick||worker.k!=='worker'||worker.i!==p.id||worker.hp<=0||worker.inside||worker.defending||
  site.i!==p.id||!site.build||site.plan||!WORKDAY_SITES.has(site.k))return 1
 const hero=w.ids[day.hero]
 return hero?.i===p.id&&mentoring(w,hero)&&close(hero,worker)?WORKDAY_RATE:1
}
