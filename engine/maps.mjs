// Map shapes and match setup options. Map names live in roster.mjs (maps).
// Two and four seats keep the original start positions, symmetric under a
// quarter turn about the centre. Any other seat count (three, or five to
// twelve) gets a ring of starts spaced evenly by angle, each moved to the
// best nearby land, with shared features copied to every gap of the ring.
import {islandMap,islandStarts,islandHeight,islandHomeRadius,TEAM_ISLANDS} from './islands.mjs'
import {geographicMap,geographicStarts,geographicHeight,GEOGRAPHIC_EDGE} from './geographic_maps.mjs'
export const RIVER_VALLEY=12, ALPINE_PASS=13, WILLOW_MARSH=14
export const biomes=['temperate','temperate','temperate','desert','desert','desert','temperate','temperate','temperate','temperate','temperate','temperate','temperate','temperate','temperate','temperate','temperate','temperate']
// A map size is the edge of the square battlefield in tiles. The land, the
// starts, the shared features and the sea around them all scale with it, so
// a small map is a small battlefield and not a small island on a large sea.
export const sizes=['Small','Medium','Large','Huge','Vast','Colossal']
// Every size a quarter larger than before (was 144, 176, 208 and 248).
export const edges=[184,224,264,312,376,448]
const BASE=208
export const scales=edges.map(n=>n/BASE)
export const desert=map=>biomes[map]==='desert'
export const pine=map=>map===1||map===ALPINE_PASS
// Starting stock multipliers for Low, Standard, High and Very high.
export const plenty=[.5,1,2,4]
export const MAX_SEATS=12,MAX_TEAMS=6
// Original start points, also exported by sim.mjs as basepoints.
export const classic=[[43,56],[165,152],[152,43],[56,165]]
// Every start on a ring keeps this distance from the next one, enough for
// the Conquest opening base on both sides.
const SPACING=34
// Angle and distance of seat 0 in the original layout.
const RING=Math.hypot(43-104,56-104),ANGLE=Math.atan2(56-104,43-104)

const random=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const seatCount=room=>Math.max(2,Math.min(MAX_SEATS,room.players?.length??room.count??4))
// The original two- and four-seat layouts. Everything else uses the ring.
export const ringLayout=room=>![2,4].includes(seatCount(room))
// Home islands on a ring keep this distance, and the ring this radius.
const ISLAND_SPACING=40,ISLAND_RING=Math.hypot(56,56)
// A crowded ring on a small map grows the whole map until every start fits.
const scaleOf=room=>{
 const s=scales[room.size]??1,n=seatCount(room)
 // Team Islands keeps two short rows per coast, so many seats need the room.
 if(room.map===TEAM_ISLANDS)return Math.max(s,n>4?1:n>2?.8:0)
 if(!ringLayout(room))return s
 const need=islandMap(room.map)?ISLAND_SPACING/ISLAND_RING:SPACING/RING
 return Math.max(s,Math.min(1,need/2/Math.sin(Math.PI/n)))
}
// Edge of this match's battlefield in tiles, always a multiple of eight.
export const mapEdge=room=>geographicMap(room.map)?GEOGRAPHIC_EDGE:Math.min(edges.at(-1),Math.ceil(BASE*scaleOf(room)/8-1e-9)*8)

