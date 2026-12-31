// Original, civilian-only local scenario progression. No network commands,
// RNG, free supplies, new worker orders, or changes to civic/hero credits.
import {workTicks} from './gathering.mjs'
import {magicEnabled} from './match_options.mjs'
import {types} from './roster.mjs'
import {ceiling} from './commander.mjs'
export const MILESTONES=Object.freeze([100,250,450,700,1000])
export const POWERS=Object.freeze({
 harvest:Object.freeze({cost:1,need:null,duration:300,cooldown:900}),
 mason:Object.freeze({cost:2,need:'harvest',duration:200,cooldown:1000}),
 renewal:Object.freeze({cost:2,need:'harvest',duration:0,cooldown:1200})
})
export const EXTENDED_MILESTONES=Object.freeze([...MILESTONES,1350,1800,2300,2900,3600])
export const EXPANDED=Object.freeze({...POWERS,
 workshop:Object.freeze({cost:3,need:'mason',duration:250,cooldown:1200}),
 wayfarer:Object.freeze({cost:2,need:'renewal',duration:0,cooldown:1800})
})
const CIVILIAN_SITES=new Set(['home','flats','office','farm','field','lumber','mine','market','university','oil','refinery'])
const title={harvest:'Harvest Blessing',mason:"Mason's Circle",renewal:'Ward of Renewal',workshop:'Workshop Chorus',wayfarer:'Wayfarer Call'}
const standard=room=>!!room&&magicEnabled(room)&&!room.code&&!room.scenario&&!room.city&&!room.front&&!room.stress&&!room.deathMatch&&!room.conquest&&!room.regicide&&
 (room.mode==null||room.mode===0)&&['conquest','hq','time','prosperity'].includes(room.victory??'conquest')
export const expandedRoom=room=>standard(room)&&room.expandedPowerbook===true
export const powerbookRoom=room=>standard(room)&&(!room.watch||expandedRoom(room))
const supported=(w,p)=>!!p&&powerbookRoom(w.room)&&(expandedRoom(w.room)||p.id===0&&!p.bot)
const milestones=w=>expandedRoom(w.room)?EXTENDED_MILESTONES:MILESTONES
const powers=w=>expandedRoom(w.room)?EXPANDED:POWERS
const empty=()=>({rawMilli:0,unlocked:{},ready:{},until:{},event:null})
const state=p=>p.influence??=empty()
const earned=(w,s)=>milestones(w).filter(v=>s.rawMilli>=v*1000).length
const balance=(w,s)=>earned(w,s)-Object.keys(powers(w)).reduce((n,k)=>n+(s.unlocked[k]?powers(w)[k].cost:0),0)
const living=(w,p)=>supported(w,p)&&!p.dead&&!p.forfeit&&w.win===-1
const governor=u=>u.hp>0&&!u.build&&!u.plan&&(u.k==='hq'||u.k==='townCenter')
const patient=(u,p)=>u.i===p.id&&u.k==='worker'&&u.hp>0&&u.hp<u.max&&!u.inside&&!u.defending
const halls=(w,p)=>w.owned.filter(u=>u.i===p.id&&governor(u)).sort((a,b)=>a.id-b.id)
const vacancy=(w,p)=>Math.floor((Math.min(p.cap,p.bot?ceiling(w,p):p.cap)-p.used-p.pending)/(types.worker.pop||1))
const exitHall=(w,p)=>halls(w,p).find(u=>w.spawn(u,'worker',true))
const time=(ticks)=>Math.ceil(ticks/10)+'s'

