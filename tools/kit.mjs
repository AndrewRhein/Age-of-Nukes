// Build-time adapter. Only the selected models ship, never the viewer or Three.js.
import {freightModel} from './freight.mjs'
import {poseInfantry,clips} from './infantry_motion.mjs'
import fs from 'node:fs'
import vm from 'node:vm'
import {createRequire} from 'node:module'
const require=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))
const THREE=require('three'),{PNG}=require('pngjs')
const V=THREE.Vector3, read=p=>fs.readFileSync('vehicle-models/'+p,'utf8')
const html=read('index.html')
const kit=html.match(/window\.VEHICLES = \[\];[\s\S]*?window\.KIT = \(\(\) => \{[\s\S]*?\n\}\)\(\);/)[0]
const helpers=html.match(/function makeHelpers\(root\)\{[\s\S]*?\n\}\n/)[0]
const stub=read('tools/render.js').match(/function fakeCtx\(\)[\s\S]*?\n\}/)[0]
const ground='ground-vehicles', air='vehicles', sites='buildings-us/vehicles', standard='building-standard'
// Building-standard models (registerBuilding) share one kit per file. The terrain
// patch under each model is for the viewer only.
const standardKit=read(standard+'/building-kit.js'),standardFiles={}
function loadStandard(id){
 const file=fs.readdirSync('vehicle-models/'+standard+'/buildings').find(f=>read(standard+'/buildings/'+f).includes("id:'"+id+"'"))
 const ctx=standardFiles[file]??=(()=>{
  const ctx=vm.createContext({THREE,console})
  ctx.window=ctx
  vm.runInContext(stub+'\nvar document={createElement:()=>({getContext:()=>fakeCtx()})};\n'+kit+'\n'+helpers,ctx)
  vm.runInContext(standardKit,ctx,{filename:'building-kit.js'})
  vm.runInContext(read(standard+'/buildings/'+file),ctx,{filename:file})
  return ctx
 })()
 const spec=ctx.VEHICLES.find(v=>v.id===id)
 const root=new THREE.Group(),K={THREE,root,team:ctx.KIT.mats.team,...ctx.KIT,...ctx.makeHelpers(root)}
 spec.build(K)
 const terrain=[]
 root.traverse(o=>{if(o.isMesh&&o.name==='terrain')terrain.push(o)})
 for(const o of terrain)o.parent.remove(o)
 const groups={}
 root.traverse(o=>{if(o.userData.part)groups[o.userData.part]??=o})
 root.updateMatrixWorld(true)
 return {root,groups,team:ctx.KIT.mats.team,spec,file:standard+'/'+file.slice(0,-3),standard:true}
}
function load(folder,id,aim=false){
 if(folder===standard)return loadStandard(id)
 const filename=fs.readdirSync('vehicle-models/'+folder).find(f=>parseInt(f)===id)
 const ctx=vm.createContext({THREE,console})
 ctx.window=ctx
 vm.runInContext(stub+'\nvar document={createElement:()=>({getContext:()=>fakeCtx()})};\n'+kit+'\n'+helpers,ctx)
 // Preserve the viewer's group origins while combining the small pieces into rigid parts.
 let src=read(folder+'/'+filename)
  .replace(/const (T|G|MG|GN|TG|BG|TR|U|E|P|cr|cornG) = group\(([^()\n]*)\);/g,'$& $1.userData.part="$1";')
  .replace(/const (\w+) = group\(MX, (?:HY, 0, root|0, 0)\);/g,'$& $1.userData.part="rotor";')
  .replace(/const g = group\(TRX, TRY, TRZ\+dz\);/g,'$& g.userData.part="tail";')
 // A shorter stack of the same floors keeps the tower inside the fixed camera.
 if(folder===sites&&id===75)src=src.replace('NF = 23','NF = 7')
 if(folder===ground&&id===26){
  // Tag the authored fittings for the two variants. Replace the viewer's
  // two permanently open examples with closed lids over empty sockets.
  src=src.replace('const siloX =', 'const startDeck=K.root.children.length; const siloX =')
   .replace('const lid = group(0, 0, 0, piv);','$& lid.userData.cover=true;')
   .replace(/if\(open\)\{[\s\S]*?(add\(new THREE.BoxGeometry[^\n]*'silo-mouth';)[\s\S]*?\n    \}/,'$1')
   .replace('// ---------- sail (fin)', 'K.root.children.slice(startDeck).forEach(o=>o.traverse(m=>m.userData.silo=true)); $&')
 }
 if(folder===ground&&id===13){
  src=src.replace('const TX = -2.3;', '$& K.root.userData.first=K.root.children.length;')
   .replace('const EL = 0.0;', 'const EL = .23;')
   .replace('// travel lock:', 'K.root.children.slice(K.root.userData.first).forEach(m=>m.userData.launch=true); // travel lock:')
 }
 if(folder===ground&&id===15){
  src=src.replace('// 6 containers:', 'const tubes=P.children.length; // 6 containers:')
   .replace('// gun cradle below','P.children.slice(tubes).forEach(m=>m.userData.tube=true); const guns=P.children.length; // gun cradle below')
   .replace('// case ejector','P.children.slice(guns).forEach(m=>m.userData.cannon=true); // case ejector')
 }
 // F-35 skin and panel meshes are anonymous. Tag just the two
 // stabilator passes in the in-memory build, leaving fixed fins alone.
 if(folder===air&&id===22){
  for(const [start,end] of [['stabs.forEach(S =>','// twin canted vertical tails'],
                             ['stabs.forEach((S, i)','fins.forEach((Fo, i)']]){
   const a=src.indexOf(start),b=src.indexOf(end,a)
   if(a<0||b<a)throw Error('F-35 stabilator section missing')
   src=src.slice(0,a)+'{const firstTail=K.root.children.length;'+src.slice(a,b)+
    '\nK.root.children.slice(firstTail).forEach(m=>m.userData.part="stab");}\n'+src.slice(b)
  }
 }
 // Widen the existing helmet tape and armbands for ~30 pixel infantry.
 // The mechanic works as the worker: her t-shirt carries the owner's colour.
 if(folder===air&&id===140)src=src.replace(/const shirt = cloth\([^\n]*\);/,'const shirt = mats.team;')
 if(folder===air&&id===71)src=src.replace('0.0575, 0.0575, 0.034','0.062, 0.062, 0.082')
  .replace('s*58*D, s*122*D, 1.035, team, 0.0075','s*16*D, s*164*D, 1.05, team, 0.019')
 if(folder===ground&&id===14)src=src.replace('const B = group(PX, PY, 0);','$& B.userData.part="B";')
 if(id===19&&folder===ground)src=src.replace('const px = hx + 0.42;', '$& K.root.userData.start=K.root.children.length;')
  .replace('// antennas on bases','K.root.children.slice(K.root.userData.start).forEach(m=>m.userData.part="pintle"); // antennas on bases')
 if(folder===air&&id===91)src=src.replace('// tube: breech piece','const startTube=root.children.length; // tube: breech piece')
  .replace('// bipod collar','root.children.slice(startTube).forEach(o=>o.userData.tube=true); // bipod collar')
 if(aim&&[93,101,118,187].includes(id))src=src.replace(/const qR = qEuler\([^)]+\)/,'const qR = qEuler(0,0,0)')
 if(aim)src=src.replace('0.136, 0.08, 0.112','0.058, 0.12, 0.092').replace('qEuler(6*D, 32*D, -30*D','qEuler(0, 0, 0')
 vm.runInContext(src,ctx,{filename})
 const root=new THREE.Group(), K={THREE,root,team:ctx.KIT.mats.team,...ctx.KIT,...ctx.makeHelpers(root)}
 // Bevels smaller than a pixel cost far more than the silhouette does.
 K.box=(x,y,z)=>new THREE.BoxGeometry(x,y,z)
 K.cyl=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,Math.min(n,10))
 K.camo=cols=>K.paint(cols[0])
 const spec=ctx.VEHICLES.pop()
 spec.build(K)
 const groups={}
 root.traverse(o=>{if(o.userData.part)groups[o.userData.part]??=o})
 root.updateMatrixWorld(true)
 return {root,groups,team:K.team,spec,file:filename.replace(/^\d+-/,'').slice(0,-3)}
}

