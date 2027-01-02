// Keep integer shares through team comparisons. A squad costs one order,
// even when the soldiers are split between vehicles or some have fallen.
import {types,members} from './roster.mjs'
import {stranded} from './transport.mjs'
import {value as districtValue} from './districts.mjs'
import {value as annexValue} from './depot_annex.mjs'
import {charterValue} from './invocation.mjs'

const gcd=(a,b)=>b?gcd(b,a%b):a
const roster=Object.values(types)
export const scale=roster.map(d=>members(d.k)).reduce((n,size)=>n*size/gcd(n,size),1)
const weights=new Map(roster.map(d=>[d.k,{
 side:['Civil','Economy'].includes(d.category)?0:1,
 value:(d.cost||[]).reduce((a,b)=>a+b,0)*(scale/members(d.k))
}]))

const workerWeight=weights.get('worker')
// Return the counted type so the spectator table can tally units in the same pass.
export function credit(w,u,pair){
 const d=types[u.k]
 if(u.build||u.hp<=0||d.transient||stranded(w,u))return
 // A living ordinary worker cannot be a town center, resource annex
 // or university. Each of the extra-valuation functions is necessarily
 // zero for that kind (including a legacy row carrying stale fields).
 if(u.k==='worker'){
  pair[workerWeight.side]+=workerWeight.value
  return d
 }
 const weight=weights.get(u.k)
 pair[weight.side]+=weight.value+(districtValue(u)+annexValue(u)+charterValue(u))*scale
 return d
}
export function standing(w,i){
 const pair=[0,0]
 for(const u of w.owned)if(u.i===i)credit(w,u,pair)
 return pair
}
export function standings(w){
 const pairs=w.players.map(()=>[0,0])
 for(const u of w.owned)credit(w,u,pairs[u.i])
 return pairs
}
export const points=pair=>pair.map(v=>Math.floor(v/(10*scale)))
export const scores=(w,i)=>points(standing(w,i))
