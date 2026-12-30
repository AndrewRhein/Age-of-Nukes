// Fictional leader spell readiness. Do not mutate the ordinary ready tick
// for a temporary cheat overlay. Accepted casts still set the normal clock.
export const STRIKE_COOLDOWN=1200
export const strikeRemaining=(w,p,u)=>p.god?0:Math.max(0,u.cd||0,(p.strikeReady||0)-w.tick)
const MAX_SUPPORT=8
export function strikeBlocked(w,p,u){
 if(!u||u.k!=='president'||u.i!==p.id||u.hp<=0||u.inside||p.dead||p.forfeit||w.win!==-1)return 'Select your own field hero.'
 if(strikeRemaining(w,p,u))return 'Ready in '+Math.ceil(strikeRemaining(w,p,u)/10)+' seconds.'
 if(w.owned.filter(a=>a.i===p.id&&a.hp>0&&a.support).length>=MAX_SUPPORT)return 'Support limit reached; wait for an earlier strike to finish.'
 return ''
}
