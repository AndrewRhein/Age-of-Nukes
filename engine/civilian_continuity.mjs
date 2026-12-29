// Preserve voluntary worker assignments in ordinary local fictional RTS
// city planning. Existing gathering, construction, movement and payments
// remain authoritative. No noncivilian unit or weapon behavior.
import {workTicks} from './gathering.mjs'
import {localEconomicProfile} from './economic_personality.mjs'
export const CIVILIAN_SITES=new Set(['hq','home','flats','office','farm','field','lumber','mine','market','university','townCenter','road','pipe','oil','refinery'])
const ELECTIVE=new Set(['home','flats','office','market','university','townCenter'])
export const localContinuity=(w,p)=>!!p?.bot&&localEconomicProfile(w.room)

// Raw natural deposits store the ongoing labor in the worker. Fields
// retain crop labor on the plot itself and are deliberately excluded.
export function rawProgress(w,u){
 if(u.k!=='worker'||u.job!=='gather'||u.cargo||!Number.isFinite(u.busy)||u.busy<=0||![0,1,2].includes(u.resource))return 0
 const src=w.ids[u.source]
 if(src?.k!=='supply'||src.hp<=0||src.stock<=0||src.r!==u.resource)return 0
 return Math.min(1,u.busy/workTicks(w.players[u.i],u.resource))
}
// A bounded preference, not a restriction: compare travel distance with
// already invested raw labor. When no alternative exists a worker can
// still be assigned immediately, especially to essential city projects.
export const laborPenalty=(w,u,k)=>CIVILIAN_SITES.has(k)&&localContinuity(w,w.players[u.i])?10*rawProgress(w,u):0
export function canDefer(w,p,k,critical=false){
 if(!localContinuity(w,p)||critical||!ELECTIVE.has(k))return false
 // Housing that is already tight keeps the immediate dispatch. This is
 // only spare/elective investment, not a change to the housing priority.
 return !['home','flats'].includes(k)||p.cap-p.used-p.pending>=8
}
export const nearComplete=(w,u)=>rawProgress(w,u)>=.75
export function queuedCivilianSites(w,u){
 const out=[]
 for(const entry of u.route||[]){
  for(const id of entry.sites||[]){
   const o=w.ids[id]
   if(o?.i===u.i&&o.hp>0&&o.build&&CIVILIAN_SITES.has(o.k))out.push(id)
  }
  if(entry.repair&&entry.id){
   const o=w.ids[entry.id]
   if(o?.i===u.i&&o.hp>0&&o.build&&CIVILIAN_SITES.has(o.k))out.push(o.id)
  }
 }
 return out
}
