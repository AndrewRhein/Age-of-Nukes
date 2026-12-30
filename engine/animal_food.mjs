// Source-only local opt-in prototype for harvesting already-dead neutral
// animal rows. Never affects how an animal becomes dead. No new RNG use.
// Ordinary/remote/default and immutable authored scenarios stay legacy.
import {nodeStage} from './gathering.mjs'
export const ANIMAL_FOOD_RULES=1
const FOOD=Object.freeze({horse:90,cow:120,wolf:45})
export const animalFoodRoom=room=>room?.animalFoodRules===ANIMAL_FOOD_RULES&&!room.code&&!room.scenario
const isDeadAnimal=v=>Number.isSafeInteger(v?.id)&&v.id>0&&Number.isFinite(v.hp)&&v.hp<=0&&
 Object.hasOwn(FOOD,v.k)&&Number.isFinite(v.x)&&Number.isFinite(v.y)
const tile=(w,x,y)=>Math.floor(x)+Math.floor(y)*w.n
function legalNearby(w,v,occupied){
 const x0=Math.floor(v.x),y0=Math.floor(v.y),spots=[]
 for(let y=y0-2;y<=y0+2;y++)for(let x=x0-2;x<=x0+2;x++){
  if(x<1||y<1||x>=w.n-1||y>=w.n-1||!w.free(x,y)||occupied.has(tile(w,x,y)))continue
  spots.push({x,y,d:(x+.5-v.x)**2+(y+.5-v.y)**2})
 }
 spots.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x)
 return spots[0]
}
// Called exactly at the existing dead-row cleanup boundary. Staged tests
// can pass already-dead rows directly, with no live animal simulation.
export function preserveAnimalFood(w,rows){
 if(!animalFoodRoom(w.room))return
 const dead=(rows||[]).filter(isDeadAnimal)
 if(!dead.length&&!w.animalFoodPending?.length)return
 const pending=w.animalFoodPending??=[],seen=w.animalFoodSeen??=new Set()
 let fresh=false
 for(const v of dead){
  if(seen.has(v.id))continue
  seen.add(v.id);fresh=true
  pending.push({origin:v.id,kind:v.k,x:v.x,y:v.y,angle:Number.isFinite(v.angle)?v.angle:0})
 }
 if(!pending.length)return
 if(!fresh&&w.tick<(w.animalFoodRetry||0)&&w.layout===w.animalFoodLayout)return
 // Ordinary supplies occupy one tile. Never put a new supply on a live
 // mobile unit, live animal, solid resource, field or oil footprint.
 const occupied=new Set()
 for(const o of w.owned)if(!o.b&&o.hp>0&&!o.inside)occupied.add(tile(w,o.x,o.y))
 for(const o of w.wild||[])if(o.hp>0)occupied.add(tile(w,o.x,o.y))
 const left=[]
 for(const v of pending){
  const pt=legalNearby(w,v,occupied)
  if(!pt){left.push(v);continue}
  const o=w.add(-1,'supply',pt.x+.5,pt.y+.5)
  o.r=0;o.stock=o.initialStock=FOOD[v.kind];o.sprite=10;o.scale=1
  // Sprite is the existing Food wire family only. The client MUST NOT
  // render it as a berry or a placeholder; actual remains need source art.
  o.animalRemains={origin:v.origin,kind:v.kind,angle:v.angle}
  ;(w.animalFoodResources??=new Set()).add(o.id)
  occupied.add(tile(w,pt.x,pt.y))
 }
 w.animalFoodPending=left
 w.animalFoodLayout=w.layout
 w.animalFoodRetry=w.tick+10
}
export function initialResourceSources(w){
 // Do not put dynamically generated remains in the init map, even on
 // reconnect. Only actual current observation may reveal a new location.
 return w.objs.filter(o=>o.i<0&&(!animalFoodRoom(w.room)||!o.animalRemains))
}
const row=o=>[o.id,o.x,o.y,o.sprite,o.scale,o.r,nodeStage(o),{animal:o.animalRemains.kind,origin:o.animalRemains.origin,angle:o.animalRemains.angle}]
const matches=(w,entry,o)=>!!o?.animalRemains&&o.animalRemains.origin===entry.origin&&
 o.animalRemains.kind===entry.kind&&tile(w,o.x,o.y)===entry.tile
// Per-seat presentation memory, NOT authoritative World state. Keep the
// same memory array instance used by PlacementView. Normal remembered
// depletion/loss still runs through observeResources after this step.
export function observeAnimalFood(w,memory,vis,god=false,stable=Infinity){
 const added=[],forgotten=[]
 if(!animalFoodRoom(w.room))return {added,forgotten}
 const index=new Map()
 for(let j=memory.length-1;j>=0;j--){
  const entry=memory[j]
  if(!entry.animalFood)continue
  const visible=vis[entry.tile]===255,o=w.ids[entry.id],identity=matches(w,entry,o)
  // An unstable allocated ID is not the same resource after correction.
  // A God-only discovery must not become an ordinary hidden sighting.
  if(entry.id>stable||entry.godOnly&&!god&&(!visible||!identity||o.hp<=0)||visible&&o&&!identity){
   forgotten.unshift(entry.id);memory.splice(j,1);continue
  }
  if(entry.godOnly&&!god)delete entry.godOnly
  index.set(entry.id,entry)
 }
 for(const id of w.animalFoodResources||[]){
  const o=w.ids[id]
  if(!o?.animalRemains||o.hp<=0||o.stock<=0)continue
  const j=tile(w,o.x,o.y)
  if(vis[j]!==255)continue
  const old=index.get(id)
  if(old&&matches(w,old,o))continue
  if(old){
   // The replacement itself is visible. Discard its previously observed
   // identity before exposing the new visible row.
   const at=memory.indexOf(old);if(at!==-1)memory.splice(at,1)
   forgotten.push(id)
  }
  const entry={id,tile:j,stage:nodeStage(o),animalFood:true,origin:o.animalRemains.origin,kind:o.animalRemains.kind}
  if(god)entry.godOnly=true
  memory.push(entry);index.set(id,entry);added.push(row(o))
 }
 return {added,forgotten}
}