// Alliance key per seat. Seats on the same team share a key; a free-for-all
// seat (team 0) keeps its own. Team Islands always plays north against south.
export function alliances(room){
 const n=room.players?.length??0
 return Array.from({length:n},(_,i)=>{
  const team=room.map===TEAM_ISLANDS?i%2+1:Math.max(0,Math.min(MAX_TEAMS,room.players[i]?.team|0))
  return team?100+team:i
 })
}
// Seats in ring order: teammates sit next to each other. Without teams the
// four-seat layout keeps seat 2 between seats 1 and 2 as in the original.
export function ringOrder(room){
 const n=seatCount(room),keys=room.players?alliances(room):Array.from({length:n},(_,i)=>i)
 if(keys.every((k,i)=>k===i))return n===4?[0,2,1,3]:keys
 const groups=new Map()
 keys.forEach((k,i)=>{if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)})
 return [...groups.values()].flat()
}
// Natural height without start plateaus, used to choose the starts.
function natural(room,mid){
 const plan=desert(room.map)?{ponds:[],sym:1,shared:{ponds:[]},spin:1}:null
 return (x,y)=>terrainAt(room,x,y,mid,[],plan)
}
// Share of dry land around a point, sampled every two tiles.
function dryness(height,x,y,r=11){
 let dry=0,all=0
 for(let dy=-r;dy<=r;dy+=2)for(let dx=-r;dx<=r;dx+=2){
  if(dx*dx+dy*dy>r*r)continue
  all++;if(height(x+dx,y+dy)>=.5)dry++
 }
 return dry/all
}
// Team Islands: team 1 holds the northern coast, team 2 the southern one.
// Up to three seats share one row; more use a second, staggered row.
function coasts(room,mid){
 const n=seatCount(room),s=scaleOf(room),out=[]
 for(const side of [0,1]){
  const seats=[...Array(n).keys()].filter(i=>i%2===side),m=seats.length
  const rows=m<=3?[seats]:[seats.slice(0,Math.ceil(m/2)),seats.slice(Math.ceil(m/2))]
  rows.forEach((row,r)=>{
   const depth=(rows.length===1?56:r?70:42)*s,step=(rows.length===1&&m===2?112:row.length===2?64:48)*s
   row.forEach((seat,k)=>{
    const u=(k-(row.length-1)/2)*step+(rows.length>1?(r?12:-12)*s:0)
    out[seat]=[Math.round(mid+u),Math.round(mid+(side?depth:-depth))]
   })
  })
 }
 return out
}
// Start points, spread in proportion to the map.
export function startPoints(room,points=classic,mid=mapEdge(room)/2){
 const n=seatCount(room),order=ringOrder(room)
 if(geographicMap(room.map))return geographicStarts(room.map,n,room.players&&alliances(room).some((v,i)=>v!==i)?order:null)
 if(!ringLayout(room)){
  const s=scaleOf(room)
  const base=(islandMap(room.map)?islandStarts:points).map(([a,b])=>[Math.round(mid+(a-BASE/2)*s),Math.round(mid+(b-BASE/2)*s)])
  // Slots in angular order around the centre.
  const slots=n===2?[base[0],base[1]]:[base[0],base[2],base[1],base[3]]
  const out=[]
  order.forEach((seat,k)=>out[seat]=[...slots[k]])
  return out
 }
 if(room.map===TEAM_ISLANDS)return coasts(room,mid)
 const out=[]
 if(islandMap(room.map)){
  // Every seat gets its own home island on one ring.
  const r=ISLAND_RING*scaleOf(room)
  order.forEach((seat,k)=>{
   const a=-Math.PI*.75+k*Math.PI*2/n
   out[seat]=[Math.round(mid+Math.cos(a)*r),Math.round(mid+Math.sin(a)*r)]
  })
  return out
 }
 const s=scaleOf(room),height=natural(room,mid)
 const radius=Math.min(82*Math.max(1,s),Math.max(RING*s,SPACING/2/Math.sin(Math.PI/n)))
 const gap=2*radius*Math.sin(Math.PI/n)
 // Marsh banks can pull individual candidates away from their neighbours.
 // Instead choose one dry phase and radius for the entire evenly-spaced
 // ring, so both team adjacency and comparable space remain intact. This
 // bounded search keeps the generic placement of every older map unchanged.
 if(room.map===WILLOW_MARSH){
  let best=null,score=-Infinity
  phaseSearch:for(const turn of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6])for(const dr of [0,-4,4,-8,8]){
   const d=radius+dr
   if(2*d*Math.sin(Math.PI/n)<SPACING)continue
   const points=order.map((_,k)=>{
    const a=ANGLE+(turn/6)*Math.PI/n+k*Math.PI*2/n
    return [Math.round(mid+Math.cos(a)*d),Math.round(mid+Math.sin(a)*d)]
   })
   if(points.some(([x,y])=>x<20||y<20||x>2*mid-21||y>2*mid-21))continue
   const dry=points.map(([x,y])=>dryness(height,x+.5,y+.5))
   const v=Math.min(...dry)*2+dry.reduce((a,b)=>a+b,0)/n-.002*Math.abs(turn)-.001*Math.abs(dr)
   if(v>score){score=v;best=points}
   if(score===3)break phaseSearch
  }
  if(best){order.forEach((seat,k)=>out[seat]=best[k]);return out}
 }
 const placed=[]
 order.forEach((seat,k)=>{
  const target=ANGLE+k*Math.PI*2/n
  let best=null,score=-Infinity
  // Search a little either side of the ideal point for the driest ground.
  for(let da=-3;da<=3;da++)for(let dr=-12;dr<=4;dr+=4){
   const a=target+da*.07*Math.PI/n,d=radius+dr
   const x=Math.round(mid+Math.cos(a)*d),y=Math.round(mid+Math.sin(a)*d)
   if(x<20||y<20||x>2*mid-21||y>2*mid-21)continue
   if(placed.some(([px,py])=>Math.hypot(x-px,y-py)<gap*.9))continue
   const v=dryness(height,x+.5,y+.5)-(Math.abs(da)+Math.abs(dr)/4)*.01
   if(v>score){score=v;best=[x,y]}
  }
  best??=[Math.round(mid+Math.cos(target)*radius),Math.round(mid+Math.sin(target)*radius)]
  placed.push(best)
  out[seat]=best
 })
 return out
}
// Rotation about the map centre, for features copied to every ring gap.
export function spin(x,y,mid,a){
 const u=x-mid,v=y-mid,c=Math.cos(a),s=Math.sin(a)
 return [mid+u*c-v*s,mid+u*s+v*c]
}