// Each tip is in the local coordinates of the named socket, before model scaling.
// Entries without a turntable use hull heading.
const vehicles={
 lightTank:[2,.26,'T','T',[6.11,.4,0]],tank:[1,.315,'T','GN',[4.74,0,0]],
 heavyTank:[4,.314,'T','T',[7.30,.42,0]],bradley:[5,.285,'T','G',[3.42,0,0]],
 lav:[8,.24,'T','G',[2.96,0,0]],apc:[6,.26,'T','T',[3.48,.30,0]],
 destroyer:[10,.30,'T','MG',[3.1,.02,.1]],arty:[11,.30,'T','G',[6,0,0]],
 mlrs:[13,.286,'cr','cr',[2.6,.62,.074]],aa:[15,.23,'T','P',[3.04,-.42,-.42]],
 sam:[15,.23,'T','P',[1.385,.2,-.13]],radar:[15,.23],humvee:[19,.283,'pintle',null,[.97,2.81,0]],
 recovery:[9,.28],truck:[13,.235],
 // The TOS-1A, a heavy flamethrower system on a T-72 hull. Its launcher box turns.
 flameTank:[14,.30,'B','B',[5.05,.62,0]]
}
const planes={drone:[69,2.05],strikeDrone:[39,2.75],apache:[31,4.7],lift:[32,4.95],
 fighter:[21,3.55],jet:[22,3.45],cas:[26,3.8],bomber:[27,5.3],airlift:[37,5.4],awacs:[38,5.55]}
const guns={atGun:['atGun',null,'TG','BG',[9.65,0,0]],flak:['flak',null,'TR','E',[4.75,.55,0]]}
const arr=v=>v.toArray().map(x=>+x.toFixed(6))
const world=(o,xyz=[0,0,0])=>o.localToWorld(new V(...xyz))
function color(m,team){
 if(m===team)return -1
 const preview=m.userData.preview?.[0]
 if(preview)return new THREE.Color(preview).getHex()
 const c=m.color.clone().convertLinearToSRGB().getHex()
 return m.map&&c>=0xfefefe?(m.userData.ao?0x616845:0x32352d):c
}
function collect(model,scale,origin,parts,choose,cutoff=0){
 const {root,team}=model
 const pt=new V(),box=new THREE.Box3(),size=new V(),center=new V()
 const batches={}
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  box.copy(g.boundingBox).applyMatrix4(o.matrixWorld)
  box.getSize(size)
  if(size.length()*scale<cutoff)return
  const names=[]
  for(let p=o;p;p=p.parent)if(p.userData.part)names.push(p.userData.part)
  const part=choose(o,names,box.getCenter(center),size)
  if(!part)return
  const base=parts[part]||origin
  const b=batches[part]??={vertices:[],indices:[],paint:[]}
  const v=g.attributes.position,idx=g.index?.array
  const start=b.vertices.length/3
  const mat=Array.isArray(o.material)?o.material[0]:o.material
  const c=model.standard?(mat===team||mat.color===team.color?-1:null):color(mat,team)
  // The building kit stores linear material and vertex colours. Average each face.
  const vc=model.standard&&mat.vertexColors?g.attributes.color:null,tint=new THREE.Color()
  const paint=(a,b,d)=>{
   if(c!==null)return c
   if(!mat.color)return 0x808080
   tint.copy(mat.color)
   if(vc)tint.multiply(new THREE.Color((vc.getX(a)+vc.getX(b)+vc.getX(d))/3,(vc.getY(a)+vc.getY(b)+vc.getY(d))/3,(vc.getZ(a)+vc.getZ(b)+vc.getZ(d))/3))
   return tint.convertLinearToSRGB().getHex()
  }
  for(let i=0;i<v.count;i++){
   pt.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld).sub(base).multiplyScalar(scale)
   b.vertices.push(pt.x,pt.z,pt.y)
  }
  for(let i=0;i<(idx?.length??v.count);i+=3){
   const [x,y,z]=idx?[idx[i],idx[i+1],idx[i+2]]:[i,i+1,i+2]
   b.indices.push(start+x,start+y,start+z)
   b.paint.push(paint(x,y,z))
  }
 })
 return batches
}

