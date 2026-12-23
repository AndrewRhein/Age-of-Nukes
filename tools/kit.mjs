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
const ground='ground-vehicles', air='vehicles', sites='buildings-us/vehicles'
function load(folder,id,aim=false){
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
 if(folder===air&&id===71)src=src.replace('0.0575, 0.0575, 0.034','0.062, 0.062, 0.082')
  .replace('s*58*D, s*122*D, 1.035, team, 0.0075','s*16*D, s*164*D, 1.05, team, 0.019')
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
 recovery:[9,.28],truck:[13,.235]
}
const planes={drone:[69,2.05],strikeDrone:[39,2.75],apache:[31,4.7],lift:[32,4.95],
 fighter:[21,3.55],jet:[22,3.45],cas:[26,3.8],bomber:[27,5.3],airlift:[37,5.4],awacs:[38,5.55]}
const guns={atGun:[39,null,'TG','BG',[7.23,0,0]],flak:[77,null,'TR','E',[2.955,.3,0]]}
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
  const c=color(Array.isArray(o.material)?o.material[0]:o.material,team)
  for(let i=0;i<v.count;i++){
   pt.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld).sub(base).multiplyScalar(scale)
   b.vertices.push(pt.x,pt.z,pt.y)
  }
  for(let i=0;i<(idx?.length??v.count);i+=3){
   if(idx)b.indices.push(start+idx[i],start+idx[i+1],start+idx[i+2])
   else b.indices.push(start+i,start+i+1,start+i+2)
   b.paint.push(c)
  }
 })
 return batches
}

// Orthographic camera matches main.gd. One depth-buffered sprite per fixed site,
// plus square crops for the HUD. Keep the world origin for ghost placement.
const side=256,atlas=new PNG({width:side*16,height:side*16})
let next=0
const siteSide=192,construction=new PNG({width:siteSide*16,height:siteSide*20})
let nextSite=0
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
// Keep the original lot origin, projection and scale. Only the height of
// installed masonry changes. Temporary steelwork and planks share its depth buffer.
function stages(batches,width,depth,angle=0,parts={}){
 let top=0
 for(const [key,{vertices:v}] of Object.entries(batches)){
  const [x,y,z]=parts[key]||[0,0,0]
  for(let i=0;i<v.length;i+=3){
   if(Math.abs(v[i]+x)>width/2+.0001||Math.abs(v[i+1]+z)>depth/2+.0001)
    throw Error('Building extends past '+width+' x '+depth+' lot: '+key+' at '+[v[i]+x,v[i+1]+z])
   top=Math.max(top,v[i+2]+y)
  }
 }
 return [.12,.45,.82].map((fraction,phase)=>{
  const root=new THREE.Group(),team=new THREE.MeshBasicMaterial()
  const steel=new THREE.MeshBasicMaterial({color:0x68767b})
  const wood=new THREE.MeshBasicMaterial({color:0xe6a657})
  const concrete=new THREE.MeshBasicMaterial({color:0xb2aca0})
  for(const mat of [steel,wood,concrete])mat.color.convertSRGBToLinear()
  function box(mat,x,y,z,w,h,d){
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat)
   mesh.position.set(x,y,z)
   root.add(mesh)
   return mesh
  }
  const w=width*.88,d=depth*.88,r=Math.min(.075,.051*Math.min(w,d))
  const height=Math.max(.24,Math.min(top*fraction+.23,2.7))
  if(!phase)box(concrete,0,.052,0,w,.10,d)
  // Perimeter bays, diagonal bracing, walkboards and team-colored site boards.
  for(const axis of [0,1]){
   const along=axis?d:w,across=axis?w:d,bays=Math.ceil(along/1.3),step=along/bays
   for(const side of [-1,1]){
    const edge=side*across/2
    const rail=(mat,x,y,l,h,t)=>axis?box(mat,edge,y,x,t,h,l):box(mat,x,y,edge,l,h,t)
    for(let i=0;i<=bays;i++){
     const x=-along/2+i*step
     rail(steel,x,height/2,r,height,r)
     if(i===bays)continue
     if(phase){
      const brace=rail(steel,x+step/2,height/2,Math.hypot(step,height*.76),r*.72,r*.72)
      brace.rotation[axis?'x':'z']=(i%2?-1:1)*Math.atan2(height*.76,step)
     }
    }
    rail(wood,0,height*.84,along+r,r,2*r)
    if(phase)rail(steel,0,height,along+r,r*.55,r*.7)
    rail(team,0,height*.62,Math.min(.58,along*.55),Math.min(.28,height*.5),2.2*r)
   }
  }
  const temp=collect({root,team},1,new V(),{},()=> 'scaffold')
  const slot=nextSite++
  return {slot,...raster(construction,slot,siteSide,{...batches,...temp},parts,angle,null,1,top*fraction)}
 })
}