// Quarter-turn copies of one point about the map centre.
export function quarters(x,y,mid){
 const out=[]
 let u=x-mid,v=y-mid
 for(let k=0;k<4;k++){out.push([mid+u,mid+v]);[u,v]=[-v,u]}
 return out
}

// Alpine Pass has four quarter-symmetric broken ridge arcs enclosing a broad
// central plateau. Four radial openings remain intentionally clear. The
// secondary shoulders appear only where every rotated copy has a city apron.
// Use exactly the same integer cliff cells in preview and World; neither the
// ridges nor their cosmetic relief changes the terrain height field.
export function alpinePlan(room,bases,n=mapEdge(room)){
 const mid=n/2,s=scaleOf(room),rand=random((room.seed|0)^0x6a17e6)
 const angle=rand()*Math.PI/2
 const half=(20+rand()*2)*Math.PI/180,bend=2.2+rand()*1.8
 const make=(radius,span,turn=0)=>{
  const cells=[],seen=new Map()
  const add=(x,y)=>{
   const j=y*n+x
   if(seen.has(j)){
    // Sampling a shallow curve can backtrack one tile after rounding.
    // Erase that tiny loop rather than leave a duplicate or a gap.
    const at=seen.get(j)
    while(cells.length>at+1){const [a,b]=cells.pop();seen.delete(b*n+a)}
    return
   }
   seen.set(j,cells.length);cells.push([x,y])
  }
  let px,py
  for(let i=0;i<=Math.ceil(radius*s*span*8);i++){
   const t=i/Math.ceil(radius*s*span*8)*2-1,a=angle+turn+t*span
   const r=(radius+bend*Math.sin(t*Math.PI*.8))*s
   const x=Math.floor(mid+Math.cos(a)*r),y=Math.floor(mid+Math.sin(a)*r)
   if(px===undefined){px=x;py=y;add(x,y);continue}
   // Adjacent cardinal cells make a continuous actual barrier, not a
   // visually connected diagonal that would allow an unintended gap.
   while(px!==x||py!==y){
    if(px!==x){px+=Math.sign(x-px);add(px,py)}
    if(py!==y){py+=Math.sign(y-py);add(px,py)}
   }
  }
  return cells
 }
 const rotate=([x,y],k)=>{
  for(let j=0;j<k;j++)[x,y]=[n-1-y,x]
  return [x+.5,y+.5]
 }
 const copies=cells=>Array.from({length:4},(_,k)=>cells.map(p=>rotate(p,k)))
 const safe=runs=>runs.every(run=>run.every(([x,y])=>x>4&&y>4&&x<n-4&&y<n-4&&bases.every(([a,b])=>Math.hypot(x-a-.5,y-b-.5)>=28)))
 const ridges=copies(make(34,half))
 // On the crowded Small battlefield only the main arcs are needed. The
 // optional longer outer contours never cut across an opening city's land.
 const shoulders=copies(make(61,half*.66))
 const outer=safe(shoulders)
 if(outer)ridges.push(...shoulders)
 if(!safe(ridges))throw Error('Alpine start apron is not clear')
 return {ridges,angle,scale:s,outer}
}
// Keep a generous central strip of each pass clear of map obstacles. The
// optional outer shoulders have matching gaps, but retain their nearby
// starting patches. pad reserves the whole footprint of an outlying well.
export function alpinePassClear(plan,x,y,n,pad=0){
 if(!plan)return false
 const u=x-n/2,v=y-n/2,r=Math.hypot(u,v),s=plan.scale
 if(r<24*s-pad||r>45*s+pad)return false
 const width=Math.max(8,9*s)+pad
 for(let k=0;k<4;k++){
  const a=plan.angle+Math.PI/4+k*Math.PI/2
  if(u*Math.cos(a)+v*Math.sin(a)>0&&Math.abs(u*Math.sin(a)-v*Math.cos(a))<=width)return true
 }
 return false
}

