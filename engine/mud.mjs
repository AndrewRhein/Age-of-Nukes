// Mud: soft ground patches that slow anything on wheels, tracks or foot.
// They are placed from the room seed alone, never from the world's random
// stream, so adding them changes no other part of map generation. Each
// patch is repeated in every quarter around the middle, so every seat
// meets the same ground. Scenarios, geographic maps and blank maps keep
// their own ground. For now a room turns mud on with mud: true; no lobby
// switch sets it yet, so ordinary matches and existing tests are unchanged.
export const MUD_PACE=.7
export const mudPace=(w,j,d)=>w.mud?.[j]&&!d.air&&!d.sea?MUD_PACE:1
export function placeMud(w,room,bases,N,mid,skip){
 if(skip)return null
 const mud=new Uint8Array(N*N)
 let h=Math.imul((room.seed|0)^0x5bd1e995,2654435761)>>>0
 const next=()=>{h=Math.imul(h^(h>>>15),2246822519)>>>0;h^=h>>>13;return (h>>>0)/4294967296}
 const far=(x,y)=>bases.every(([bx,by])=>Math.hypot(x-bx,y-by)>=26)
 let placed=0
 for(let tries=0;tries<40&&placed<3;tries++){
  const a=next()*Math.PI/2,r=(.25+next()*.45)*mid,rad=2.5+next()*1.5
  const u=Math.cos(a)*r,v=Math.sin(a)*r
  const quarters=[[u,v],[-v,u],[-u,-v],[v,-u]].map(([p,q])=>[mid+p,mid+q])
  if(!quarters.every(([x,y])=>far(x,y)&&x>rad+2&&y>rad+2&&x<N-rad-2&&y<N-rad-2))continue
  // Only solid dry ground, well back from any shore.
  if(!quarters.every(([x,y])=>w.terrain[Math.floor(x)+Math.floor(y)*N]>=2))continue
  for(const [x,y] of quarters)
   for(let j=Math.floor(y-rad);j<=y+rad;j++)for(let i=Math.floor(x-rad);i<=x+rad;i++){
    const k=i+j*N,wobble=.6*Math.sin(i*1.7+j*.9)
    if(Math.hypot(i+.5-x,j+.5-y)<=rad+wobble&&w.terrain[k]>=1.5)mud[k]=1
   }
  placed++
 }
 return placed?mud:null
}