// Orthographic camera matches main.gd. One depth-buffered sprite per fixed site,
// plus square crops for the HUD. Keep the world origin for ghost placement.
const side=256,atlas=new PNG({width:side*16,height:side*16})
let next=0
function raster(sheet,slot,n,batches,parts={},angle=0,framing=null,brightness=1,cut=Infinity,site=false){
 const fixed=site?new Uint8Array(n*n):null
 const depth=new Float32Array(n*n).fill(-Infinity),rgba=sheet.data
 const cols=sheet.width/n,start=(Math.floor(slot/cols)*sheet.width+slot%cols)*n
 let top=0,bottom=0,r=0
 const cos=Math.cos(angle),sin=Math.sin(angle)
 const projected=[]
 for(const [part,m] of Object.entries(batches)){
  const [ox,oy,oz]=parts[part]||[0,0,0],v=m.vertices,q=new Float32Array(v.length)
  for(let i=0;i<v.length;i+=3){
   const a=v[i]+ox,b=v[i+1]+oz,h=v[i+2]+oy,x=a*cos-b*sin,z=b*cos+a*sin
   q[i]=.707107*(x-z);q[i+1]=.353553*(x+z)-.866025*h;q[i+2]=.612372*(x+z)+.5*h
   r=Math.max(r,Math.abs(q[i]));top=Math.min(top,q[i+1]);bottom=Math.max(bottom,q[i+1])
  }
  projected.push([m,q,oy,part==="scaffold"?Infinity:cut,part==="body"||part==="pad"])
 }
 const span=framing?.span??Math.max(2*r,bottom-top)*1.065
 const anchor=framing?.anchor??.5-(top+bottom)/(2*span)
 const s=n/span
 for(const [{indices,paint,vertices},q,oy,ceiling,stable] of projected){
  for(let i=0;i<q.length;i+=3){q[i]=q[i]*s+n/2;q[i+1]=q[i+1]*s+anchor*n;q[i+2]*=s}
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
   const x=q[a],y=q[a+1],z=q[a+2],dx=q[b]-x,dy=q[b+1]-y,dz=q[b+2]-z
   const ex=q[c]-x,ey=q[c+1]-y,ez=q[c+2]-z,det=dx*ey-dy*ex
   if(Math.abs(det)<.0001)continue
   const l=Math.max(0,Math.floor(Math.min(x,q[b],q[c]))),u=Math.min(n-1,Math.ceil(Math.max(x,q[b],q[c])))
   const t=Math.max(0,Math.floor(Math.min(y,q[b+1],q[c+1]))),v=Math.min(n-1,Math.ceil(Math.max(y,q[b+1],q[c+1])))
   const nx=(dy*ez-dz*ey)/det,ny=(dz*ex-dx*ez)/det
   const light=Math.max(0,(.27*nx-.87*ny+.4)/Math.sqrt(1+nx*nx+ny*ny))
   const shade=(.62+.57*light)*brightness
   const col=paint[i/3],rgb=col<0?0x2869ff:col
   const red=Math.min(255,(rgb>>16&255)*shade),green=Math.min(255,(rgb>>8&255)*shade)
   const blue=Math.min(255,(rgb&255)*shade,col<0?255:Math.max(1.28*red,1.12*green))
   for(let j=t;j<=v;j++)for(let k=l;k<=u;k++){
    const m=((k+.5-x)*ey-(j+.5-y)*ex)/det,f=((j+.5-y)*dx-(k+.5-x)*dy)/det
    if(m<0||f<0||m+f>1)continue
    // Slice at world height, even on a wall made of just two tall triangles.
    if(ceiling!==Infinity&&oy+(1-m-f)*vertices[a+2]+m*vertices[b+2]+f*vertices[c+2]>ceiling)continue
    const d=z+m*dz+f*ez,at=j*n+k
    if(depth[at]>d)continue
    depth[at]=d
    if(fixed)fixed[at]=stable
    const p=4*(start+j*sheet.width+k)
    rgba[p]=red;rgba[p+1]=green;rgba[p+2]=blue;rgba[p+3]=255
   }
  }
 }
 // A short ambient shadow at intersections and recessed edges.
 for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){
  const i=y*n+x,d=depth[i]
  if(!Number.isFinite(d))continue
  let ao=1
  for(const offset of [-2,2,-2*n,2*n,-n-1,n-1,-n+1,n+1])if(depth[i+offset]>d+2.5)ao-=.055
  const p=4*(start+y*sheet.width+x)
  for(let j=0;j<3;j++)rgba[p+j]*=ao
 }
 const frame={span,anchor}
 if(site)frame.fire=fireSeats(depth,fixed,n,s,anchor)
 return frame
}

// Invert the camera projection at visible pixels on permanent geometry.
// Favor broad elevated patches over antenna tips, paving or thin silhouettes.
// Keep two separated seats so critical damage can spread without moving the first.
function fireSeats(depth,fixed,n,s,anchor){
 const candidates=[]
 for(let y=4;y<n-4;y+=2)for(let x=4;x<n-4;x+=2){
  const at=y*n+x
  if(!fixed[at])continue
  const d=depth[at]
  const h=(.5*d-.866025*(y+.5-anchor*n))/s
  if(h<=.01)continue
  let support=0
  for(const dy of [-4,0,4])for(const dx of [-4,0,4]){
   const j=at+dy*n+dx
   if(fixed[j]&&Math.abs(depth[j]-d)<12)support++
  }
  if(support<5)continue
  candidates.push({x,y,h,score:Math.sqrt(h*s)*support})
 }
 if(!candidates.length)throw Error('No visible damage surface')
 const first=candidates.reduce((a,b)=>a.score>=b.score?a:b)
 let second=null,best=0
 for(const p of candidates){
  const distance=Math.hypot(p.x-first.x,p.y-first.y)
  const score=p.score*Math.min(1,distance/(n*.36))
  if(score>best){second=p;best=score}
 }
 if(!second)throw Error('No second damage surface')
 return [first,second].map(({x,y,h})=>{
  const right=(x+.5-n/2)/s,forward=2*((y+.5-anchor*n)/s+.866025*h)
  return [right+forward,h*Math.SQRT2,forward-right].map(v=>+(v*Math.SQRT1_2).toFixed(5))
 })
}
// Collapse subpixel detail on the high-poly airframes and defense sites.
// Retain the original positions of representative vertices to preserve sharp edges.
function simplify(m,cell){
 const v=m.vertices,map=new Map(),indices=[],paint=[]
 const ids=[]
 for(let i=0;i<v.length;i+=3){
  const hash=(Math.round(v[i]/cell)*2048+Math.round(v[i+1]/cell))*2048+Math.round(v[i+2]/cell)
  if(!map.has(hash))map.set(hash,i/3)
  ids.push(map.get(hash))
 }
 for(let i=0;i<m.indices.length;i+=3){
  const a=ids[m.indices[i]],b=ids[m.indices[i+1]],c=ids[m.indices[i+2]]
  if(a===b||b===c||a===c)continue
  indices.push(a,b,c)
  paint.push(m.paint[i/3])
 }
 return {vertices:v,indices,paint}
}
function mobile(k,config,folder,types,catalog,encode,mounts){
 const [id,ratio,yaw,socket,tip]=config
 const model=load(folder,id),{root,spec,groups}=model,d=types[k]
 const rotor=k==='apache'||k==='lift'
 if(yaw&&yaw!=='pintle')groups[yaw].rotation.y=0
 if(k==='atGun')groups.BG.rotation.z=.08

 const bbox=new THREE.Box3().setFromObject(root),size=bbox.getSize(new V())
 const scale=d.b?d.size/(2*Math.max(...[bbox.min.x,bbox.max.x,bbox.min.z,bbox.max.z].map(Math.abs))):d.air?ratio/Math.max(size.x,size.z):ratio
 const origin=new V()
 const pivot=k==='mlrs'?new V(-2.3,1.49,0):yaw==='pintle'?new V(-.33,2.81,0):yaw?world(groups[yaw]):origin
 const points={turret:pivot,barrel:pivot}
 if(rotor){
  points.rotor=world(groups.rotor)
  points.tail=world(groups.tail||groups.TR)
 }
 // Local spanwise axes through the boom fairings. All panel details
 // use the same hinge as the skin so they move as one rigid surface.
 const hinge=k==='fighter'?[-6.4,1.98,1.78]:k==='jet'?[-5.85,1.92,1.1]:null
 if(hinge){
  points.stabR=world(root,hinge)
  points.stabL=world(root,[hinge[0],hinge[1],-hinge[2]])
 }
 const parts=Object.fromEntries(Object.entries(points).map(([key,v])=>[key,arr(v.clone().multiplyScalar(scale))]))
 const choose=(o,names,center,extent)=>{
  if(hinge){
   const z=Math.abs(center.z)
   const detail=k==='fighter'&&center.x<-5.45&&z>1.88&&z<4.5&&
    Math.abs(center.y-1.98)<.14&&extent.y<.28&&(!o.name||o.name==='leStrip')
   if(o.name==='stab'||names.includes('stab')||detail)return center.z<0?'stabL':'stabR'
  }
  if(k==='truck'&&center.x<-.34&&center.y>1.4)return null
  if(k==='mlrs'&&o.userData.launch)return 'turret'
  if(k==='aa'&&o.userData.tube||k==='sam'&&o.userData.cannon)return null
  if(k==='radar'&&names.includes('P'))return null
  if(rotor){
   if(names.includes('rotor'))return 'rotor'
   if(names.includes('tail')||names.includes('TR'))return 'tail'
  }else if(d.air&&center.y+extent.y*.5<size.y*.23)return 'gear'
  if(!yaw||!names.includes(yaw))return 'body'
  if(['mlrs','aa','sam','flameTank'].includes(k))return 'turret'
  if(yaw==='pintle')return /MG|ammo|brake/.test(o.name)?'barrel':'turret'
  if(socket!==yaw)return names.includes(socket)?'barrel':'turret'
  return center.x-pivot.x>1.55&&Math.abs(center.z-pivot.z)<.23?'barrel':'turret'
 }
 const batches=collect(model,scale,origin,points,choose,d.air?.055:d.b?.021:.031)
 const keys=Object.keys(batches)
 if(hinge){
  const counts=['stabL','stabR'].map(name=>batches[name]?.paint.length||0)
  if(counts[0]<60||counts[0]!==counts[1])throw Error(k+' mismatched stabilators '+counts)
 }
 for(const part of ['body',...(yaw?['turret']:[]),...(rotor?['rotor','tail']:[])]){
  if(!keys.includes(part))throw Error(k+' missing '+part)
 }
 let muzzle=null
 if(tip)muzzle=world(socket?groups[socket]:root,tip).sub(pivot)
 else if(d.damage){
  const socket={apache:[4.82,.57,0],cas:[8.14,1.4,-.06],bomber:[0,1.1,0],
   fighter:[1.5,1.5,0],jet:[1,1.4,0],strikeDrone:[.5,.82,-1.65]}[k]
  if(!socket)throw Error('Missing launch socket for '+k)
  muzzle=new V(...socket)
 }
 // Fit the full sweep around an off-center pivot, including the muzzle.
 if(d.b&&batches.barrel){
  const v=batches.barrel.vertices,limit=d.size/2-Math.max(Math.abs(parts.barrel[0]),Math.abs(parts.barrel[2]))
  let radius=Math.hypot(muzzle.x,muzzle.z)*scale
  for(let i=0;i<v.length;i+=3)radius=Math.max(radius,Math.hypot(v[i],v[i+1]))
  if(radius>limit){
   const fit=limit/radius
   for(let i=0;i<v.length;i+=3){v[i]*=fit;v[i+1]*=fit}
   muzzle.x*=fit;muzzle.z*=fit
  }
 }
 if(yaw)mounts[k]=[parts.turret[0],parts.turret[2],+(muzzle.z*scale).toFixed(6)]
 const portrait=next++,frame=raster(atlas,portrait,side,batches,parts,0,null,1.16,Infinity,d.b)
 for(const key of keys){
  const b=batches[key]
  if(b.paint.length>16000)batches[key]=simplify(b,.014)
 }
 const frames=[keys.map(p=>[encode(batches[p]),...parts[p]||[0,0,0]])]
 const tipPart=keys.includes('barrel')?'barrel':yaw?'turret':'body'
 const footprint=d.b?[d.size,d.size]:d.air?[ratio*.72,ratio*.64]:[scale*size.z*2.25,scale*size.z*1.15]
 // Socket centers at the authored F-22 and F-35 nozzle exits.
 const outlets={fighter:[[-8.39,1.9,-.62],[-8.39,1.9,.62]],jet:[[-7.54,1.9,0]]}
 const exhaust=outlets[k]?.map(p=>arr(world(root,p).multiplyScalar(scale)))
 catalog[k]={kit:true,name:spec.name,source:model.file,portrait,...frame,footprint,exhaust,
  s:1,keys,frames,tip:muzzle?arr(muzzle.multiplyScalar(scale)):null,tipPart:keys.indexOf(tipPart),
  ...d.b?siteStates(k,portrait):{},
  turret:!!yaw,recoil:['tank','heavyTank','lightTank','arty','atGun'].includes(k)?.113:.046}
 console.log(k,keys.join('/'),Object.values(batches).reduce((n,b)=>n+b.paint.length,0))
}


