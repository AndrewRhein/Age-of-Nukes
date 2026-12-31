// The field hero is a non-combat leader. Hero strike readiness is a
// separate player timer, and ordinary target commands are rejected.
// Kept as a compatibility predicate for older callers. The current hero
// has no basic weapon, so no target is legal for ordinary contact attacks.
export const heroMeleeTarget=_k=>false
export const attackCooldown=(w,u)=>u.k==='president'?Math.max(0,(u.heroMeleeReady||0)-w.tick):u.cd||0
export function startAttackCooldown(w,u,delay){
 if(u.k==='president')u.heroMeleeReady=w.tick+delay
 else u.cd=delay
}
