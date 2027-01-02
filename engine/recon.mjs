import {types,sight} from './roster.mjs'
import {nodeStage} from './gathering.mjs'
import {spec} from './doctrine.mjs'

// Same center-cell rule for commanders and the PC bridge. Memory can only
// be updated by an observation. Never retain a pointer to a live building.
export function observe(w,p,vis){
 const n=Math.sqrt(vis.length)
 function reveal(a,r){
  for(let y=Math.max(0,Math.floor(a.y-r));y<Math.min(n,a.y+r);y++){
   const dx=Math.sqrt(Math.max(0,r*r-(y+.5-a.y)**2))
   vis.fill(255,y*n+Math.max(0,Math.floor(a.x-dx)),y*n+Math.min(n,Math.ceil(a.x+dx)))
  }
 }
 for(const a of w.active)if(w.allied(a.i,p.id)&&!a.plan&&a.hp>0&&!(a.empUntil>w.tick))reveal(a,sight(a,w.players[a.i]))
 for(const e of w.battleEvents||[])if(e.k==='recon'&&e.i===p.id&&e.until>w.tick)reveal(e,e.radius)
}

// Keep the original tile even after harvesting deletes the simulation
// object. A replay can bring it back while the tile is still under fog.
// Only the next observation should change what this seat remembers.
export function observeResources(w,memory,vis,god=false){
 const lost=[],restored=[],drain=[]
 for(const entry of memory){
  const visible=vis[entry.tile]===255
  if(!visible&&entry.beforeGod===undefined)continue
  const {id,stage}=entry
  // Save only changed stages during temporary full vision. On exit emit
  // normal stage deltas, using the old sighting for tiles still in fog.
  const node=visible?w.ids[id]:null
  const current=visible?(node?nodeStage(node):-1):entry.beforeGod
  if(!god&&entry.beforeGod!==undefined)delete entry.beforeGod
  if(current===stage)continue
  if(god)entry.beforeGod??=stage
  entry.stage=current
  if(current===-1){lost.push(id);continue}
  if(stage===-1)restored.push(id)
  // Restored nodes start at full size on the client.
  if(stage!==-1||current!==0)drain.push([id,current])
 }
 return {lost,restored,drain}
}

// Remaining construction time is authoritative. The reservation flag can
// clear while a worker is still approaching its first actual labor tick.
export function unworkedBuilding(w,o,ticksPerSecond){
 return !!(o?.b&&o.build>0&&o.build>=spec(w.players[o.i],o.k).time*ticksPerSecond)
}

// Unstarted plans are private to their owner. Hiding the reserve beneath
// another seat's blueprint would disclose that order before work begins.
// A bare, drained field can still be inspected and distinguished from a pump.
export function observeOil(w,seat,vis,concealed=()=>false){
 const deposits=[]
 for(const [tile,a] of w.reserves){
  if(vis[tile]!==255)continue
  const pump=w.ids[w.block[tile]]
  if(pump&&(!pump.plan||pump.i===seat)&&!concealed(pump))continue
  deposits.push([a.x,a.y,a.stock,a.initialStock])
 }
 return deposits
}

export function scout(w,p){
 const n=Math.sqrt(w.land.length)
 const vis=p.survey??=new Uint8Array(w.land.length)
 vis.fill(0)
 observe(w,p,vis)
 const intel=p.objectives??=new Map()
 const searched=p.searched??=new Set()
 const tile=a=>Math.floor(a.x)+Math.floor(a.y)*n
 for(const enemy of w.players)if(!w.allied(enemy.id,p.id)&&vis[tile(enemy.origin)])searched.add(enemy.id)
 for(const [j,a] of intel)if(vis[j]||w.players[a.i].dead)intel.delete(j)
 for(const a of w.active){
  if(w.allied(a.i,p.id)||!a.b||a.hp<=0||a.plan||!types[a.k].producer)continue
  const j=tile(a)
  if(vis[j])intel.set(j,{i:a.i,x:a.x,y:a.y})
 }
}

// If a base no longer has known targets, patrol successive rings around
// the original spawn. Choose terrain only, never sample hidden occupancy.
export function objective(w,p,origin){
 const wonder=w.wonder?.sites.find(site=>!w.allied(p.id,site.i))
 if(wonder)return {x:wonder.x,y:wonder.y}
 const rivals=w.players.filter(a=>!w.allied(a.id,p.id)&&!a.dead)
 let best=null,score=Infinity
 function consider(a){
  const d=(a.x-origin.x)**2+(a.y-origin.y)**2
  if(d<score){score=d;best=a}
 }
 for(const record of p.objectives.values())consider(record)
 for(const other of rivals)if(!p.searched.has(other.id))consider(other.origin)
 if(best||!rivals.length)return best
 const n=Math.sqrt(w.land.length)
 const turn=p.sweep||0,base=rivals[turn%rivals.length].origin
 for(let j=0;j<32;j++){
  const phase=Math.floor(turn/rivals.length)+j
  const angle=phase*2.399963
  const r=10+Math.floor(phase%40/8)*11
  const x=Math.floor(base.x+r*Math.cos(angle)),y=Math.floor(base.y+r*Math.sin(angle))
  if(x<1||x>=n-1||y<1||y>=n-1||!w.land[x+y*n]||p.survey[x+y*n])continue
  p.sweep=turn+j*rivals.length+1
  return {x:x+.5,y:y+.5}
 }
 p.sweep=turn+1
 return base
}