// One shared role per nation. The named joint stays attached to both hands
// through the artist's IK pass, so its local muzzle follows the baked pose.
const soldiers={rifle:[71,'rifle',.792],mg:[93,'rifle',.85],engineer:[101,'rifle',.66],
 sniper:[95,'rifle',.96],special:[118,'rifle',.61],scout:[187,'rifle',.86],
 rocket:[74,'rifle',.81],manpad:[83,'launcher',.92],medic:[92,'dressing',.02],
 mortar:[91,'bomb',0],operator:[75,'controller',0],
 // The RPO-A Shmel gunner: Russia's infantry flamethrower.
 flamer:[108,'rifle',.78]}
function infantry(catalog,k){
 const [id,joint,bore]=soldiers[k],mortar=k==='mortar'
 const texture=k==='rifle'?'marine':k==='operator'?'operator':'infantry_'+k
 const legacy=id===71||id===75
 const n=legacy?(id===71?128:88):80,dirs=legacy?24:16,poses=clips.fall+clips.fallFrames
 const sheet=new PNG({width:n*dirs,height:n*poses})
 const scale=.49,models=[load(air,id),load(air,id,joint==='rifle')]
 const tips={},frames=[]
 let radius=.94,top=1.08,bottom=.77
 for(let i=0;i<poses;i++){
  const aim=i>=clips.aim&&i<clips.fall
  const base=models[Number(aim)]
  const root=base.root.clone(true),hips=root.getObjectByName('hips')
  const running=i>=clips.run&&i<clips.aim
  if(k==='medic')root.getObjectByName('aidbag').visible=i>=clips.kneel&&i<clips.fall
  if(mortar&&running){
   // Pack the tube on the runner's back. The baseplate and case are
   // separate ground props and must never slide along under his feet.
   const pack=new THREE.Group()
   for(const o of [...root.children])if(o!==hips){
    if(o.userData.tube)pack.add(o)
    else o.visible=false
   }
   const socket=new V(.66,.075,-.5)
   pack.rotation.x=-.61
   pack.position.copy(new V(-.32,-.45,.1).sub(socket.applyQuaternion(pack.quaternion)))
   root.getObjectByName('spine').add(pack)
  }
  if(mortar&&!running&&i<clips.fall){
   // Keep the deployed crewman's hands at the mouth of the mortar.
   if(i===clips.fire||i===clips.lowFire){
    root.getObjectByName('bomb').visible=false
    root.getObjectByName('chest').rotation.z+=.065
   }
  }else poseInfantry(THREE,root,i)
  if(mortar&&!running){root.rotation.y=Math.PI/2;root.position.set(.13,0,.32)}
  root.updateMatrixWorld(true)
  const batches=collect({...base,root},scale,new V(),{},()=> 'body',legacy?.006:.009)
  const tip=mortar&&!running?world(root,[.66,.075+1.15*Math.sin(55*Math.PI/180),-.5+1.15*Math.cos(55*Math.PI/180)]):
   world(root.getObjectByName(joint),[bore,id===75?.015:0,0])
  tips[i]=arr(tip.multiplyScalar(scale))
  if(!legacy)batches.body=simplify(batches.body,.009)
  frames.push(batches)
  // Keep a single ground origin through all poses, even the longest
  // falling rifle or tallest launcher, and leave a clear texture border.
  const v=batches.body.vertices
  for(let j=0;j<v.length;j+=3){
   const r=Math.sqrt(v[j]**2+v[j+1]**2)
   radius=Math.max(radius,r)
   top=Math.max(top,r*.5+.866026*v[j+2])
   bottom=Math.max(bottom,r*.5-.866026*v[j+2])
  }
 }
 const span=Math.max(2*radius,top+bottom)*1.055
 const frame=legacy?{span:1.92,anchor:.576}:{span,anchor:.5+(top-bottom)/(2*span)}
 const portrait=next++,spec=models[0].spec
 raster(atlas,portrait,side,frames[clips.aim],{},0,null,1.33)
 catalog[k]={kit:true,marine:true,source:spec.id,name:spec.name,texture,tip:tips[clips.aim],turret:false,tips,clips,
  footprint:[.68,.51],portrait,...frame,dirs,poses}
 for(let i=0;i<poses;i++)for(let j=0;j<dirs;j++)raster(sheet,i*dirs+j,n,frames[i],{},j*Math.PI*2/dirs,frame,1.33)
 let clipped=0
 for(let y=0;y<sheet.height;y++)for(let x=0;x<sheet.width;x++){
  if(x%n!==0&&y%n!==0&&x%n!==n-1&&y%n!==n-1)continue
  if(sheet.data[(x+y*sheet.width)*4+3])clipped++
 }
 if(clipped)throw Error('Infantry frames touch atlas edges: '+k+' '+clipped)
 fs.writeFileSync('art/'+texture+'.png',PNG.sync.write(sheet))
 console.log('Baked',k,spec.id,dirs*poses)
}
// The worker is the jointed US vehicle mechanic (vehicles/140) in a team-colour t-shirt,
// wrench over the shoulder. Its own clips: stand, walk, walk carrying a load on the
// left shoulder, swing the wrench at work, fall. Same 16-way sheet as the infantry.
export const workerClips={idle:0,run:1,strides:12,strideLength:.97,carry:13,work:25,workFrames:8,fall:33,fallFrames:clips.fallFrames}
function workerSprite(catalog){
 const k='worker',c=workerClips,n=80,dirs=16,poses=c.fall+c.fallFrames,texture='infantry_worker'
 const base=load(air,140),scale=.49,sheet=new PNG({width:n*dirs,height:n*poses}),frames=[]
 const sack=new THREE.MeshStandardMaterial({color:new THREE.Color(0x8c7048).convertSRGBToLinear()}),tie=new THREE.MeshStandardMaterial({color:new THREE.Color(0x5a4228).convertSRGBToLinear()})
 let radius=.94,top=1.08,bottom=.77
 for(let i=0;i<poses;i++){
  const root=base.root.clone(true),node=name=>root.getObjectByName(name)
  if(i>=c.run&&i<c.work)poseInfantry(THREE,root,clips.run+(i-c.run)%c.strides)
  else if(i>=c.fall)poseInfantry(THREE,root,clips.fall+i-c.fall)
  if(i>=c.carry&&i<c.work){
   // a full sack over the left shoulder, tied at the neck
   const load=new THREE.Group(),bag=new THREE.Mesh(new THREE.SphereGeometry(1,10,8).scale(.2,.13,.15),sack)
   load.add(bag);const knot=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.08,8),tie);knot.position.set(.2,.02,0);knot.rotation.z=Math.PI/2;load.add(knot)
   load.position.set(-.04,.36,-.17);load.rotation.set(.2,0,.25);node('chest').add(load)
  }
  if(i>=c.work&&i<c.fall){
   // strike down in front, then lift back over the shoulder
   const t=(i-c.work)/c.workFrames,swing=Math.sin(t*Math.PI*2)
   const arm=node('r_upperarm')
   arm.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,0,1),.35+.95*swing))
   node('spine').rotation.z-=.22-.12*swing
   node('chest').rotation.z-=.1-.08*swing
   node('head').rotation.z+=.12
  }
  root.updateMatrixWorld(true)
  const batches=collect({...base,root},scale,new V(),{},()=>'body',.009)
  batches.body=simplify(batches.body,.009)
  frames.push(batches)
  const v=batches.body.vertices
  for(let j=0;j<v.length;j+=3){
   const r=Math.sqrt(v[j]**2+v[j+1]**2)
   radius=Math.max(radius,r)
   top=Math.max(top,r*.5+.866026*v[j+2])
   bottom=Math.max(bottom,r*.5-.866026*v[j+2])
  }
 }
 const span=Math.max(2*radius,top+bottom)*1.055,frame={span,anchor:.5+(top-bottom)/(2*span)}
 const portrait=next++
 raster(atlas,portrait,side,frames[c.idle],{},0,null,1.33)
 catalog[k]={kit:true,marine:true,source:base.spec.id,name:'Worker',texture,tip:null,turret:false,tips:[],clips:c,
  footprint:[.68,.51],portrait,...frame,dirs,poses}
 for(let i=0;i<poses;i++)for(let j=0;j<dirs;j++)raster(sheet,i*dirs+j,n,frames[i],{},j*Math.PI*2/dirs,frame,1.33)
 fs.writeFileSync('art/'+texture+'.png',PNG.sync.write(sheet))
 console.log('Baked',k,base.spec.id,dirs*poses)
}
function freight(types,catalog,encode){
 for(const k of ['trade','cargo']){
  const model=freightModel(THREE,k)
  const batches=collect(model,1,new V(),{},(_,names)=>names.includes('freight')?'freight':'body')
  const portrait=next++,frame=raster(atlas,portrait,side,batches,{},0,null,1.15)
  const size=new THREE.Box3().setFromObject(model.root).getSize(new V())
  const keys=['body','freight']
  catalog[k]={kit:true,name:types[k].name,source:k==='trade'?'container-truck':'container-vessel',
   portrait,...frame,footprint:[size.x,size.z].map(x=>+x.toFixed(4)),s:1,keys,
   frames:[keys.map(key=>[encode(batches[key]),0,0,0])],tip:null,tipPart:0,turret:false}
 }
}

