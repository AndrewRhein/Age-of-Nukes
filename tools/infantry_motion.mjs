// Rig-space clips for +X-facing bipeds, Y up. Solve the legs from the actual
// bone lengths. The weapon remains parented to the hands through every pose.
export const clips={idle:0,run:1,strides:12,strideLength:.97,aim:13,fire:14,kneel:15,low:18,lowFire:19,fall:20,fallFrames:11,
 // Peacetime: half and full salute, then two beats of a cheer.
 salute:31,saluteFrames:2,cheer:33,cheerFrames:2,all:35}
export function poseInfantry(THREE,root,pose){
 const c=clips, V=THREE.Vector3,Q=THREE.Quaternion
 const node=name=>{
  const o=root.getObjectByName(name)
  if(!o)throw Error('Missing infantry joint '+name)
  return o
 }
 const hips=node('hips'),chest=node('chest'),spine=node('spine'),head=node('head')
 // Source poses may be kneeling or mid-stride. The shared leg rig is
 // full size even when its root has been lowered for a display pose.
 const h=1
 const crouched=hips.position.y<.8
 const down=new V(0,-1,0)
 function orient(o,world){
  o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert().multiply(world))
 }
 // Bend towards the knee pole, then put the sole on its own world-space pitch.
 function leg(s,x,y,z,pitch){
  const prefix=s<0?'l_':'r_',thigh=node(prefix+'thigh'),shin=node(prefix+'shin'),foot=node(prefix+'foot')
  const a=shin.position.length(),b=foot.position.length()
  const from=thigh.getWorldPosition(new V()),to=new V(x,y,z).multiplyScalar(h)
  const axis=to.sub(from)
  const dist=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,axis.length()))
  axis.normalize()
  const proj=(a*a-b*b+dist*dist)/(2*dist)
  const pole=new V(1,0,s*.19)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const knee=axis.clone().multiplyScalar(proj).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-proj*proj)))
  orient(thigh,new Q().setFromUnitVectors(down,knee.normalize()))
  shin.rotation.set(0,0,-Math.acos(Math.max(-1,Math.min(1,(dist*dist-a*a-b*b)/(2*a*b)))))
  orient(foot,new Q().setFromEuler(new THREE.Euler(0,-s*.13,pitch,'YZX')))
 }
 const sin=Math.sin,cos=Math.cos,pi=Math.PI
 // A straight arm hangs along its own -Y and bends forward at the elbow. Reach
 // `to` with the wrist, elbow towards `pole`, then lay the hand along `point`
 // with the thumb towards `thumb`. World space.
 function arm(s,to,pole,point,thumb,curl){
  const p=s<0?'l_':'r_',upper=node(p+'upperarm'),fore=node(p+'forearm'),hand=node(p+'hand')
  root.updateMatrixWorld(true)
  const a=fore.position.length(),b=hand.position.length(),from=upper.getWorldPosition(new V())
  const axis=new V(...to).sub(from),dist=Math.min(a+b-.004,Math.max(Math.abs(a-b)+.01,axis.length()));axis.normalize()
  const proj=(a*a-b*b+dist*dist)/(2*dist),side=new V(...pole);side.addScaledVector(axis,-side.dot(axis)).normalize()
  const elbow=axis.clone().multiplyScalar(proj).addScaledVector(side,Math.sqrt(Math.max(0,a*a-proj*proj)))
  const d=elbow.clone().normalize(),e=axis.clone().multiplyScalar(dist).sub(elbow).normalize()
  const x=e.clone().addScaledVector(d,-e.dot(d));if(x.lengthSq()<1e-6)x.set(1,0,0).addScaledVector(d,-d.x);x.normalize()
  const basis=(x,y)=>new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,new V().crossVectors(x,y)))
  orient(upper,basis(x,d.clone().negate()))
  fore.rotation.set(0,0,Math.acos(Math.max(-1,Math.min(1,d.dot(e)))))
  root.updateMatrixWorld(true)
  const y=new V(...point).normalize().negate(),t=new V(...thumb);t.addScaledVector(y,-t.dot(y)).normalize()
  orient(hand,basis(t,y))
  for(const f of ['index','middle','ring','pinky'])for(const [n,k] of [[f,1],[f+'2',1.2]]){const o=root.getObjectByName(p+n);if(o)o.rotation.set(s*curl*k,0,0)}
  root.updateMatrixWorld(true)
 }
 // Stand up straight: heels together for a salute, feet apart for a cheer.
 function upright(gap,height=.925){
  hips.position.set(0,height,0)
  for(const o of [hips,spine,chest,head,node('neck'),root.getObjectByName('l_clavicle'),root.getObjectByName('r_clavicle')])o?.rotation.set(0,0,0)
  root.updateMatrixWorld(true)
  leg(-1,gap*.3,.095,-.075-gap,0);leg(1,-gap*.3,.095,.075+gap,0)
 }
 if(pose>=c.salute&&pose<c.salute+c.saluteFrames){
  // The weapon goes across the back. Small things in the hand are put away.
  for(const n of ['bomb','dressing','controller']){const o=root.getObjectByName(n);o?.parent.remove(o)}
  const weapon=['rifle','launcher','weapon'].map(n=>root.getObjectByName(n)).find(Boolean)
  upright(0)
  if(weapon){
   weapon.parent.remove(weapon)
   chest.add(weapon)
   const x=new V(0,.80,-.60).normalize(),z=new V(-1,0,0)
   weapon.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,new V().crossVectors(z,x),z))
   const box=new THREE.Box3()
   weapon.position.set(0,0,0);root.updateMatrixWorld(true)
   const back=chest.matrixWorld.clone().invert()
   weapon.traverse(o=>{if(o.isMesh)box.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(back.clone().multiply(o.matrixWorld)))})
   weapon.position.set(-.20-box.max.x,.10-(box.min.y+box.max.y)/2,-(box.min.z+box.max.z)/2)
  }
  const h=head.getWorldPosition(new V()),full=pose===c.salute+1
  arm(-1,[.035,.80,-.255],[-1,0,-.3],[.05,-1,0],[1,0,0],.55)
  if(full)arm(1,[h.x+.105,h.y+.035,.205],[.25,-.35,1],[-.10,.40,-.92],[.9,-.45,-.1],.05)
  else arm(1,[.27,1.33,.27],[-.1,-.5,1],[.35,.75,-.55],[.8,-.4,.3],.2)
  chest.rotation.z=.03
 }else if(pose>=c.cheer&&pose<c.cheer+c.cheerFrames){
  const up=pose===c.cheer
  upright(.07,up?.93:.87)
  chest.rotation.z=up?.10:-.05;head.rotation.z=up?.22:.05
  root.updateMatrixWorld(true)
  // Weapon overhead in both hands, pumped up and down.
  arm(1,up?[.13,1.79,.26]:[.20,1.70,.27],[.3,-.2,1],[.12,.04,-1],[.3,1,0],.9)
  arm(-1,up?[.12,1.81,-.27]:[.19,1.71,-.28],[.3,-.2,-1],[0,1,.35],[1,0,0],1.0)
 }
 if(crouched&&(pose===c.idle||pose===c.aim||pose===c.fire)){
  hips.position.y=.902
  leg(-1,.18,.095,-.13,0)
  leg(1,-.14,.095,.13,0)
 }
 if(pose>=c.run&&pose<c.aim){
  const t=(pose-c.run)/c.strides*2*pi
  hips.position.y=(.836-.041*sin(2*t))*h
  hips.rotation.y+=.14*cos(t)
  spine.rotation.y-=.24*cos(t)
  spine.rotation.z-=.21
  chest.rotation.x+=.052*sin(t)
  head.rotation.z+=.14
  for(const s of [-1,1]){
   const f=t+(s===1?pi:0),lift=Math.max(0,-sin(f))
   leg(s,.349*cos(f)-.088*lift,.096+.295*lift*lift,s*.107,-.94*lift*Math.max(.1,-cos(f)+.48))
  }
 }else if(pose>=c.kneel&&pose<c.fall){
  const t=Math.min(1,(pose-c.kneel+1)/(c.low-c.kneel+1))
  hips.position.y=(.903-.396*t)*h
  spine.rotation.z-=.115*t
  head.rotation.z+=.09*t
  leg(-1,.11+.267*t,.095,-.147,0)
  leg(1,-.088-.311*t,.095+.053*t,.145,-1.21*t)
 }else if(pose>=c.fall&&pose<c.fall+c.fallFrames){
  // Recoil, knees give way, shoulder hits first, then the body settles.
  const f=pose-c.fall
  const [height,roll,tilt,fold]=[
   [.878,.03,.09,.18],[.79,.09,.18,.48],[.65,.18,.31,.8],
   [.49,.33,.43,1.15],[.355,.63,.57,1.31],[.24,.94,.62,1.25],
   [.19,1.24,.71,1.05],[.175,1.51,.81,.79],[.215,1.41,.87,.62],
   [.18,1.49,.93,.51],[.168,1.51,.94,.46]
  ][f]
  hips.position.set(-.12*Math.min(1,(pose-c.fall)/6)*h,height*h,.07*Math.min(f,6)*h)
  hips.rotation.set(roll,-.12-.62*roll,tilt-.78*roll,'YXZ')
  spine.rotation.z+=.22*Math.sin(f*pi/10)
  head.rotation.z-=.2
  for(const s of [-1,1]){
   const p=s===1?'r_':'l_'
   node(p+'thigh').rotation.set(s*.14,0,fold*(s===1?.69:1))
   node(p+'shin').rotation.set(0,0,-fold*(s===1?1.35:1.75))
   node(p+'foot').rotation.z=-.37
  }
 }
 if(pose===c.fire||pose===c.lowFire){
  chest.rotation.z+=.059
  chest.position.x-=.034*h
 }
 root.updateMatrixWorld(true)
 if(pose>=c.fall&&pose<c.fall+c.fallFrames){
  const box=new THREE.Box3().setFromObject(root,true)
  hips.position.y-=box.min.y
  hips.position.z-=(box.max.z+box.min.z)*.5
  hips.position.x-=(box.max.x+box.min.x)*.5*Math.min(1,(pose-c.fall)/6)
  root.updateMatrixWorld(true)
 }
}
