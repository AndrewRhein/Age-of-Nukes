// What beats what, worked out from the shared stats. Nothing here names a
// nation: a new civilization or a rebalanced unit needs no change.
import {types,excludedFlyingPlane} from './roster.mjs'
import {advantage,indirect} from './ballistics.mjs'
import {STICK} from './airfields.mjs'

const table=new Map()
// Damage per second one unit of kind a deals to one unit of kind b.
export function dps(a,b){
 const key=a+'/'+b
 if(table.has(key))return table.get(key)
 const d=types[a],v=types[b]
 let n=0
 const can=d?.damage&&v&&!excludedFlyingPlane(d,v)&&(d.only?!!v[d.only]:!v.air||!!d.anti)
 if(can){
  n=d.damage*10/d.delay
  if(a==='operator')n*=.7
  else if(STICK[a]&&!v.air)n*=STICK[a].share*STICK[a].n*(v.b?1.45:.8)*(a==='jet'?.5:1)
  else if(indirect(a))n*=v.b?a==='arty'?1.45:1:v.category==='Infantry'?1.1:.6
  else n*=advantage(a,b)
  // A blast catches the rest of a crowd. Foot soldiers bunch up the most.
  if(d.splash&&!v.b)n*=1+d.splash*(v.category==='Infantry'?.95:.2)
  // Planes spend much of a sortie turning, landing and rearming.
  if(d.air&&d.facility==='airport')n*=.5
 }
 table.set(key,n)
 return n
}
// Weighted cost, so a unit that burns oil and steel counts for more.
const WORTH=[1,1,1.4,2,1]
// The value of one unit: a squad's soldiers each carry their share of the order.
export const worth=k=>((types[k].cost||[]).reduce((n,v,r)=>n+v*WORTH[r],0)+(types[k].b?0:22*(types[k].pop||1)))/(types[k].squad||1)

// A force is a Map of kind to total hit points (as a number of full units).
export function addStrength(m,u){
 const d=types[u.k]
 if(d.damage&&!d.civilian)m.set(u.k,(m.get(u.k)||0)+(u.hp??d.hp)/d.hp)
}
export function force(units){
 const m=new Map()
 for(const u of units)addStrength(m,u)
 return m
}
export function merge(...maps){
 const out=new Map()
 for(const m of maps)for(const [k,n] of m)out.set(k,(out.get(k)||0)+n)
 return out
}
export const size=m=>[...m.values()].reduce((a,b)=>a+b,0)
// Longer guns get the first shots in and more of them bear at once.
const reach=k=>.6+(types[k].range||0)/12-((types[k].range||0)<4?.2:0)
const life=m=>{let hp=0;for(const [k,n] of m)hp+=n*types[k].hp;return hp}
function punch(a,b,hp){
 let total=0
 for(const [k,n] of a)for(const [v,m] of b)total+=n*dps(k,v)*reach(k)*m*types[v].hp/hp
 return total
}
// Lanchester's square law for two mixed forces: above 1 the first side wins.
export function odds(a,b){
 const x=life(a),y=life(b)
 if(!y)return x?99:1
 if(!x)return 0
 const ours=x*punch(a,b,y),theirs=y*punch(b,a,x)
 return theirs?Math.min(99,Math.sqrt(ours/theirs)):ours?99:1
}
// How well one kind pays for itself against a mix of enemies: the odds of a
// budget spent on nothing else against the same budget of the enemy's mix.
export function rating(k,mix,price=worth){
 let total=0
 for(const [v,n] of mix)total+=n*worth(v)
 if(!total)return 0
 const even=new Map()
 for(const [v,n] of mix)even.set(v,n*1000/total)
 return Math.min(2.5,odds(new Map([[k,1000/price(k)]]),even))
}