// The Russian naval models from vehicle-models/ground-vehicles, sat at their real
// draft so the waterline is y = 0. [file number in ground-vehicles, length in tiles]
// Triangles wholly under water are dropped, except on a submarine, which shows its
// whole hull when it dives. Hulls are drawn 1.3 times their true beam,
// as RTS ships are, so a frigate still reads as a ship and not a needle from above.
const navy={fishing:[31,2.8],boat:[24,3.0],corvette:[24,3.6],landing:[27,3.0],frigate:[25,4.6],ship:[25,5.2],
 tender:[29,4.6],cruiser:[30,5.8],battleship:[30,6.6],carrier:[28,7.4]},BEAM=1.3
function warships(types,catalog,encode){
 for(const [k,[id,length]] of Object.entries(navy)){
  const model=load(ground,id),{root,spec}=model,d=types[k]
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V())
  const scale=length/size.x,dive=!!d.sub
  const waterline=bounds.min.y+(spec.draft||0)*(dive?1.02:1)
  const origin=new V((bounds.min.x+bounds.max.x)/2,waterline,(bounds.min.z+bounds.max.z)/2)
  // Textured skins (anechoic tiles, deck plating) read as their base tone, not the tank camo fallback.
  root.traverse(o=>{const m=o.isMesh&&(Array.isArray(o.material)?o.material[0]:o.material);if(m&&m.map&&!m.userData.preview&&m.color.getHex()>=0xfefefe)m.userData.preview=[dive?0x2b2f33:0x7d858a]})
  const batches=collect(model,scale,origin,{},()=>'body',.02)
  const b=batches.body,keep={vertices:[],indices:[],paint:[]},seen=new Map()
  for(let i=0;i<b.indices.length;i+=3){
   const t=[b.indices[i],b.indices[i+1],b.indices[i+2]]
   if(!dive&&Math.max(...t.map(j=>b.vertices[j*3+2]))<-.012)continue
   for(const j of t){
    if(!seen.has(j)){seen.set(j,keep.vertices.length/3);keep.vertices.push(b.vertices[j*3],b.vertices[j*3+1]*BEAM,b.vertices[j*3+2])}
    keep.indices.push(seen.get(j))
   }
   keep.paint.push(b.paint[i/3])
  }
  batches.body=keep.paint.length>16000?simplify(keep,.012):keep
  const top=(bounds.max.y-waterline)*scale
  const portrait=next++,frame=raster(atlas,portrait,side,batches,{},0,null,1.15)
  catalog[k]={kit:true,name:spec.name,source:model.file,portrait,...frame,footprint:[+length.toFixed(4),+(size.z*scale*BEAM).toFixed(4)],s:1,keys:['body'],
   frames:[[[encode(batches.body),0,0,0]]],tip:d.damage?[+(length*.3).toFixed(4),+(top*.35).toFixed(4),0]:null,tipPart:0,turret:false}
  console.log(k,spec.id,batches.body.paint.length)
 }
}

