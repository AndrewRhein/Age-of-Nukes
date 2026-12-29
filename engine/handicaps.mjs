// Optional local starting-stock adjustments. The normal opening and global
// resources dropdown are resolved first; only the starting stock is scaled.
export const percent=value=>Number.isInteger(value)&&value>=25&&value<=400?value:100
export const localHandicaps=room=>!room.code&&!room.city&&!room.front&&!room.stress&&!room.deathMatch
export function normalizedHandicaps(values,count){
 if(!Array.isArray(values))return []
 const rates=Array.from({length:count},(_,i)=>percent(values[i]))
 return rates.some(v=>v!==100)?rates:[]
}
