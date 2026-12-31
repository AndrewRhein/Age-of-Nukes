// Editor-only, declarative authoring transactions. Operate on a copied
// canonical scenario, never on a World, profile, file, relay or script.
// The bridge validates the final canonical result with the actual World.
import {mapEdge,MAX_SEATS,MAX_TEAMS} from './maps.mjs'
import {types} from './roster.mjs'
import {POPS,MINUTES,VICTORIES} from './lobby.mjs'
import {LIMITS as TRIGGER_LIMITS,REGIONAL_VERSION,FLOW_VERSION,FLOW_LIMITS} from './scenario_triggers.mjs'
import {canonicalScenario,canonicalScenarioTriggers,noDuplicateKeys,civIndex,VERSION,VERSION2,VERSION3,VERSION4,VERSION5,VERSION6,VERSION7,SURFACES,MAP_KEYS,SIZE_KEYS,BRUSHES,RESOURCES,V2_RESOURCES,CIVILIAN_SITES,CIVILIAN_UNITS,ROSTER_SITES,ROSTER_UNITS,V4_SITES,V4_UNITS,BERTH_UNITS,MAX_RESOURCES,MAX_REMOVALS,MAX_SITES,MAX_UNITS,MAX_BERTHS} from './scenario_data.mjs'
export const MAX_OPERATIONS=256,MAX_OPERATION_BYTES=512*1024,MAX_BRUSH_TOUCHES=401408
const HASH=/^[a-f0-9]{64}$/
const own=(o,k)=>Object.hasOwn(o,k)
const plain=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)
const fail=s=>{throw Error(s)}
const int=(v,lo,hi,label)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:fail(label+' must be a whole number from '+lo+' to '+hi+'.')
const choice=(v,list,label)=>list.includes(v)?v:fail('Invalid '+label+'.')
const bool=(v,label)=>typeof v==='boolean'?v:fail(label+' must be true or false.')
const text=(v,max,label,empty=false)=>typeof v==='string'&&v.isWellFormed()&&v.trim()===v&&v.length<=(max)&&v.length>=(empty?0:1)&&!/[\u0000-\u001f\u007f]/.test(v)?v:fail('Invalid '+label+'.')
const row=(r,len,label)=>Array.isArray(r)&&r.length===len?r:fail(label+' needs '+len+' fields.')
function exact(o,required,label){
 if(!plain(o)||Object.keys(o).length!==required.length||!required.every(k=>own(o,k)))fail(label+' has missing or unexpected fields.')
}
function changes(o,allowed,label){
 if(!plain(o)||!Object.keys(o).length||Object.keys(o).some(k=>!allowed.includes(k)))fail(label+' has missing or unexpected fields.')
 return o
}
export class ScenarioTransactionError extends Error{
 constructor(stage,message,index=null,baseHash=null){super(message);this.stage=stage;this.operationIndex=index;this.baseHash=baseHash}
}
function operations(input){
 let raw
 if(typeof input==='string'){
  if(Buffer.byteLength(input,'utf8')>MAX_OPERATION_BYTES)fail('Operation data exceeds 512 KiB.')
  try{raw=JSON.parse(input)}catch{fail('Invalid operation JSON.')}
  noDuplicateKeys(input)
 }else{
  let encoded
  try{encoded=JSON.stringify(input)}catch{fail('Operations must be plain JSON data.')}
  if(!encoded||Buffer.byteLength(encoded,'utf8')>MAX_OPERATION_BYTES)fail('Operation data exceeds 512 KiB or is not JSON.')
  raw=JSON.parse(encoded)
 }
 if(!Array.isArray(raw)||raw.length<1||raw.length>MAX_OPERATIONS)fail('A transaction needs 1–256 operations.')
 return raw
}
const brushKeys=Object.keys(BRUSHES)
const brushCode=k=>brushKeys.indexOf(k)+1
const ruleKeys=['level','resources','era','pop','victory','minutes','reveal','speed']
function rules(r){
 exact(r,ruleKeys,'Rules')
 int(r.level,0,2,'Difficulty');int(r.resources,0,3,'Starting resources');int(r.era,0,3,'Era')
 choice(r.pop,POPS,'population limit');choice(r.victory,VICTORIES,'victory');choice(r.minutes,MINUTES,'time limit')
 int(r.reveal,0,2,'Map reveal');int(r.speed,1,2,'Speed')
}
function template(t,v){
 exact(t,['map','size','seed',...v>=VERSION2?['kind','opening','fairStarts']:[]],'Template')
 choice(t.map,MAP_KEYS,'map template');choice(t.size,SIZE_KEYS,'map size');int(t.seed,0,0x7ffffffe,'Seed')
 if(v>=VERSION2){choice(t.kind,['generated','blank'],'template kind');choice(t.opening,['standard','minimal'],'opening');bool(t.fairStarts,'Fair starts')}
}
const dimension=(t,seats)=>mapEdge({map:MAP_KEYS.indexOf(t.map),size:SIZE_KEYS.indexOf(t.size),players:seats})
function seat(s,v,n){
 exact(s,['civ','team','color','bot','stock','era',...v>=VERSION2?['start']:[]],'Seat')
 if(civIndex(s.civ)<0)fail('Seat requires an installed civilization.')
 int(s.team,0,MAX_TEAMS,'Team');int(s.color,0,MAX_SEATS-1,'Color');bool(s.bot,'Computer seat')
 if(s.stock!==null)row(s.stock,5,'Starting stock').forEach(n=>int(n,0,100000,'Stock'))
 if(s.era!==null)int(s.era,0,3,'Seat era')
 if(v>=VERSION2&&s.start!==null)row(s.start,2,'Start tile').forEach(n0=>int(n0,18,n-19,'Start tile'))
}
function metadata(s,v){
 text(s.name,80,'Scenario name')
 if(v>=VERSION2){
  text(s.description,240,'Description',true)
  if(!Array.isArray(s.tags)||s.tags.length>8)fail('Scenario needs at most eight tags.')
  s.tags.forEach(t=>text(t,24,'Tag'))
  if(new Set(s.tags).size!==s.tags.length)fail('Tags must be distinct.')
 }
}
const clone=v=>structuredClone(v)
export function applyScenario(input,expectedHash,rawOps){
 let base
 try{
  base=canonicalScenario(input)
  if(typeof expectedHash!=='string'||!HASH.test(expectedHash)||expectedHash!==base.hash)fail('Scenario changed. Revalidate the base before applying edits.')
 }catch(e){throw new ScenarioTransactionError('base',e.message,null,base?.hash??null)}
 let ops
 try{ops=operations(rawOps)}catch(e){throw new ScenarioTransactionError('operations',e.message,null,base.hash)}
 const s=clone(base.scenario),v=s.version
 let n=base.n,mask=null,appearanceMask=null,touches=0
 const has=(version,label)=>{if(v<version)fail(label+' is not available in scenario version '+v+'.')}
 const xy=(x,y)=>[int(x,1,n-2,'Tile x'),int(y,1,n-2,'Tile y')]
 const seatIndex=i=>int(i,0,s.seats.length-1,'Seat index')
 const makeMask=()=>{
  if(!mask){
   mask=new Uint8Array(n*n)
   for(const [x,y,length,k] of s.terrain)mask.fill(brushCode(k),x+y*n,x+y*n+length)
  }
  return mask
 }
 const flush=()=>{
  if(!mask)return
  const runs=[]
  for(let y=0;y<n;y++)for(let x=0;x<n;){
   const k=mask[x+y*n]
   if(!k){x++;continue}
   let end=x+1;while(end<n&&mask[end+y*n]===k)end++
   runs.push([x,y,end-x,brushKeys[k-1]]);x=end
  }
  s.terrain=runs;mask=null
 }
 const makeAppearance=()=>{
  if(!appearanceMask){appearanceMask=new Uint8Array(n*n);for(const [x,y,len,k] of s.surfaces)appearanceMask.fill(SURFACES.indexOf(k)+1,x+y*n,x+y*n+len)}
  return appearanceMask
 }
 const flushAppearance=()=>{
  if(!appearanceMask)return
  const runs=[]
  for(let y=0;y<n;y++)for(let x=0;x<n;){const k=appearanceMask[x+y*n];if(!k){x++;continue}let end=x+1;while(end<n&&appearanceMask[end+y*n]===k)end++;runs.push([x,y,end-x,SURFACES[k-1]]);x=end}
  s.surfaces=runs;appearanceMask=null
 }
 const authored=()=>!!(mask?mask.some(Boolean):s.terrain.length)||s.resources.length||v>=VERSION2&&(s.removals.length||s.sites.length||s.units.length||s.seats.some(p=>p.start!==null))||v>=VERSION4&&s.berths.length||v>=VERSION6&&(appearanceMask?appearanceMask.some(Boolean):s.surfaces.length)
 const clear=(starts)=>{
  mask=null;s.terrain=[];s.resources=[]
  if(v>=VERSION2){s.removals=[];s.sites=[];s.units=[];if(starts)s.seats.forEach(p=>p.start=null)}
  if(v>=VERSION4)s.berths=[]
  if(v>=VERSION6){appearanceMask=null;s.surfaces=[]}
 }
 const resize=(next,seatCountChanged=false)=>{
  if((next!==n||seatCountChanged)&&authored())fail('Changing map dimensions or seat count requires clearing authored geometry and custom starts first.')
  if(next!==n){flush();flushAppearance();n=next}
 }
 const resource=(r,removal=false)=>{
  row(r,removal?3:4,'Resource row')
  const [x,y]=xy(r[0],r[1]),kind=choice(r[2],Object.keys(v>=VERSION2?V2_RESOURCES:RESOURCES),'resource kind')
  return removal?[x,y,kind]:[x,y,kind,int(r[3],1,20000,'Resource stock')]
 }
 const spotKey=r=>r[2]+':'+r[3]
 const atomKey=r=>r[0]+':'+r[2]+':'+r[3]
 const placement=(r,field)=>{
  const site=field==='sites',berth=field==='berths',extra=site?v>=VERSION4:!berth&&v>=VERSION3
  const facing=v===VERSION7&&!site&&!berth&&Array.isArray(r)&&r.length===6
  row(r,facing?6:extra?5:4,'Placement row')
  const i=seatIndex(r[0]),[x,y]=xy(r[2],r[3])
  const allowed=site?v>=VERSION4?V4_SITES:v===VERSION3?ROSTER_SITES:CIVILIAN_SITES:berth?BERTH_UNITS:v>=VERSION4?V4_UNITS:v===VERSION3?ROSTER_UNITS:CIVILIAN_UNITS
  const k=choice(r[1],allowed,'placement kind')
  if(!extra)return [i,k,x,y]
  if(site){const turn=int(r[4],0,3,'Quarter turn');if(k!=='airport'&&turn!==0)fail('Only airports support quarter-turn rotation.');return [i,k,x,y,turn]}
  const group=r[4]
  if(types[k].squad){if(group!==null||!types[k].specialistSquad)int(group,1,MAX_UNITS,'Squad group ID')}
  else if(group!==null)fail('An individual unit must have a null group.')
  if(facing){if(k!=='worker'||group!==null)fail('Only individual authored V7 civilian workers support an initial heading.');return [i,k,x,y,null,int(r[5],0,3,'Worker initial heading')]}
  return [i,k,x,y,group]
 }
 // The explicit initial worker direction transforms with the region. An
 // omitted direction stays omitted, retaining legacy default semantics.
 const transferSuffix=(r,field,transform)=>{
  const suffix=r.slice(4)
  if(v!==VERSION7||field!=='units'||r[1]!=='worker'||r.length!==6)return suffix
  const q=r[5],next=transform==='mirror-x'?(6-q)%4:transform==='mirror-y'?(4-q)%4:transform==='rotate-90'?(q+1)%4:transform==='rotate-180'?(q+2)%4:transform==='rotate-270'?(q+3)%4:q
  return [null,next]
 }
 const append=(field,rows,limit)=>{
  has(field==='berths'?VERSION4:VERSION2,'Authored '+field)
  if(!Array.isArray(rows)||!rows.length||s[field].length+rows.length>limit)fail('Too many authored '+field+' or no rows.')
  const anchors=new Set(s[field].map(spotKey)),out=[]
  for(const [j,r] of rows.entries()){
   let value
   try{value=placement(r,field)}catch(e){fail('Row '+j+': '+e.message)}
   if(field!=='berths'){
    const key=spotKey(value);if(anchors.has(key))fail('Row '+j+': authored '+field+' overlap at the same tile.')
    anchors.add(key)
   }
   out.push(value)
  }
  if(field==='units'&&v>=VERSION3){
   const groups=new Map()
   for(const [i,k,x,y,g] of [...s.units,...out])if(g!==null){
    const key=i+':'+g,p=groups.get(key)||{kind:k,count:0}
    if(p.kind!==k||++p.count>types[k].squad)fail('Squad group '+key+' mixes kinds or exceeds its ordinary size.')
    groups.set(key,p)
   }
  }
  s[field].push(...out)
 }
 // The independent cosmetic layer follows the same bounded, atomic
 // region geometry, without consulting or changing gameplay terrain.
 const transferAppearance=(source,sx,sy,width,height,project,mode)=>{
  has(VERSION6,'Surface appearance')
  touches+=(mode==='move'?4:mode==='paste'?3:2)*width*height
  if(touches>MAX_BRUSH_TOUCHES)fail('Transaction exceeds the brush work limit.')
  const m=makeAppearance(),shot=new Uint8Array(width*height)
  if(mode==='paste'){
   for(const [x,y,len,k] of source.surfaces)if(y>=sy&&y<sy+height&&x<sx+width&&x+len>sx){
    const off=(y-sy)*width;shot.fill(SURFACES.indexOf(k)+1,off+Math.max(x,sx)-sx,off+Math.min(x+len,sx+width)-sx)
   }
  }else for(let b=0;b<height;b++)shot.set(m.subarray(sx+(sy+b)*n,sx+(sy+b)*n+width),b*width)
  const within=(x,y)=>x>=sx&&x<sx+width&&y>=sy&&y<sy+height
  if(mode==='move'||mode==='paste')for(let b=0;b<height;b++)for(let a=0;a<width;a++)if(shot[a+b*width]){
   const [x,y]=project(sx+a,sy+b)
   if((mode==='paste'||!within(x,y))&&m[x+y*n])fail('Destination already has unrelated authored surface at ('+x+', '+y+').')
  }
  if(mode==='move')for(let b=0;b<height;b++)m.fill(0,sx+(sy+b)*n,sx+(sy+b)*n+width)
  for(let b=0;b<height;b++)for(let a=0;a<width;a++){
   const k=shot[a+b*width]
   if(k||mode==='replace'){const [x,y]=project(sx+a,sy+b);m[x+y*n]=k}
  }
 }
 const copyRegion=(o,paste=false)=>{
  exact(o,['op','source','destination','transform','layers','seatMap',...paste?['sourceScenario','sourceHash']:['terrainMode']],paste?'Paste region':'Copy region')
  // Independent literal source for reuse across documents. No file lookup,
  // generated map state, implicit version conversion or target metadata.
  let source=s,sourceN=n
  if(paste){
   if(typeof o.sourceScenario!=='string')fail('Paste requires a literal canonical source scenario string.')
   const parsed=canonicalScenario(o.sourceScenario)
   if(parsed.canonical!==o.sourceScenario||typeof o.sourceHash!=='string'||!HASH.test(o.sourceHash)||parsed.hash!==o.sourceHash)fail('Source scenario changed or is not the exact canonical document. Preview the source again.')
   if(parsed.scenario.version!==v)fail('Paste source and destination scenario versions must match.')
   source=parsed.scenario;sourceN=parsed.n
  }
  const from=row(o.source,4,'Source rectangle'),to=row(o.destination,2,'Destination anchor')
  const sx=int(from[0],0,sourceN-1,'Source x'),sy=int(from[1],0,sourceN-1,'Source y')
  const width=int(from[2],1,sourceN-sx,'Source width'),height=int(from[3],1,sourceN-sy,'Source height')
  const transform=choice(o.transform,['copy','mirror-x','mirror-y','rotate-180','rotate-90','rotate-270'],'region transform')
  const swapped=transform==='rotate-90'||transform==='rotate-270',dw=swapped?height:width,dh=swapped?width:height
  const dx=int(to[0],0,n-dw,'Destination x'),dy=int(to[1],0,n-dh,'Destination y')
  const validLayers=['terrain','resources','civilian-sites','civilian-units',...v>=VERSION6?['surfaces']:[]]
  if(!Array.isArray(o.layers)||!o.layers.length||o.layers.length>validLayers.length||o.layers.some(k=>!validLayers.includes(k))||new Set(o.layers).size!==o.layers.length)fail('Choose distinct allowed region copy layers.')
  const layers=new Set(o.layers),terrain=layers.has('terrain'),siteCopy=layers.has('civilian-sites'),unitCopy=layers.has('civilian-units')
  if(siteCopy||unitCopy)has(VERSION2,'Civilian region copy')
  if(!paste){
   if(terrain||layers.has('surfaces'))choice(o.terrainMode,['overlay','replace'],'terrain copy mode')
   else if(o.terrainMode!==null)fail('Terrain copy mode must be null without the terrain layer.')
  }
  if(!Array.isArray(o.seatMap)||o.seatMap.length>MAX_SEATS||!siteCopy&&!unitCopy&&o.seatMap.length)fail('Use an explicit seat mapping only for civilian layers.')
  const owners=new Map(),targets=new Set()
  for(const pair of o.seatMap){
   row(pair,2,'Seat mapping');const from=paste?int(pair[0],0,source.seats.length-1,'Source seat index'):seatIndex(pair[0]),to=seatIndex(pair[1])
   if(owners.has(from)||targets.has(to))fail('Seat mapping must be one-to-one.')
   owners.set(from,to);targets.add(to)
  }
  const within=(x,y)=>x>=sx&&x<sx+width&&y>=sy&&y<sy+height
  // Screen coordinates: x right, y down. Quarter turns are clockwise.
  const project=(x,y)=>{
   const a=x-sx,b=y-sy
   switch(transform){
    case 'mirror-x':return [dx+width-1-a,dy+b]
    case 'mirror-y':return [dx+a,dy+height-1-b]
    case 'rotate-180':return [dx+width-1-a,dy+height-1-b]
    case 'rotate-90':return [dx+height-1-b,dy+a]
    case 'rotate-270':return [dx+b,dy+width-1-a]
    default:return [dx+a,dy+b]
   }
  }
  // Resolve only existing authored rows at this operation's source snapshot.
  // Never copy generated resources/removals, starts, triggers, non-civilian
  // roster, groups or facility berths. Object collisions are not replaced.
  let deposits=[],sites=[],units=[],snapshot=null
  if(layers.has('resources')){
   const occupied=new Set(s.resources.map(r=>r[0]+':'+r[1]))
   deposits=source.resources.filter(r=>within(r[0],r[1])).map(r=>{
    const [x,y]=project(r[0],r[1]),value=resource([x,y,r[2],r[3]]),key=x+':'+y
    if(occupied.has(key))fail('Destination already has an authored resource at ('+x+', '+y+').')
    occupied.add(key);return value
   })
   if(s.resources.length+deposits.length>MAX_RESOURCES)fail('Too many authored resources after copying region.')
  }
  const assets=(field,allowed)=>{
   const occupied=new Set(s[field].map(spotKey))
   return source[field].filter(r=>allowed.includes(r[1])&&within(r[2],r[3])).map(r=>{
    if(!owners.has(r[0]))fail('Copying civilian assets requires an explicit mapping for source seat '+(r[0]+1)+'.')
    const [x,y]=project(r[2],r[3]),key=x+':'+y
    if(occupied.has(key))fail('Authored '+field+' overlap at destination tile ('+x+', '+y+').')
    occupied.add(key)
    // Eligible civilian unit group is always null; V4 eligible civilian
    // site turn is always zero. Preserve exact versioned row suffix.
    return [owners.get(r[0]),r[1],x,y,...transferSuffix(r,field,transform)]
   })
  }
  if(siteCopy)sites=assets('sites',CIVILIAN_SITES)
  if(unitCopy)units=assets('units',CIVILIAN_UNITS)
  if(terrain){
   // Read + write each cell from a bounded independent snapshot. An
   // overlapping target never feeds back into the source during a copy.
   touches+=(paste?3:2)*width*height
   if(touches>MAX_BRUSH_TOUCHES)fail('Transaction exceeds the brush work limit.')
   const m=makeMask();snapshot=new Uint8Array(width*height)
   if(paste){
    // Read only intersecting authored runs, not the generated source map.
    // The snapshot is bounded by the source rectangle, and the destination
    // never loses existing paint, even when both brush values are the same.
    for(const [x,y,len,k] of source.terrain)if(y>=sy&&y<sy+height&&x<sx+width&&x+len>sx){
     const off=(y-sy)*width;snapshot.fill(brushCode(k),off+Math.max(x,sx)-sx,off+Math.min(x+len,sx+width)-sx)
    }
    for(let b=0;b<height;b++)for(let a=0;a<width;a++)if(snapshot[a+b*width]){
     const [x,y]=project(sx+a,sy+b)
     if(m[x+y*n])fail('Destination already has unrelated authored terrain at ('+x+', '+y+').')
    }
   }else for(let b=0;b<height;b++)snapshot.set(m.subarray(sx+(sy+b)*n,sx+(sy+b)*n+width),b*width)
  }
  if(layers.has('surfaces'))transferAppearance(source,sx,sy,width,height,project,paste?'paste':o.terrainMode)
  if(sites.length)append('sites',sites,MAX_SITES)
  if(units.length)append('units',units,MAX_UNITS)
  if(deposits.length)s.resources.push(...deposits)
  if(snapshot){
   const m=makeMask(),replace=!paste&&o.terrainMode==='replace'
   for(let b=0;b<height;b++)for(let a=0;a<width;a++){
    const k=snapshot[a+b*width]
    if(k||replace){const [x,y]=project(sx+a,sy+b);m[x+y*n]=k}
   }
  }
 }
 // Relocation differs deliberately from copying: snapshot only selected
 // authored layers, reserve destinations against the rows left behind, then
 // remove the old rows and place the transformed snapshot. No owner remap or
 // implicit overwrite, even if the draft's World would otherwise allow it.
 const moveRegion=o=>{
  exact(o,['op','source','destination','transform','layers'],'Move region')
  const from=row(o.source,4,'Source rectangle'),to=row(o.destination,2,'Destination anchor')
  const sx=int(from[0],0,n-1,'Source x'),sy=int(from[1],0,n-1,'Source y')
  const width=int(from[2],1,n-sx,'Source width'),height=int(from[3],1,n-sy,'Source height')
  const transform=choice(o.transform,['copy','mirror-x','mirror-y','rotate-180','rotate-90','rotate-270'],'region transform')
  const swapped=transform==='rotate-90'||transform==='rotate-270',dw=swapped?height:width,dh=swapped?width:height
  const dx=int(to[0],0,n-dw,'Destination x'),dy=int(to[1],0,n-dh,'Destination y')
  const validLayers=['terrain','resources','civilian-sites','civilian-units',...v>=VERSION6?['surfaces']:[]]
  if(!Array.isArray(o.layers)||!o.layers.length||o.layers.length>validLayers.length||o.layers.some(k=>!validLayers.includes(k))||new Set(o.layers).size!==o.layers.length)fail('Choose distinct allowed region move layers.')
  const layers=new Set(o.layers),terrain=layers.has('terrain'),siteMove=layers.has('civilian-sites'),unitMove=layers.has('civilian-units')
  if(siteMove||unitMove)has(VERSION2,'Civilian region move')
  const within=(x,y)=>x>=sx&&x<sx+width&&y>=sy&&y<sy+height
  const project=(x,y)=>{
   const a=x-sx,b=y-sy
   switch(transform){
    case 'mirror-x':return [dx+width-1-a,dy+b]
    case 'mirror-y':return [dx+a,dy+height-1-b]
    case 'rotate-180':return [dx+width-1-a,dy+height-1-b]
    case 'rotate-90':return [dx+height-1-b,dy+a]
    case 'rotate-270':return [dx+b,dy+width-1-a]
    default:return [dx+a,dy+b]
   }
  }
  let resources=null,sites=null,units=null,snapshot=null
  if(layers.has('resources')){
   const selected=s.resources.filter(r=>within(r[0],r[1])),retained=s.resources.filter(r=>!within(r[0],r[1])),occupied=new Set(retained.map(r=>r[0]+':'+r[1]))
   const moved=selected.map(r=>{
    const [x,y]=project(r[0],r[1]),key=x+':'+y,value=resource([x,y,r[2],r[3]])
    if(occupied.has(key))fail('Destination already has an unrelated authored resource at ('+x+', '+y+').')
    occupied.add(key);return value
   })
   resources=[...retained,...moved]
  }
  const assets=(field,allowed)=>{
   const selected=s[field].filter(r=>allowed.includes(r[1])&&within(r[2],r[3])),set=new Set(selected),retained=s[field].filter(r=>!set.has(r)),occupied=new Set(retained.map(spotKey))
   const moved=selected.map(r=>{
    if(field==='sites'&&v>=VERSION4&&s.berths.some(b=>atomKey(b)===atomKey(r)))fail('A site with authored facility berths cannot be moved.')
    const [x,y]=project(r[2],r[3]),key=x+':'+y
    if(occupied.has(key))fail('Unrelated authored '+field+' overlap at destination tile ('+x+', '+y+').')
    occupied.add(key);return [r[0],r[1],x,y,...transferSuffix(r,field,transform)]
   })
   return {retained,moved}
  }
  if(siteMove)sites=assets('sites',CIVILIAN_SITES)
  if(unitMove)units=assets('units',CIVILIAN_UNITS)
  if(terrain){
   // Bound independent snapshot reads, destination checks, source clears,
   // and writes. Empty source cells clear only their original source mask.
   touches+=4*width*height
   if(touches>MAX_BRUSH_TOUCHES)fail('Transaction exceeds the brush work limit.')
   const m=makeMask();snapshot=new Uint8Array(width*height)
   for(let b=0;b<height;b++)snapshot.set(m.subarray(sx+(sy+b)*n,sx+(sy+b)*n+width),b*width)
   for(let b=0;b<height;b++)for(let a=0;a<width;a++)if(snapshot[a+b*width]){
    const [x,y]=project(sx+a,sy+b)
    if(!within(x,y)&&m[x+y*n])fail('Destination already has unrelated authored terrain at ('+x+', '+y+').')
   }
  }
  // All source selections and same-layer destinations are now resolved.
  // Existing append and final canonical/World checks still validate all
  // moved placements and cross-layer footprints; a failure discards the
  // entire transaction's copied document, not only this operation.
  if(layers.has('surfaces'))transferAppearance(s,sx,sy,width,height,project,'move')
  if(resources)s.resources=resources
  if(sites){s.sites=sites.retained;if(sites.moved.length)append('sites',sites.moved,MAX_SITES)}
  if(units){s.units=units.retained;if(units.moved.length)append('units',units.moved,MAX_UNITS)}
  if(snapshot){
   const m=makeMask()
   for(let b=0;b<height;b++)m.fill(0,sx+(sy+b)*n,sx+(sy+b)*n+width)
   for(let b=0;b<height;b++)for(let a=0;a<width;a++)if(snapshot[a+b*width]){const [x,y]=project(sx+a,sy+b);m[x+y*n]=snapshot[a+b*width]}
  }
 }
 const removeAnchor=(field,i,x,y)=>{
  has(field==='berths'?VERSION4:VERSION2,'Authored '+field)
  seatIndex(i);xy(x,y)
  const key=i+':'+x+':'+y,at=s[field].findIndex(r=>atomKey(r)===key)
  if(at<0)fail('No matching authored '+field+' at that owner/tile.')
  s[field].splice(at,1)
 }
 // Granular trigger authoring never rewrites literal labels/messages or
 // touches runtime trigger state. Work only on canonical typed rows in the
 // transaction's copied document and revalidate through the existing parser.
 const triggerId=(value,label)=>typeof value==='string'&&/^[a-z][a-z0-9_-]{0,31}$/.test(value)?value:fail(label+' must be a lowercase ID of 1–32 letters, digits, _ or -.')
 const triggerDocument=(regional=false)=>{
  has(regional?VERSION5:VERSION2,regional?'Named regions':'Declarative objectives')
  if(s.triggers===null)fail('This scenario has no authored trigger document.')
  const doc=canonicalScenarioTriggers(JSON.stringify(s.triggers),s.seats.length,v,n).document
  if(regional&&doc.version!==REGIONAL_VERSION&&doc.version!==FLOW_VERSION)fail('Named regions require a version 3 trigger document in scenario V5.')
  return doc
 }
 const storeTriggers=doc=>{s.triggers=canonicalScenarioTriggers(JSON.stringify(doc),s.seats.length,v,n).document}
 const renameReference=(o,regional)=>{
  exact(o,['op','from','to'],regional?'Rename region':'Rename objective')
  const doc=triggerDocument(regional),list=regional?doc.regions:doc.objectives,label=regional?'Region':'Objective'
  const from=triggerId(o.from,'Source '+label+' ID'),to=triggerId(o.to,'Destination '+label+' ID'),item=list.find(r=>r.id===from)
  if(!item)fail('No authored '+label.toLowerCase()+' with ID '+from+'.')
  if(from===to)return
  if(list.some(r=>r.id===to))fail(label+' ID '+to+' already exists in this namespace.')
  item.id=to
  for(const tr of doc.triggers){
   for(const c of tr.when){
    if(regional&&c.kind==='civilianRegion'&&c.region===from)c.region=to
    else if(!regional&&c.kind==='objectiveComplete'&&c.objective===from)c.objective=to
   }
   for(const e of tr.effects){if(regional&&e.kind==='showCue'&&e.region===from)e.region=to;else if(!regional&&e.kind==='complete'&&e.objective===from)e.objective=to}
  }
  storeTriggers(doc)
 }
 const setRegionRect=o=>{
  exact(o,['op','region','x','y','width','height'],'Set region rectangle')
  const doc=triggerDocument(true),id=triggerId(o.region,'Region ID'),item=doc.regions.find(r=>r.id===id)
  if(!item)fail('No authored region with ID '+id+'.')
  const x=int(o.x,0,n-1,'Region x'),y=int(o.y,0,n-1,'Region y'),width=int(o.width,1,n-x,'Region width'),height=int(o.height,1,n-y,'Region height')
  if(item.x===x&&item.y===y&&item.width===width&&item.height===height)return
  Object.assign(item,{x,y,width,height});storeTriggers(doc)
 }
 const execute=o=>{
  if(!plain(o)||typeof o.op!=='string')fail('Operation needs an allowed op name.')
  switch(o.op){
   case 'copy_region':copyRegion(o);return
   case 'paste_region':copyRegion(o,true);return
   case 'move_region':moveRegion(o);return
   case 'paint_surface':case 'erase_surface':{
    has(VERSION6,'Surface appearance')
    const paint=o.op==='paint_surface'
    exact(o,['op','x','y','width','height',...paint?['surface']:[]],'Surface operation')
    const x=int(o.x,0,n-1,'Surface x'),y=int(o.y,0,n-1,'Surface y'),w=int(o.width,1,n-x,'Surface width'),h=int(o.height,1,n-y,'Surface height')
    const k=paint?SURFACES.indexOf(choice(o.surface,SURFACES,'surface appearance'))+1:0
    touches+=w*h;if(touches>MAX_BRUSH_TOUCHES)fail('Transaction exceeds the brush work limit.')
    const m=makeAppearance();for(let r=y;r<y+h;r++)m.fill(k,x+r*n,x+r*n+w)
    return
   }
   case 'paint':case 'erase_paint':{
    const paint=o.op==='paint'
    exact(o,['op','x','y','width','height',...paint?['brush']:[]],'Brush operation')
    const x=int(o.x,0,n-1,'Brush x'),y=int(o.y,0,n-1,'Brush y'),w=int(o.width,1,n-x,'Brush width'),h=int(o.height,1,n-y,'Brush height')
    const k=paint?brushCode(choice(o.brush,brushKeys,'brush')):0
    touches+=w*h;if(touches>MAX_BRUSH_TOUCHES)fail('Transaction exceeds the brush work limit.')
    const m=makeMask();for(let r=y;r<y+h;r++)m.fill(k,x+r*n,x+r*n+w)
    return
   }
   case 'add_resources':case 'remove_resources':{
    const adding=o.op==='add_resources',field=adding?'rows':'tiles',label=adding?'Add resources':'Remove resources'
    exact(o,['op',field],label)
    const values=o[field]
    if(!Array.isArray(values)||!values.length||values.length>MAX_RESOURCES)fail(label+' requires 1–'+MAX_RESOURCES+' rows.')
    if(adding&&s.resources.length+values.length>MAX_RESOURCES)fail('Too many authored resources.')
    const key=(x,y)=>x+':'+y
    const existing=new Set(s.resources.map(r=>key(r[0],r[1]))),seen=new Set(),out=[]
    for(const [j,r] of values.entries()){
     let value
     try{value=adding?resource(r):xy(...row(r,2,'Resource tile'))}
     catch(e){fail('Row '+j+': '+e.message)}
     const k=key(value[0],value[1]),at=' at ('+value[0]+', '+value[1]+').'
     if(seen.has(k))fail('Row '+j+': duplicate resource tile'+at)
     if(adding&&existing.has(k))fail('Row '+j+': destination already has an authored resource'+at)
     if(!adding&&!existing.has(k))fail('Row '+j+': no matching authored resource'+at+' Generated resources use explicit removal rows.')
     seen.add(k);out.push(value)
    }
    if(adding)s.resources.push(...out)
    else s.resources=s.resources.filter(r=>!seen.has(key(r[0],r[1])))
    return
   }
   case 'put_resource':{
    exact(o,['op','row'],'Put resource')
    const r=resource(o.row),at=s.resources.findIndex(a=>a[0]===r[0]&&a[1]===r[1])
    if(at>=0)s.resources[at]=r
    else{if(s.resources.length>=MAX_RESOURCES)fail('Too many authored resources.');s.resources.push(r)}
    return
   }
   case 'remove_resource':{
    exact(o,['op','x','y'],'Remove authored resource');const [x,y]=xy(o.x,o.y)
    const at=s.resources.findIndex(r=>r[0]===x&&r[1]===y)
    if(at<0)fail('No authored resource at that tile. Generated resources use explicit removal rows.')
    s.resources.splice(at,1);return
   }
   case 'remove_generated':case 'restore_generated':{
    has(VERSION2,'Generated resource removal');exact(o,['op','row'],'Generated resource operation')
    const r=resource(o.row,true),at=s.removals.findIndex(a=>a[0]===r[0]&&a[1]===r[1])
    if(o.op==='remove_generated'){
     if(s.template.kind==='blank')fail('A blank template has no generated resource rows.')
     if(at>=0)fail('That generated resource already has a removal row.')
     if(s.removals.length>=MAX_REMOVALS)fail('Too many generated resource removals.')
     s.removals.push(r)
    }else{
     if(at<0||s.removals[at][2]!==r[2])fail('No matching expected generated-resource removal row.')
     s.removals.splice(at,1)
    }
    return
   }
   case 'set_rules':
    exact(o,['op','changes'],'Set rules');Object.assign(s.rules,clone(changes(o.changes,ruleKeys,'Rule changes')));rules(s.rules);return
   case 'set_metadata':{
    exact(o,['op','changes'],'Set metadata')
    Object.assign(s,clone(changes(o.changes,['name',...v>=VERSION2?['description','tags']:[]],'Metadata changes')));metadata(s,v);return
   }
   case 'set_seat':{
    exact(o,['op','seat','changes'],'Set seat');const i=seatIndex(o.seat)
    Object.assign(s.seats[i],clone(changes(o.changes,['civ','team','color','bot','stock','era',...v>=VERSION2?['start']:[]],'Seat changes')))
    seat(s.seats[i],v,n);return
   }
   case 'set_seats':{
    exact(o,['op','seats'],'Set seats')
    if(!Array.isArray(o.seats)||o.seats.length<2||o.seats.length>MAX_SEATS)fail('Scenario needs 2–12 seats.')
    const next=dimension(s.template,o.seats);o.seats.forEach(p=>seat(p,v,next))
    resize(next,o.seats.length!==s.seats.length);s.seats=clone(o.seats);return
   }
   case 'append_seats':{
    has(VERSION2,'Append seats');exact(o,['op','seats'],'Append seats')
    // Explicit append-only authoring on a fixed blank/minimal opening. No
    // generated-start reassignment, dimension change or old owner-ID remap.
    const blank=t=>t.kind==='blank'&&t.opening==='minimal'
    if(!blank(base.scenario.template)||!blank(s.template)||n!==base.n)fail('Appending seats requires an unchanged-size blank template with a minimal opening.')
    if(base.scenario.seats.some(p=>p.start===null)||s.seats.some(p=>p.start===null))fail('Appending seats requires explicit starts for every existing seat.')
    if(!Array.isArray(o.seats)||!o.seats.length||s.seats.length+o.seats.length>MAX_SEATS)fail('Append 1 or more seats without exceeding 12 total seats.')
    const next=[...s.seats,...o.seats]
    if(dimension(s.template,next)!==n)fail('Appending seats cannot change map dimensions.')
    for(const p of o.seats){seat(p,v,n);if(p.start===null)fail('Every appended seat requires an explicit start tile.')}
    s.seats=clone(next);return
   }
   case 'set_template':{
    exact(o,['op','template'],'Set template');template(o.template,v)
    resize(dimension(o.template,s.seats))
    s.template=clone(o.template);return
   }
   case 'rename_counter':{
    has(VERSION7,'Named counters');exact(o,['op','from','to'],'Rename counter')
    const doc=triggerDocument(),from=triggerId(o.from,'Source counter ID'),to=triggerId(o.to,'Destination counter ID')
    if(doc.version!==FLOW_VERSION||!doc.counters)fail('Named counters require declarations in trigger document V4.')
    const item=doc.counters.find(r=>r.id===from);if(!item)fail('No authored counter with ID '+from+'.')
    if(from===to)return
    if(doc.counters.some(r=>r.id===to))fail('Counter ID '+to+' already exists.')
    item.id=to
    for(const tr of doc.triggers){for(const c of tr.when)if(c.kind==='counterCompare'&&c.counter===from)c.counter=to
     for(const e of tr.effects)if((e.kind==='setCounter'||e.kind==='addCounter')&&e.counter===from)e.counter=to}
    storeTriggers(doc);return
   }
   case 'rename_trigger':{
    has(VERSION7,'Named trigger activation');exact(o,['op','from','to'],'Rename trigger')
    const doc=triggerDocument(),from=triggerId(o.from,'Source trigger ID'),to=triggerId(o.to,'Destination trigger ID')
    if(doc.version!==FLOW_VERSION)fail('Named trigger activation requires trigger document V4.')
    const found=doc.triggers.find(r=>r.id===from);if(!found)fail('No authored trigger with ID '+from+'.')
    if(from===to)return
    if(doc.triggers.some(r=>r.id===to))fail('Trigger ID '+to+' already exists.')
    found.id=to
    for(const tr of doc.triggers)for(const e of tr.effects)if(e.kind==='setTriggerEnabled'&&e.trigger===from)e.trigger=to
    storeTriggers(doc);return
   }
   case 'rename_objective':renameReference(o,false);return
   case 'rename_region':renameReference(o,true);return
   case 'set_region_rect':setRegionRect(o);return
   case 'append_trigger_rows':{
    const doc=triggerDocument(),regional=doc.version===REGIONAL_VERSION||doc.version===FLOW_VERSION
    const fields=['objectives','triggers',...regional?['regions']:[],...doc.version===FLOW_VERSION&&own(o,'counters')?['counters']:[]]
    exact(o,['op','version',...fields],'Append trigger rows')
    if(o.version!==doc.version)fail('Append requires the existing trigger document version.')
    let added=0
    for(const field of fields){
     const rows=o[field]
     if(!Array.isArray(rows)||(doc[field]?.length??0)+rows.length>(field==='counters'?FLOW_LIMITS.counters:TRIGGER_LIMITS[field]))fail('Append exceeds the existing '+field+' limit or is not an array.')
     added+=rows.length
    }
    if(!added)fail('Append requires at least one new objective, trigger or region.')
    // Validate the combined document, not the fragment in isolation.
    // Existing private audiences, IDs and ordered objective/trigger rows
    // are retained; references may point to prior or newly added rows.
    for(const field of fields)if(field!=='counters'||o[field].length)doc[field]=(doc[field]??[]).concat(o[field])
    storeTriggers(doc);return
   }
   case 'set_triggers':
    has(VERSION2,'Declarative triggers');exact(o,['op','document'],'Set triggers')
    s.triggers=o.document===null?null:canonicalScenarioTriggers(typeof o.document==='string'?o.document:JSON.stringify(o.document),s.seats.length,v,n).document;return
   case 'add_sites':case 'add_units':case 'add_berths':{
    exact(o,['op','rows'],'Add authored rows');const field=o.op.slice(4)
    append(field,o.rows,field==='sites'?MAX_SITES:field==='units'?MAX_UNITS:MAX_BERTHS);return
   }
   case 'remove_civilian_sites':case 'remove_civilian_units':{
    has(VERSION2,'Remove civilian placements')
    const field=o.op==='remove_civilian_sites'?'sites':'units',site=field==='sites'
    const allowed=site?CIVILIAN_SITES:CIVILIAN_UNITS,limit=site?MAX_SITES:MAX_UNITS
    exact(o,['op','rows'],'Remove civilian '+field)
    if(!Array.isArray(o.rows)||!o.rows.length||o.rows.length>limit)fail('Remove civilian '+field+' requires 1–'+limit+' rows.')
    const existing=new Map(s[field].map(r=>[atomKey(r),r])),seen=new Set()
    const berths=site&&v>=VERSION4?new Set(s.berths.map(atomKey)):null
    for(const [j,r] of o.rows.entries()){
     let value
     try{value=placement(r,field)}catch(e){fail('Row '+j+': '+e.message)}
     if(!allowed.includes(value[1]))fail('Row '+j+': only authored civilian '+field+' are allowed.')
     const key=atomKey(value),match=existing.get(key)
     if(seen.has(key))fail('Row '+j+': duplicate authored '+field+' owner/tile.')
     if(!match||match.length!==value.length||!match.every((a,i)=>a===value[i]))fail('Row '+j+': no exact matching authored '+field+' row.')
     if(berths?.has(key))fail('Row '+j+': a site with authored facility berths cannot be removed.')
     seen.add(key)
    }
    s[field]=s[field].filter(r=>!seen.has(atomKey(r)));return
   }
   case 'remove_site':case 'remove_unit':
    exact(o,['op','seat','x','y'],'Remove authored placement');removeAnchor(o.op==='remove_site'?'sites':'units',o.seat,o.x,o.y);return
   case 'remove_group':{
    has(VERSION3,'Squad group removal');exact(o,['op','seat','group'],'Remove squad group')
    const i=seatIndex(o.seat),g=int(o.group,1,MAX_UNITS,'Group ID'),length=s.units.length
    s.units=s.units.filter(r=>r[0]!==i||r[4]!==g);if(s.units.length===length)fail('No matching authored squad group.')
    return
   }
   case 'remove_berth':{
    has(VERSION4,'Authored berth removal');exact(o,['op','row'],'Remove berth')
    const r=placement(o.row,'berths'),at=s.berths.findIndex(a=>a.every((n,j)=>n===r[j]))
    if(at<0)fail('No matching authored berth.')
    s.berths.splice(at,1);return
   }
   case 'clear_berths':{
    has(VERSION4,'Authored berth removal');exact(o,['op','seat','x','y'],'Clear berths');const i=seatIndex(o.seat);xy(o.x,o.y)
    const key=i+':'+o.x+':'+o.y;s.berths=s.berths.filter(r=>atomKey(r)!==key);return
   }
   case 'clear_authored':
    exact(o,['op','starts'],'Clear authored geometry');bool(o.starts,'Clear custom starts');if(o.starts)has(VERSION2,'Custom starts');clear(o.starts);return
   default:fail('Unknown authoring operation: '+o.op.slice(0,80)+'.')
  }
 }
 for(let i=0;i<ops.length;i++)try{execute(ops[i])}catch(e){throw new ScenarioTransactionError('operation',e.message,i,base.hash)}
 flush();flushAppearance()
 try{return {...canonicalScenario(s),baseHash:base.hash,operationCount:ops.length}}
 catch(e){throw new ScenarioTransactionError('final',e.message,null,base.hash)}
}