// Preserve the live mesh. Crumple a copy of the foundation and darken
// exposed masonry. Small defenses have much less room for scattered debris.
function debris(base,id,width,depth=width,angle=0){
 const vertices=base.vertices.slice(),half=width*.5
 const bound=x=>Math.max(-half,Math.min(half,x))
 for(let i=0;i<vertices.length;i+=3){
  const x=vertices[i],z=vertices[i+1],h=vertices[i+2]
  const noise=Math.sin(23*x+39*z+id)*Math.cos(31*z-9*x)
  const amount=Math.min(.15,h*.32,.1*width)
  vertices[i]=bound(x+amount*noise)
  vertices[i+1]=Math.max(-depth/2,Math.min(depth/2,z+amount*Math.sin(h*27+x*31)))
  vertices[i+2]=.015+Math.min(.44,h,width*.25)*(.22+.65*Math.abs(noise))
 }
 const paint=base.paint.map(c=>c<0?0x493e37:((c>>16&255)*.25+64|0)*0x10101)
 return {slot:next,...raster(atlas,next++,side,{body:{vertices,paint,indices:base.indices}},{},angle,null,.81)}
}

function siteSprite(id,types,catalog){
 const model=load(sites,id),{root,groups,spec}=model,k=id===75?'office':spec.id.replace(/-rts$/,'')
 const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V())
 const scale=types[k].size/Math.max(size.x,size.z),origin=bounds.getCenter(new V()).setY(0)
 const slot=next
 let frame,ruin,variants,work
 for(const growth of k==='field'?[.045,.32,.64,1]:[1]){
  if(k==='field'){
   groups.cornG.scale.y=growth
   root.traverse(o=>{
    if(o.isMesh&&[0x5f8a33,0x52792c].includes(color(o.material,model.team)))o.scale.y=growth
   })
  }
  const batches=collect(model,scale,origin,{},()=> 'body')
  frame=raster(atlas,next++,side,batches,{},k==='runway'?-Math.PI/2:0,frame,1,Infinity,!types[k].surface&&k!=='field')
  if(k==='road'||k==='bridge'){
   variants=[{slot,...frame},{slot:next,...raster(atlas,next++,side,batches,{},Math.PI/2)}]
  }else if(!types[k].surface&&k!=='field'){
   ruin=debris(batches.body,id,types[k].size)
   work=stages(batches,size.x*scale,size.z*scale)
  }
 }
 catalog[k]={kit:true,flat:true,name:spec.name,source:model.file,portrait:k==='field'?slot+3:slot,ruin,variants,work,slot,...frame,tip:null,turret:false,
  footprint:k==='runway'?[size.z*scale,size.x*scale]:[size.x*scale,size.z*scale]}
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
  if(['mlrs','aa','sam'].includes(k))return 'turret'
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
  work:d.b?stages(batches,d.size,d.size,0,parts):undefined,
  ruin:d.b?debris(batches.body,id,d.size):undefined,
  turret:!!yaw,recoil:['tank','heavyTank','lightTank','arty','atGun'].includes(k)?.113:.046}
 console.log(k,keys.join('/'),Object.values(batches).reduce((n,b)=>n+b.paint.length,0))
}


