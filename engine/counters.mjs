// What beats what, worked out from the shared stats. Nothing here names a
// nation: a new civilization or a rebalanced unit needs no change.
import {types,foot,excludedFlyingPlane} from './roster.mjs'
import {advantage,indirect,BLAST,SQUAD_BLAST} from './ballistics.mjs'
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
  else if(indirect(a)||indirect(d.like))n*=v.b?a==='arty'||d.like==='arty'?1.45:1:v.category==='Infantry'?1.1:.6
  else n*=advantage(a,b)
  // A blast catches the rest of a crowd. Foot soldiers bunch up the most.
  if(d.splash&&!v.b)n*=1+d.splash*(v.category==='Infantry'?.95:.2)
  // Tank rounds also catch nearby foot soldiers. Estimate one extra
  // soldier per tile of blast radius, halfway from the center to the edge.
  if(d.blast&&foot({k:b}))n*=1+d.blast*BLAST*(v.squad?SQUAD_BLAST:1)*.75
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
// Hand-to-hand troops reach their victim late, but fast legs shorten the walk
// under fire, and once in contact the whole front rank strikes.
const reach=k=>{
 const d=types[k],r=d.range||0
 return d.melee?Math.min(.6,.3+(d.speed||0)*.05):.6+r/12-(r<4?.2:0)
}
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
 // Bound combat odds at normal prices, then apply local purchasing power.
 // Otherwise a stockpile can push every affordable unit up to the same
 // ceiling and erase the advantage of counters like rockets against tanks.
 const cost=worth(k)
 const score=Math.min(2.5,odds(new Map([[k,1000/cost]]),even))
 return score*(cost/price(k))
}
