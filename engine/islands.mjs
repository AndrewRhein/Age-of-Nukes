// Opposite seats are rivals. In 2v2 the two northern seats share one
// island and the southern seats share its 180-degree counterpart.
export const ISLANDS=6,TEAM_ISLANDS=7
export const islandMap=id=>id===ISLANDS||id===TEAM_ISLANDS
export const islandStarts=[[48,48],[160,160],[160,48],[48,160]]

// Signed height in tiles. Mirroring the same coast profile gives each
// starting port a sheltered beach and an uninterrupted route to open sea.
// Islands with a ring of starts other than four give every seat its own
// home island (homes are offsets from the centre), sized to the spacing.
// size scales the coasts with the map. The home islands never shrink below
// what an opening city needs.
// Exact ring home radius, independent of the tile being sampled.
export function islandHomeRadius(homes,size){
 let gap=112*size
 for(let i=0;i<homes.length;i++)for(let j=0;j<i;j++)gap=Math.min(gap,Math.hypot(homes[i][0]-homes[j][0],homes[i][1]-homes[j][1]))
 return Math.min(29*Math.max(.8,size),gap*.36)
}
export function islandHeight(id,u,v,homes=null,size=1,homeRadius=null){
 const x=Math.abs(u),y=Math.abs(v)
 const shore=1.7*Math.cos(x*.29)*Math.cos(y*.29)+.7*Math.cos(x*.61)*Math.cos(y*.61)
 if(id===TEAM_ISLANDS){
  const bay=y-56*size-6*Math.cos(x*.061)
  const coast=26*Math.max(.85,size)-Math.hypot(Math.max(0,x-54*size),bay*(1+.16*Math.cos(x*.08)))
  const cays=10*size-Math.hypot((x-43*size)*.74,y)
  const point=8*size-Math.hypot(x,y)
  return Math.max(coast,cays,point)+shore
 }
 let home=29*Math.max(.8,size)-Math.hypot(x-56*size,y-56*size)+2.8*Math.cos((x+y)*.21)
 if(homes){
  const r=homeRadius??islandHomeRadius(homes,size)
  home=-Infinity
  for(const [a,b] of homes)home=Math.max(home,r-Math.hypot(u-a,v-b)+2.8*Math.cos((x+y)*.21))
 }
 const reef=11*size-Math.hypot(Math.max(x,y)-72*size,Math.min(x,y))
 const hub=18*size-Math.hypot(x,y)+2.2*Math.cos(x*.32)*Math.cos(y*.32)
 return Math.max(home,reef,hub)+shore
}

// Height gradients vary around the coves. Measure offshore distance once
// for the water shader so breakers follow the beach at a consistent width.
// The simulation still uses the original heights for all placement checks.
export function islandShore(terrain,n){
 const pixels=Uint8Array.from(terrain,h=>h>=0?Math.min(255,128+h*15):0)
 for(const step of [1,-1]){
  for(let j=step===1?0:pixels.length-1;j>=0&&j<pixels.length;j+=step){
   if(pixels[j]>=128)continue
   let depth=pixels[j]
   const x=j%n
   for(const offset of [step,step*n,step*(n-1),step*(n+1)]){
    const k=j-offset
    if(k<0||k>=pixels.length||Math.abs(x-k%n)>1)continue
    const cost=Math.abs(offset)===1||Math.abs(offset)===n?15:21
    const value=pixels[k]>=128?128-cost*terrain[j]/(terrain[j]-terrain[k]):pixels[k]-cost
    depth=Math.max(depth,value)
   }
   pixels[j]=Math.min(127,Math.round(depth))
  }
 }
 return pixels
}