// One shared role per nation. The named joint stays attached to both hands
// through the artist's IK pass, so its local muzzle follows the baked pose.
const soldiers={rifle:[71,'rifle',.792],mg:[93,'rifle',.85],engineer:[101,'rifle',.66],
 sniper:[95,'rifle',.96],special:[118,'rifle',.61],scout:[187,'rifle',.86],
 rocket:[74,'rifle',.81],manpad:[83,'launcher',.92],medic:[92,'dressing',.02],
 mortar:[91,'bomb',0],operator:[75,'controller',0]}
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

// Generic shared hulls in tile coordinates. The sail, dorsal hatch bank
// and tail surfaces keep the two classes distinct at normal field zoom.
function submarines(catalog,encode){
 const dark=new THREE.MeshStandardMaterial({color:0x333f45})
 const rim=new THREE.MeshStandardMaterial({color:0x65747a})
 const deck=new THREE.MeshStandardMaterial({color:0x202932})
 const team=new THREE.MeshStandardMaterial({color:0x2869ff})
 const brass=new THREE.MeshStandardMaterial({color:0xc59048})
 for(const m of [dark,deck,rim,brass])m.color.convertSRGBToLinear()
 for(const k of ['sub','missileSub']){
  const root=new THREE.Group(),long=k==='missileSub',r=long?.394:.335,L=long?3.06:2.47
  function part(g,m,x,y,z=0){
   const o=new THREE.Mesh(g,m)
   o.position.set(x,y,z);root.add(o)
   return o
  }
  const box=(x,y,z,w,h,d,m)=>part(new THREE.BoxGeometry(w,h,d),m,x,y,z)
  const cyl=(x,y,z,r,h,m)=>part(new THREE.CylinderGeometry(r,r,h,16),m,x,y,z)
  const profile=[[-1,.11],[-.94,.18],[-.83,.46],[-.73,.76],[-.58,.96],[-.38,1],[.69,1],[.81,.965],[.9,.82],[.966,.53],[.992,.28],[1,0]]
  const shape=new THREE.LatheGeometry(profile.map(([x,f])=>new THREE.Vector2(f*r,L*x)),22)
  shape.rotateZ(-Math.PI/2)
  part(shape,dark,0,.09)
  const top=r+.09,sail=long?1.25:.54
  box(.22,top-.022,0,L*1.32,.071,.29,deck)
  for(const s of [-1,1]){
   box(.21,top-.051,s*.176,L*1.31,.022,.026,rim)
   box(-L*.836,.10,s*.31,.31,.052,.54,dark).rotation.y=s*.26
   box(sail,top+.208,s*.205,.23,.046,.4,dark)
   box(sail,top+.32,s*.106,.31,.066,.013,team)
  }
  box(sail,top+.19,0,.43,.4,.21,dark)
  for(const x of [sail-.21,sail+.21])cyl(x,top+.19,0,.104,.39,dark)
  box(sail,top+.397,0,.42,.023,.18,rim)
  for(const x of [sail-.1,sail+.08]){
   cyl(x,top+.5,0,.022,.24,rim)
   cyl(x,top+.637,0,.036,.061,deck)
  }
  box(-.835*L,.32,0,.266,.71,.075,dark).rotation.z=.25
  box(-.86*L,.56,0,.27,.083,.08,team).rotation.z=.25
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7
   box(-L,.11+.107*Math.cos(a),.107*Math.sin(a),.052,.228,.04,brass).rotation.set(a,.34,0)
  }
  if(long){
   box(-.21,top-.01,0,2.21,.156,.483,dark)
   for(let i=0;i<8;i++)for(const z of [-.114,.114]){
    const x=-1.14+i*.26
    cyl(x,top+.079,z,.102,.034,rim)
    cyl(x,top+.10,z,.08,.023,deck)
   }
  }else{
   for(const x of [-.88,-.68,-.48,1.4])cyl(x,top+.014,0,.089,.032,rim)
  }
  box(1.69,top+.017,0,.124,.024,.29,team)
  const batches=collect({root,team},1,new V(),{},()=> 'body')
  const portrait=next++,frame=raster(atlas,portrait,side,batches,{},0,null,1.46)
  catalog[k]={kit:true,name:long?'Missile submarine':'Attack submarine',source:'kit',portrait,...frame,footprint:[L*2,r*2],
   s:1,keys:['body'],frames:[[[encode(batches.body),0,0,0]]],tip:[L,.12,0],tipPart:0,turret:false}
 }
}

