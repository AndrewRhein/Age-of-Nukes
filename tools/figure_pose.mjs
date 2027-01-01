// Poses for unarmed figures on the soldier rig: leaders without a weapon, the
// Prophet and the Invoker. Same clip numbers as the infantry, with the aim and
// fire rows used for a raised-arm cast. A figure may set on root.userData:
//   raise: 'r_'  this arm stays up while running (the Prophet's bell)
//   cast: f({THREE,root,node,lift,fire})  its own power gesture for the aim and fire rows
//   hold:  'r_'  this arm keeps its grip while running (the Invoker's staff)
import {poseInfantry,clips} from './infantry_motion.mjs'
export function poseFigure(THREE,root,i,marks={}){
 const c=clips,running=i>=c.run&&i<c.aim,falling=i>=c.fall,casting=i===c.aim||i===c.fire
 const node=name=>root.getObjectByName(name),V=THREE.Vector3
 if(running||falling){
  const prop=node('accessory')
  if(prop?.parent)prop.parent.remove(prop)
  const swing=running?.64*Math.cos(2*Math.PI*(i-c.run)/c.strides):0
  for(const s of [-1,1]){
   const p=s>0?'r_':'l_'
   if(running&&(marks.raise===p||marks.hold===p))continue
   const grip=marks.hold===p||marks.raise===p
   node(p+'upperarm').rotation.set(-s*(running?.21:.45),0,running?-.53+s*swing:-.24)
   node(p+'forearm').rotation.set(0,0,running?1.10:.39)
   node(p+'hand').rotation.set(0,0,0)
   if(grip)continue
   node(p+'thumb').rotation.set(s*.79,0,.43)
   node(p+'thumb2').rotation.set(s*.61,0,-.63)
   for(const f of ['index','middle','ring','pinky']){
    node(p+f).rotation.set(s*.72,0,0)
    node(p+f+'2').rotation.set(s*.84,0,0)
   }
  }
 }
 // Turn an arm about the body's left-right axis, expressed in the shoulder's frame.
 const lift=(p,angle)=>{
  root.updateMatrixWorld(true)
  const arm=node(p+'upperarm'),parent=new THREE.Quaternion()
  arm.parent.getWorldQuaternion(parent)
  arm.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,0,1).applyQuaternion(parent.invert()),angle))
 }
 if(running&&marks.raise)lift(marks.raise,.1*Math.sin(4*Math.PI*(i-c.run)/c.strides))
 // The sandwich board swings clear of the striding knees.
 if(running&&node('boardfront')){
  const t=2*Math.PI*(i-c.run)/c.strides
  node('boardfront').rotation.z+=.47+.06*Math.sin(2*t)
  node('boardback').rotation.z+=.05+.06*Math.cos(2*t)
 }
 if(running&&marks.hold&&node('staff'))node('staff').position.y+=.14
 if(casting&&marks.cast)marks.cast({THREE,root,node,lift,fire:i===c.fire})
 else if(casting){
  const fire=i===c.fire
  lift('l_',marks.raise?1.5+.2*fire:.62+.12*fire)
  if(marks.hold)lift(marks.hold,.5+.14*fire)
  if(marks.raise)lift(marks.raise,.12*fire)
  node('spine').rotation.z+=fire?-.05:.07
  node('head').rotation.z+=.12
 }
 poseInfantry(THREE,root,i)
}
