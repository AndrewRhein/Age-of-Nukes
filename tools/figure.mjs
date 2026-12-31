// Dresses the game's jointed soldiers and workers for a custom civ, from a plain
// description in its civ.mjs (civs/README.md lists every option). The skeleton,
// the poses and whatever is in the hands stay; the body, clothes and hat are new.
// Joint space: +X is forward, +Y up, +Z the figure's right. Metres.
export const hats=['cowboy','top','santa','elf','bowler','cap','helmet','horned','crown','hood','shako','wizard','straw','tricorn','fur','headband','feather','chef','antlers']
export const weapons=['lever','longrifle','gatling','blunderbuss','tube','bow','candy']
const defaults={skin:'#c08a66',hair:'#3b2c22',shirt:'#6b6a4a',trousers:'#4d4a3a',boots:'#2f2620',height:1,bulk:1}
export const options=['figure','legs','skin','hair','longHair','beard','beardLength','moustache','glasses','shirt','sleeves','trousers','boots','gloves','belt','vest','coat','skirt','apron','belly','collar','scarf','cape','pack','sash','badge','stripes','hat','hatColor','hatBand','weapon','weaponColor','tool','height','bulk','pegLeg','hook','extra']
// The bake's sun is strong. This much less light, and a colour looks as written.
export const LIGHT=.5
const HELD=/^(rifle|launcher|dressing|aidbag|bomb|controller|tool|load)$/,HAND=/^[lr]_hand$/
export function dress(THREE,root,look,team){
 const f={...defaults,...look},b=f.bulk,mats=new Map()
 const mat=c=>{
  if(c==='team')return team
  if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear().multiplyScalar(f.parts?1:LIGHT)}))
  return mats.get(c)
 }
 const J=n=>{const o=root.getObjectByName(n);if(!o)throw Error('Missing joint '+n);return o}
 // Everything worn goes; what is held, and the props on the ground, stay.
 const old=[]
 root.traverse(o=>{
  if(!o.isMesh)return
  let p=o.parent,body=false
  for(;p&&p!==root;p=p.parent){if(HELD.test(p.name))return;if(p.name)body=true}
  if(body)old.push(o)
 })
 for(const o of old)o.parent.remove(o)
 const put=(on,g,c,x=0,y=0,z=0,s=[1,1,1],r=[0,0,0])=>{
  const o=new THREE.Mesh(g,mat(c));o.position.set(x,y,z);o.scale.set(...s);o.rotation.set(...r.map(a=>a*Math.PI/180));on.add(o);return o
 }
 const ball=(on,c,x,y,z,r,s,t)=>put(on,new THREE.SphereGeometry(r,12,8),c,x,y,z,s,t)
 const cyl=(on,c,x,y,z,top,bottom,h,s,t,n=12)=>put(on,new THREE.CylinderGeometry(top,bottom,h,n),c,x,y,z,s,t)
 const box=(on,c,x,y,z,w,h,d,t)=>put(on,new THREE.BoxGeometry(w,h,d),c,x,y,z,[1,1,1],t)
 const torus=(on,c,x,y,z,R,r,s,t=[90,0,0])=>put(on,new THREE.TorusGeometry(R,r,6,16),c,x,y,z,s,t)
 const hips=J('hips'),spine=J('spine'),chest=J('chest'),head=J('head')
 const jacket=f.coat||f.shirt,sleeve=f.sleeves||f.coat||f.shirt
 // A sculpted figure (figures/<name>.glb): every object belongs to the joint it is named after.
 if(f.parts){sculpted(THREE,root,f,team);root.updateMatrixWorld(true);return}
 // trunk
 ball(hips,f.trousers,0,.0,0,.165,[.95*b,.85,1.12*b])
 cyl(spine,jacket,0,.05,0,.165,.155,.28,[.88*b,1,1.08*b])
 ball(chest,jacket,.0,.1,0,.2,[.8*b,1.05,1.12*b])
 cyl(J('neck'),f.skin,0,.05,.0,.055,.062,.16)
 cyl(hips,f.belt||'#2a211a',0,.07,0,.166,.168,.05,[.95*b,1,1.1*b])
 if(f.belt)box(hips,'#b08a3c',.16*b,.07,0,.02,.05,.06)
 if(f.belly)ball(spine,f.shirt,.06*f.belly,.03,0,.19,[.75+.25*f.belly,.95,1.05+.1*f.belly])
 if(f.vest){ball(chest,f.vest,-.004,.095,0,.207,[.8*b,1.03,1.1*b]);cyl(spine,f.vest,-.004,.05,0,.17,.162,.27,[.88*b,1,1.08*b]);box(chest,f.shirt,.155*b,.09,0,.03,.26,.075,[0,0,8]);box(spine,f.shirt,.145*b,.05,0,.02,.26,.05)}
 if(f.coat){
  cyl(hips,f.coat,-.01,-.13,0,.17,.24,.42,[.95*b,1,1.08*b])
  if(f.shirt!==f.coat)box(chest,f.shirt,.155*b,.12,0,.03,.24,.07,[0,0,8])
 }
 if(f.stripes)for(const y of [.0,.09,.18])torus(chest,f.stripes,0,y,0,.196-.25*Math.abs(y-.09)**1.2,.013,[.82*b,1.12*b,1])
 if(f.skirt)cyl(hips,f.skirt,0,-.32,0,.17,.36,.74,[1*b,1,1.05*b],[0,0,0],16)
 if(f.apron){box(spine,f.apron,.165*b,.0,0,.025,.34,.26);box(hips,f.apron,.19*b,-.2,0,.025,.42,.34,[0,0,6])}
 if(f.sash)torus(chest,f.sash,0,.02,0,.21,.026,[.86*b,1.12*b,1],[62,18,0])
 if(f.collar)torus(chest,f.collar,.0,.235,0,.125,.05,[1,1.15,1])
 if(f.scarf){torus(chest,f.scarf,.01,.255,0,.095,.042,[1,1.05,1]);box(chest,f.scarf,.165*b,.13,.05,.03,.2,.07,[0,0,8])}
 if(f.badge)put(chest,new THREE.CylinderGeometry(.036,.036,.02,5),f.badge,.18*b,.15,-.08,[1,1,1],[0,0,90])
 if(f.pack){box(chest,f.pack,-.24*b,.05,0,.16,.36,.3);cyl(chest,'team',-.24*b,.27,0,.065,.065,.34,[1,1,1],[90,0,0])}
 if(f.cape){
  const g=new THREE.BufferGeometry(),v=[-.13,.27,-.2, -.13,.27,.2, -.3,-.62,.32, -.3,-.62,-.32, -.17,.28,-.2, -.17,.28,.2, -.34,-.62,.32, -.34,-.62,-.32]
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex([0,1,2,0,2,3,5,4,7,5,7,6,4,5,1,4,1,0,7,2,6,7,3,2,4,0,3,4,3,7,1,5,6,1,6,2]);g.computeVertexNormals()
  put(chest,g,f.cape,0,0,0,[b,1,b]);torus(chest,f.cape,-.02,.235,0,.13,.04,[1,1.2,1])
 }
 // limbs
 for(const [p,s] of [['l_',-1],['r_',1]]){
  const arm=J(p+'upperarm'),fore=J(p+'forearm'),hand=J(p+'hand'),thigh=J(p+'thigh'),shin=J(p+'shin'),foot=J(p+'foot')
  ball(arm,sleeve,0,-.01,0,.08,[1,1,1]);cyl(arm,sleeve,0,-.15,0,.074,.058,.3)
  ball(fore,sleeve,0,0,0,.057);cyl(fore,sleeve,0,-.11,0,.057,.046,.22)
  if(f.collar)torus(fore,f.collar,0,-.21,0,.046,.022)
  if(f.hook&&s<0){cyl(fore,'#4a2c19',0,-.245,0,.052,.04,.09);cyl(hand,'#b5b1a6',0,-.05,0,.012,.012,.07);put(hand,new THREE.TorusGeometry(.045,.013,6,12,4.4),'#b5b1a6',.03,-.115,0,[1,1,1],[0,0,-120])}
  else{ball(hand,f.gloves||f.skin,.005,-.05,0,.056,[.8,1.25,.75]);cyl(fore,f.gloves||f.skin,0,-.24,0,.037,.037,.05)}
  ball(thigh,f.trousers,0,-.01,0,.098);cyl(thigh,f.trousers,0,-.21,0,.097,.074,.42)
  ball(shin,f.trousers,.004,0,0,.073)
  if(f.pegLeg&&s>0){cyl(shin,f.trousers,0,-.07,0,.076,.07,.14);cyl(shin,'#5b3a22',0,-.15,0,.062,.05,.06);cyl(shin,'#a9783f',0,-.29,0,.04,.026,.26);cyl(foot,'#a9783f',0,-.04,0,.026,.024,.1);cyl(foot,'#3a3836',0,-.085,0,.032,.032,.025)}
  else{cyl(shin,f.trousers,0,-.12,0,.073,.064,.24);cyl(shin,f.boots,0,-.28,0,.07,.056,.27);ball(foot,f.boots,.045,-.045,0,.075,[1.7,.68,.85]);box(foot,'#1d1713',.045,-.085,0,.24,.022,.1)}
  if(f.coat&&f.coat!=='team')torus(fore,'team',0,-.19,0,.05,.012)
 }
 // head: the skull sits around (0.01, 0.08) of its joint
 ball(head,f.skin,.012,.08,0,.108,[1,1.12,.88]);ball(head,f.skin,.03,.02,0,.075,[1,.8,.85]);ball(head,f.skin,.125,.062,0,.024,[1.1,1,.8])
 for(const z of [-.042,.042])ball(head,'#1a1512',.103,.098,z,.015)
 if(f.hair){ball(head,f.hair,-.016,.103,0,.113,[.98,1.02,.93]);if(f.longHair)for(const z of [-.085,.085])cyl(head,f.hair,-.0,-.07,z,.035,.018,.26)}
 if(f.moustache)for(const z of [-1,1])ball(head,f.moustache,.118,.032,z*.034,.026,[.7,.55,1.7],[z*22,0,0])
 if(f.beard){const l=f.beardLength||1;ball(head,f.beard,.07,-.01,0,.085,[.8,.95,1]);ball(head,f.beard,.085,-.05-.05*l,0,.07,[.65,.7+.75*l,.95])}
 if(f.glasses)for(const z of [-.045,.045])put(head,new THREE.TorusGeometry(.03,.007,5,10),f.glasses,.118,.096,z,[1,1,1],[0,90,0])
 const hat=(kind,c,band)=>{
  const top=new THREE.Group();top.position.set(-.004,.135,0);top.rotation.z=.1;head.add(top)
  const brim=(r,curl,x=1.12)=>{const g=new THREE.CylinderGeometry(r,r*.96,.018,18,2),v=g.attributes.position;for(let i=0;i<v.count;i++){const z=v.getZ(i)/r;v.setY(i,v.getY(i)+curl*z*z-.012*(v.getX(i)/r)**2)}g.computeVertexNormals();return put(top,g,c,0,.012,0,[x,1,1])}
  if(kind==='cowboy'){brim(.235,.06);cyl(top,c,0,.08,0,.095,.12,.14,[1.12,1,.95]);ball(top,c,.0,.145,-.04,.055,[1.6,.6,.8]);ball(top,c,.0,.145,.04,.055,[1.6,.6,.8]);cyl(top,band,0,.035,0,.12,.123,.035,[1.13,1,.97])}
  else if(kind==='straw'){brim(.25,-.02);cyl(top,c,0,.06,0,.09,.12,.11);cyl(top,band,0,.03,0,.121,.123,.03)}
  else if(kind==='top'){brim(.18,.02);cyl(top,c,0,.14,0,.13,.115,.26);cyl(top,band,0,.045,0,.12,.119,.05)}
  else if(kind==='bowler'){brim(.17,.03);ball(top,c,0,.03,0,.12,[1.05,1,1]);cyl(top,band,0,.03,0,.123,.123,.03)}
  else if(kind==='santa'||kind==='elf'||kind==='wizard'){
   const tall=kind==='wizard'?.4:kind==='elf'?.3:.26
   if(kind==='wizard')brim(.23,.02)
   put(top,new THREE.ConeGeometry(.125,tall,14),c,-.02,tall*.45,0,[1,1,1],[0,0,kind==='santa'?24:kind==='elf'?14:6])
   if(kind==='santa'){ball(top,c,-.12,tall*.72,0,.06,[1.5,.7,.8],[0,0,35]);ball(top,band,-.21,tall*.5,0,.05)}
   if(kind==='elf')ball(top,'#d9a92e',-.07,tall*.98,0,.03)
   cyl(top,band,0,.02,0,.128,.132,kind==='wizard'?.03:.06)
   if(kind==='elf')for(const z of [-1,1])put(head,new THREE.ConeGeometry(.03,.13,6),f.skin,-.0,.1,z*.13,[1,1,.6],[z*62,0,0])
  }
  else if(kind==='cap'){ball(top,c,0,.0,0,.122,[1.05,.8,.98]);box(top,c,.13,.0,0,.12,.015,.15);cyl(top,band,0,.01,0,.123,.124,.02)}
  else if(kind==='helmet'){ball(top,c,0,-.01,0,.135,[1.1,.95,1]);cyl(top,band,0,-.0,0,.14,.147,.025,[1.1,1,1])}
  else if(kind==='horned'){ball(top,c,0,-.01,0,.13,[1.05,1,1]);cyl(top,band,0,.0,0,.134,.138,.035);for(const z of [-1,1])put(top,new THREE.ConeGeometry(.032,.2,7),'#d8cba8',0,.1,z*.17,[1,1,1],[z*32,0,0])}
  else if(kind==='crown'){cyl(top,c,0,.06,0,.135,.118,.09);for(let i=0;i<6;i++)put(top,new THREE.ConeGeometry(.03,.07,5),c,.125*Math.cos(i*1.047),.135,.125*Math.sin(i*1.047));cyl(top,band,0,.03,0,.124,.122,.03)}
  else if(kind==='hood'){ball(head,c,-.035,.085,0,.142,[.98,1.12,.98]);torus(head,band,.055,.08,0,.108,.026,[.9,1.12,1],[0,90,0])}
  else if(kind==='shako'){cyl(top,c,0,.15,0,.122,.122,.28);cyl(top,band,0,.03,0,.125,.126,.035);cyl(top,band,0,.27,0,.125,.125,.025);ball(top,band,.12,.17,0,.03);box(top,'#1b1a19',.13,.0,0,.1,.014,.15);ball(top,'#e5dcc4',.03,.33,0,.04,[1,1.6,1])}
  else if(kind==='tricorn'){for(let i=0;i<3;i++)box(top,c,.105*Math.cos(i*2.094),.05,.105*Math.sin(i*2.094),.03,.1,.27,[0,-i*120,-16]);ball(top,c,0,.03,0,.12);torus(top,band,0,.04,0,.12,.012)}
  else if(kind==='fur'){cyl(top,c,0,.06,0,.14,.135,.14);ball(top,c,0,.12,0,.135,[1,.5,1]);for(const z of [-1,1])ball(top,c,-.0,-.05,z*.11,.05,[1,1.3,.6]);box(top,band,.135,.06,0,.02,.05,.05)}
  else if(kind==='chef'){cyl(top,c,0,.06,0,.115,.115,.13);for(let i=0;i<5;i++)ball(top,c,.07*Math.cos(i*1.257),.16,.07*Math.sin(i*1.257),.075);cyl(top,band,0,.015,0,.118,.118,.025)}
  else if(kind==='antlers'){torus(top,band,0,.0,0,.118,.018);for(const z of [-1,1]){cyl(top,c,-.02,.12,z*.11,.014,.02,.24,[1,1,1],[z*24,0,0],6);cyl(top,c,.03,.18,z*.14,.01,.014,.14,[1,1,1],[z*10,0,-45],6);cyl(top,c,-.02,.2,z*.2,.01,.014,.13,[1,1,1],[z*70,0,0],6)}}
  else if(kind==='headband'||kind==='feather'){
   torus(head,band,-.0,.12,0,.113,.016,[1,.96,1]);if(kind==='feather'){for(const z of [-.03,.02]){box(head,c,-.13,.25,z,.016,.26,.05,[z*200,0,14]);box(head,'#2a201a',-.163,.37,z*1.8,.017,.05,.05,[z*200,0,14])}}
  }
 }
 if(f.hat){const c=f.hatColor||{santa:'#a81d18',elf:'#2f6b38',top:'#22201f',bowler:'#22201f',crown:'#c79a32',shako:'#22201f',wizard:'#3d2f6b',straw:'#b8985a',helmet:'#5a5b50',horned:'#6c6d6a',fur:'#5c4633',chef:'#e5dcc8',antlers:'#8a6a45',feather:'#e5dcc4',hood:f.cape||f.coat||f.shirt}[f.hat]||'#4b3524';hat(f.hat,c,f.hatBand||(['santa','elf','hood'].includes(f.hat)?'#e5e0d2':'team'))}
 // held weapon: another shape in the same grip, or new paint
 const gun=root.getObjectByName('rifle')||root.getObjectByName('launcher')
 if(gun&&f.weapon){
  for(const o of [...gun.children])if(o.isMesh||o.children.length)if(!/^[lr]_/.test(o.name))gun.remove(o)
  const [main,metal]=f.weaponColor?[f.weaponColor].flat():[];const wood=main||'#6b4526',iron=metal||main&&'#2f2d2b'||'#3a3836',brass='#b08a3c'
  const along=(c,x,l,r,r2=r,y=0,z=0)=>cyl(gun,c,x,y,z,r,r2,l,[1,1,1],[0,0,90],8)
  const stock=()=>{box(gun,wood,-.17,-.045,0,.26,.085,.045,[0,0,14]);box(gun,wood,.0,-.03,0,.14,.07,.045)}
  if(f.weapon==='lever'||f.weapon==='longrifle'){const l=f.weapon==='lever'?.62:.86;stock();along(iron,.08+l/2,l,.017,.017,.02);along(wood,.08+l*.27,l*.55,.026,.026,-.008);along(brass,.04,.12,.035,.035,.0);if(f.weapon==='longrifle'){along(brass,.12,.3,.022,.022,.075)}}
  else if(f.weapon==='gatling'){for(let i=0;i<6;i++)along(iron,.38,.68,.016,.016,.042*Math.cos(i*1.047),.042*Math.sin(i*1.047));for(const x of [.12,.4,.68])along(brass,x,.035,.072);along(brass,-.06,.26,.085);box(gun,wood,-.24,-.03,0,.16,.06,.05);box(gun,brass,.0,.12,0,.08,.14,.05)}
  else if(f.weapon==='blunderbuss'){stock();along(brass,.22,.36,.05,.028,.01);along(brass,.43,.08,.095,.055,.01)}
  else if(f.weapon==='tube'){along(wood,.12,1.0,.07,.07,.05);for(const x of [-.36,.1,.6])along(brass,x,.04,.078,.078,.05);along(iron,.63,.05,.085,.07,.05);box(gun,iron,.04,-.05,0,.05,.12,.04)}
  else if(f.weapon==='bow'){for(const s of [-1,1]){cyl(gun,wood,.4,s*.2,0,.014,.018,.44,[1,1,1],[0,0,s*18],6);cyl(gun,'#d8cba8',.22,s*.2,0,.004,.004,.44,[1,1,1],[0,0,-s*28],4)}along(wood,.3,.75,.009);along('#b3342a',.62,.2,.032);along(brass,.74,.05,.012)}
  else if(f.weapon==='candy'){const a=main||'#e9e2d2',c=metal||'#b3231d';for(let i=0;i<9;i++)along(i%2?a:c,-.2+i*.11,.11,.036);torus(gun,c,-.3,-.06,0,.07,.034,[1,1,1],[0,0,0])}
 }else if(gun&&f.weaponColor){
  const list=[f.weaponColor].flat();let i=0
  gun.traverse(o=>{if(o.isMesh&&o.material!==team)o.material=mat(list[i++%list.length])})
 }
 // anything else, piece by piece
 for(const e of f.extra||[]){
  const on=J({leftHand:'l_hand',rightHand:'r_hand',weapon:gun?.name||'r_hand'}[e.on]||e.on||'chest'),[x,y,z]=e.at||[0,0,0],[w,h,d]=e.size||[.1,.1,.1],c=e.color||'team'
  const g=e.shape==='ball'?new THREE.SphereGeometry(.5,12,8):e.shape==='cylinder'?new THREE.CylinderGeometry(.5,.5,1,12):e.shape==='cone'?new THREE.ConeGeometry(.5,1,12):new THREE.BoxGeometry(1,1,1)
  put(on,g,c,x,y,z,[w,h,d],e.turn||[0,0,0])
 }
 root.updateMatrixWorld(true)
}