function pipeline(catalog,encode){
 const root=new THREE.Group(),metal=color=>new THREE.MeshStandardMaterial({color})
 const team=metal(0x306ae0),steel=metal(0xa3aaa2),black=metal(0x394147),brass=metal(0xd4923f)
 function cylinder(name,r,h,m,x,y,z,dx=0,dz=0){
  const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),m)
  o.position.set(x,y,z);o.name=name
  if(dx||dz)o.quaternion.setFromUnitVectors(new V(0,1,0),new V(dx,0,dz))
  root.add(o)
 }
 cylinder('joint',.21,.12,black,0,.06,0)
 cylinder('joint',.17,.20,steel,0,.19,0)
 cylinder('joint',.19,.045,team,0,.30,0)
 cylinder('joint',.095,.055,brass,0,.34,0)
 for(const [n,[x,z]] of [[1,0],[0,1],[-1,0],[0,-1]].entries()){
  for(const [r,l,m,d] of [[.122,.415,steel,.296],[.151,.066,black,.426],[.155,.032,brass,.48]])
   cylinder('link'+n,r,l,m,d*x,.17,d*z,x,z)
 }
 const batches=collect({root,team},1,new V(),{},o=>o.name)
 const portrait=next++,frame=raster(atlas,portrait,side,batches,{},0,null,1.18)
 const keys=Object.keys(batches)
 catalog.pipe={kit:true,name:'Pipeline',source:'kit',portrait,...frame,footprint:[1,1],s:1,keys,
  frames:[keys.map(k=>[encode(batches[k]),0,0,0])],tip:null,tipPart:0,turret:false}
}
export function bakeKit(types,catalog,encode){
 const mounts={}
 for(const [folder,list] of [[ground,vehicles],[air,planes],[sites,guns]]){
  for(const [k,config] of Object.entries(list))mobile(k,config,folder,types,catalog,encode,mounts)
 }
 infantry(catalog,"rifle")
 // Preserve the old gameplay IDs and choose one shared, standalone
 // model per role. Residential and commercial lots are handled below.
 for(let i=28;i<=82;i++){
  if([28,57,58,66,75,39,40,44,45,46,53,54,55,71,72,73,74,76,77].includes(i))continue
  // Standalone lots 84-90 replace the old scenes. Airport 123 has its own runway.
  siteSprite(i<36?i+55:i,types,catalog)
 }
 for(const [key,ids] of [['wall',[44,53]],['reinforced',[45,55]],['gate',[54,46]]]){
  const variants=[]
  let ruin,turnedRuin
  for(const id of ids){
   const model=load(sites,id)
   const corner=id===53||id===55
   const bounds=new THREE.Box3().setFromObject(model.root)
   const fit=1/(2*Math.max(...[bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z].map(Math.abs)))
   for(const open of key==='gate'?[false,true]:[false]){
    const batches=collect(model,fit,new V(),{},(_,names,c)=>open&&Math.abs(c.z)<4.6&&c.y<7.25&&c.y>.45?null:'body')
    // Stretch the straight panels across their thickness only. Corner
    // profiles taper back to the shared ends at the grid boundary.
    const verts=batches.body.vertices
    for(let i=0;i<verts.length;i+=3){
     const x=verts[i],z=verts[i+1]
     if(key==='gate'){
      verts[i]=Math.max(-.5,Math.min(.5,x*2.2))
      verts[i+1]=z*4
     }else if(corner){
      if(Math.abs(x)<Math.abs(z))verts[i]=x*1.85
      else verts[i+1]=z*1.85
      for(const j of [i,i+1])verts[j]=Math.max(-.5,Math.min(.5,verts[j]))
     }else verts[i]=Math.max(-.5,Math.min(.5,x*1.85))
     verts[i+2]*=2.15
    }
    const depth=key==='gate'?4:1
    ruin??=debris(batches.body,id,1,depth)
    if(key==='gate')turnedRuin??=debris(batches.body,id,1,depth,Math.PI/2)
    for(let turn=0;turn<(corner?4:2);turn++){
     const slot=next++
     // Open and closed gates share the same construction site for each axis.
     const work=open?variants.at(-2).work:stages(batches,1,depth,turn*Math.PI/2)
     variants.push({slot,work,...raster(atlas,slot,side,batches,{},turn*Math.PI/2,null,1,Infinity,true)})
    }
   }
  }
  catalog[key]={kit:true,flat:true,variants,ruin,turnedRuin,...variants[0],portrait:variants[0].slot,source:key,footprint:key==='gate'?[1,4]:[1,1],tip:null,turret:false}
 }
 pipeline(catalog,encode)
 cityLots(types,catalog)
 facilities(types,catalog,encode)
 droneModel(catalog,encode)
 submarines(catalog,encode)
 freight(types,catalog,encode)
 for(const k of Object.keys(soldiers))if(k!=="rifle")infantry(catalog,k)
 if(next>256)throw Error('Shared atlas overflow')
 if(nextSite>construction.width*construction.height/siteSide**2)throw Error('Construction atlas overflow')
 fs.writeFileSync('art/construction.png',PNG.sync.write(construction))
 fs.writeFileSync('art/shared.png',PNG.sync.write(atlas))
 fs.writeFileSync('engine/mounts.mjs','// Generated by tools/kit.mjs. Hull-local pivot X/Z and lateral muzzle offset.\nexport const mounts='+JSON.stringify(mounts,null,1)+'\n')
}
// Fixed city lots have one gameplay ID. Keep each facade, foundation,
// portrait and destruction frame together under that ID.
function cityLots(types,catalog){
 for(const [k,start,end] of [['home',91,98],['flats',99,104],['office',105,112],['market',113,122]]){
  const skins=[]
  for(let id=start;id<=end;id++){
   const m=load(sites,id),lot=types[k].size
   const bounds=new THREE.Box3().setFromObject(m.root),size=bounds.getSize(new V())
   const scale=lot/Math.max(size.x,size.z)
   // Broaden narrow facades slightly while retaining the authored roofline.
   m.root.scale.x=Math.min(1.24,lot/(size.x*scale))
   m.root.scale.z=Math.min(1.24,lot/(size.z*scale))
   const origin=bounds.setFromObject(m.root).getCenter(new V()).setY(0)
   const batches=collect(m,scale,origin,{},()=> 'body')
   const portrait=next++,frame=raster(atlas,portrait,side,batches,{},0,null,1,Infinity,true)
   const footprint=[size.x*scale*m.root.scale.x,size.z*scale*m.root.scale.z]
   skins.push({kit:true,flat:true,source:m.spec.id,name:m.spec.name,slot:portrait,portrait,
    footprint,...frame,work:stages(batches,...footprint),ruin:debris(batches.body,id,lot),turret:false,tip:null})
  }
  catalog[k]={...skins[0],skins}
 }
}

