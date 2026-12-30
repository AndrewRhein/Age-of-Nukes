// Inspect the very rigs the native sheet baker consumes (without re-rendering
// 2,816 frames just to check joint geometry). No runtime or simulation state.
import assert from 'node:assert/strict'
import {workerSprite,workerClips} from './kit.mjs'
const byJob=new Map(),outfit=[]
workerSprite({}, {posesOnly:true,inspect({THREE,root,job,index,carrying,grip,builder}){
 assert(builder,'Test must inspect the shared construction outfit')
 const V=THREE.Vector3,Q=THREE.Quaternion
 const node=k=>root.getObjectByName(k),point=k=>node(k).getWorldPosition(new V())
 const tool=node('tool'),planks=node('load'),sack=node('worker_sack'),body=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(!o.isMesh)return
  for(let p=o;p;p=p.parent)if(['tool','load','worker_sack'].includes(p.name))return
  body.push(o.geometry.uuid)
 })
 body.sort()
 if(!outfit.length)outfit.push(...body)
 assert.deepEqual(body,outfit,job+' changed the builder’s clothing or body geometry')
 assert.equal(tool.parent,node('r_hand'),job+' lost the artist’s tool attachment')
 assert.equal(tool.visible,!carrying,job+' carries load and tool together')
 assert.equal(!!planks?.visible,carrying&&job==='chop',job+' incorrect timber carry')
 assert.equal(!!sack,carrying&&job!=='chop',job+' incorrect sack carry')
 const l=point('l_hand'),r=point('r_hand'),head=point('head'),leftShoulder=point('l_upperarm')
 const bounds=new THREE.Box3().setFromObject(tool)
 const d={index,right:r.toArray(),left:l.toArray(),top:bounds.max.y,bottom:bounds.min.y}
 if(index<workerClips.work){
  assert(r.y<head.y-.33,job+' travels with an arm raised overhead')
  if(!carrying){
   assert(l.y<leftShoulder.y-.25,job+' pretends to brace a non-existent load')
   assert(bounds.max.y<head.y+.36&&bounds.min.y>.20,job+' travel tool scrapes the floor or rises over the head')
  }
 }
 if(index>=workerClips.work&&index<workerClips.work+workerClips.workFrames){
  if(job==='work')assert(l.y<leftShoulder.y-.15,'Builder still braces an invisible plank during work')
  else{
   const pos=tool.worldToLocal(l.clone()),turn=tool.getWorldQuaternion(new Q()).invert().multiply(node('l_hand').getWorldQuaternion(new Q()))
   assert(pos.distanceTo(grip.at)<.02,job+' secondary hand slips from tool in strike '+index)
   assert(turn.angleTo(grip.turn)<.08,job+' secondary grip twists away from tool')
  }
 }
 if(sack){
  const box=new THREE.Box3().setFromObject(sack),size=box.getSize(new V())
  assert(size.x>.65&&size.y>.31&&size.z>.36,job+' sack too small to read at battlefield scale')
  assert(box.distanceToPoint(l)<.25,job+' bracing hand too far from sack')
 }
 if(!byJob.has(job))byJob.set(job,[])
 byJob.get(job).push(d)
}})
assert.deepEqual([...byJob.keys()],['work','chop','mine','farm'])
for(const [job,frames] of byJob){
 assert.equal(frames.length,44,job+' altered native sheet row count')
 const walk=frames.slice(1,13),strike=frames.slice(25,33)
 assert(Math.max(...walk.map(p=>p.right[0]))-Math.min(...walk.map(p=>p.right[0]))>.13,job+' walk lacks natural arm swing')
 assert(Math.max(...strike.map(p=>p.top))-Math.min(...strike.map(p=>p.top))>.35,job+' work tool lacks distinct stroke')
}
console.log('Pass: 176 actual shared-worker rigs maintain outfit identity, natural low tool travel, visible sacks/wood, four strokes and 24 locked two-hand frames')
