// Shared construction worker: lower idle/march tools, leave a free arm free,
// and maintain a two-hand grip on the original tool during a work stroke.
// This is offline artwork only; the runtime's pose/assignment IDs are unchanged.
export function workerGrip(THREE,root){
 const tool=root.getObjectByName('tool'),hand=root.getObjectByName('l_hand'),q=new THREE.Quaternion()
 root.updateMatrixWorld(true)
 return {at:tool.worldToLocal(hand.getWorldPosition(new THREE.Vector3())),
  turn:tool.getWorldQuaternion(q).invert().multiply(hand.getWorldQuaternion(new THREE.Quaternion()))}
}

// Solve the actual arm's two bone lengths without changing the original
// clothing, proportions, tool transform or the artist's twist about the limb.
function poseArm(THREE,root,side,target,wrist=null,pole=null){
 const V=THREE.Vector3,Q=THREE.Quaternion,down=new V(0,-1,0)
 const upper=root.getObjectByName(side+'_upperarm'),fore=root.getObjectByName(side+'_forearm'),hand=root.getObjectByName(side+'_hand')
 root.updateMatrixWorld(true)
 const a=fore.position.length(),b=hand.position.length(),shoulder=upper.getWorldPosition(new V())
 const ray=target.clone().sub(shoulder),dist=ray.length()
 if(dist<1e-6)return
 ray.divideScalar(dist)
 const reach=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,dist)),along=(a*a-b*b+reach*reach)/(2*reach)
 const bend=pole?.clone()??fore.getWorldPosition(new V()).sub(shoulder)
 bend.addScaledVector(ray,-bend.dot(ray))
 if(bend.lengthSq()<1e-6){bend.set(1,0,0).addScaledVector(ray,-ray.x);if(bend.lengthSq()<1e-6)bend.set(0,0,1)}
 bend.normalize()
 const elbow=shoulder.clone().addScaledVector(ray,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
 const end=shoulder.clone().addScaledVector(ray,reach)
 function pointBone(bone,to){
  const q=bone.getWorldQuaternion(new Q()),from=down.clone().applyQuaternion(q)
  const turn=new Q().setFromUnitVectors(from,to.normalize()).multiply(q)
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new Q()).invert().multiply(turn))
  root.updateMatrixWorld(true)
 }
 pointBone(upper,elbow.clone().sub(shoulder))
 pointBone(fore,end.clone().sub(elbow))
 if(!wrist)wrist=fore.getWorldQuaternion(new Q())
 hand.quaternion.copy(hand.parent.getWorldQuaternion(new Q()).invert().multiply(wrist))
 root.updateMatrixWorld(true)
}

function handAt(THREE,root,side,x,y,z,toolTurn=null){
 const chest=root.getObjectByName('chest'),V=THREE.Vector3,Q=THREE.Quaternion
 const sign=side==='r'?1:-1,turn=chest.getWorldQuaternion(new Q())
 poseArm(THREE,root,side,chest.localToWorld(new V(x,y,z*sign)),toolTurn,new V(-.65,0,.6*sign).applyQuaternion(turn))
}

// The source hammer and pitchfork run along local X, the axe and pick along Y.
// Keep the grip parented to the right hand while holding the head alongside
// the body rather than overhead all through idle and the walk cycle.
function travellingTool(THREE,root,job,phase){
 const V=THREE.Vector3,Q=THREE.Quaternion,tool=root.getObjectByName('tool')
 const axis=(job==='work'?new V(.48,-.87,.13):job==='mine'?new V(.77,.62,.11):new V(.89,.44,.13)).normalize()
 axis.x+=.055*phase;axis.normalize()
 let x,y
 if(job==='work'||job==='farm'){
  x=axis;y=new V(0,1,0).addScaledVector(x,-x.y).normalize()
 }else{
  y=axis;x=new V(1,0,0).addScaledVector(y,-y.x).normalize()
 }
 const basis=new THREE.Matrix4().makeBasis(x,y,new V().crossVectors(x,y))
 return new Q().setFromRotationMatrix(basis).multiply(tool.quaternion.clone().invert())
}

export function workerHands(THREE,root,{job,index,carry,work,fall,grip}){
 if(index>=fall)return
 const Q=THREE.Quaternion
 root.updateMatrixWorld(true)
 if(index<work){
  const phase=index===0?0:Math.cos((index-1)%12*Math.PI/6),loaded=index>=carry
  // Keep the original shoulder brace and load attachment on the left.
  // The empty right hand swings naturally instead of miming a hammer.
  handAt(THREE,root,'r',.05+phase*.13,loaded?-.28:-.24,.33,
   loaded?null:travellingTool(THREE,root,job,phase))
  if(!loaded)handAt(THREE,root,'l',-.025-phase*.15,-.29,.30)
  return
 }
 if(job==='work'){
  // Construction is a one-handed action; do not brace an absent plank.
  handAt(THREE,root,'l',.07,-.21,.29)
 }else if(grip){
  const tool=root.getObjectByName('tool')
  poseArm(THREE,root,'l',tool.localToWorld(grip.at.clone()),tool.getWorldQuaternion(new Q()).multiply(grip.turn))
 }
}

// A visible, tied burlap shoulder sack. Use the original timber attachment
// as the anchor, so the worker's existing bracing hand contacts the bag.
// The source had a tiny dark oval hidden behind the shoulder at battle zoom.
export function workerSack(THREE,root){
 const V=THREE.Vector3,load=root.getObjectByName('load'),shoulder=root.getObjectByName('l_clavicle')
 const bag=new THREE.Group();bag.name='worker_sack'
 bag.position.copy(load.position).add(new V(-.05,.075,-.105).applyQuaternion(load.quaternion))
 bag.quaternion.copy(load.quaternion);shoulder.add(bag)
 const cloth=new THREE.MeshStandardMaterial({color:new THREE.Color(0xc7a06a).convertSRGBToLinear(),roughness:.95})
 const seam=new THREE.MeshStandardMaterial({color:new THREE.Color(0x8e6237).convertSRGBToLinear(),roughness:1.})
 const twine=new THREE.MeshStandardMaterial({color:new THREE.Color(0xd0af76).convertSRGBToLinear(),roughness:1.})
 const shape=new THREE.SphereGeometry(1,12,10),p=shape.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),rough=1+.045*Math.cos(9*x+5*y)*Math.cos(8*z)
  p.setXYZ(i,.33*x,.20*y*rough,.21*z*rough)
 }
 shape.computeVertexNormals()
 bag.add(new THREE.Mesh(shape,cloth))
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.047,.088,.12,9),cloth)
 neck.rotation.z=Math.PI/2;neck.position.x=.32;bag.add(neck)
 const tie=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.025,9),twine)
 tie.rotation.z=Math.PI/2;tie.position.x=.365;bag.add(tie)
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.077,.095,8),cloth)
 tip.rotation.z=-Math.PI/2;tip.position.x=.40;bag.add(tip)
 // One seam along the outer face gives the fabric an edge even at 1x zoom.
 const line=new THREE.CatmullRomCurve3([new V(-.22,.115,-.12),new V(-.06,.18,-.09),new V(.11,.17,-.09),new V(.27,.10,-.10)])
 bag.add(new THREE.Mesh(new THREE.TubeGeometry(line,9,.012,5,false),seam))
 return bag
}
