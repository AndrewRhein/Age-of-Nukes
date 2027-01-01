// Explosions throw soldiers about. The strength of a weapon and the distance
// from its burst choose between a stagger, a fall and a flight. Everything is
// worked out from positions and ids, so every online peer gets the same result.
import {types,foot} from './roster.mjs'
import {beginReaction} from './dome_surge.mjs'

// Strength at the centre of the burst. 1 throws a man about four tiles.
export const STRENGTH={
 mortar:.55,arty:.85,mlrs:.75,superArty:1,tyulpan:1,dongfeng:1,
 bomber:1,heavyBomber:1,shahed:.9,kamikaze:1,fpv:.5,strikeDrone:.55,jet:.6,fighter:.6,cas:.35,apache:.35,hind:.35,
 corvette:.5,ship:.6,frigate:.6,coastal:.75,cruiser:.8,battleship:1,missileSub:.9,
 tank:.5,lightTank:.42,destroyer:.55,walker:.5,heavyTank:.7,char2c:.75,superTank:.85,
 rocket:.35,atGun:.4,fort:.35,
}
export const strength=k=>STRENGTH[k]??STRENGTH[types[k]?.like]??0
const hundredth=v=>Math.round(v*100)/100
// The tier sets how long the man is down, how far he goes and how high.
export function tier(s){
 if(s<.34)return {duration:10,steps:2,stride:.5,power:0}
 if(s<.64)return {duration:18,steps:4,stride:hundredth(.37+(s-.34)*.43),power:hundredth(.15+(s-.34))}
 const f=Math.min(1,(s-.64)/.36)
 return {duration:Math.round(22+6*f),steps:7,stride:hundredth(.34+.23*f),power:hundredth(.6+.9*f)}
}
// A body does not fly through a wall, off a cliff or out to sea.
function clear(w,u,dx,dy,far){
 let got=0
 for(let d=.5;d<=far;d+=.5){
  const x=u.x+dx*d,y=u.y+dy*d
  if(x<1||y<1||x>=w.n-1||y>=w.n-1||!w.walkable(u,Math.floor(x)+Math.floor(y)*w.n))break
  got=d
 }
 return got
}
// Call after the damage. The dead leave their throw for the death event.
// Heroes and a soldier in the middle of casting keep their feet.
export function blast(w,u,x,y,s){
 if(!(s>0)||u.inside||u.b||!foot(u)||u.riot)return false
 const t=tier(s)
 if(u.hp<=0){
  if(u.flung)return false
  const dx=u.x-x,dy=u.y-y,d=Math.hypot(dx,dy),a=(u.id*2.399963)%(Math.PI*2)
  const ux=d>.0001?dx/d:Math.cos(a),uy=d>.0001?dy/d:Math.sin(a)
  const far=clear(w,u,ux,uy,t.steps*t.stride)
  u.flung=[hundredth(ux*far),hundredth(uy*far),Math.max(.15,t.power)]
  return true
 }
 if(types[u.k].category!=='Infantry'||types[u.k].hero||u.surgeCast||u.invocation)return false
 return beginReaction(w,u,x,y,t)
}
// Full strength at the burst, two fifths of it at the edge.
export const fade=(s,r,radius)=>s*(1-.6*Math.min(1,Math.max(0,r)/radius))
