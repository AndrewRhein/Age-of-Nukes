// Civic initiatives are the civilian counterpart to a spellbook: developing
// a town earns credits to call on temporary emergency support. All numbers
// are match rules, and the state is plain data so replays and saves preserve it.
export const CAP=8,MINUTE=600
export const POWERS=Object.freeze({
 civicRelief:{cost:2,cooldown:900,supplies:[140,100,0,0,0]},
 civicSettlers:{cost:1,cooldown:1200,workers:3},
 civicRenewal:{cost:3,cooldown:1500,sites:4,fraction:.25},
})
export const seatOfGovernment=u=>u&&u.hp>0&&!u.build&&!u.plan&&['hq','townCenter'].includes(u.k)
export const housingRoom=p=>Math.max(0,p.cap-p.used-p.pending)
export function rate(p){
 if(p.dead||p.forfeit||!(p.sites.hq||p.sites.townCenter))return 0
 const homes=(p.sites.home||0)+3*(p.sites.flats||0)+2*(p.residentialWings||0)
 const business=Math.min(homes,3*(p.sites.office||0))
 // Flat base means a small recovering village is not permanently denied aid.
 // Existing housing supports more credits; empty office spam does not.
 return Math.min(4,1+Math.floor((homes+business)/6))
}
// Municipal renewal restores civilian services, never military units,
// defensive buildings, government seats or unfinished plans.
const CIVILIAN_SITES=new Set(['home','flats','office','farm','lumber','mine','market','university'])
const damagedSite=(u,p)=>u.i===p.id&&u.hp>0&&u.hp<u.max&&!u.build&&!u.plan&&CIVILIAN_SITES.has(u.k)
const initial=()=>({credits:0,carry:0,ready:{}})
const state=p=>p.civic??=initial()
export function advance(w,p){
 const s=state(p),gain=rate(p)
 if(s.credits>=CAP){s.carry=0;return}
 s.carry+=gain
 if(s.carry>=MINUTE){
  s.credits=Math.min(CAP,s.credits+Math.floor(s.carry/MINUTE))
  s.carry=s.credits===CAP?0:s.carry%MINUTE
 }
}
export function blocked(w,p,key,s=p.civic??initial()){
 if(!Object.hasOwn(POWERS,key))return 'Unknown initiative.'
 if(!rate(p))return 'Requires a completed headquarters or town center.'
 const power=POWERS[key],remaining=Math.max(0,(s.ready[key]||0)-w.tick)
 if(remaining)return 'Ready in '+Math.ceil(remaining/10)+' seconds.'
 if(s.credits<power.cost)return 'Need '+power.cost+' civic credit'+(power.cost===1?'':'s')+'.'
 if(key==='civicSettlers'&&housingRoom(p)<1)return 'Housing full, including queued workers.'
 if(key==='civicRenewal'&&!w.owned.some(u=>damagedSite(u,p)))return 'No damaged completed civilian services.'
 return ''
}
export function report(w,p){
 const s=p.civic??initial(),perMinute=rate(p)
 return {credits:s.credits,cap:CAP,progress:s.carry/MINUTE,rate:perMinute,
  powers:Object.fromEntries(Object.entries(POWERS).map(([k,d])=>[k,{
   cost:d.cost,remaining:Math.max(0,(s.ready[k]||0)-w.tick),blocked:blocked(w,p,k,s)}]))}
}

export function invoke(w,p,seat,key){
 if(!Object.hasOwn(POWERS,key))return false
 if(!seatOfGovernment(seat)||seat.i!==p.id){w.note(p.id,'Select your completed headquarters or town center.');return false}
 const s=state(p),why=blocked(w,p,key,s)
 if(why){w.note(p.id,why);return false}
 const power=POWERS[key]
 let used=power.cost
 if(key==='civicRelief'){
  power.supplies.forEach((amount,r)=>{
   if(!amount)return
   p.stock[r]+=amount
   p.record.income+=amount
   w.results?.earn(p.id,r,amount)
  })
  w.note(p.id,'Civilian relief arrived: 140 Food and 100 Timber.')
 }else if(key==='civicRenewal'){
  // Prefer the most damaged sites, with a stable ID tie-break; repair only
  // a bounded number and never overheal. The normal economy still matters.
  const sites=w.owned.filter(u=>damagedSite(u,p)).sort((a,b)=>a.hp*b.max-b.hp*a.max||a.id-b.id).slice(0,power.sites)
  for(const site of sites)site.hp=Math.min(site.max,site.hp+Math.ceil(site.max*power.fraction))
  w.note(p.id,'Municipal renewal restored '+sites.length+' civilian site'+(sites.length===1?'':'s')+'.')
 }else{
  const count=Math.min(power.workers,s.credits,housingRoom(p))
  used=0
  // Use the ordinary worker exit and rally order. Never teleport onto
  // blocked or water cells, or spend credits for a worker that cannot leave.
  for(let j=0;j<count;j++){
   if(!w.spawn(seat,'worker'))break
   used++
  }
  if(!used){w.note(p.id,'The town center exit is blocked. Clear a path and try again.');return false}
  w.recount()
  w.note(p.id,used+' visiting worker'+(used===1?' has':'s have')+' joined your town.')
 }
 s.credits-=used
 s.ready[key]=w.tick+power.cooldown
 return true
}

// Computer towns use the same credits and exit constraints only when in
// genuine need. Do not change an ordinary opening or buy around their plan.
export function aidComputer(w,p){
 if(w.tick%200!==p.id%200||!p.civic?.credits||!rate(p))return
 const workers=w.owned.reduce((n,u)=>n+Number(u.i===p.id&&u.k==='worker'&&u.hp>0),0)
 const key=workers<5&&!blocked(w,p,'civicSettlers')?'civicSettlers':
  p.stock[0]<40&&p.stock[1]<40&&!blocked(w,p,'civicRelief')?'civicRelief':null
 if(!key)return
 const seat=w.owned.find(u=>u.i===p.id&&seatOfGovernment(u))
 if(seat)invoke(w,p,seat,key)
}
