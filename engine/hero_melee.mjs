// Fictional RTS basic contact attack. Hero strike/ability readiness is a
// separate player timer; neither a punch nor a wildlife interaction can
// consume that readiness or inherit its much longer cooldown.
import {types} from './roster.mjs'
export const heroMeleeTarget=k=>['worker','president','prophet','invoker'].includes(k)||types[k]?.category==='Infantry'
export const attackCooldown=(w,u)=>u.k==='president'?Math.max(0,(u.heroMeleeReady||0)-w.tick):u.cd||0
export function startAttackCooldown(w,u,delay){
 if(u.k==='president')u.heroMeleeReady=w.tick+delay
 else u.cd=delay
}
