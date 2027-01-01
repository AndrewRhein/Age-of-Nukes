// Hand-to-hand soldiers of one nation: what they wear and hold, and how they swing.
// They stand on the jointed soldier rig (hips, chest, l_/r_ arms). The blade hangs
// from the right hand: a group named 'blade' at the grip, +X along the steel, -Y the
// cutting edge. Rig axes: +X front, +Y up, +Z the figure's right. Metres.
import {poseInfantry,clips} from './infantry_motion.mjs'
import {dress} from './figure.mjs'
const GRIP=[-.004,-.072,-.031],LEFT=[.006,-.073,.031]
// Rows: stand, walk, the blow (wind-up, two frames down, the bite, follow-through,
// recovery), fall, then salute and cheer. The blow has the worker's clip names, as
// in tools/melee_sprites.mjs: the client plays it on every hit with no code of its own.
const BLOW=6
export const meleeClips={idle:0,run:1,strides:clips.strides,strideLength:clips.strideLength,
 // Nobody here carries cargo or takes aim. The names keep code that asks for them safe.
 carry:1,work:13,workFrames:BLOW,aim:0,fire:16,kneel:0,low:0,lowFire:16,
 fall:19,fallFrames:clips.fallFrames,salute:30,saluteFrames:2,cheer:32,cheerFrames:2,all:34}
export const meleePoses=meleeClips.all

