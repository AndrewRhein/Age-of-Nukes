// Cardinal bits in clockwise order starting at -Z. Corner meshes have
// their unrotated arms on -Z and +X. Frames live in tools/kit.mjs.
export const barrier=k=>k==='wall'||k==='reinforced'||k==='gate'
export function tileFrame(w,u,j,n){
 const wall=barrier(u.k)
 if(!wall&&u.k!=='road'&&u.k!=='bridge')return u.crop||0
 const grid=wall?w.block:w.fields
 let mask=0,heavy=false
 for(let i=0;i<4;i++){
  const neighbor=w.ids[grid[j+[-n,1,n,-1][i]]]
  if(!neighbor||neighbor.i!==u.i||neighbor.hp<=0)continue
  if(wall?!barrier(neighbor.k):!['road','bridge'].includes(neighbor.k))continue
  mask|=1<<i
  if(neighbor.k==='reinforced')heavy=true
 }
 const axis=Number((mask&10)!==0&&(mask&5)!==5)
 if(u.k==='gate')return axis+(heavy?4:0)+(u.openUntil>w.tick?2:0)
 if(wall){
  const turn=[3,6,12,9].indexOf(mask)
  if(turn>=0)return turn+2
 }
 return axis
}