// Short legs and a big head suit a drawn figure. infantry_motion.mjs reads userData.legs.
// Objects are named after joints. "weapon" replaces what the hands hold, "bag" the medic's
// bag, "tube" the mortar (packed on his back when he runs) and "base" what stands beside it.
function sculpted(THREE,root,f,team){
 const held=['launcher','controller','dressing','bomb','tool','rifle'].map(n=>root.getObjectByName(n)).find(Boolean),legs=f.legs||1
 root.userData.legs=legs
 for(const p of ['l_','r_'])for(const n of ['shin','foot'])root.getObjectByName(p+n).position.multiplyScalar(legs)
 const empty=o=>{if(o)for(const c of [...o.children])if(!/^[lr]_/.test(c.name))o.remove(c)}
 empty(held)
 const slung=root.getObjectByName('rifle')
 if(slung&&slung!==held)slung.parent.remove(slung)
 const names=f.parts.root.children.map(o=>o.name.replace(/[._ -]?\d+$/,'')),bag=root.getObjectByName('aidbag'),extra={}
 if(names.includes('bag'))empty(bag)
 if(names.includes('tube')){
  for(const o of [...root.children])if(o.name!=='hips')root.remove(o)
  for(const n of ['tube','base']){const g=extra[n]=new THREE.Group();g.position.set(n==='tube'?0:.66,0,n==='tube'?0:-.5);if(n==='tube')g.userData.tube=true;root.add(g)}
 }
 for(const [i,o] of [...f.parts.root.children].entries()){
  const name=names[i],on=name==='weapon'?held:name==='bag'?bag:extra[name]||root.getObjectByName(name)
  if(!on)throw Error('figures: there is no joint called "'+name+'"')
  const piece=o.clone(true);piece.name=''
  piece.traverse(m=>{if(!m.isMesh)return;if(m.material===f.parts.team)m.material=team;else{m.material=m.material.clone();m.material.color.multiplyScalar(1/LIGHT)}})
  on.add(piece)
 }
}