// Both boats use G-026. Keep the two gameplay lengths and bake the attack
// version without the ballistic deck fittings. The source stays viewer-ready.
function submarines(catalog,encode){
 const model=load(ground,26),{root,spec,file}=model
 const lids=[],mouths=[]
 root.traverse(o=>{
  if(o.name==='silo-lid')lids.push(o.parent)
  if(o.name==='silo-mouth')mouths.push(o)
  // The source uses a canvas texture on the hull. Use its tile color
  // instead of the kit's generic green AO fallback during the offline bake.
  if(o.material?.userData.ao)o.material.userData.preview=[0x39434b]
 })
 if(lids.length!==20||mouths.length!==lids.length)throw Error('G-026 launch deck changed')
 const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V())
 const origin=bounds.getCenter(new V())
 // Expose more of the casing than in the viewer so the team stripe reads
 // at field zoom. The dive animation takes it down to the design waterline.
 origin.y=spec.draft-4
 for(const k of ['sub','missileSub']){
  const armed=k==='missileSub',length=armed?6.12:4.94,scale=length/size.x
  const local=v=>arr(v.clone().sub(origin).multiplyScalar(scale))
  const include=o=>armed||!o.userData.silo
  const all=collect(model,scale,origin,{},o=>include(o)?'body':null)
  const portrait=next++,frame=raster(atlas,portrait,side,all,{},0,null,1.4)
  const batches=collect(model,scale,origin,{lid:world(lids[0])},o=>{
   if(!include(o))return null
   if(o.parent.userData.cover)return o.parent===lids[0]?'lid':null
   return 'body'
  })
  const body=simplify(batches.body,.007)
  const entry=catalog[k]={kit:true,name:armed?'Missile submarine':'Attack submarine',source:file,
   portrait,...frame,footprint:[length,size.z*scale],s:1,keys:['body'],frames:[[[encode(body),0,0,0]]],
   tip:local(new V(bounds.max.x,spec.draft,0)),tipPart:0,turret:false,dive:4*scale}
  if(armed){
   // The negative bank is the same rigid cover rotated 180° around Y.
   entry.lidMesh=encode(batches.lid)
   entry.tubes=lids.map((lid,i)=>({hinge:local(world(lid)),mouth:local(world(mouths[i]))}))
  }
 }
}

// The pipeline is a live mesh: a joint plus four links that visuals.gd shows by mask.
// Same look as the building standard: light steel pipe in short lapped sections with
// dark flanges and bolts, a concrete sleeper under each link, a manifold on a panelled
// pad with a thin team band and a yellow handwheel. Each piece gets its own shade.
function pipeline(catalog,encode){
 const root=new THREE.Group(),mats={},team=new THREE.MeshStandardMaterial({color:0x306ae0})
 let seed=9
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 const metal=rgb=>{ const k=1+(rnd()-.5)*.12,c=rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*k)))),hex=(c[0]<<16)|(c[1]<<8)|c[2]
  if(!mats[hex]){ mats[hex]=new THREE.MeshStandardMaterial({color:hex}); mats[hex].color.convertSRGBToLinear() }
  return mats[hex] }
 const STEEL=[176,182,186],LIGHT=[204,210,212],FLANGE=[96,100,102],DARK=[52,60,66],CONC=[186,182,172],YEL=[222,160,38]
 function add(name,g,m,x,y,z,dir=null){
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.name=name
  if(dir)o.quaternion.setFromUnitVectors(new V(0,1,0),new V(dir[0],0,dir[1]))
  root.add(o);return o }
 const cyl=(name,r,h,m,x,y,z,dir)=>add(name,new THREE.CylinderGeometry(r,r,h,14),m,x,y,z,dir)
 const box=(name,w,h,d,m,x,y,z)=>add(name,new THREE.BoxGeometry(w,h,d),m,x,y,z)
 // joint: four-panel concrete pad, manifold with flanges and bolts, team band, handwheel valve
 for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])box('joint',.265,.05,.265,metal(CONC),i*.138,.025,j*.138)
 cyl('joint',.15,.03,metal(FLANGE),0,.065,0)
 cyl('joint',.13,.15,metal(STEEL),0,.155,0)
 cyl('joint',.135,.026,team,0,.175,0)
 cyl('joint',.155,.028,metal(FLANGE),0,.243,0)
 for(let k=0;k<8;k++){ const a=k/8*Math.PI*2; box('joint',.02,.018,.02,metal(DARK),Math.cos(a)*.138,.264,Math.sin(a)*.138) }
 cyl('joint',.018,.07,metal(DARK),0,.29,0)
 cyl('joint',.075,.014,metal(YEL),0,.325,0)
 cyl('joint',.05,.016,metal(DARK),0,.325,0)
 box('joint',.07,.05,.05,metal(LIGHT),.1,.12,-.12)
 // links: pipe from the manifold to the tile edge on a sleeper
 for(const [n,[x,z]] of [[1,0],[0,1],[-1,0],[0,-1]].entries()){
  const name='link'+n,y=.17,at=d=>[d*x,d*z]
  for(const [d0,d1,q] of [[.125,.315,STEEL],[.315,.5,LIGHT]]){ const [px,pz]=at((d0+d1)/2); cyl(name,.082,d1-d0,metal(q),px,y,pz,[x,z]) }
  for(const [d,r,l,q] of [[.14,.105,.03,FLANGE],[.315,.088,.016,STEEL],[.485,.105,.03,FLANGE]]){ const [px,pz]=at(d); cyl(name,r,l,metal(q),px,y,pz,[x,z]) }
  for(let k=0;k<6;k++){ const a=k/6*Math.PI*2,[px,pz]=at(.47),u=Math.cos(a)*.092,v=Math.sin(a)*.092; box(name,.018,.018,.018,metal(DARK),px+(z?u:0),y+v,pz+(x?u:0)) }
  const [sx,sz]=at(.36),w=x?[.085,.22]:[.22,.085]
  box(name,w[0],.07,w[1],metal(CONC),sx,.035,sz)
  box(name,x?.05:.16,.02,x?.16:.05,metal(DARK),sx,.08,sz)
 }
 const batches=collect({root,team},1,new V(),{},o=>o.name)
 const portrait=next++,frame=raster(atlas,portrait,side,batches,{},0,null,1.18)
 const keys=Object.keys(batches)
 if(keys.join()!=='joint,link0,link1,link2,link3')throw Error('Pipeline parts out of order: '+keys)
 catalog.pipe={kit:true,name:'Pipeline',source:'kit',portrait,...frame,footprint:[1,1],s:1,keys,
  frames:[keys.map(k=>[encode(batches[k]),0,0,0])],tip:null,tipPart:0,turret:false}
}

