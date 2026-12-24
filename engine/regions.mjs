import {types} from './roster.mjs'
// Which map a unit travels on. Submarines keep to deep water.
export const regionKey=u=>types[u.k]?.sub?'deep':types[u.k]?.sea?'water':types[u.k]?.woods?'woods'+u.i:u.i
// The diagonal rule requires both adjacent cardinal moves to be legal,
// so four-way flood fill gives exactly the same components as eight-way A*.
// Reuse them across simultaneous orders. Land gates are owner-specific.
export function regions(w,u,n,sea){
 // Units that run through forest (scout dogs) see a different map.
 const woods=!sea&&!!types[u.k]?.woods
 const key=regionKey(u)
 const byTeam=w.regions??={}
 if(byTeam[key])return byTeam[key]
 // Only finished, unlocked friendly gates grant a team private land access. Share
 // the base flood fill between teams without gates, including after each
 // tree falls. Retain the team key for the short-route probe in World.
 const shared=!sea&&!w.owned.some(o=>o.k==='gate'&&!o.build&&!o.locked&&w.allied(o.i,u.i))
 const common=woods?'woodsLand':'land'
 if(shared&&byTeam[common])return byTeam[key]=byTeam[common]
 // Not from where this unit stands: one inside a locked door may still leave.
 const kind={k:u.k,i:u.i}
 const labels=new Int32Array(n*n),edges=[[]],queue=new Int32Array(n*n)
 for(let i=0;i<labels.length;i++)if(w.walkable(kind,i))labels[i]=-1
 for(let seed=0;seed<labels.length;seed++){
  if(labels[seed]!==-1)continue
  const id=edges.length,border=[]
  edges.push(border)
  let end=1
  queue[0]=seed;labels[seed]=id
  for(let head=0;head<end;head++){
   const i=queue[head],x=i%n
   let edge=false
   for(let k=0;k<4;k++){
    const j=k===0?i-n:k===1?i+n:k===2?i-1:i+1
    if(k===2&&!x||k===3&&x===n-1||!labels[j]){edge=true;continue}
    if(labels[j]===-1){labels[j]=id;queue[end++]=j}
   }
   if(edge)border.push(i)
  }
 }
 const map={labels,edges}
 if(shared)byTeam[common]=map
 return byTeam[key]=map
}

// The nearest point outside a region must be on its boundary. Measure
// from the footprint for structures (including long airfields).
export function nearest(map,id,n,o,wide=0,half=0){
 // Equal distances favor the lowest grid index, as in the original field.
 const center=Math.max(0,Math.ceil(o.x)-1)+Math.max(0,Math.ceil(o.y)-1)*n
 if(map.labels[center]===id)return center
 let best=-1,score=Infinity
 for(const i of map.edges[id]){
  const x=Math.max(0,Math.abs(i%n+.5-o.x)-wide)
  const y=Math.max(0,Math.abs((i/n|0)+.5-o.y)-half)
  const d=x*x+y*y
  if(d<score||d===score&&i<best){best=i;score=d}
 }
 return best
}
