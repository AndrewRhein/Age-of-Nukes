// Optional local fictional RTS civilian economy preferences. These do not
// select an armed style, change player strengths, or create any resources.
export const AUTO=0, BUILDER=1, SCHOLAR=2, MERCHANT=3
export const ECONOMY_NAMES=Object.freeze(['Automatic','Builder','Scholar','Merchant'])
export const economicChoice=value=>Number.isInteger(value)&&value>=BUILDER&&value<=MERCHANT?value:AUTO
export const localEconomicProfile=room=>!!room&&!room.code&&!room.scenario&&!room.city&&!room.front&&!room.stress&&!room.deathMatch&&!room.conquest&&!room.regicide&&
 (room.mode==null||room.mode===0)&&['conquest','hq','time','prosperity'].includes(room.victory??'conquest')
export function normalizedEconomies(values,players){
 if(!Array.isArray(values))return []
 const out=players.map((p,i)=>p.bot?economicChoice(values[i]):AUTO)
 return out.some(Boolean)?out:[]
}
export const economyFor=(room,p)=>p?.bot&&localEconomicProfile(room)&&Array.isArray(room.aiEconomy)?economicChoice(room.aiEconomy[p.id]):AUTO
// The emergency reserve covers the next paid worker and avoids consuming
// the last few materials on elective housing/trade investment. Current
// higher-priority project reserves still take precedence.
export function electiveReserve(m,extra=[60,80,40,0,80]){
 return extra.map((v,r)=>Math.max(v,m.hold?.[r]||0))
}
export function scholarCrew(m){
 // A capped 50-seat growth plan has 18 workers, so allow a modest useful
 // study at that mature workforce. Large towns wait until 24 workers.
 return Math.max(18,Math.min(24,Math.floor((m.limit||100)*.36)))
}
export const SCHOLAR_FOOD=60