const maker=THREE=>{
 const mats=new Map()
 const mat=c=>{
  if(typeof c!=='string')return c
  if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear()}))
  return mats.get(c)
 }
 const put=(on,g,c,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>{
  const o=new THREE.Mesh(g,mat(c));o.position.set(...p);o.rotation.set(...r.map(a=>a*Math.PI/180));o.scale.set(...s);on.add(o);return o
 }
 return {put,
  box:(on,c,w,h,d,p,r)=>put(on,new THREE.BoxGeometry(w,h,d),c,p,r),
  cyl:(on,c,a,b,h,p,r,s,n=12)=>put(on,new THREE.CylinderGeometry(a,b,h,n),c,p,r,s),
  ball:(on,c,x,p,s)=>put(on,new THREE.SphereGeometry(x,14,9),c,p,[0,0,0],s),
  // A flat outline in the blade's X/Y plane.
  flat:(on,c,pts,t)=>{
   const shape=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)))
   return put(on,new THREE.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false}),c,[0,0,-t/2])
  }}
}
function empty(root){
 const rifle=root.getObjectByName('rifle')
 rifle?.parent.remove(rifle)
}
function socket(THREE,root){
 const g=new THREE.Group();g.name='blade';g.position.set(...GRIP)
 root.getObjectByName('r_hand').add(g)
 return g
}
// The forward-bent Nepalese blade, a little larger than life so it reads on the field.
function kukri(THREE,root){
 const k=maker(THREE),g=socket(THREE,root)
 k.cyl(g,'#4a2e1a',.017,.019,.14,[0,0,0],[0,0,90])
 k.cyl(g,'#b08a3c',.024,.024,.016,[.075,0,0],[0,0,90])
 k.flat(g,'#dfe5ea',[[.08,.022],[.20,.030],[.30,-.005],[.44,-.085],[.40,-.135],[.30,-.120],[.19,-.045],[.08,-.022]],.016)
}
function katana(THREE,root){
 const k=maker(THREE),g=socket(THREE,root)
 k.cyl(g,'#1d1c22',.018,.018,.30,[-.07,0,0],[0,0,90])
 for(let i=0;i<4;i++)k.box(g,'#d8cfae',.022,.039,.039,[-.18+i*.065,0,0],[0,0,0])
 k.cyl(g,'#c79a3a',.046,.046,.014,[.09,0,0],[0,0,90])
 k.flat(g,'#e6ebf0',[[.095,.018],[.38,.030],[.62,.052],[.86,.092],[.84,.052],[.62,.008],[.38,-.014],[.095,-.022]],.014)
}
// Kabuto, mask, lamellar cuirass and skirts, over dark cloth. Laces in the team colour.
function samurai(THREE,root,team){
 dress(THREE,root,{skin:'#b98d68',hair:'#17130f',shirt:'#33313f',trousers:'#3b3848',boots:'#26211c',gloves:'#26211c',bulk:1.02},team)
 // dress() dims its colours for the realistic light. These sheets use the flat one.
 const seen=new Set()
 root.traverse(o=>{if(o.isMesh&&o.material!==team&&!seen.has(o.material)){seen.add(o.material);o.material.color.multiplyScalar(2)}})
 const k=maker(THREE),J=n=>root.getObjectByName(n),iron='#3a3f4a',lacquer='#9c2b22',gold='#e0b040'
 const chest=J('chest'),hips=J('hips'),head=J('head')
 // cuirass: rows of plates, every other one laced
 for(let i=0;i<5;i++)k.cyl(chest,i%2?team:lacquer,.19-.004*i,.198-.004*i,.058,[0,-.10+i*.062,0],[0,0,0],[.78,1,1.05],14)
 k.box(chest,iron,.03,.09,.26,[.125,.235,0],[0,0,14])
 k.box(chest,gold,.012,.05,.05,[.145,.245,0],[0,0,14])
 // skirts: four laced panels
 for(const [x,z,yaw,w] of [[.155,0,0,.22],[-.15,0,180,.22],[0,.19,-90,.20],[0,-.19,90,.20]]){
  const a=new THREE.Group();a.position.set(x,-.03,z);a.rotation.y=yaw*Math.PI/180;hips.add(a)
  for(let i=0;i<3;i++)k.box(a,i===1?team:lacquer,.03,.072,w+.02*i,[.012+.016*i,-.035-i*.068,0],[0,0,12])
 }
 for(const s of [-1,1]){
  const p=s>0?'r_':'l_'
  // shoulder boards
  const a=new THREE.Group();a.position.set(0,.02,.055*s);a.rotation.x=-s*.30;J(p+'upperarm').add(a)
  for(let i=0;i<4;i++)k.box(a,i%2?team:lacquer,.19,.062,.028,[0,-.02-i*.058,.012*s*i])
  k.box(a,gold,.20,.018,.032,[0,.016,0])
  k.cyl(J(p+'forearm'),iron,.050,.042,.18,[0,-.14,0])
  k.cyl(J(p+'shin'),iron,.062,.052,.27,[.008,-.17,0])
  k.box(J(p+'shin'),gold,.02,.05,.06,[.062,-.045,0])
 }
 // helmet: bowl, brow plate, flared neck guard, crest
 k.ball(head,iron,.128,[-.005,.135,0],[1.05,.88,1])
 k.cyl(head,lacquer,.137,.146,.03,[0,.115,0],[0,0,0],[1.05,1,1])
 k.box(head,lacquer,.075,.014,.20,[.145,.128,0],[0,0,-14])
 for(let i=0;i<3;i++)k.cyl(head,i===1?team:lacquer,.138+i*.022,.160+i*.022,.036,[-.045-.008*i,.085-i*.036,0],[0,0,0],[.9,1,1])
 k.cyl(head,gold,.018,.022,.03,[0,.255,0])
 k.box(head,gold,.02,.06,.05,[.135,.165,0],[0,0,10])
 for(const s of [-1,1]){
  k.box(head,gold,.014,.17,.030,[.138,.225,.062*s],[s*28,0,8])
  k.box(head,gold,.014,.10,.022,[.145,.335,.098*s],[s*8,0,8])
 }
 k.ball(head,'#2a2528',.075,[.062,.018,0],[.95,.85,.95])                 // war mask
 k.box(head,'#d9d2c0',.01,.016,.06,[.133,.010,0])
}
// The donor already wears the slouch hat and the scabbard.
function gurkha(THREE,root){
 empty(root)
 kukri(THREE,root)
}
export const meleeFigures={
 gurkha:{id:97,name:'Gurkha',two:false,wear:gurkha},
 samurai:{id:97,name:'Samurai guard',two:true,wear:(THREE,root,team)=>{empty(root);samurai(THREE,root,team);katana(THREE,root)}},
}

