// Cosmetic match feedback; HP and all status durations remain authoritative
// in their original mechanics. Snapshot only units the seat already sees.
export const HEAL_FLASH_TICKS=15
export const FURY=1, LABOR=2, SHIELD=4, HUSH=8, TIDE=16
export function healWithFeedback(w,u,amount){
 const hp=u.hp
 u.hp=Math.min(u.max,hp+amount)
 if(u.hp>hp)u.effectHealAt=w.tick
}
export function feedbackRows(w,visibleRows,seat,watch,allowInvocation,protectedAt){
 const out=[]
 for(const row of visibleRows){
  const u=w.ids[row[0]]
  if(!u||u.hp<=0||u.inside||u.plan||u.build||u.support)continue
  let mask=(u.battleFury>w.tick?FURY:0)|(u.battleLabor>w.tick?LABOR:0)|(u.battleShield>w.tick?SHIELD:0)
  // Invocations previously exposed these reports only to the owner.
  if(allowInvocation&&!watch&&u.i===seat){
   const inv=(u.invocationHushUntil>w.tick?HUSH:0)|(u.invocationTideUntil>w.tick?TIDE:0)
   if(inv&&!protectedAt(w,u))mask|=inv
  }
  const heal=Number.isInteger(u.effectHealAt)&&u.effectHealAt<=w.tick&&w.tick-u.effectHealAt<HEAL_FLASH_TICKS
  if(heal)out.push([u.id,mask,u.effectHealAt])
  else if(mask)out.push([u.id,mask])
 }
 return out
}