// Bake the authored airfield and silo as true meshes so aircraft pass
// through the mouth and the doors expose a recessed shaft.
function facilities(types,catalog,encode){
 for(const [k,id] of [['airport',123],['silo',124]]){
  const m=load(sites,id),root=m.root,d=types[k]
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V())
  const scale=Math.min((d.span||d.size)/size.x,d.size/size.z)
  const origin=bounds.getCenter(new V()).setY(0)
  const sockets={},offsets={}
  if(k==='silo'){
   for(const name of ['east','west','missile']){
    const node=root.getObjectByName(name)
    node.userData.part=name
    offsets[name]=arr(node.position.clone().multiplyScalar(scale))
    node.position.set(0,0,0)
   }
   const flame=new THREE.Mesh(new THREE.ConeGeometry(.25,2.5,14),new THREE.MeshBasicMaterial({color:0xffab34}))
   flame.userData.part='plume'
   flame.rotation.z=Math.PI
   flame.position.y=-1.25/scale
   flame.scale.setScalar(1/scale)
   root.add(flame)
   sockets.travel=offsets.east[0]
   sockets.missileHeight=new THREE.Box3().setFromObject(root.getObjectByName('missile')).max.y*scale
  }else{
   for(const name of ['hangar_park','hangar_mouth','runway_end']){
    sockets[name]=arr(world(root.getObjectByName(name)).sub(origin).multiplyScalar(scale))
   }
  }
  const batches=collect(m,scale,origin,{},(_,names)=>names.find(n=>['west','east','missile','plume'].includes(n))||'pad',.008)
  const keys=Object.keys(batches)
  const portrait=next++,frame=raster(atlas,portrait,side,Object.fromEntries(Object.entries(batches).filter(([name])=>name!=='plume')),offsets,0,null,1,Infinity,true)
  const closed=k==='silo'?next++:portrait
  const preview=k==='silo'?raster(atlas,closed,side,{pad:batches.pad,east:batches.east,west:batches.west}):frame
  const footprint=[size.x*scale,size.z*scale]
  catalog[k]={kit:true,source:m.spec.id,name:m.spec.name,portrait,...frame,footprint,...sockets,s:1,keys,
   work:stages(k==='silo'?{pad:batches.pad,east:batches.east,west:batches.west}:batches,...footprint),
   preview:{slot:closed,...preview},ruin:debris(batches.pad,id,footprint[0],footprint[1]),
   frames:[keys.map(key=>[encode(simplify(batches[key],.009)),0,0,0])],tip:null,tipPart:0,turret:false}
 }
}