// The marsh' open meadow also excludes dense wild-resource clusters,
// which could otherwise turn a broad, dry opening into an accidental
// forest wall around the four inward ends of the estuaries. Starter kits
// remain independently allocated by the ordinary fair resource generator.
export function willowMeadowClear(room,x,y,mid,pad=0){
 return Math.hypot(x-mid,y-mid)<48*scaleOf(room)+pad
}

// Desert features for one seat, in map coordinates. In the original
// layouts base 0 sits at the top left and the plan is copied to the other
// three quarters. On a ring every seat gets its own copy, and the shared
// ground between seats is copied to every gap of the ring.
export function desertPlan(room,bases,mid){
 const s=scaleOf(room)
 // A seat's own supplies stay within reach on a Huge map.
 const own=Math.min(1,s)
 const dunes=room.map===5
 const ring=ringLayout(room),n=ring?bases.length:4
 const plan={ponds:[],groves:[],woods:[],rocks:[],food:[],oil:[],sym:ring?1:4,spin:ring?n:1,shared:{ponds:[],groves:[],woods:[],rocks:[],food:[]}}
 if(ring)plan.per={groves:2,woods:1,rocks:1,food:1}
 // Each seat: a forward oasis, a side woodline, a steel outcrop and oil.
 for(const [bx,by] of ring?bases:[bases[0]]){
  let fx=mid-bx,fy=mid-by
  const len=Math.hypot(fx,fy)||1
  fx/=len;fy/=len
  const rx=-fy,ry=fx
  // On a ring a seat's feature moves in until it is clearly nearer that
  // seat than any other, so crowded rings keep their slices fair.
  const at=(f,r)=>{
   for(let k=0;;k++){
    const x=bx+fx*f+rx*r,y=by+fy*f+ry*r,own=Math.hypot(x-bx,y-by)
    if(!ring||k>=6||bases.every(([a,b])=>a===bx&&b===by||Math.hypot(x-a,y-b)>=own+6))return [x,y]
    f*=.88;r*=.92
   }
  }
  // A crowded ring keeps each seat's features inside its own slice.
  const k=ring?Math.min(1,len/(23*own+8)):1
  const [ox,oy]=at(23*own*k,7)
  plan.ponds.push([ox,oy,dunes?1.9:2.7])
  plan.groves.push([ox,oy,dunes?10:16,3.6,6.2])
  plan.food.push([ox,oy,5,4.2])
  plan.groves.push([...at(-3,ring?15:16*own+2),22,0,3.4])
  plan.rocks.push([...at(9*own,ring?-15:-18*own),6])
  plan.oil.push(at(31*own*k,ring?-11:-9*own))
  // A real wood: a solid stand of trees between the oasis and the oil.
  plan.woods.push([...at(22*own*k,-5),3.8])
 }
 // A palm belt around the central lake, with thick stands along it.
 if(room.map===4){
  plan.groves.push([mid,mid,Math.round(26*s),15*s+1.5,15*s+5])
  const turn=ring?ANGLE+Math.PI/n:0
  ;(ring?plan.shared:plan).woods.push([mid+Math.cos(turn)*(15*s+6),mid+Math.sin(turn)*(15*s+6),3.6])
 }
 // Shared ground between seats, copied to all four quarters or every gap.
 const rand=random((room.seed|0)^0x5eed1)
 const extra=dunes?3:room.map===4?4:6
 const into=ring?plan.shared:plan
 const start=ring?Math.atan2(bases[0][1]-mid,bases[0][0]-mid):-Math.PI*.75
 for(let j=0;j<extra;j++){
  const a=rand()*Math.PI*2/n,d=(30+rand()*44)*s
  const x=mid+Math.cos(a+start)*d,y=mid+Math.sin(a+start)*d
  const pick=j%3
  if(pick===0)into.rocks.push([x,y,4+(rand()*3|0)])
  else if(pick===1){
   if(!dunes&&rand()<.5)into.ponds.push([x,y,1.8+rand()*.8])
   into.groves.push([x,y,8+(rand()*7|0),dunes?0:2.8,5])
  }else into.food.push([x,y,4,2.4])
 }
 // Dense woods on the shared ground between seats.
 for(let j=0;j<(dunes?2:3);j++){
  const a=rand()*Math.PI*2/n,d=(j===0?22+rand()*12:44+rand()*34)*s
  into.woods.push([mid+Math.cos(a+start)*d,mid+Math.sin(a+start)*d,3.6+rand()*1.6])
 }
 return plan
}

