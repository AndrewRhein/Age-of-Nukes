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
 return !!hero&&hero.k==='president'&&hero.hp>0&&!hero.inside&&!w.players[hero.i].dead&&hero.job==='idle'&&rested(w,hero)
}

// Called immediately before a genuine delivery empties the worker's cargo.
// Return the unlocked Food/Timber stewardship bonus, using the rank before
// this trip's XP. Bonus resources never themselves generate XP or commission.
// Market sales, gifts, oil flow and cancelled orders cannot generate XP.
// Partial resource piles contribute proportionally instead of rewarding the
// number of trips. No simulation RNG is consumed.
export function mentorDelivery(w,worker){
 const p=w.players[worker.i]
 if(worker.k!=='worker'||worker.job!=='return'||worker.hp<=0||worker.inside||!(worker.cargo>0)||!p||p.dead)return 0
 if(p.heroXp>=thresholds.at(-1)&&worker.carry!==0&&worker.carry!==1)return 0
 const hero=w.active.find(u=>u.i===worker.i&&mentoring(w,u)&&close(u,worker))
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
