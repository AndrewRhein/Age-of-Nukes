// Sprite sheets for hand-to-hand soldiers, one row of MELEE per unit key.
// A sheet has the infantry's rows except that one eight-frame blow takes the
// place of aim, fire and kneel. The blow uses the worker's clip names (`work`,
// `workFrames`), so the client plays it on every hit with no code of its own:
// it starts when row slot 16 changes and lasts .6 s.
// Row fields:
//  model [folder,id]  'vehicles' or 'special/vehicles', as in tools/kit.mjs
//  strip [names]      joints of the source model to leave out (its rifle...)
//  gear(rig)          optional: builds the weapon. rig.hold('r_') returns a group
//                     in that fist whose +X runs up the handle; rig.part() adds
//                     a mesh; rig.node(name) finds a joint; rig.steel etc. paints
//  carry, run, blow   poses of the arms. A pose is {r:[x,y,z],rd:[dx,dy,dz],...}:
//                     r/l = where the wrist goes in metres (+X front, +Y up, +Z his
//                     right), rd/ld = where the top of the weapon in that fist
//                     points, two:n = the left fist holds the same handle n m up it
//  weapon, thick     joint of the source model that is the weapon, and how much
//                     stouter to draw it: a true handle is thinner than a pixel
//  drop(mesh,at)      true for a loose mesh to leave out, `at` its middle in its joint
//  height             taller or shorter than the 1.8 m skeleton
// `gun:[folder,id,joint,bore]` instead draws an ordinary armed soldier, and
// `dog:true` leaves the unit to dogSprite() in kit.mjs.
import {poseInfantry,clips as base} from './infantry_motion.mjs'
const BLOW=8
export const meleeClips={idle:0,run:1,strides:base.strides,strideLength:base.strideLength,
 // Nobody here carries cargo or takes aim. The names keep code that asks for them safe.
 carry:1,work:13,workFrames:BLOW,aim:0,fire:16,kneel:0,low:0,lowFire:16,
 fall:21,fallFrames:base.fallFrames,salute:32,saluteFrames:2,cheer:34,cheerFrames:2,all:36}
// How far into the blow the body is (-1 wound up, 1 through), frame by frame.
const LEAN=[-.6,-1,-.1,1,1,.75,.35,.1]
// One-handed blow from over the shoulder, landing on the fourth frame (.23 s in).
const OVER=[
 {r:[.10,1.52,.34],rd:[-.45,.9,.1]},{r:[-.06,1.72,.30],rd:[-.85,.5,.05]},{r:[.28,1.72,.20],rd:[.35,.95,0]},
 {r:[.50,1.22,.08],rd:[.95,-.1,-.15]},{r:[.44,1.00,.0],rd:[.75,-.65,-.25]},{r:[.36,.98,.05],rd:[.7,-.6,-.2]},
 {r:[.30,1.02,.18],rd:[.7,.3,-.05]},{r:[.26,1.05,.26],rd:[.6,.75,0]}]
// The same with both hands on a long handle.
const TWO=[
 {r:[.20,1.28,.24],rd:[-.2,1,.15],two:-.26},{r:[.10,1.62,.20],rd:[-.75,.65,.1],two:-.26},{r:[.34,1.58,.12],rd:[.3,.95,0],two:-.26},
 {r:[.50,1.14,.06],rd:[.97,-.1,-.05],two:-.26},{r:[.46,.92,.03],rd:[.85,-.5,-.1],two:-.26},{r:[.40,.92,.06],rd:[.85,-.4,-.05],two:-.26},
 {r:[.30,1.0,.14],rd:[.75,.5,0],two:-.26},{r:[.24,1.05,.2],rd:[.5,.85,.05],two:-.26}]