// Height field in tiles above sea level. Negative values are water.
// Oasis ponds stay shallow so no starting boat spawns in one.
// Large maps use exactly the original formulas; other sizes scale them.
// One immutable terrain-pass context for ring Islands. Standalone
// terrainAt calls and all other maps keep their existing path.
export function prepareIslandTerrain(room,mid,bases){
 if(!islandMap(room.map)||room.map===TEAM_ISLANDS||!ringLayout(room))return null
 const homes=Object.freeze(bases.map(([a,b])=>Object.freeze([a-mid,b-mid])))
 return Object.freeze({homes,radius:islandHomeRadius(homes,scaleOf(room))})
}
// These values are constant only for a single World terrain fill. Callers
// outside that fill keep the original live-input path, with no shared cache.
export function prepareTerrainInputs(room,mid,plan){
 const scale=scaleOf(room),variation=(Math.imul(room.seed|0,1597334677)>>>0)/4294967296
 const prepared={scale,variation}
 if(room.map===WILLOW_MARSH){const angle=(variation-.5)*Math.PI/6;prepared.cos=Math.cos(angle);prepared.sin=Math.sin(angle)}
 if(desert(room.map)){
  const ponds=[]
  for(const [px,py,r] of plan.ponds)for(const [qx,qy] of plan.sym===1?[[px,py]]:quarters(px,py,mid))ponds.push([qx,qy,r])
  for(const [px,py,r] of plan.shared?.ponds||[])for(let k=0;k<plan.spin;k++){
   const [qx,qy]=spin(px,py,mid,k*Math.PI*2/plan.spin);ponds.push([qx,qy,r])
  }
  prepared.ponds=ponds
 }
 return prepared
}
export function terrainAt(room,x,y,mid,bases,plan,islandTerrain=null,prepared=null){
 if(geographicMap(room.map))return geographicHeight(room.map,x,y)
 const s=prepared?.scale??scaleOf(room),u=x-mid,v=y-mid
 let d
 if(desert(room.map)){
  const edge=room.map===5?101:97
  const p=room.map===5?5:4.4
  d=edge*s-Math.pow(Math.abs(u)**p+Math.abs(v)**p,1/p)+.8*Math.cos(u*.21)*Math.cos(v*.27)+.5*Math.sin(u*.53+v*.31)
  if(room.map===4)d=Math.min(d,Math.hypot(u,v)-15*s+1.1*Math.cos(u*.6)*Math.sin(v*.5))
  if(prepared)for(const [qx,qy,r] of prepared.ponds)d=Math.min(d,Math.max(Math.hypot(x-qx,y-qy)-r,-1.5))
  else{
   // Keep the exact quarters() coordinate rotation and order, without
   // allocating one or four coordinate rows for every pond at every tile.
   for(const [px,py,r] of plan.ponds){
    if(plan.sym===1)d=Math.min(d,Math.max(Math.hypot(x-px,y-py)-r,-1.5))
    else{
     let u=px-mid,v=py-mid
     for(let k=0;k<4;k++){
      d=Math.min(d,Math.max(Math.hypot(x-(mid+u),y-(mid+v))-r,-1.5))
      const next=-v;v=u;u=next
     }
    }
   }
   for(const [px,py,r] of plan.shared?.ponds||[])for(let k=0;k<plan.spin;k++){
    // Exactly spin()'s arithmetic, including the same operation order.
    const a=k*Math.PI*2/plan.spin,u=px-mid,v=py-mid,c=Math.cos(a),s=Math.sin(a),qx=mid+u*c-v*s,qy=mid+u*s+v*c
    d=Math.min(d,Math.max(Math.hypot(x-qx,y-qy)-r,-1.5))
   }
  }
 }else if(islandMap(room.map)){
  const homes=islandTerrain?.homes??(ringLayout(room)&&room.map!==TEAM_ISLANDS?bases.map(([a,b])=>[a-mid,b-mid]):null)
  d=islandHeight(room.map,u,v,homes,s,islandTerrain?.radius)
 }
 else if(room.map===WILLOW_MARSH){
  // Four coastal estuaries wind toward, but never divide, a dry central
  // meadow. The same bounded rotation, curve and widening profile apply
  // to each quarter; traditional opposite and four-seat starts mirror.
  const variation=prepared?.variation??(Math.imul(room.seed|0,1597334677)>>>0)/4294967296
  const angle=(variation-.5)*Math.PI/6,c=prepared?.cos??Math.cos(angle),q=prepared?.sin??Math.sin(angle)
  const rx=(u*c-v*q)/s,rz=(u*q+v*c)/s
  const along=Math.max(Math.abs(rx),Math.abs(rz))
  const across=Math.abs(rx)>=Math.abs(rz)?Math.sign(rx)*rz:-Math.sign(rz)*rx
  const bend=(5+2*variation)*Math.sin((along-39)/(13+3*variation))+2*Math.sin((along-39)/7)
  const halfWidth=4.4+Math.max(0,Math.min(1,(along-39)/60))*3
  // Rounded inward ends rather than a squared-off channel. At the sea,
  // the four inlets widen into bays; the opening city aprons remain as
  // on all other maps. Height still uses the standard beach/water palette.
  const cap=Math.max(0,39-along)
  const channel=(Math.hypot(across-bend,cap)-halfWidth)*s
  d=99*s-Math.pow(Math.abs(u)**6+Math.abs(v)**6,1/6)+.65*Math.cos(u*.24)*Math.cos(v*.24)
  d=Math.min(d,channel)
 }
 else{
  d=83*s-Math.pow(Math.abs(u)**3.4+Math.abs(v)**3.4,1/3.4)+1.35*Math.cos(u*.38)*Math.cos(v*.38)+.7*Math.cos(u*.68)*Math.cos(v*.68)
  // Heartland trades the large sea for generous contiguous building
  // space and four small radial reservoirs. The centre stays dry and
  // every quarter has the same coast, ponds and room to expand.
  if(room.map===11){
   const a=Math.max(Math.abs(u),Math.abs(v)),b=Math.min(Math.abs(u),Math.abs(v))
   d=99*s-Math.pow(a**6+b**6,1/6)+.8*Math.cos(u*.24)*Math.cos(v*.24)
   d=Math.min(d,Math.hypot((a-47*s)/1.3,b)-7*s+.55*Math.cos(a*.4)*Math.cos(b*.4))
  }
  // River Valley: broad rounded banks, an S-shaped channel, and three
  // wide natural fords. The mirrored north/south half keeps opposing
  // starts comparable; only bend amplitude/length varies with the seed.
  if(room.map===RIVER_VALLEY){
   d=99*s-Math.pow(Math.abs(u)**6+Math.abs(v)**6,1/6)+.65*Math.cos(u*.24)*Math.cos(v*.24)
   const variation=prepared?.variation??(Math.imul(room.seed|0,1597334677)>>>0)/4294967296
   const curve=(11+4*variation)*s*Math.sin(v/((17+5*variation)*s))+3.5*s*Math.sin(v/(8.5*s))
   const halfWidth=(9.5+1.8*Math.cos(v/(14*s)))*s
   const channel=Math.abs(u-curve)-halfWidth
   // Fords are continuous dry strips at the centre and on both approaches.
   // Even the smallest map permits broad, natural movement across the river.
   const fordV=v+1.5*s*Math.sin(u/(8*s))
   const ford=Math.max(10.5*s-Math.abs(fordV),8.5*s-Math.abs(Math.abs(fordV)-60*s))
   d=Math.min(d,Math.max(channel,ford))
  }
  // Alpine Pass keeps the enormous highland landmass intact, with four
  // shallow tarns near its far corners. Ridges are separate existing cliff
  // obstacles (alpinePlan), never new collision or elevation rules.
  if(room.map===ALPINE_PASS){
   const a=(Math.abs(u)+Math.abs(v))*Math.SQRT1_2,b=Math.abs(Math.abs(u)-Math.abs(v))*Math.SQRT1_2
   const variation=prepared?.variation??(Math.imul(room.seed|0,1597334677)>>>0)/4294967296
   d=100*s-Math.pow(Math.abs(u)**8+Math.abs(v)**8,1/8)+.8*Math.cos(u/((7+variation*2)*s))*Math.cos(v/((7+variation*2)*s))
   d=Math.min(d,Math.max(Math.hypot((a-(116+variation)*s)/1.35,b)-5.1*s,-1.4))
  }
  // Fourfold symmetry gives the two- and four-player starts equal access.
  if(room.map===8)d=Math.min(d,Math.hypot(Math.abs(u)-24*s,Math.abs(v)-24*s)-12*s+Math.cos(u*.31)*Math.cos(v*.31))
  if(room.map===9)d=Math.min(d,Math.max(Math.abs(Math.hypot(u,v)-34*s)-6*s,7*s-Math.min(Math.abs(u),Math.abs(v))))
  if(room.map===10)d=Math.min(d,Math.max(Math.min(Math.abs(u),Math.abs(v))-8*s,37*s-Math.max(Math.abs(u),Math.abs(v))))
  if(room.map===1)d-=Math.max(0,28*s-Math.abs(u)*1.3)
  if(room.map===2)d=Math.min(d,Math.hypot(u,v)-23*s+1.7*Math.cos(u*.5))
 }
 for(const [a,b] of bases){
  const dx=x-a,dy=y-b
  // hypot is at least the greater coordinate distance. Only skip when its
  // best possible apron height cannot improve d, with a conservative margin.
  if(prepared&&(d>=17||17-Math.max(Math.abs(dx),Math.abs(dy))<d-1e-7))continue
  d=Math.max(d,17-Math.hypot(dx,dy))
 }
 return room.map===RIVER_VALLEY||room.map===ALPINE_PASS||room.map===WILLOW_MARSH?Math.fround(d):d
}

