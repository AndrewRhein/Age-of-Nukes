import {N,cell,types} from './sim.mjs'
import {liveConstructionReason} from './roster.mjs'
import {barrier,lineQuote} from './barriers.mjs'
import {quote,point,refresh} from './oil.mjs'
import {housingKind,housingPlanner,housingQuote} from './housing_planner.mjs'
import {unifiedRoads,infrastructureQuote,unfinishedRoadSections} from './infrastructure.mjs'

// Read-only inputs for the normal site, road, gate, wall and pipe rules.
// Use the last published frame, even while a late command is being replayed.
// Never consult the live collision grids to answer a cursor query.
export class PlacementView{
 constructor(w,seat,resources){
  this.seat=seat
  this.housingPlanner=housingPlanner(w.room)&&seat===0
  this.unifiedRoads=unifiedRoads(w.room)
  this.resources=resources
  this.cliffs=(w.cliffs||[]).flatMap(run=>run.map(([x,y])=>cell(x,y)))
  this.dens=[]
  this.land=w.land
  this.oilLand=w.oilLand
  this.site=w.site
  this.snap=w.snap
  this.footprint=w.footprint
  this.buildings=new Map()
  this.reserves=new Map()
  this.block=new Int32Array(N*N)
  this.fields=new Int32Array(N*N)
 }
 update(w,units,vis,deposits,stable=Infinity){
  const player=w.players[this.seat]
  // Give temporary full vision its own contacts. On exit, reconcile
  // the original sightings against the first normal frame below.
  if(player.god&&!this.scouted){
   this.scouted={buildings:this.buildings,reserves:this.reserves}
   this.buildings=new Map()
   this.reserves=new Map()
  }else if(!player.god&&this.scouted){
   this.buildings=this.scouted.buildings
   this.reserves=this.scouted.reserves
   this.scouted=null
  }
  this.players={[this.seat]:{id:this.seat,civ:player.civ,god:player.god,stock:player.stock.slice(),tech:{...player.tech}}}
  this.vis=vis
  this.dens=(w.wild||[]).filter(v=>["cave","bearDen","boarDen"].includes(v.k)&&v.hp>0&&vis[cell(v.x,v.y)]===255).map(v=>cell(v.x,v.y))
  this.ready=false
  this.army=[]
  // Match main.gd's last_seen rules. Moving contacts never persist.
  for(const [id,o] of this.buildings){
   if(id>stable||w.allied(o.i,this.seat)||vis[cell(o.x,o.y)]===255)this.buildings.delete(id)
  }
  for(const [id,k,i] of units){
   if(!types[k].b){
    if(i!==this.seat&&!types[k].transient&&!types[k].air){
     const {x,y}=w.ids[id]
     this.army.push({k,i,x,y})
    }
    continue
   }
   // Only copy the geometry of an already visible building. In particular,
   // preserve the orientation of a gate without keeping a live object.
   const {x,y,size,span,hp,build,plan,diagonal}=w.ids[id]
   const building={id,k,i,x,y,size,span,hp,build,plan,diagonal}
   if(k==='oil'&&i===this.seat)building.remaining=w.reserves.get(cell(x,y))?.stock||0
   this.buildings.set(id,building)
  }
  for(const tile of this.reserves.keys())if(vis[tile]===255)this.reserves.delete(tile)
  for(const [x,y,stock] of deposits)this.reserves.set(cell(x,y),{stock})
 }
 // Rebuild at most once per snapshot for placement or damage markers.
 // Resource tiles survive deletion until scouted again.
 prepare(){
  if(this.ready)return
  this.block.fill(0)
  this.fields.fill(0)
  this.ids={[-1]:{i:-1,k:'supply'}}
  for(const tile of this.cliffs)this.block[tile]=-1
  for(const tile of this.dens)this.block[tile]=-1
  for(const {tile,stage} of this.resources)if(stage!==-1)this.block[tile]=-1
  for(const o of this.buildings.values()){
   this.ids[o.id]=o
   this.footprint(o,j=>{
    // A queued gate reserves the surface over its still-standing panels.
    const overPanel=o.k==='gate'&&o.plan&&this.block[j]
    const grid=types[o.k].surface||o.k==='field'||overPanel?this.fields:this.block
    grid[j]=o.id
   })
  }
  this.ready=true
 }
 // Compare the player's planned network with and without the drag. Both
 // forecasts assume existing jobs finish, so an unrelated queued pump is
 // never credited to this route. Run the real flood on detached records.
 pipeline(route){
  const player={tech:this.players[this.seat].tech}
  const draft={owned:[],ids:{},block:{},fields:{},footprint:this.footprint,
   players:[player],reserves:new Map(),oilDirty:true}
  const add=o=>{
   const id=draft.owned.length+1
   const copy={...o,id,i:0,build:0,plan:false}
   draft.owned.push(copy)
   draft.ids[id]=copy
   const grid=o.k==='pipe'?draft.fields:draft.block
   draft.footprint(copy,j=>{grid[j]=id})
   if(o.k==='oil')draft.reserves.set(cell(o.x,o.y),{stock:o.remaining})
   return copy
  }
  for(const o of this.buildings.values()){
   if(o.i===this.seat&&['pipe','oil','refinery'].includes(o.k))add(o)
  }
  refresh(draft)
  const before=player.flow
  const offline=draft.owned.filter(o=>o.k==='oil'&&!o.linked)
  const sections=route.map(j=>add({...point(j),k:'pipe',hp:1,size:1}))
  draft.oilDirty=true
  refresh(draft)
  return {linked:sections.some(o=>o.linked),pumps:offline.filter(o=>o.linked).length,gain:player.flow-before}
 }
 check({k,x,y,start,turn,request}){
  const pt=this.snap(k,x,y,k==='airport'?turn&3:0),end=cell(pt.x,pt.y)
  const retired=liveConstructionReason(k)
  if(retired)return {check:k,request,start:start||0,...pt,valid:false,reason:retired,uncertain:false}
  this.prepare()
  const hidden=j=>this.vis[j]!==255
  let result,uncertain=false
  if(this.housingPlanner&&housingKind(k)&&start){
   result=housingQuote(this,k,start,x,y,N,this.players[this.seat])
   for(const spot of result.spots)this.footprint(this.snap(k,spot.x,spot.y),j=>{if(hidden(j))uncertain=true})
  }else if(k==='road'&&this.unifiedRoads){
   uncertain=hidden(start||end)||hidden(end)
   // Include rejected bends, endpoint candidates and detour probes, not
   // only the chosen visible route. All reads remain on this detached
   // owner-filtered frame; only the estimate bit is reported.
   result=infrastructureQuote(this,this.seat,start,end,N,j=>{if(hidden(j))uncertain=true})
   // Keep the final footprint check for the displayed route.
   for(const j of result.path)this.footprint(this.snap('road',j%N,Math.floor(j/N)),tile=>{if(hidden(tile))uncertain=true})
   // Only already observed, live, owned road/bridge plans count. The quote
   // still buys new segments only; this is a local resume hint, not a job.
   const unfinished=unfinishedRoadSections(this,this.seat,result.path)
   if(unfinished)result.unfinishedCount=unfinished
  }else if(k==='pipe'||barrier(k)||k==='road'){
   result=k==='pipe'?quote(this,this.seat,start,end):lineQuote(this,this.seat,k,start,end,N)
   if(k==='pipe'&&result.route.length)result.pipeline=this.pipeline(result.route)
   uncertain=hidden(start||end)||hidden(end)||result.route.some(hidden)
  }else{
   this.footprint(pt,j=>{if(hidden(j))uncertain=true})
   result={valid:this.site(k,pt,this.seat)}
  }
  return {check:k,request,start:start||0,...pt,...result,uncertain}
 }
}
