// Actual World-based scenario overlay. V1 is the unchanged generated
// template overlay. V2 adds explicitly authored starts, blank canvases,
// neutral removal and completed civilian opening assets, never scripts.
import {BRUSHES,RESOURCES,VERSION2,VERSION3,VERSION4,VERSION5,VERSION7,surfaceBytes,CIVILIAN_SITES,CIVILIAN_UNITS} from './scenario_data.mjs'
import {islandShore} from './islands.mjs'
import {biomes} from './maps.mjs'
import {types} from './roster.mjs'
import {requirement} from './rules.mjs'
import {spec,offered} from './doctrine.mjs'
import {regions} from './regions.mjs'
import {SQUAD_LEASH} from './sim.mjs'
import {commission as commissionAircraft,capacity as berthCapacity,fixed as fixedAircraft} from './airfields.mjs'
import {reserve} from './oil.mjs'
import {access} from './economy.mjs'
import {tileFrame} from './barriers.mjs'

const near=(bases,x,y,r)=>bases.some(([a,b])=>(x-a)**2+(y-b)**2<r*r)
function occupied(w){
 const mask=new Uint8Array(w.n*w.n)
 for(const a of [...w.owned.filter(o=>!o.b),...(w.wild||[])]){
  const cx=Math.floor(a.x),cy=Math.floor(a.y)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const x=cx+dx,y=cy+dy;if(x>=0&&y>=0&&x<w.n&&y<w.n)mask[x+y*w.n]=1
  }
 }
 return mask
}
const terrainSafe=(w,units,x,y)=>{const j=x+y*w.n;return x>=1&&y>=1&&x<w.n-1&&y<w.n-1&&!units[j]&&!w.block[j]&&!w.fields[j]&&!w.oilLand[j]&&!near(w.bases,x,y,18)}
const resourceSafe=(w,units,x,y)=>x>=1&&y>=1&&x<w.n-1&&y<w.n-1&&!units[x+y*w.n]&&!near(w.bases,x,y,6)&&w.free(x,y)

// These coordinates are used BEFORE terrain generation and all starting
// objects. Starting areas never teleport after a generated opening.
export function scenarioBases(s,generated,n){
 const bases=generated.map(([x,y],i)=>s.seats[i].start?.slice()??[x,y])
 if(s.seats.some(p=>p.start!==null)){
  for(const [i,[x,y]] of bases.entries()){
   if(s.seats[i].start&&(x<18||y<18||x>n-19||y>n-19))throw Error('Seat '+(i+1)+' start is too close to the map edge.')
   for(let j=0;j<i;j++)if((s.seats[i].start||s.seats[j].start)&&Math.hypot(x-bases[j][0],y-bases[j][1])<32)
    throw Error('Seats '+(j+1)+' and '+(i+1)+' need at least 32 tiles between starting centers.')
  }
 }
 return bases
}
export function scenarioOpeningSite(w,i,k,x,y){
 const d=types[k],spot={x,y,size:d.size,span:d.span}
 if(!w.site(k,spot,i))throw Error('Seat '+(i+1)+' has an invalid opening '+k+' footprint at ('+x+', '+y+'). Choose another start.')
 return w.add(i,k,x,y)
}