// Place the desert plan in all four quarters with the same cell offsets,
// or once per seat on a ring with shared features in every gap.
// Start areas stay clear; occupied or wet cells are skipped everywhere.
export function placeDesert(w,plan,N,rand,reserve,bases){
 const turn=(X,Y,k)=>{for(let i=0;i<k;i++)[X,Y]=[N-1-Y,X];return [X,Y]}
 const clear=(X,Y,r=13)=>bases.every(([a,b])=>Math.hypot(X+.5-a,Y+.5-b)>r)
 // Shared ground on a ring stays outside every seat's own 30-tile area.
 const set=(a,b,r,room=13)=>{
  if(!(a>3&&b>3&&a<N-4&&b<N-4&&w.free(a,b)&&clear(a,b,room)))return false
  w.node(a,b,r);return true
 }
 const put=(cells,r,x,y,want)=>{
  let placed=0
  for(let k=0;k<plan.sym;k++)for(const [X,Y] of cells)placed+=set(...turn(X,Y,k),r)
  // A seat's own patch on a ring tops up from its centre outward, so a
  // blocked or repeated cell never costs that seat a node.
  if(plan.sym!==1||!want)return
  const cx=Math.floor(x),cy=Math.floor(y)
  for(let d=0;d<=7&&placed<want;d++)for(let dy=-d;dy<=d&&placed<want;dy++)for(let dx=-d;dx<=d&&placed<want;dx++)
   if(Math.max(Math.abs(dx),Math.abs(dy))===d)placed+=set(cx+dx,cy+dy,r)
 }
 const around=(cells,r)=>{
  for(let k=0;k<plan.spin;k++)for(const [X,Y] of cells){
   const [a,b]=spin(X+.5,Y+.5,N/2,k*Math.PI*2/plan.spin)
   set(Math.floor(a),Math.floor(b),r,31)
  }
 }
 // On a ring each seat's copy of a feature reuses the same scatter, so every
 // seat gets the same patch shapes and counts.
 const shapes=new Map()
 const ring=(x,y,count,inner,outer,key)=>{
  let offsets=key&&shapes.get(key)
  if(!offsets){
   offsets=[]
   for(let n=0;n<count;n++){
    const a=rand()*Math.PI*2,d=inner+rand()*(outer-inner)
    offsets.push([Math.cos(a)*d,Math.sin(a)*d])
   }
   if(key)shapes.set(key,offsets)
  }
  return offsets.map(([u,v])=>[Math.floor(x+u),Math.floor(y+v)])
 }
 // Every cell of a disc but the odd clearing, for a stand too thick to cross.
 const thicket=(x,y,r,key)=>{
  let offsets=key&&shapes.get(key)
  if(!offsets){
   offsets=[]
   for(let v=-Math.ceil(r);v<=r;v++)for(let u=-Math.ceil(r);u<=r;u++)
    if(Math.hypot(u,v)<=r-.6+rand()*.9&&rand()<.88)offsets.push([u,v])
   if(key)shapes.set(key,offsets)
  }
  return offsets.map(([u,v])=>[Math.floor(x+u),Math.floor(y+v)])
 }
 const per=plan.per||{}
 const key=(type,j)=>per[type]&&j<per[type]*bases.length?type+(j%per[type]):null
 for(const [f,into] of [[put,plan],[around,plan.shared||{}]]){
  const own=into===plan
  const want=(type,j,count)=>own&&key(type,j)?count:0
  ;(into.groves||[]).forEach(([x,y,count,inner,outer],j)=>f(ring(x,y,count,inner,outer,own&&key('groves',j)),1,x,y,want('groves',j,count)))
  ;(into.woods||[]).forEach(([x,y,r],j)=>{
   const cells=thicket(x,y,r,own&&key('woods',j))
   f(cells,1,x,y,want('woods',j,cells.length))
  })
  ;(into.rocks||[]).forEach(([x,y,count],j)=>f(ring(x,y,count,0,1.7,own&&key('rocks',j)),2,x,y,want('rocks',j,count)))
  ;(into.food||[]).forEach(([x,y,count,radius],j)=>f(ring(x,y,count,radius*.6,radius,own&&key('food',j)),0,x,y,want('food',j,count)))
 }
 for(const [x,y] of plan.oil)for(let k=0;k<plan.sym;k++){
  const [a,b]=turn(Math.floor(x),Math.floor(y),k)
  reserve(w,a,b,9)
 }
}