const SHIELD={l:[.34,1.06,-.16],ld:[0,1,0]}
const withShield=list=>list.map((p,i)=>({...p,...SHIELD,l:[.34+[-.04,-.06,.04,.12,.1,.06,.02,0][i],1.08,-.17]}))
// Trench club: ash shaft, iron collar and studs. A spade hangs on the back.
function trenchClub(g){
 const w=g.hold('r_')
 g.part(w,g.rod(.030,.54,.036),g.wood,[.13,0,0],[0,0,-Math.PI/2])
 g.part(w,g.rod(.062,.20,.07),g.iron,[.40,0,0],[0,0,-Math.PI/2])
 for(let i=0;i<12;i++){const a=i*Math.PI/2+(i%3)*.5,c=Math.cos(a),q=Math.sin(a);g.part(w,g.box(.035,.035,.035),g.steel,[.33+(i%3)*.065,c*.074,q*.074],[a,0,0])}
 const back=g.node('chest')
 g.part(back,g.rod(.016,.5),g.wood,[-.25,.08,.06],[.45,0,0])
 g.part(back,g.box(.02,.24,.17),g.iron,[-.26,-.20,-.07],[.45,0,0])
}
// A tall ballistic shield on the left forearm: dark plate, glass slit, a band
// of the owner's colour.
function ballisticShield(g){
 const w=new g.THREE.Group(),plate=g.paint(0x2c3135),rim=g.paint(0x565d62)
 w.position.set(.0,-.073,.031);w.name='shield';g.node('l_hand').add(w)
 // +X runs up the grip, so the plate is tall along X and faces +Y (fingers, forward).
 const face=-.10
 g.part(w,g.box(.98,.035,.52),plate,[-.06,face,.05]);g.part(w,g.box(1.02,.022,.56),rim,[-.06,face+.014,.05])
 g.part(w,g.box(.10,.05,.30),g.paint(0x9cc4cf),[.27,face,.05])
 g.part(w,g.box(.11,.05,.50),g.team,[-.02,face,.05])
}
function sledge(g){
 const w=g.hold('r_')
 g.part(w,g.rod(.028,.72),g.wood,[.20,0,0],[0,0,-Math.PI/2])
 g.part(w,g.box(.105,.25,.105),g.iron,[.55,0,0]);for(const s of [-1,1])g.part(w,g.box(.115,.03,.115),g.steel,[.55,s*.12,0])
}
function baton(g){
 const w=g.hold('r_'),black=g.paint(0x17191b)
 g.part(w,g.rod(.028,.64,.034),black,[.22,0,0],[0,0,-Math.PI/2]);g.part(w,g.rod(.036,.05),g.steel,[.53,0,0],[0,0,-Math.PI/2])
 g.part(w,g.rod(.018,.13),black,[.10,0,.07],[Math.PI/2,0,0])
}
// The sling of the rifle the pioneer leaves behind.
const slung=(mesh,at)=>mesh.parent.name==='chest'&&at.z<-.125&&(at.y<.16||at.y>.24)&&Math.abs(at.x)>.14
export const MELEE={
 raider:{model:['vehicles',162],strip:['rifle'],gear:trenchClub,blow:OVER,
  carry:{r:[.24,1.06,.27],rd:[.55,.83,.05],l:[.20,1.02,-.27]}},
 breacher:{model:['vehicles',101],strip:['rifle'],gear(g){ballisticShield(g);sledge(g)},blow:withShield(OVER),
  carry:{r:[.16,1.10,.30],rd:[-.35,.93,.1],...SHIELD}},
 legion:{model:['vehicles',111],strip:['rifle'],weapon:'axe',thick:1.7,drop:slung,blow:TWO,
  carry:{r:[.24,1.02,.2],rd:[.35,.92,.1],two:-.26}},
 shield:{model:['vehicles',117],strip:['rifle'],gear:baton,blow:withShield(OVER),
  carry:{r:[.20,1.02,.28],rd:[.5,.86,.1],...SHIELD}},
 // Rows below belong to claude/push2-melee-art2.
 gurkha:null,
 samurai:null,
 sas:null,
 exo:null,
 warDog:null
}