function droneModel(catalog,encode){
  const key='fpv'
  const root=new THREE.Group(),mat=color=>new THREE.MeshStandardMaterial({color})
  const team=mat(0x306ae0),steel=mat(0x77838b),ink=mat(0x161e25),light=mat(0xe7e7d8),
   concrete=mat(0x99978c),gold=mat(0xffb72c),red=mat(0xdc3526),dark=mat(0x414a51)
  function mesh(name,g,m,x,y,z,angle=0){
   const o=new THREE.Mesh(g,m)
   o.name=name;o.position.set(x,y,z);o.rotation.y=angle;root.add(o);return o
  }
  const box=(n,m,x,y,z,w,h,l,a)=>mesh(n,new THREE.BoxGeometry(w,h,l),m,x,y,z,a)
  const tube=(n,m,x,y,z,r,h,t=r)=>mesh(n,new THREE.CylinderGeometry(t,r,h,24),m,x,y,z)
  const parts={}
   box('body',ink,0,0,0,.51,.18,.31)
   box('body',team,0,.1,0,.4,.065,.29)
   box('body',gold,.22,.052,0,.11,.13,.23)
   for(const i of [-1,1]){
    box('body',dark,0,.01,0,1,.063,.072,i*Math.PI/4)
    for(const j of [-1,1]){
     const x=.335*i,z=.335*j,id='blade'+i+'_'+j
     tube('body',ink,x,.07,z,.08,.14)
     tube('body',light,x,.14,z,.057,.04)
     parts[id]=new V(x,.17,z)
     box(id,ink,x,.17,z,.52,.024,.073)
     for(const s of [-1,1])box(id,light,x+.227*s,.17,z,.066,.027,.074)
    }
   }
  const batches=collect({root,team},1,new V(),parts,o=>o.name)
  const portrait=next++,frame=raster(atlas,portrait,side,batches,Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v.toArray()])),0,null,1.29)
  const keys=Object.keys(batches),width=1.2
  catalog[key]={kit:true,name:key,source:'kit',portrait,...frame,footprint:[width,width],s:1,keys,
   frames:[keys.map(k=>[encode(batches[k]),...(parts[k]||new V()).toArray()])],tip:null,tipPart:0,turret:false}
 }