// Called only on actual raw worker cargo return, before mentor bonuses.
// The base cargo can be fractional when a natural deposit empties. The
// fixed integer milli-units avoid any new floating-point progress drift.
export function earnRaw(w,p,u){
 if(!living(w,p)||p.god||u.i!==p.id||u.k!=='worker'||u.job!=='return'||u.hp<=0||u.inside||![0,1,2].includes(u.carry)||!Number.isFinite(u.cargo)||u.cargo<=0)return
 const s=state(p)
 s.rawMilli=Math.min(milestones(w).at(-1)*1000,s.rawMilli+Math.round(u.cargo*1000))
}
function availability(w,p){
 if(!living(w,p))return expandedRoom(w.room)?'Powerbook is available only in an active Standard match.':'Powerbook is available only in active Standard Solo.'
 if(!(p.sites.hq||p.sites.townCenter))return 'Requires a completed headquarters or town center.'
 return ''
}
function reason(w,p,k,s,unlock){
 const blocked=availability(w,p);if(blocked)return blocked
 const d=powers(w)[k];if(!d)return 'Unknown power.'
 if(unlock){
  if(p.god)return 'Temporarily unlocked in God mode.'
  if(s.unlocked[k])return 'Already unlocked.'
  if(d.need&&!s.unlocked[d.need])return 'Unlock '+title[d.need]+' first.'
  if(balance(w,s)<d.cost)return 'Need '+d.cost+' Influence point'+(d.cost===1?'':'s')+'.'
 }else{
  if(!p.god&&!s.unlocked[k])return 'Unlock this power first.'
  const left=p.god?0:Math.max(0,(s.ready[k]||0)-w.tick)
  if(left)return 'Ready in '+time(left)+'.'
  if(k==='renewal'&&!w.owned.some(u=>patient(u,p)))return 'No injured eligible civilian workers.'
  if(k==='wayfarer'){
   if(vacancy(w,p)<1)return 'No free population after queued units.'
   if(!exitHall(w,p))return 'No available civilian hall exit.'
  }
 }
 return ''
}
// God mode never spends/gives Influence or installs permanent unlocks.
// Transient cheat buffs are separate from paid/earned spells and cease on exit.
export function godTransition(p,on){
 if(!on&&p.influence){
  delete p.influence.godUntil
  if(p.influence.event?.god)p.influence.event=null
 }
}
const activeUntil=(p,s,k)=>Math.max(s.until[k]||0,p.god?s.godUntil?.[k]||0:0)
export function report(w,p){
 if(!supported(w,p))return null
 const s=p.influence??empty(),n=earned(w,s),m=milestones(w),next=m[n]??0,from=m[n-1]??0
 const raw=s.rawMilli/1000
 return {...expandedRoom(w.room)?{expanded:true,readOnly:!!w.room.watch,seat:p.id}: {},points:balance(w,s),...p.god?{unlimited:true}:{},earned:n,max:m.length,raw,next,progress:next?Math.max(0,Math.min(1,(raw-from)/(next-from))):1,
  powers:Object.fromEntries(Object.entries(powers(w)).map(([k,d])=>[k,{cost:d.cost,need:d.need,unlocked:!!p.god||!!s.unlocked[k],remaining:p.god?0:Math.max(0,(s.ready[k]||0)-w.tick),active:Math.max(0,activeUntil(p,s,k)-w.tick),unlockBlocked:reason(w,p,k,s,true),castBlocked:reason(w,p,k,s,false)}])),
  ...s.event&&w.tick-s.event.tick<24?{event:s.event}:{}}
}
export function act(w,p,what){
 if(typeof what!=='string')return false
 const [action,k,...rest]=what.split(':');if(rest.length||!(action==='unlock'||action==='cast')||!Object.hasOwn(powers(w),k)||!supported(w,p))return false
 const previous=p.influence??empty(),why=reason(w,p,k,previous,action==='unlock')
 if(why){w.note(p.id,why);return false}
 const d=powers(w)[k]
 if(action==='unlock'){
  state(p).unlocked[k]=true
  w.note(p.id,title[k]+' permanently unlocked.')
  return true
 }
 const hq=w.owned.find(u=>u.i===p.id&&governor(u));if(!hq)return false
 let markers=[[hq.x,hq.y]]
 if(k==='renewal'){
  const injured=w.owned.filter(u=>patient(u,p)).sort((a,b)=>a.hp*b.max-b.hp*a.max||a.id-b.id).slice(0,6)
  if(!injured.length)return false
  for(const u of injured)u.hp=Math.min(u.max,u.hp+u.max*.25)
  markers=injured.map(u=>[u.x,u.y])
 }
 if(k==='workshop'){
  const working=halls(w,p).filter(u=>u.q[0]?.k==='worker').slice(0,6)
  if(working.length)markers=working.map(u=>[u.x,u.y])
 }
 if(k==='wayfarer'){
  markers=[]
  const count=Math.min(2,vacancy(w,p))
  for(let j=0;j<count;j++){
   const hall=exitHall(w,p);if(!hall)break
   const worker=w.spawn(hall,'worker');if(!worker)break
   markers.push([worker.x,worker.y])
  }
  if(!markers.length)return false
  // Ordinary spawn already follows hall rally, and uses normal exit search.
  // Recount reserves live population immediately before any next orders.
  w.recount()
 }
 const s=state(p)
 if(s.unlocked[k])s.ready[k]=w.tick+d.cooldown
 if(d.duration){
  if(p.god)(s.godUntil??={})[k]=w.tick+d.duration
  else s.until[k]=w.tick+d.duration
 }
 s.event={key:k,tick:w.tick,markers,...p.god?{god:true}:{}}
 w.note(p.id,title[k]+(k==='renewal'?`: restored ${markers.length} civilian worker${markers.length===1?'':'s'}.`:k==='wayfarer'?`: welcomed ${markers.length} civilian worker${markers.length===1?'':'s'}.`:' activated.'))
 return true
}
// Keep normal rates identical when inactive. Relative +25% (time ÷1.25)
// uses the existing selected pace/technology before rounding to game ticks.
const active=(w,p,key)=>!!p.influence&&activeUntil(p,p.influence,key)>w.tick&&living(w,p)
export function gatheringRate(w,p,r,u){
 return [0,1,2].includes(r)&&u.k==='worker'&&u.i===p.id&&u.hp>0&&!u.inside&&!u.defending&&active(w,p,'harvest')?1.25:1
}
export function gatheringTicks(w,p,r){
 const ticks=workTicks(p,r)
 return [0,1,2].includes(r)&&active(w,p,'harvest')?Math.ceil(ticks/1.25):ticks
}
export function masonLabor(w,p,u,site){
 if(!active(w,p,'mason')||u.k!=='worker'||u.i!==p.id||u.hp<=0||u.inside||u.defending||site.i!==p.id||!site.build||site.plan||!CIVILIAN_SITES.has(site.k))return 1
 return 1.5
}