// Building-standard sprites, baked by vehicle-models/building-standard/bake/bake.cjs
// with the standard's own WebGL light and committed, because CI has no GPU.
// One sheet per building or city style in art/buildings/: a row per variant, a
// column per state. Godot loads "b:<name>" sheets on first use.
const sprites=JSON.parse(fs.readFileSync('data/building-sprites.json','utf8')),spriteSheets={}
function spriteFrame(e,v,state){
 const i=v.frames[state]
 if(i===undefined)return undefined
 return {texture:'b:'+e.texture,slot:i,cols:e.cols,rows:e.rows,span:v.span,anchor:v.anchor}
}
// The HUD and library read square portraits from the shared atlas.
function spritePortrait(e,v,slot){
 const png=spriteSheets[e.texture]??=PNG.sync.read(fs.readFileSync('art/buildings/'+e.texture+'.png'))
 const i=v.frames.build,s=e.side,ox=(i%e.cols)*s,oy=Math.floor(i/e.cols)*s
 const cols=atlas.width/side,dx=(slot%cols)*side,dy=Math.floor(slot/cols)*side,k=s/side
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  // Box filter over the source pixels under this one, weighted by alpha.
  const x0=x*k,x1=(x+1)*k,y0=y*k,y1=(y+1)*k
  let r=0,g=0,b=0,a=0,w=0
  for(let sy=Math.floor(y0);sy<Math.ceil(y1);sy++)for(let sx=Math.floor(x0);sx<Math.ceil(x1);sx++){
   const f=(Math.min(x1,sx+1)-Math.max(x0,sx))*(Math.min(y1,sy+1)-Math.max(y0,sy))
   const p=((oy+Math.min(s-1,sy))*png.width+ox+Math.min(s-1,sx))*4,al=png.data[p+3]*f
   r+=png.data[p]*al;g+=png.data[p+1]*al;b+=png.data[p+2]*al;a+=al;w+=f
  }
  const o=((dy+y)*atlas.width+dx+x)*4
  if(a<=0){atlas.data[o+3]=0;continue}
  atlas.data[o]=r/a;atlas.data[o+1]=g/a;atlas.data[o+2]=b/a;atlas.data[o+3]=Math.min(255,a/w)
 }
}
function spriteTile(e,row){
 const v=e.variants[row],tile={...spriteFrame(e,v,'build')}
 if(v.fire)tile.fire=v.fire
 // Looping frames of the standing building: start slot, frame count and speed.
 if(v.anim)tile.anim=v.anim
 const work=['build1','build2','build3'].map(st=>spriteFrame(e,v,st))
 if(work.every(Boolean))tile.work=work
 if(v.frames.destroyed1!==undefined)Object.assign(tile,{ruin:spriteFrame(e,v,'destroyed1'),ruin2:spriteFrame(e,v,'destroyed2')})
 return tile
}
// Live-mesh buildings keep their mesh, fire seats and sockets. Their HUD
// portrait, construction site and both wrecks come from the standard's sprites.
// The flat-shaded raster of the mesh stays in `slot` for the fire-seat test.
function siteStates(k,slot){
 const e=sprites[k]
 if(!e)throw Error('No standard sprites for '+k)
 const portrait=next++,v=e.variants[0],{work,ruin,ruin2}=spriteTile(e,0)
 spritePortrait(e,v,portrait)
 return {slot,portrait,portraitSpan:v.span,portraitAnchor:v.anchor,work,ruin,ruin2}
}
function standardSites(types,catalog){
 const skins={}
 for(const [key,e] of Object.entries(sprites)){
  const k=e.game
  if(['atGun','flak','silo','airport'].includes(k))continue
  // Ground art under every oil reserve: no portrait, no states, drawn by visuals.gd.
  if(k==='oilfield'){catalog.oilfield={kit:true,flat:true,name:e.name,source:standard+'/oilfield',...spriteTile(e,0),footprint:e.footprint};continue}
  if(!types[k])throw Error('Unknown building '+k)
  const variants=e.variants.map((_,row)=>spriteTile(e,row))
  // Open gates share the closed gate's site and wrecks on the same axis.
  if(k==='gate')variants.forEach((t,i)=>{if(!t.work)Object.assign(t,{work:variants[i-2].work,ruin:variants[i-2].ruin,ruin2:variants[i-2].ruin2})})
  if(k==='field')variants[0].slot=e.variants[0].frames.grow1
  const portrait=next++
  spritePortrait(e,e.variants[0],portrait)
  const footprint=k==='gate'?[1,4]:['wall','reinforced'].includes(k)?[1,1]:e.footprint
  const tile={kit:true,flat:true,name:e.name,source:standard+'/'+e.variants[0].id,...variants[0],portrait,footprint,tip:null,turret:false}
  if(e.skin){(skins[k]??=[]).push(tile);continue}
  if(variants.length>1)tile.variants=variants.map(v=>({...v,portrait}))
  if(k==='gate')tile.turnedRuin=variants[1].ruin
  catalog[k]=tile
 }
 for(const [k,list] of Object.entries(skins))catalog[k]={...list[0],skins:list}
 // A town center is another headquarters: the same building, its own name.
 if(types.townCenter)catalog.townCenter={...catalog.hq,name:'Town center'}
}
export function bakeKit(types,catalog,encode){
 const mounts={}
 for(const [folder,list] of [[ground,vehicles],[air,planes],[standard,guns]]){
  for(const [k,config] of Object.entries(list))mobile(k,config,folder,types,catalog,encode,mounts)
 }
 infantry(catalog,"rifle")
 standardSites(types,catalog)
 pipeline(catalog,encode)
 facilities(types,catalog,encode)
 droneModel(catalog,encode)
 submarines(catalog,encode)
 warships(types,catalog,encode)
 freight(types,catalog,encode)
 for(const k of Object.keys(soldiers))if(k!=="rifle")infantry(catalog,k)
 workerSprite(catalog)
 if(next>256)throw Error('Shared atlas overflow')
 fs.writeFileSync('art/shared.png',PNG.sync.write(atlas))
 fs.writeFileSync('engine/mounts.mjs','// Generated by tools/kit.mjs. Hull-local pivot X/Z and lateral muzzle offset.\nexport const mounts='+JSON.stringify(mounts,null,1)+'\n')
}
// Bake the authored airfield and silo as true meshes so aircraft pass
// through the mouth and the doors expose a recessed shaft.
const HANGAR_DOORS=['N','S'].flatMap(s=>[0,1,2,3,4,5].map(k=>'door'+s+k))
function facilities(types,catalog,encode){
 for(const [k,id] of [['airport',123],['silo',124]]){
  const m=load(standard,k),root=m.root,d=types[k]
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V())
  const scale=Math.min((d.span||d.size)/size.x,d.size/size.z)
  const origin=bounds.getCenter(new V()).setY(0)
  const sockets={},offsets={}
  if(k==='silo'){
   // The silo launches the library's LGM-30G Minuteman III, fitted to the
   // shaft's missile envelope. Its exhaust and smoke are drawn in the game.
   const slot=root.getObjectByName('missile'),icbm=load(sites,125),rocket=icbm.root.getObjectByName('missile')
   rocket.parent.remove(rocket)
   rocket.position.set(0,0,0)
   rocket.updateMatrixWorld(true)
   const have=new THREE.Box3().setFromObject(rocket),want=new THREE.Box3()
   slot.updateMatrixWorld(true)
   for(const o of slot.children){o.updateMatrixWorld(true);want.expandByObject(o)}
   const inv=new THREE.Matrix4().copy(slot.matrixWorld).invert()
   want.applyMatrix4(inv)
   const fit=(want.max.y-want.min.y)/(have.max.y-have.min.y)
   rocket.traverse(o=>{if(o.isMesh&&o.material===icbm.team)o.material=m.team})
   while(slot.children.length)slot.remove(slot.children[0])
   rocket.scale.setScalar(fit)
   rocket.position.y=want.min.y-have.min.y*fit
   slot.add(rocket)
   root.updateMatrixWorld(true)
   for(const name of ['east','west','missile']){
    const node=root.getObjectByName(name)
    node.userData.part=name
    offsets[name]=arr(node.position.clone().multiplyScalar(scale))
    node.position.set(0,0,0)
   }
   sockets.travel=offsets.east[0]
   sockets.missileHeight=new THREE.Box3().setFromObject(root.getObjectByName('missile')).max.y*scale
  }else{
   for(const name of ['hangar_park','hangar_mouth','runway_end']){
    sockets[name]=arr(world(root.getObjectByName(name)).sub(origin).multiplyScalar(scale))
   }
   // Sliding hangar door leaves: bake each closed, keep its stowed offset
   // along Z so the client can slide it open into the pylon pocket.
   sockets.doors={}
   for(const name of HANGAR_DOORS){
    const node=root.getObjectByName(name)
    if(!node)throw Error('Airfield door missing: '+name)
    node.userData.part=name
    offsets[name]=arr(node.position.clone().multiplyScalar(scale))
    sockets.doors[name]=Math.round(node.position.z*scale*10000)/10000
    node.position.set(0,0,0)
   }
  }
  const live=['west','east','missile',...HANGAR_DOORS]
  const batches=collect(m,scale,origin,{},(_,names)=>names.find(n=>live.includes(n))||'pad',.008)
  const keys=Object.keys(batches)
  const portrait=next++,frame=raster(atlas,portrait,side,batches,offsets,0,null,1,Infinity,true)
  const closed=k==='silo'?next++:portrait
  const preview=k==='silo'?raster(atlas,closed,side,{pad:batches.pad,east:batches.east,west:batches.west}):frame
  const footprint=[size.x*scale,size.z*scale]
  catalog[k]={kit:true,source:standard+'/'+m.spec.id,name:m.spec.name,portrait,...frame,footprint,...sockets,s:1,keys,
   ...siteStates(k,portrait),preview:{slot:closed,...preview},
   frames:[keys.map(key=>[encode(simplify(batches[key],.009)),0,0,0])],tip:null,tipPart:0,turret:false}
 }
}