// Joint lengths and hand layout are the same on every soldier model.
const FIST=[-.002,-.073,-.031]
function rigOf(THREE,root,team){
 const V=THREE.Vector3,Q=THREE.Quaternion,node=name=>root.getObjectByName(name)
 const orient=(o,world)=>{o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert().multiply(world));o.updateMatrixWorld(true)}
 const basis=(x,y)=>new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,new V().crossVectors(x,y)))
 const paint=(c,o)=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),...o})
 return {THREE,root,node,team,paint,wood:paint(0x8a5f36),iron:paint(0x3a3f43),steel:paint(0xb4bcc0),gold:paint(0xc9a040),
  box:(x,y,z)=>new THREE.BoxGeometry(x,y,z),rod:(r,h,top=r)=>new THREE.CylinderGeometry(top,r,h,10),
  part(parent,geometry,material,at=[0,0,0],turn=[0,0,0]){const m=new THREE.Mesh(geometry,material);m.position.set(...at);m.rotation.set(...turn);parent.add(m);return m},
  hold(p){const g=new THREE.Group();g.name=p==='r_'?'weapon':'offhand';g.position.set(FIST[0],FIST[1],p==='r_'?FIST[2]:-FIST[2]);node(p+'hand').add(g);return g},
  // Put a fist at `at` with the top of what it holds pointing along `top`.
  arm(s,at,top,pole=[-.5,-.8,s*.7]){
   const p=s<0?'l_':'r_',upper=node(p+'upperarm'),fore=node(p+'forearm'),hand=node(p+'hand')
   root.updateMatrixWorld(true)
   const from=upper.getWorldPosition(new V()),x=new V(...top).normalize(),fist=new V(...at),a=fore.position.length(),b=hand.position.length()
   // The fingers go on along the forearm as far as the grip allows.
   let y=from.clone().lerp(fist,.35).add(new V(0,-.12,0)).sub(fist);y.addScaledVector(x,-y.dot(x))
   if(y.lengthSq()<1e-4)y.set(0,1,0).addScaledVector(x,-x.y);y.normalize()
   const grip=basis(x,y),wrist=fist.clone().sub(new V(FIST[0],FIST[1],s>0?FIST[2]:-FIST[2]).applyQuaternion(grip))
   const axis=wrist.sub(from),dist=Math.min(a+b-.004,Math.max(Math.abs(a-b)+.01,axis.length()));axis.normalize()
   const proj=(a*a-b*b+dist*dist)/(2*dist),side=new V(...pole);side.addScaledVector(axis,-side.dot(axis)).normalize()
   const elbow=axis.clone().multiplyScalar(proj).addScaledVector(side,Math.sqrt(Math.max(0,a*a-proj*proj)))
   const d=elbow.clone().normalize(),e=axis.clone().multiplyScalar(dist).sub(elbow).normalize(),bend=e.clone().addScaledVector(d,-e.dot(d))
   if(bend.lengthSq()<1e-6)bend.set(1,0,0).addScaledVector(d,-d.x);bend.normalize()
   orient(upper,basis(bend,d.clone().negate()))
   fore.rotation.set(0,0,Math.acos(Math.max(-1,Math.min(1,d.dot(e)))));fore.updateMatrixWorld(true)
   orient(hand,grip)
   for(const f of ['index','middle','ring','pinky']){node(p+f)?.rotation.set(s*1.25,0,0);node(p+f+'2')?.rotation.set(s*1.4,0,0)}
   node(p+'thumb')?.rotation.set(s*1.0,0,.6,'ZXY');node(p+'thumb2')?.rotation.set(s*.6,0,0)
   root.updateMatrixWorld(true)
  },
  leg(s,x,y,z,pitch){
   const p=s<0?'l_':'r_',thigh=node(p+'thigh'),shin=node(p+'shin'),foot=node(p+'foot'),a=shin.position.length(),b=foot.position.length()
   root.updateMatrixWorld(true)
   const axis=new V(x,y,z).sub(thigh.getWorldPosition(new V())),dist=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,axis.length()));axis.normalize()
   const proj=(a*a-b*b+dist*dist)/(2*dist),pole=new V(1,0,s*.19);pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const knee=axis.clone().multiplyScalar(proj).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-proj*proj))).normalize()
   orient(thigh,new Q().setFromUnitVectors(new V(0,-1,0),knee))
   shin.rotation.set(0,0,-Math.acos(Math.max(-1,Math.min(1,(dist*dist-a*a-b*b)/(2*a*b)))));shin.updateMatrixWorld(true)
   orient(foot,new Q().setFromEuler(new THREE.Euler(0,-s*.13,pitch,'YZX')))
  }}
}
// Arm targets are given for a man standing straight. They move with the chest.
function arms(g,pose,sway=0){
 const V=g.THREE.Vector3,top=new V(...pose.rd).normalize(),r=new V(...pose.r)
 r.x+=sway*.05;r.y+=Math.abs(sway)*.02
 g.arm(1,r.toArray(),top.toArray(),pose.rp)
 if(pose.two)g.arm(-1,r.clone().addScaledVector(top,pose.two).toArray(),top.toArray(),pose.lp)
 else if(pose.ld)g.arm(-1,[pose.l[0],pose.l[1]+Math.abs(sway)*.02,pose.l[2]],pose.ld,pose.lp)
 else{const l=pose.l||[.12,.9,-.3];g.arm(-1,[l[0]-sway*.22,l[1]+Math.abs(sway)*.05,l[2]],[.8,.5,.2],pose.lp)}
}
export function poseMelee(THREE,root,i,row,team){
 const c=meleeClips,g=rigOf(THREE,root,team),{node}=g,carry=row.carry,run=row.run||carry
 if(i>=c.salute&&i<c.cheer){
  poseInfantry(THREE,root,base.salute+i-c.salute)
  // The shield stays up in front of the other arm.
  if(carry.ld)g.arm(-1,carry.l,carry.ld)
  root.updateMatrixWorld(true)
  return
 }
 const stand=(height,x=0)=>{
  for(const n of ['hips','spine','chest','neck','head','l_clavicle','r_clavicle'])node(n)?.rotation.set(0,0,0)
  node('hips').position.set(x,height,0)
 }
 stand(.915)
 if(i>=c.run&&i<c.work){
  // The legs and torso of the infantry's run, with the weapon kept in hand.
  poseInfantry(THREE,root,base.run+i-c.run)
  arms(g,run,Math.cos(2*Math.PI*(i-c.run)/c.strides))
 }else if(i>=c.fall&&i<c.salute){
  arms(g,carry)
  poseInfantry(THREE,root,base.fall+i-c.fall)
 }else if(i>=c.work&&i<c.work+c.workFrames){
  const f=i-c.work,t=(row.lean||LEAN)[f],on=Math.max(0,t),back=Math.max(0,-t),turn=row.turn??.38
  stand(.9-.07*on-.02*back,.15*on-.05*back)
  node('hips').rotation.y=turn*.35*t;node('spine').rotation.set(0,turn*.5*t,.05*back-.20*on);node('chest').rotation.set(0,turn*.5*t,.06*back-.14*on)
  node('head').rotation.set(0,-turn*.9*t,.12*on)
  g.leg(1,-.16+.52*on,.095,.15,0);g.leg(-1,.16-.34*on,.095+.03*on,-.14,-.35*on)
  arms(g,row.blow[f])
 }else if(i>=c.cheer){
  const up=i===c.cheer
  stand(up?.93:.88);node('chest').rotation.z=up?.08:-.03;node('head').rotation.z=up?.2:.05
  g.leg(1,-.02,.095,.16,0);g.leg(-1,.02,.095,-.16,0)
  arms(g,{...carry,two:0,r:up?[.16,1.86,.28]:[.24,1.62,.30],rd:[.25,1,-.1]})
 }else{
  // On guard: knees soft, left foot forward.
  stand(.885);node('spine').rotation.z=-.07;node('head').rotation.z=.06
  g.leg(-1,.18,.095,-.14,0);g.leg(1,-.16,.095,.14,0)
  arms(g,carry)
 }
 root.updateMatrixWorld(true)
}
// The 3D model of one pose, and the whole sheet. `kit` carries the bake's own
// tools so this file needs nothing from kit.mjs (which imports it).
export function meleeModel(kit,row){
 const {THREE,load}=kit,model=load(...row.model),root=model.root
 for(const name of row.strip||[]){const o=root.getObjectByName(name);o?.parent.remove(o)}
 if(row.weapon){const o=root.getObjectByName(row.weapon);o.name='weapon';if(row.thick)o.scale.set(1,row.thick,Math.sqrt(row.thick))}
 if(row.drop){
  const loose=[]
  root.updateMatrixWorld(true)
  root.traverse(o=>{if(o.isMesh&&row.drop(o,o.parent.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()))))loose.push(o)})
  for(const o of loose)o.parent.remove(o)
 }
 const team=model.team
 row.gear?.(rigOf(THREE,root,team))
 return model
}
export function meleeSprite(kit,catalog,k,row=MELEE[k]){
 const {THREE,collect,simplify,raster,drawSheet,lighter,atlas,side,write,retainStudy}=kit,V=THREE.Vector3
 const n=96,dirs=16,scale=.49*(row.height||1),poses=meleeClips.all,frames=[],base=meleeModel(kit,row),light=base.real?2.1:1.33
 let radius=.94,top=1.08,bottom=.77
 for(let i=0;i<poses;i++){
  const root=base.root.clone(true)
  poseMelee(THREE,root,i,row,base.team)
  const batches=collect({...base,root},scale,new V(),{},()=>'body',.009)
  batches.body=simplify(batches.body,.009)
  frames.push(batches)
  const v=batches.body.vertices
  for(const q of batches.body.indices){
   const j=q*3,r=Math.hypot(v[j],v[j+1])
   radius=Math.max(radius,r);top=Math.max(top,r*.5+.866026*v[j+2]);bottom=Math.max(bottom,r*.5-.866026*v[j+2])
  }
 }
 const span=Math.max(2*radius,top+bottom)*1.055,frame={span,anchor:.5+(top-bottom)/(2*span)}
 const texture='infantry_'+k,portrait=kit.portrait()
 retainStudy(k,frames[0].body)
 raster(atlas,portrait,side,frames[0],{},0,null,light)
 write(texture,lighter(drawSheet('raster',frames,{n,dirs,frame,look:light,border:k})))
 catalog[k]={kit:true,marine:true,source:base.spec.id,name:base.spec.name,texture,tip:null,turret:false,tips:[],clips:meleeClips,
  footprint:[.68,.51],portrait,...frame,dirs,poses}
 console.log('Baked melee',k,base.spec.id,dirs*poses,'span',span.toFixed(2))
}
// Everyone in the table who has a figure yet.
export function meleeSprites(kit,catalog,only=Object.keys(MELEE)){
 for(const k of only)if(MELEE[k]?.model)meleeSprite(kit,catalog,k)
}