// Where the right fist is, which way the blade points, which way it cuts, and how
// far the chest turns (+ to the right) and leans. World space of a standing figure.
// `off` is the free fist. Two-handed weapons put it on the grip instead.
const moves={
 gurkha:{
  idle:{at:[.33,1.06,.22],blade:[.45,.9,-.1],cut:[.9,-.45,0],turn:.10,lean:.05,off:[.30,1.12,-.20]},
  run:{at:[.16,1.15,.30],blade:[.30,.95,.05],cut:[.95,-.3,0],turn:0,lean:0,off:[.22,1.08,-.24]},
  strike:[
   {at:[-.06,1.62,.34],blade:[-.55,.80,.15],cut:[.8,.6,0],turn:.50,lean:-.08,off:[.38,1.25,-.14]},
   {at:[.10,1.76,.24],blade:[-.10,1,0],cut:[1,.1,0],turn:.30,lean:0,off:[.34,1.20,-.18]},
   {at:[.44,1.45,.08],blade:[.90,.35,-.2],cut:[.3,-.95,0],turn:-.12,lean:.16,off:[.16,1.08,-.28]},
   {at:[.44,1.02,-.06],blade:[.80,-.45,-.45],cut:[-.3,-.9,-.3],turn:-.42,lean:.30,off:[-.02,1.02,-.34]},
   {at:[.36,.96,-.10],blade:[.55,-.55,-.65],cut:[-.3,-.8,-.5],turn:-.46,lean:.26,off:[-.02,1.02,-.34]},
   {at:[.34,1.04,.12],blade:[.65,.65,-.25],cut:[.7,-.7,0],turn:-.05,lean:.10,off:[.22,1.08,-.26]},
  ]},
 samurai:{
  idle:{at:[.34,1.06,.05],blade:[.70,.71,-.03],cut:[.71,-.70,0],turn:.06,lean:.03},
  run:{at:[.16,1.22,.20],blade:[-.10,.99,.10],cut:[.99,.1,0],turn:.18,lean:0},
  strike:[
   {at:[.12,1.72,.05],blade:[-.45,.89,.06],cut:[.89,.45,0],turn:.10,lean:-.10},
   {at:[.24,1.74,.04],blade:[.20,.98,0],cut:[.98,-.2,0],turn:.05,lean:.02},
   {at:[.46,1.44,.02],blade:[.94,.34,0],cut:[.34,-.94,0],turn:-.05,lean:.16},
   {at:[.42,1.06,0],blade:[.90,-.42,-.05],cut:[-.42,-.9,0],turn:-.14,lean:.32},
   {at:[.38,1.00,0],blade:[.86,-.50,-.08],cut:[-.5,-.86,0],turn:-.16,lean:.30},
   {at:[.35,1.05,.03],blade:[.90,.42,-.03],cut:[.42,-.9,0],turn:-.02,lean:.10},
  ]},
}
function rig(THREE,root){
 const V=THREE.Vector3,Q=THREE.Quaternion,node=n=>root.getObjectByName(n)
 const orient=(o,world)=>o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert().multiply(world))
 const basis=(x,y)=>new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,new V().crossVectors(x,y)))
 // Close the hand round a handle at `at` that runs along `along`, knuckles to `cut`.
 function grab(s,at,along,cut){
  const p=s<0?'l_':'r_',upper=node(p+'upperarm'),fore=node(p+'forearm'),hand=node(p+'hand')
  const x=new V(...along).normalize(),y=new V(...cut).negate();y.addScaledVector(x,-y.dot(x)).normalize()
  const turn=basis(x,y),wrist=new V(...at).sub(new V(...(s<0?LEFT:GRIP)).applyQuaternion(turn))
  root.updateMatrixWorld(true)
  const a=fore.position.length(),b=hand.position.length(),from=upper.getWorldPosition(new V()),axis=wrist.sub(from)
  const dist=Math.min(a+b-.004,Math.max(Math.abs(a-b)+.01,axis.length()));axis.normalize()
  const proj=(a*a-b*b+dist*dist)/(2*dist),pole=new V(-.2,-.75,s*.65);pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const elbow=axis.clone().multiplyScalar(proj).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-proj*proj)))
  const d=elbow.clone().normalize(),e=axis.clone().multiplyScalar(dist).sub(elbow).normalize()
  const bend=e.clone().addScaledVector(d,-e.dot(d));if(bend.lengthSq()<1e-6)bend.set(1,0,0).addScaledVector(d,-d.x);bend.normalize()
  orient(upper,basis(bend,d.clone().negate()))
  fore.rotation.set(0,0,Math.acos(Math.max(-1,Math.min(1,d.dot(e)))))
  root.updateMatrixWorld(true)
  orient(hand,turn)
  for(const f of ['index','middle','ring','pinky'])for(const [n,c] of [[f,1.3],[f+'2',1.5]])node(p+n)?.rotation.set(s*c,0,0)
  root.updateMatrixWorld(true)
 }
 return {node,V,grab}
}
export function poseMelee(THREE,root,i,k){
 const c=meleeClips,m=moves[k],two=meleeFigures[k].two,{node,V,grab}=rig(THREE,root)
 const striking=i>=c.work&&i<c.work+BLOW
 // Facing square to the front: the donor rig is turned to carry a machine gun.
 for(const n of ['hips','spine','chest','neck','head','l_clavicle','r_clavicle'])node(n).rotation.set(0,0,0)
 const hold=(move,dy=0,dx=0)=>{
  node('chest').rotation.y=-move.turn*.6;node('spine').rotation.y=-move.turn*.4
  node('spine').rotation.z-=move.lean*.6;node('chest').rotation.z-=move.lean*.4
  node('head').rotation.y=move.turn*.8;node('head').rotation.z+=move.lean*.5
  const at=p=>[p[0]+dx,p[1]+dy,p[2]]
  grab(1,at(move.at),move.blade,move.cut)
  if(!two)return grab(-1,at(move.off),[.15,1,.1],[1,-.1,.25])
  // The left fist takes the end of the same handle, wherever the right one got to.
  const g=node('blade'),end=g.localToWorld(new V(-.16,0,0)),o=g.getWorldPosition(new V())
  const along=o.clone().sub(end),cut=g.localToWorld(new V(0,-1,0)).sub(o)
  grab(-1,end.toArray(),along.toArray(),cut.toArray())
 }
 if(i>=c.salute){
  // Blade upright before the face, then raised overhead and shaken.
  const f=i-c.salute
  lunge(THREE,root,0,f<2?.915:f===2?.92:.88)
  return hold({...m.idle,turn:0,lean:f<2?0:-.06,...f<2?{at:[[.30,1.22,.12],[.26,1.38,.06]][f],blade:[.05,1,0],cut:[1,-.05,0]}:
   {at:f===2?[.14,1.84,.20]:[.20,1.72,.22],blade:f===2?[.15,1,.1]:[.45,.9,.1],cut:[1,-.2,0]}})
 }
 if(striking){
  const f=i-c.work
  // Weight goes from the back foot onto the front one with the blow.
  poseInfantry(THREE,root,clips.idle)
  const into=[-.05,-.02,.06,.11,.10,.03][f]
  lunge(THREE,root,into,[.91,.91,.88,.84,.84,.88][f])
  return hold(m.strike[f],(f>1?-.05:0),into)
 }
 if(i>=c.run&&i<c.work){
  poseInfantry(THREE,root,clips.run+i-c.run)
  const t=(i-c.run)/c.strides*2*Math.PI,y=node('hips').position.y-.925,swing=Math.cos(t)
  const move={...m.run,at:[...m.run.at],off:m.run.off&&[...m.run.off]}
  // The free arm pumps against the legs. Two hands on one grip only bob.
  move.at[0]+=two?.02*Math.sin(2*t):.10*swing
  if(!two)move.off[0]-=.16*swing
  return hold(move,y+.02*Math.sin(2*t),.10)
 }
 // Standing and falling keep the guard: take it up first, then let the
 // body carry it down.
 lunge(THREE,root,0,.905)
 hold(m.idle)
 if(i>=c.fall)poseInfantry(THREE,root,clips.fall+i-c.fall)
}
// Left foot forward, right foot back, hips at a height between them.
function lunge(THREE,root,x,height){
 const V=THREE.Vector3,Q=THREE.Quaternion,node=n=>root.getObjectByName(n)
 node('hips').position.set(x,height,0)
 root.updateMatrixWorld(true)
 for(const [s,fx,fz] of [[-1,.20+x*1.2,-.13],[1,-.20,.15]]){
  const p=s<0?'l_':'r_',thigh=node(p+'thigh'),shin=node(p+'shin'),foot=node(p+'foot')
  const a=shin.position.length(),b=foot.position.length(),axis=new V(fx,.095,fz).sub(thigh.getWorldPosition(new V()))
  const dist=Math.min(a+b-.001,axis.length());axis.normalize()
  const proj=(a*a-b*b+dist*dist)/(2*dist),pole=new V(1,0,s*.2);pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const knee=axis.multiplyScalar(proj).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-proj*proj))).normalize()
  const world=(o,q)=>o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert().multiply(q))
  world(thigh,new Q().setFromUnitVectors(new V(0,-1,0),knee))
  shin.rotation.set(0,0,-Math.acos(Math.max(-1,Math.min(1,(dist*dist-a*a-b*b)/(2*a*b)))))
  root.updateMatrixWorld(true)
  world(foot,new Q().setFromEuler(new THREE.Euler(0,-s*.18,0)))
 }
 root.updateMatrixWorld(true)
}