// A real FPV strike quad, about half a tile across: carbon X frame, four motors with
// two-blade props, battery on top, camera up front and an RPG warhead strapped below.
function droneModel(catalog,encode){
  const key='fpv'
  const root=new THREE.Group(),mat=color=>new THREE.MeshStandardMaterial({color:new THREE.Color(color).convertSRGBToLinear()})
  const team=mat(0x306ae0),carbon=mat(0x1e2124),stack=mat(0x2f3338),motor=mat(0x50565c),bell=mat(0x9aa0a6),
   cell=mat(0x3e444b),prop=mat(0x3a3f44),olive=mat(0x5e6644),nose=mat(0x4b5136),lens=mat(0x0e1012),strap=mat(0x26292c)
  function mesh(name,g,m,x,y,z,angle=0){
   const o=new THREE.Mesh(g,m)
   o.name=name;o.position.set(x,y,z);o.rotation.y=angle;root.add(o);return o
  }
  const box=(n,m,x,y,z,w,h,l,a)=>mesh(n,new THREE.BoxGeometry(w,h,l),m,x,y,z,a)
  const tube=(n,m,x,y,z,r,h,t=r,seg=10)=>mesh(n,new THREE.CylinderGeometry(t,r,h,seg),m,x,y,z)
  const parts={},arm=.155
  // frame and electronics stack
  for(const i of [-1,1])box('body',carbon,0,0,0,arm*2.9,.012,.026,i*Math.PI/4)
  box('body',carbon,0,.004,0,.1,.012,.08)
  box('body',stack,0,.026,0,.082,.032,.06)
  box('body',cell,-.008,.058,0,.104,.032,.046)
  box('body',strap,-.008,.058,0,.022,.036,.05)
  box('body',team,-.062,.058,0,.006,.026,.03)
  box('body',lens,.058,.03,0,.018,.024,.026)
  box('body',stack,.051,.03,0,.006,.03,.034)
  tube('body',carbon,-.05,.09,.02,.003,.07)
  // warhead under the belly, nose forward
  const warhead=tube('body',olive,.01,-.034,0,.024,.1)
  warhead.rotation.z=Math.PI/2
  const cone=tube('body',nose,.085,-.034,0,.024,.05,.006)
  cone.rotation.z=-Math.PI/2
  for(const x of [-.02,.03])box('body',strap,x,-.012,0,.01,.04,.052)
  for(const i of [-1,1])for(const j of [-1,1]){
   const x=arm*i,z=arm*j,id='blade'+i+'_'+j
   tube('body',motor,x,.016,z,.02,.02)
   tube('body',bell,x,.03,z,.017,.008)
   parts[id]=new V(x,.038,z)
   box(id,prop,x,.038,z,.15,.004,.016)
   tube(id,bell,x,.038,z,.006,.008)
  }
  const batches=collect({root,team},1,new V(),parts,o=>o.name)
  const portrait=next++,frame=raster(atlas,portrait,side,batches,Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v.toArray()])),0,null,1.29)
  const keys=Object.keys(batches),width=.5
  catalog[key]={kit:true,name:key,source:'kit',portrait,...frame,footprint:[width,width],s:1,keys,
   frames:[keys.map(k=>[encode(batches[k]),...(parts[k]||new V()).toArray()])],tip:null,tipPart:0,turret:false}
 }
