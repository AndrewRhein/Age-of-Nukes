// Read-only semantic comparison of two strictly canonical, actual validated
// scenario openings. No inferred object identity, automatic edits, file
// access, simulation steps, relay, or live match information.
import {canonicalScenario,BRUSHES} from './scenario_data.mjs'
export const MAX_COMPARE_DETAILS=32,MAX_COMPARE_REPORT_BYTES=512*1024
const SHA=/^[a-f0-9]{64}$/,resourceKinds=['food','timber','steel','oil'],brushNames=[null,...Object.keys(BRUSHES)]
const json=v=>JSON.stringify(v),same=(a,b)=>json(a)===json(b)
const text=(x,y)=>x<y?-1:x>y?1:0
export class ScenarioComparisonError extends Error{
 constructor(stage,message,beforeHash=null,afterHash=null){super(String(message).slice(0,512));this.stage=stage;this.beforeHash=beforeHash;this.afterHash=afterHash}
}
export function prepareScenarioComparison(before,after,expectedBeforeHash,expectedAfterHash,detailLimit=16){
 if(!Number.isInteger(detailLimit)||detailLimit<0||detailLimit>MAX_COMPARE_DETAILS)throw new ScenarioComparisonError('request','Detail limit must be a whole number from 0 to 32.')
 let a,b
 try{
  a=canonicalScenario(before)
  if(expectedBeforeHash!==undefined&&(typeof expectedBeforeHash!=='string'||!SHA.test(expectedBeforeHash)||a.hash!==expectedBeforeHash))throw Error('Before revision hash changed. Revalidate that document.')
 }catch(e){throw new ScenarioComparisonError('before',e.message,a?.hash??null,null)}
 try{
  b=canonicalScenario(after)
  if(expectedAfterHash!==undefined&&(typeof expectedAfterHash!=='string'||!SHA.test(expectedAfterHash)||b.hash!==expectedAfterHash))throw Error('After revision hash changed. Revalidate that document.')
 }catch(e){throw new ScenarioComparisonError('after',e.message,a.hash,b?.hash??null)}
 return {before:a,after:b,detailLimit}
}
// Snapshot real tick-zero terrain, actual generated/custom start locations,
// and actual neutral deposits/reserves. The World itself is discarded by
// the bridge; no gameplay/progress or hidden future state is inspected.
export function scenarioRevisionSnapshot(w){
 if(!w?.room?.scenario||w.tick!==0)throw Error('Revision comparison requires a validated scenario opening.')
 const resources=new Map()
 const add=(x,y,kind,stock)=>{
  x=Math.floor(x);y=Math.floor(y)
  const key=x+':'+y+':'+kind,r=resources.get(key)||[x,y,kind,0,0]
  r[3]++;r[4]+=stock;resources.set(key,r)
 }
 for(const o of w.objs)if(o.i===-1&&o.hp>0&&Number.isInteger(o.r)&&o.r>=0&&o.r<3)add(o.x,o.y,resourceKinds[o.r],o.stock)
 for(const pad of w.reserves.values())add(pad.x,pad.y,'oil',pad.stock)
 return {edge:w.n,terrain:w.terrain.slice(),land:w.land.slice(),bases:w.bases.map(p=>p.slice()),resources:[...resources.values()].sort((a,b)=>a[1]-b[1]||a[0]-b[0]||text(a[2],b[2]))}
}
class TileMask{
 constructor(edge){this.edge=edge;this.bits=new Uint8Array(Math.ceil(edge*edge/8));this.count=0;this.minX=edge;this.minY=edge;this.maxX=-1;this.maxY=-1}
 mark(x,y){
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=this.edge||y>=this.edge)throw Error('Comparison tile is outside the validated map dimensions.')
  const j=x+y*this.edge,at=j>>3,bit=1<<(j&7)
  if(this.bits[at]&bit)return
  this.bits[at]|=bit;this.count++
  this.minX=Math.min(this.minX,x);this.minY=Math.min(this.minY,y);this.maxX=Math.max(this.maxX,x);this.maxY=Math.max(this.maxY,y)
 }
 // Only authored/actual raster rows use this path. Their outer scan
 // supplies strictly disjoint runs, so no per-cell duplicate check is needed.
 // Region rectangles and other marker changes keep mark()'s overlap guard.
 disjointRun(x,y,length){
  if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(length)||x<0||y<0||y>=this.edge||length<1||x+length>this.edge)throw Error('Comparison tile is outside the validated map dimensions.')
  let start=x+y*this.edge,end=start+length
  while(start<end&&(start&7)){this.bits[start>>3]|=1<<(start&7);start++}
  const fullEnd=end&~7
  if(start<fullEnd){this.bits.fill(255,start>>3,fullEnd>>3);start=fullEnd}
  while(start<end){this.bits[start>>3]|=1<<(start&7);start++}
  this.count+=length;this.minX=Math.min(this.minX,x);this.minY=Math.min(this.minY,y);this.maxX=Math.max(this.maxX,x+length-1);this.maxY=Math.max(this.maxY,y)
 }
 rectangle(r){if(r)for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++)this.mark(x,y)}
 result(){return {edge:this.edge,encoding:'base64-bitset-lsb0',changedTiles:this.count,bounds:this.count?[this.minX,this.minY,this.maxX-this.minX+1,this.maxY-this.minY+1]:null,bits:this.count?Buffer.from(this.bits).toString('base64'):''}}
}
const fieldDiff=(a,b)=>Object.keys({...a,...b}).filter(k=>!same(a[k],b[k])).map(field=>({field,before:a[field]??null,after:b[field]??null}))
const metadata=s=>({name:s.name,description:s.description??'',tags:s.tags??[]})
const template=s=>({map:s.template.map,size:s.template.size,seed:s.template.seed,kind:s.template.kind??'generated',opening:s.template.opening??'standard',fairStarts:s.template.fairStarts??false})
const seat=s=>s?{civ:s.civ,team:s.team,color:s.color,bot:s.bot,stock:s.stock,era:s.era,start:s.start??null}:null
function indexedDiff(a,b,decorate=null){
 const changes=[]
 for(let i=0;i<Math.max(a.length,b.length);i++){
  const old=a[i]??null,next=b[i]??null
  if(!same(old,next))changes.push({seat:i,change:old===null?'added':next===null?'removed':'modified',before:old,after:next,...decorate?decorate(old,next):{}})
 }
 return changes
}
const tile0=r=>r.slice(0,2),tile2=r=>r.slice(2,4),tileKey=r=>r[0]+':'+r[1],anchorKey=r=>r[2]+':'+r[3]
// Validated authored and neutral rows contain only finite JSON scalars.
// Keep the old JSON comparison for anything outside that fast path.
const rowScalar=v=>v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)
function sameRow(a,b){
 if(a===b)return true
 if(a===null||b===null)return false
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return same(a,b)
 let equal=true
 for(let i=0;i<a.length;i++){
  if(!rowScalar(a[i])||!rowScalar(b[i]))return same(a,b)
  if(a[i]!==b[i])equal=false
 }
 return equal
}
function rowsDiff(before,after,key,loc,edge,limit){
 const a=new Map(before.map(r=>[key(r),r])),b=new Map(after.map(r=>[key(r),r]))
 let added=0,removed=0,modified=0,unchanged=0
 const details=[],mask=new TileMask(edge),changes=[]
 // The sorted order matters for retained details, not unchanged counts.
 // Find changed keys first and decorate each location once, not in sort().
 const collect=(k,old,next)=>{
  if(sameRow(old,next)){unchanged++;return}
  const at=loc(old??next)
  changes.push([k,at[0],at[1],old,next])
 }
 for(const [k,old] of a)collect(k,old,b.get(k)??null)
 for(const [k,next] of b)if(!a.has(k))collect(k,null,next)
 changes.sort((x,y)=>x[2]-y[2]||x[1]-y[1]||text(x[0],y[0]))
 for(const [,x,y,old,next] of changes){
  const change=old===null?'added':next===null?'removed':'modified'
  if(change==='added')added++;else if(change==='removed')removed++;else modified++
  mask.mark(x,y)
  if(details.length<limit)details.push({change,tile:[x,y],before:old,after:next})
 }
 const changeRecords=added+removed+modified
 return {beforeCount:before.length,afterCount:after.length,added,removed,modified,unchanged,changeRecords,details,omitted:changeRecords-details.length,mask:mask.result()}
}
function berthDiff(before,after,edge,limit){
 const count=rows=>{const map=new Map();for(const r of rows){const key=json(r),v=map.get(key)||{row:r,count:0};v.count++;map.set(key,v)}return map}
 const a=count(before),b=count(after),keys=[...new Set([...a.keys(),...b.keys()])].sort((x,y)=>{
  const p=(a.get(x)??b.get(x)).row,q=(a.get(y)??b.get(y)).row
  return p[3]-q[3]||p[2]-q[2]||p[0]-q[0]||text(p[1],q[1])
 })
 let addedRows=0,removedRows=0,retainedRows=0,changeRecords=0
 const mask=new TileMask(edge),details=[]
 for(const k of keys){
  const old=a.get(k)?.count??0,next=b.get(k)?.count??0
  retainedRows+=Math.min(old,next)
  if(old===next)continue
  addedRows+=Math.max(0,next-old);removedRows+=Math.max(0,old-next);changeRecords++
  const row=(a.get(k)??b.get(k)).row,at=tile2(row);mask.mark(...at)
  if(details.length<limit)details.push({row,tile:at,beforeCount:old,afterCount:next})
 }
 return {beforeCount:before.length,afterCount:after.length,addedRows,removedRows,retainedRows,changeRecords,details,omitted:changeRecords-details.length,mask:mask.result()}
}
function keyedDiff(before,after,limit,edge=null){
 const a=new Map(before.map(o=>[o.id,o])),b=new Map(after.map(o=>[o.id,o]))
 let added=0,removed=0,modified=0,unchanged=0
 const details=[],mask=edge===null?null:new TileMask(edge)
 for(const id of [...new Set([...a.keys(),...b.keys()])].sort(text)){
  const old=a.get(id)??null,next=b.get(id)??null
  if(same(old,next)){unchanged++;continue}
  const change=old===null?'added':next===null?'removed':'modified'
  if(change==='added')added++;else if(change==='removed')removed++;else modified++
  if(mask){mask.rectangle(old);mask.rectangle(next)}
  if(details.length<limit)details.push({id,change,before:old,after:next})
 }
 const changeRecords=added+removed+modified
 return {beforeCount:before.length,afterCount:after.length,added,removed,modified,unchanged,changeRecords,details,omitted:changeRecords-details.length,...mask?{affectedRegionMask:mask.result()}:{}}
}
function orderDiff(a,b){
 const old=a.map(o=>o.id),next=b.map(o=>o.id),before=new Set(old),after=new Set(next)
 return {changed:!same(old,next),relativeOrderChanged:!same(old.filter(k=>after.has(k)),next.filter(k=>before.has(k))),before:old,after:next}
}
function authoredTerrain(a,b,edge,limit,field='terrain',names=brushNames){
 const grid=s=>{const m=new Uint8Array(edge*edge);let count=0;for(const [x,y,n,k] of s[field]??[]){m.fill(names.indexOf(k),x+y*edge,x+y*edge+n);count+=n}return {m,count}}
 const old=grid(a),next=grid(b),mask=new TileMask(edge),counts=new Map(),details=[]
 let added=0,removed=0,modified=0,unchangedPainted=0,changeRecords=0
 for(let y=0;y<edge;y++)for(let x=0;x<edge;){
  const j=x+y*edge,from=old.m[j],to=next.m[j]
  if(from===to){if(from)unchangedPainted++;x++;continue}
  let end=x+1
  while(end<edge&&old.m[end+y*edge]===from&&next.m[end+y*edge]===to)end++
  mask.disjointRun(x,y,end-x)
  const length=end-x,key=from+':'+to
  counts.set(key,(counts.get(key)||0)+length)
  if(!from)added+=length;else if(!to)removed+=length;else modified+=length
  changeRecords++
  if(details.length<limit)details.push({x,y,length,before:names[from],after:names[to]})
  x=end
 }
 const transitions=[...counts.entries()].sort(([a],[b])=>text(a,b)).map(([k,cells])=>{const [from,to]=k.split(':').map(Number);return {before:names[from],after:names[to],cells}})
 return {beforeCells:old.count,afterCells:next.count,added,removed,modified,unchangedPainted,transitions,changeRecords,details,omitted:changeRecords-details.length,mask:mask.result()}
}
function actualTerrain(a,b,limit){
 if(a.edge!==b.edge)return {comparable:false,reason:'different map dimensions'}
 const edge=a.edge,mask=new TileMask(edge),details=[]
 let terrainChanged=0,landChanged=0,landToWater=0,waterToLand=0,changeRecords=0
 for(let y=0;y<edge;y++)for(let x=0;x<edge;){
  const j=x+y*edge,from=a.terrain[j],to=b.terrain[j],landFrom=a.land[j],landTo=b.land[j]
  if(from===to&&landFrom===landTo){x++;continue}
  let end=x+1
  while(end<edge&&a.terrain[end+y*edge]===from&&b.terrain[end+y*edge]===to&&a.land[end+y*edge]===landFrom&&b.land[end+y*edge]===landTo)end++
  mask.disjointRun(x,y,end-x)
  const length=end-x
  if(from!==to)terrainChanged+=length
  if(landFrom!==landTo){landChanged+=length;if(landFrom&&!landTo)landToWater+=length;else if(!landFrom&&landTo)waterToLand+=length}
  changeRecords++
  if(details.length<limit)details.push({x,y,length,beforeTerrain:from,afterTerrain:to,beforeLand:landFrom,afterLand:landTo})
  x=end
 }
 return {comparable:true,terrainChanged,landChanged,landToWater,waterToLand,changeRecords,details,omitted:changeRecords-details.length,mask:mask.result()}
}
const totals=rows=>resourceKinds.map(kind=>{
 const matches=rows.filter(r=>r[2]===kind)
 return {kind,count:matches.reduce((n,r)=>n+r[3],0),stock:matches.reduce((n,r)=>n+r[4],0)}
})
function actualResources(a,b,limit){
 const before=totals(a.resources),after=totals(b.resources),resourceTotals=before.map((v,i)=>({kind:v.kind,beforeCount:v.count,afterCount:after[i].count,countDelta:after[i].count-v.count,beforeStock:v.stock,afterStock:after[i].stock,stockDelta:after[i].stock-v.stock}))
 if(a.edge!==b.edge)return {comparable:false,reason:'different map dimensions',resourceTotals}
 return {comparable:true,resourceTotals,...rowsDiff(a.resources,b.resources,r=>tileKey(r)+':'+r[2],tile0,a.edge,limit)}
}
export function compareScenarioRevisions(prepared,left,right){
 const {before,after,detailLimit}=prepared,a=before.scenario,b=after.scenario,edge=Math.max(before.n,after.n)
 if(left.edge!==before.n||right.edge!==after.n)throw new ScenarioComparisonError('compare','Validated map dimensions do not match the revisions.',before.hash,after.hash)
 const oldObjectives=a.triggers?.objectives??[],newObjectives=b.triggers?.objectives??[],oldTriggers=a.triggers?.triggers??[],newTriggers=b.triggers?.triggers??[]
 const report={version:1,sameHash:before.hash===after.hash,detailLimit,detailsTruncatedForBudget:false,
  before:{hash:before.hash,version:a.version,edge:before.n,seatCount:a.seats.length,humanCount:a.seats.filter(p=>!p.bot).length},
  after:{hash:after.hash,version:b.version,edge:after.n,seatCount:b.seats.length,humanCount:b.seats.filter(p=>!p.bot).length},
  validation:{worlds:left===right?1:2},
  alignment:{authoredEdge:edge,actualComparable:before.n===after.n},
  fields:{metadata:fieldDiff(metadata(a),metadata(b)),template:fieldDiff(template(a),template(b)),rules:fieldDiff(a.rules,b.rules)},
  seats:indexedDiff(a.seats.map(seat),b.seats.map(seat),(old,next)=>({fields:old&&next?fieldDiff(old,next):[]})),
  terrain:authoredTerrain(a,b,edge,detailLimit),
  ...a.version>=6||b.version>=6?{surfaces:authoredTerrain(a,b,edge,detailLimit,'surfaces',['default','grass','dead_grass','desert','snow'])}:{},
  resources:rowsDiff(a.resources,b.resources,tileKey,tile0,edge,detailLimit),
  removals:rowsDiff(a.removals??[],b.removals??[],tileKey,tile0,edge,detailLimit),
  sites:rowsDiff((a.sites??[]).map(r=>[...r.slice(0,4),r[4]??0]),(b.sites??[]).map(r=>[...r.slice(0,4),r[4]??0]),anchorKey,tile2,edge,detailLimit),
  units:rowsDiff((a.units??[]).map(r=>[...r.slice(0,4),r[4]??null,...r.length===6?[r[5]]:[]]),(b.units??[]).map(r=>[...r.slice(0,4),r[4]??null,...r.length===6?[r[5]]:[]]),anchorKey,tile2,edge,detailLimit),
  berths:berthDiff(a.berths??[],b.berths??[],edge,detailLimit),
  triggerDocument:{beforeVersion:a.triggers?.version??null,afterVersion:b.triggers?.version??null,changed:(a.triggers?.version??null)!==(b.triggers?.version??null)},
  objectives:keyedDiff(oldObjectives,newObjectives,detailLimit),objectiveOrder:orderDiff(oldObjectives,newObjectives),
  triggers:keyedDiff(oldTriggers,newTriggers,detailLimit),triggerOrder:orderDiff(oldTriggers,newTriggers),
  regions:keyedDiff(a.triggers?.regions??[],b.triggers?.regions??[],detailLimit,edge),
  ...a.triggers?.counters||b.triggers?.counters?{counters:keyedDiff(a.triggers?.counters??[],b.triggers?.counters??[],detailLimit)}:{},
  actual:{starts:indexedDiff(left.bases,right.bases),terrain:actualTerrain(left,right,detailLimit),neutralResources:actualResources(left,right,detailLimit)}
 }
 report.summary={versionChanged:a.version!==b.version,triggerVersionChanged:report.triggerDocument.changed,
  metadataFields:report.fields.metadata.length,templateFields:report.fields.template.length,ruleFields:report.fields.rules.length,seatChanges:report.seats.length,
  authoredTerrainTiles:report.terrain.mask.changedTiles,resourceChanges:report.resources.changeRecords,removalChanges:report.removals.changeRecords,
  siteChanges:report.sites.changeRecords,unitChanges:report.units.changeRecords,berthRowsAdded:report.berths.addedRows,berthRowsRemoved:report.berths.removedRows,
  objectiveChanges:report.objectives.changeRecords,triggerChanges:report.triggers.changeRecords,regionChanges:report.regions.changeRecords,
  objectiveOrderChanged:report.objectiveOrder.changed,triggerOrderChanged:report.triggerOrder.changed,
  actualStartChanges:report.actual.starts.length,actualTerrainTiles:report.actual.terrain.mask?.changedTiles??null,actualNeutralChanges:report.actual.neutralResources.changeRecords??null}
 if(report.surfaces)report.summary.authoredSurfaceTiles=report.surfaces.mask.changedTiles
 if(report.counters)report.summary.counterChanges=report.counters.changeRecords
 // Preserve all exact counts and bitsets even on a maximally verbose
 // trigger revision. Samples are optional; deterministically drop them
 // together if the complete report ever crosses its independent bound.
 if(Buffer.byteLength(json(report),'utf8')>MAX_COMPARE_REPORT_BYTES){
  report.detailsTruncatedForBudget=true
  for(const section of [report.terrain,...report.surfaces?[report.surfaces]:[],report.resources,report.removals,report.sites,report.units,report.berths,report.objectives,report.triggers,report.regions,...report.counters?[report.counters]:[],report.actual.terrain,report.actual.neutralResources])if(section.details){section.details=[];section.omitted=section.changeRecords}
 }
 if(Buffer.byteLength(json(report),'utf8')>MAX_COMPARE_REPORT_BYTES)throw new ScenarioComparisonError('compare','Comparison report exceeds its fixed byte limit.',before.hash,after.hash)
 return report
}