// Only a worker at the front of a completed hall's ordinary paid queue.
// The queue serial, paid reservation, blocked exit and refund rules stay intact.
export function workerTraining(w,p,u){
 return u.q?.[0]?.k==='worker'&&u.i===p.id&&governor(u)&&active(w,p,'workshop')?1.5:1
}

// Deterministic local option, invoked on the regular bot planning turn.
// No redirection of worker orders, extra resources, or hidden map knowledge.
export function aidComputer(w,p){
 if(!p.bot||!expandedRoom(w.room)||!living(w,p)||p.god||!p.influence)return
 const s=p.influence,own=w.owned.filter(u=>u.i===p.id&&u.hp>0),workers=own.filter(u=>u.k==='worker'&&!u.inside&&!u.defending)
 const can=(k,unlock)=>!reason(w,p,k,s,unlock)
 const injured=workers.filter(u=>patient(u,p))
 const gathering=workers.filter(u=>u.job==='gather'&&[0,1,2].includes(u.resource)).length
 const building=workers.filter(u=>u.job==='build'&&w.ids[u.target]?.build&&CIVILIAN_SITES.has(w.ids[u.target]?.k)).length
 const queued=own.reduce((n,u)=>n+(u.q?.filter(q=>q.k==='worker').length||0),0)
 const target=Math.max(8,Math.min(40,p.mind?.crew||20))
 const needWorkers=workers.length+queued<target-1
 const need={harvest:gathering>=3,mason:building>=2,renewal:injured.length>=2||injured.some(u=>u.hp<=u.max*.5),workshop:own.some(u=>governor(u)&&u.q[0]?.k==='worker'&&u.q[0].left>=30),wayfarer:needWorkers&&vacancy(w,p)>0}
 // Early economy root, then relevant city branches; eventually spend on
 // available branches, never spend points on repeated casts.
 const candidates=['harvest',...(need.renewal||need.wayfarer?['renewal','mason']:['mason','renewal']),...(need.wayfarer?['wayfarer','workshop']:['workshop','wayfarer'])]
 for(const k of candidates)if(!s.unlocked[k]&&can(k,true)){w.command(p.id,{kind:'powerbook',what:'unlock:'+k,ids:[],x:0,y:0,target:0});break}
 // At most one confirmed cast per planning turn; severe injury and free
 // staffing first, then gathering and construction only with current jobs.
 for(const k of ['renewal','wayfarer','harvest','mason','workshop'])if(s.unlocked[k]&&need[k]&&can(k,false)){w.command(p.id,{kind:'powerbook',what:'cast:'+k,ids:[],x:0,y:0,target:0});break}
}