function removeNeutral(w,s){
 const removed=new Set()
 for(const [x,y,kind] of s.removals){
  if(near(w.bases,x,y,18))throw Error('Resource removal ('+x+', '+y+') is in a protected opening apron.')
  const j=x+y*w.n
  if(kind==='oil'){
   const pad=w.reserves.get(j)
   if(!pad||w.players.some(p=>p.pad===pad))throw Error('No removable generated oil field at ('+x+', '+y+').')
   w.footprint(pad,t=>{if(w.oilLand[t]===j)w.oilLand[t]=0})
   w.reserves.delete(j);w.oilDirty=true
  }else{
   const o=w.ids[w.block[j]]
   if(!o||o.i!==-1||o.r!==RESOURCES[kind]||Math.floor(o.x)!==x||Math.floor(o.y)!==y)throw Error('No matching generated '+kind+' resource at ('+x+', '+y+').')
   w.footprint(o,t=>{if(w.block[t]===o.id)w.block[t]=0})
   removed.add(o.id);delete w.ids[o.id]
  }
 }
 if(removed.size)w.objs=w.objs.filter(o=>!removed.has(o.id))
 if(s.removals.length)w.layoutChanged()
}
function authoredAssets(w,s,units){
 const v3=s.version>=VERSION3,v4=s.version>=VERSION4,sites=[],people=[],berths=[],facilities=new Map()
 for(const [i,k,x,y,turn=0] of s.sites){
  const p=w.players[i],d=types[k],spot=w.snap(k,x+.5,y+.5,turn)
  if(!d?.b||!w.site(k,spot,i))throw Error('Seat '+(i+1)+' '+k+' has no legal footprint at ('+x+', '+y+').')
  let blocked=false
  w.footprint(spot,j=>{if(units[j])blocked=true})
  if(blocked)throw Error('Seat '+(i+1)+' '+k+' overlaps a starting unit or wildlife at ('+x+', '+y+').')
  if(v3&&!offered(p.civ,k))throw Error('Seat '+(i+1)+' '+k+' is unavailable to this nation.')
  if((d.age||0)>p.era)throw Error('Seat '+(i+1)+' '+k+' needs a later starting era.')
  const o=w.add(i,k,spot.x,spot.y,false,spot)
  sites.push([i,k,x,y,o.x,o.y,...v4?[turn]:[]])
  if(v4)facilities.set(i+':'+x+':'+y,o)
 }
 if(s.sites.length)w.recount()
 for(const [i,k,x,y] of s.sites){
  const why=requirement(w.players[i],types[k],types)
  if(why)throw Error('Seat '+(i+1)+' '+k+' at ('+x+', '+y+'): '+why)
 }
 // V2 civilian rows retain their exact existing tile placement. V3
 // ordinary ground rows add the normal spawn spacing check and explicit
 // generic squad grouping, not orders or weapon-specific initialization.
 const existing=[...w.owned.filter(o=>!o.b),...(w.wild||[])],placed=new Set(existing.map(o=>Math.floor(o.x)+Math.floor(o.y)*w.n))
 const buckets=new Map(),sq=new Map(),groups=new Map()
 const remember=o=>{const j=Math.floor(o.x)+Math.floor(o.y)*w.n;const list=buckets.get(j)||[];list.push(o);buckets.set(j,list)}
 if(v3){
  for(const o of existing)remember(o)
  for(const [i,k,x,y,group] of s.units)if(group!==null){
   const key=i+':'+group,list=groups.get(key)||[];list.push({i,k,x,y});groups.set(key,list)
  }
  for(const [key,list] of groups){
   const center=list.reduce((a,u)=>[a[0]+u.x/list.length,a[1]+u.y/list.length],[0,0])
   if(list.some(u=>Math.hypot(u.x-center[0],u.y-center[1])>SQUAD_LEASH))throw Error('Squad '+key+' starts too spread out. Place its members together.')
   const u=list[0],{labels}=regions(w,{i:u.i,k:u.k},w.n,false),region=labels[u.x+u.y*w.n]
   if(!region||list.some(o=>labels[o.x+o.y*w.n]!==region))throw Error('Squad '+key+' is split across blocked ground or water.')
  }
 }
 const clearGround=(d,x,y)=>{
  // Symmetric version of the existing normal spawn spacing, for a
  // deterministic authored opening regardless of row ordering.
  if(w.block[x+y*w.n])return false
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
   if(x+dx<0||x+dx>=w.n||y+dy<0||y+dy>=w.n)continue
   for(const o of buckets.get(x+dx+(y+dy)*w.n)||[]){
    const other=types[o.k]
    if(other?.air||other?.sea)continue
    if(Math.hypot(o.x-x-.5,o.y-y-.5)<(d.armor||other?.armor?2.1:.85))return false
   }
  }
  return true
 }
 const clearWater=(d,x,y)=>{
  const cx=x+.5,cy=y+.5,n=w.n,j=x+y*n,radius=d.large?3:1.7
  // Existing ordinary naval production requires this generic depth and
  // surrounding-water clearance. No combat/navigation state is authored.
  if(w.terrain[j]>-radius)return false
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const tx=Math.floor(cx+dx*radius),ty=Math.floor(cy+dy*radius)
   if(tx<0||ty<0||tx>=n||ty>=n||w.land[tx+ty*n]||w.block[tx+ty*n])return false
  }
  for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){
   if(x+dx<0||x+dx>=n||y+dy<0||y+dy>=n)continue
   for(const o of buckets.get(x+dx+(y+dy)*n)||[]){
    const other=types[o.k];if(!other?.sea)continue
    const separation=Math.max(radius,other.large?3:1.7)+2.4
    if(Math.hypot(o.x-cx,o.y-cy)<separation)return false
   }
  }
  return true
 }
 for(const [i,k,x,y,group,heading] of s.units){
  const p=w.players[i],d=types[k],j=x+y*w.n
  if(!d||d.b||placed.has(j)||!w.walkable({k,i},j))throw Error('Seat '+(i+1)+' '+k+' cannot occupy tile ('+x+', '+y+').')
  if(v3&&!d.sea&&!clearGround(d,x,y))throw Error('Seat '+(i+1)+' '+k+' at ('+x+', '+y+') needs the ordinary ground-unit starting clearance.')
  if(v4&&d.sea&&!clearWater(d,x,y))throw Error('Seat '+(i+1)+' '+k+' at ('+x+', '+y+') needs ordinary deep-water hull clearance.')
  if(v3&&!offered(p.civ,k))throw Error('Seat '+(i+1)+' '+k+' is unavailable to this nation.')
  const why=requirement(p,d,types)
  if(why)throw Error('Seat '+(i+1)+' '+k+' at ('+x+', '+y+'): '+why)
  const o=w.add(i,k,x+.5,y+.5)
  // Only the explicit V7 civilian opening pose. Ordinary movement/gathering
  // owns all subsequent facing; no route, order, collision or stat change.
  if(s.version===VERSION7&&k==='worker'&&heading!==undefined)o.angle=heading*Math.PI/2
  if(v3&&group!==null){
   const key=i+':'+group
   if(!sq.has(key))sq.set(key,w.newSquad())
   o.sq=sq.get(key)
  }
  placed.add(j);if(v3)remember(o)
  people.push([i,k,x,y,o.x,o.y,...v3?[group]:[],...heading!==undefined?[heading]:[]])
 }
 if(s.units.length)w.recount()
 if(v4){
  const heliUsed=new Set()
  for(const [i,k,x,y] of s.berths){
   const p=w.players[i],d=types[k],b=facilities.get(i+':'+x+':'+y)
   if(!b||b.i!==i||b.hp<=0||b.build||b.k!==d.facility)throw Error('No completed owned '+d.facility+' for berth at ('+x+', '+y+').')
   if(!offered(p.civ,k))throw Error('Seat '+(i+1)+' '+k+' is unavailable to this nation.')
   const why=requirement(p,d,types);if(why)throw Error('Seat '+(i+1)+' '+k+' berth: '+why)
   let u
   if(b.k==='airport'&&fixedAircraft(k)){
    if((b.berths?.size||0)>=berthCapacity(b.k))throw Error('The authored airport at ('+x+', '+y+') has no free berth.')
    // The same ordinary commission path, with ready-only opening option.
    // No airborne coordinates, instructions, loadouts or flight overrides.
    u=commissionAircraft(w,b,k,true)
    if(!u||u.inside!==b.id||u.home!==b.id||u.flight!=='ready')throw Error('Could not commission a ready aircraft at ('+x+', '+y+').')
   }else if(b.k==='heliport'&&k==='lift'){
    if(heliUsed.has(b.id))throw Error('The authored helipad already has its transport helicopter.')
    u=w.spawn(b,k)
    if(!u||u.home!==b.id||u.job!=='idle')throw Error('Could not place a transport at its helipad.')
    heliUsed.add(b.id)
   }else throw Error('This existing aircraft does not support an authored berth.')
   berths.push([i,k,x,y,b.id,u.x,u.y,b.k==='airport'?'inside-ready':'at-helipad'])
  }
  if(s.berths.length)w.recount()
 }
 // Apply the same per-kind finished object limit as ordinary construction
 // and recruitment. Exactly the limit is legal; only excess authored
 // assets fail, including objects already in the template's opening.
 const checked=new Set()
 for(const [i,k] of [...s.sites,...s.units,...v4?s.berths:[]]){
  const key=i+':'+k;if(checked.has(key))continue;checked.add(key)
  const limit=spec(w.players[i],k).limit
  if(limit&&w.owned.filter(o=>o.i===i&&o.k===k&&o.hp>0).length>limit)
   throw Error('Seat '+(i+1)+' exceeds the '+k+' limit of '+limit+'.')
 }
 for(const p of w.players)if(p.used>p.cap)throw Error('Seat '+(p.id+1)+' authored opening exceeds population capacity ('+p.used+'/'+p.cap+'). Add housing or remove units.')
 return {sites,units:people,...v4?{berths}:{}}
}
export function scenarioFairness(w,strictExit=true){
 const n=w.n,nodes=w.objs.filter(o=>o.i===-1&&o.r!==undefined&&o.hp>0&&o.stock>0),rows=[]
 const fields=w.owned.filter(o=>o.k==='field'&&!o.build&&o.hp>0)
 for(const p of w.players){
  // Work access is measured from a legal walkable HQ perimeter, not the
  // occupied center or a hypothetical route across water.
  let exit=null
  w.footprint(p.hq,j=>{
   if(exit)return
   for(const d of [1,-1,n,-n]){
    const at=j+d
    if(at<=0||at>=n*n||!w.walkable({i:p.id,k:'worker'},at))continue
    exit={i:p.id,k:'worker',x:at%n+.5,y:Math.floor(at/n)+.5};break
   }
  })
  if(!exit){
   if(strictExit)throw Error('Seat '+(p.id+1)+' headquarters has no reachable worker exit.')
   rows.push({seat:p.id,stock:[0,0,0],fields:0,nearest:[null,null,null],oilStock:p.pad?.stock??0,workerExit:false});continue
  }
  const stock=[0,0,0],nearest=[null,null,null]
  for(const a of nodes){
   const d=Math.hypot(a.x-p.origin.x,a.y-p.origin.y)
   if(d>24||!access(w,exit,a))continue
   stock[a.r]+=a.stock;nearest[a.r]=Math.min(nearest[a.r]??Infinity,d)
  }
  const farms=fields.filter(a=>a.i===p.id&&Math.hypot(a.x-p.origin.x,a.y-p.origin.y)<=24&&access(w,exit,a)).length
  rows.push({seat:p.id,stock,fields:farms,nearest:nearest.map(v=>v===null?null:Math.round(v*10)/10),oilStock:p.pad?.stock??0})
 }
 const warnings=[]
 for(const r of rows)for(let i=0;i<3;i++)if(!r.stock[i]&&!(i===0&&r.fields))warnings.push('Seat '+(r.seat+1)+' has no reachable '+['Food','Timber','Steel'][i]+' within 24 tiles.')
 for(let i=0;i<3;i++){
  // Renewable farmland and finite berries are reported separately; do
  // not pretend a field has some invented finite food stock equivalent.
  if(i===0&&rows.some(r=>r.fields))continue
  const values=rows.map(r=>r.stock[i]),lo=Math.min(...values),hi=Math.max(...values)
  if(lo>0&&hi>lo*3)warnings.push('Nearby '+['Food','Timber','Steel'][i]+' varies by more than 3× between seats.')
 }
 if(rows.every(r=>r.fields>0)&&Math.max(...rows.map(r=>r.fields))>3*Math.min(...rows.map(r=>r.fields)))warnings.push('Nearby renewable field counts vary by more than 3× between seats.')
 return {rows,warnings}
}
export function applyScenarioWorld(w,s){
 const v2=s.version>=VERSION2
 if(v2)removeNeutral(w,s)
 const units=occupied(w),n=w.n
 for(const [x,y,length] of s.terrain)for(let j=x;j<x+length;j++)if(!terrainSafe(w,units,j,y))
  throw Error('Terrain cell ('+j+', '+y+') is protected by the template. Erase this brush edit.')
 for(const [x,y,length,brush] of s.terrain){
  const h=BRUSHES[brush],j=x+y*n
  w.terrain.fill(h,j,j+length);w.land.fill(+(h>=0),j,j+length)
 }
 if(s.terrain.length)w.layoutChanged()
 for(const [x,y] of s.resources)if(!resourceSafe(w,units,x,y))
  throw Error('Resource ('+x+', '+y+') needs a free land tile away from the starting center.')
 for(const [x,y,kind,stock] of s.resources){
  // Oil has a larger actual reserve footprint and minimum spacing, so
  // check each canonical addition again after its predecessors.
  if(v2&&!resourceSafe(w,units,x,y))throw Error('Resource additions overlap at ('+x+', '+y+').')
  if(v2&&kind==='oil'){
   if(!reserve(w,x,y))throw Error('Oil addition ('+x+', '+y+') needs a clear 3×3 land footprint and separation from other fields.')
   const pad=w.reserves.get(x+y*n);pad.stock=pad.initialStock=stock
  }else{const o=w.node(x,y,RESOURCES[kind]);o.stock=o.initialStock=stock}
 }
 if(s.resources.length)w.recount()
 if(v2){
  const assets=authoredAssets(w,s,units),balance=scenarioFairness(w)
  if(s.template.fairStarts&&balance.warnings.length)throw Error('Fair starts: '+balance.warnings.join(' '))
  w.scenarioLayout={...assets,fairness:balance}
 }
}
export function scenarioPreview(w,editorVisual=false){
 const n=w.n,units=occupied(w),edit=new Uint8Array(n*n),resources=new Uint8Array(n*n),apron=new Uint8Array(n*n)
 // This is a preview-local geometry raster, not cached World state. Bound
 // each exact opening circle to its interior tile window; keep strict radii.
 for(const [a,b] of w.bases){
  const minX=Math.max(1,Math.ceil(a-18)),maxX=Math.min(n-2,Math.floor(a+18))
  const minY=Math.max(1,Math.ceil(b-18)),maxY=Math.min(n-2,Math.floor(b+18))
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const distance=(x-a)**2+(y-b)**2
   if(distance<18*18)apron[x+y*n]|=distance<6*6?3:1
  }
 }
 // Same live tile predicates as terrainSafe/resourceSafe above; the loop
 // itself guarantees interior bounds and apron holds exact near-base flags.
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const j=x+y*n
  edit[j]=+(!units[j]&&!w.block[j]&&!w.fields[j]&&!w.oilLand[j]&&!(apron[j]&1))
  resources[j]=+(!units[j]&&!(apron[j]&2)&&w.free(x,y))
 }
 const preview=w.islands?islandShore(w.terrain,n):Uint8Array.from(w.terrain,v=>Math.max(0,Math.min(255,128+v*15)))
 const result={n,preview:Buffer.from(preview).toString('base64'),editMask:Buffer.from(edit).toString('base64'),resourceMask:Buffer.from(resources).toString('base64'),
  bases:w.bases.map(p=>p.slice()),nodes:w.objs.filter(o=>o.i===-1&&o.r!==undefined&&o.hp>0).map(o=>[Math.floor(o.x),Math.floor(o.y),o.r,o.stock]),map:w.room.map,size:w.room.size,biome:biomes[w.room.map],seed:w.room.seed}
 if(w.room.scenario.version>=VERSION2){
  const authored=new Set(w.room.scenario.resources.map(([x,y])=>x+y*n)),removal=new Uint8Array(n*n),oilFields=[]
  const removable=(x,y)=>w.room.scenario.template.kind==='generated'&&!authored.has(x+y*n)&&!near(w.bases,x,y,18)
  for(const [x,y,r] of result.nodes)if(removable(x,y))removal[x+y*n]=r+1
  for(const pad of w.reserves.values()){
   const x=Math.floor(pad.x),y=Math.floor(pad.y);oilFields.push([x,y,pad.stock])
   if(removable(x,y)&&!w.players.some(p=>p.pad===pad))removal[x+y*n]=4
  }
  Object.assign(result,{removalMask:Buffer.from(removal).toString('base64'),oilFields,authoredSites:w.scenarioLayout.sites,authoredUnits:w.scenarioLayout.units,...w.room.scenario.version>=VERSION4?{authoredBerths:w.scenarioLayout.berths}:{},fairness:w.scenarioLayout.fairness,...w.room.scenario.version>=VERSION5?{authoredRegions:w.room.scenario.triggers?.regions??[]}:{} })
 }
 const surface=surfaceBytes(w.room.scenario,n)
 if(surface)result.surfaceMask=Buffer.from(surface).toString('base64')
 // Local editor presentation only, from the actual validated opening.
 if(editorVisual){
  const round=v=>Math.round(v*1000)/1000
  const civil=new Set(['hq',...CIVILIAN_SITES,...CIVILIAN_UNITS])
  result.editorVisual={
   players:w.players.map(({civ,color},i)=>({civ,color:Number.isInteger(color)?color:i})),
   nodes:w.objs.filter(o=>o.i===-1&&o.r!==undefined&&o.hp>0).map(o=>[o.id,o.x,o.y,o.sprite,round(o.scale),o.r]),
   oilFields:[...w.reserves.values()].map(a=>[a.x,a.y]),
   cliffs:w.cliffs||[],
   objects:w.owned.filter(o=>civil.has(o.k)&&o.hp>0&&!o.inside).map(o=>[o.id,o.k,o.i,round(o.x),round(o.y),round(o.angle||0),Math.ceil(o.hp),o.max,o.b?tileFrame(w,o,Math.floor(o.x)+Math.floor(o.y)*n,n):0])
  }
 }
 return result
}
