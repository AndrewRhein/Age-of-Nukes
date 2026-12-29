// Optional local scenario adjustments. For starting stock, the normal opening and global
// resources dropdown are resolved first; only the starting stock is scaled.
export const percent=value=>Number.isInteger(value)&&value>=25&&value<=400?value:100
export const localHandicaps=room=>!room.code&&!room.city&&!room.front&&!room.stress&&!room.deathMatch
export function normalizedHandicaps(values,count){
 if(!Array.isArray(values))return []
 const rates=Array.from({length:count},(_,i)=>percent(values[i]))
 return rates.some(v=>v!==100)?rates:[]
}

// Optional local AI population *planning* target; zero keeps the historical
// seat-count ceiling. Human and fixed/online matches ignore overrides.
export const aiTarget=value=>[50,100,200,300,400,500].includes(value)?value:0
export function normalizedAiTargets(values,players){
 if(!Array.isArray(values))return []
 const targets=players.map((p,i)=>p.bot?aiTarget(values[i]):0)
 return targets.some(Boolean)?targets:[]
}

// Optional starting civilian workforce. Zero preserves the eight-worker opening.
export const workerTarget=value=>[3,5,12,16,20].includes(value)?value:0
export function normalizedWorkers(values,count){
 if(!Array.isArray(values))return []
 const targets=Array.from({length:count},(_,i)=>workerTarget(values[i]))
 return targets.some(Boolean)?targets:[]
}

// Only an ordinary local opening may choose distinct start epochs. Fixed
// and special scenarios keep their normal script and research; rooms
// always use the one shared epoch. -1 inherits the current global choice.
export const seatEra=value=>Number.isInteger(value)&&value>=0&&value<=3?value:-1
export const localSeatEras=room=>localHandicaps(room)&&!room.conquest&&!room.regicide&&
 (room.mode==null||room.mode===0)&&!['regicide','hill','wonder','defend'].includes(room.victory)
export function normalizedSeatEras(values,count){
 if(!Array.isArray(values))return []
 const eras=Array.from({length:count},(_,i)=>seatEra(values[i]))
 return eras.some(v=>v>=0)?eras:[]
}
