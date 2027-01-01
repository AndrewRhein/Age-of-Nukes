// Build-time adapter. Only the selected models ship, never the viewer or Three.js.
// An edit here bakes every unit again, but not the sheets and meshes that stay the same.
import {photo} from './photo.mjs'
import {raster} from './raster.mjs'
import {drawSheet} from './sheets.mjs'
import {poseFigure} from './figure_pose.mjs'
import {lighter} from './lighter.mjs'
import {wildlife,poseWild,wildClips,wildScale,wildStride} from './wildlife.mjs'
import {poseInfantry,clips} from './infantry_motion.mjs'
import {meleeFigures,meleeClips,meleePoses,poseMelee} from './national_melee.mjs'
import {MELEE,meleeSprites} from './melee_sprites.mjs'
import fs from 'node:fs'
import vm from 'node:vm'
import {createRequire} from 'node:module'
const require=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))
const THREE=require('three'),{PNG}=require('pngjs'),{createCanvas,Image}=require('@napi-rs/canvas')
const V=THREE.Vector3
// Set while a nation bakes its own art (tools/bake_nation.mjs). Null for the shared set.
import {machine,roof} from './sun.mjs'
import {dress} from './figure.mjs'
import {readGlb,PARTS} from './glb.mjs'
import {sheet} from './stages.mjs'
let own=null
// Keep one true 3D pose per sprite role for the technology inspector.
// Appended after the shared meshes, leaving battle mesh IDs and sheets intact.
const studies=new Map()
function retainStudy(key,body){
 if(own||!body?.paint?.length||studies.has(key))return
 let compact=body
 for(let cell=.012;compact.paint.length>14000&&cell<.15;cell*=1.4){
  const next=simplify(body,cell)
  if(!next.paint.length)break
  compact=next
 }
 studies.set(key,compact)
}
const sunKey=k=>(own?.key||'shared')+'-'+k
const read=p=>fs.readFileSync('vehicle-models/'+p,'utf8')
const html=read('index.html')
const kit=html.match(/window\.VEHICLES = \[\];[\s\S]*?window\.KIT = \(\(\) => \{[\s\S]*?\n\}\)\(\);/)[0]
const helpers=html.match(/function makeHelpers\(root\)\{[\s\S]*?\n\}\n/)[0]
const stub=read('tools/render.js').match(/function fakeCtx\(\)[\s\S]*?\n\}/)[0]
// The realistic models bring their own kit: graded paint, true textures and the
// weathering that real.gdshaderinc repeats in the game.
const landHtml=read('projectiles/index.html'),navyHtml=read('navies/index.html')
const extract=h=>[/window\.VEHICLES = \[\];[\s\S]*?window\.KIT = \(\(\) => \{[\s\S]*?\n\}\)\(\);/,/function makeHelpers\(root\)\{[\s\S]*?\n\}\n/,/function bakeShading\(root\)\{[\s\S]*?\n\}\n/].map(x=>h.match(x)[0]).join('\n')
const landKit=extract(landHtml),navyKit=extract(navyHtml)
const navies='navies/vehicles',rounds='projectiles/vehicles',civil='civilians/vehicles'
const ground='ground-vehicles', air='vehicles', sites='buildings-us/vehicles', standard='building-standard', special='special/vehicles'
// Building-standard models (registerBuilding) share one kit per file. The terrain
// patch under each model is for the viewer only.
// Its brick and concrete pictures are only for the viewer. Drawing them for every
// file took a quarter of the bake, so all files share the first set.
const standardKit=read(standard+'/building-kit.js').replace('const T=textures(THREE)','const T=window.viewerOnly.textures??=textures(THREE)'),standardFiles={},viewerOnly={}
function loadStandard(id){
 // A nation's versions are 'ru-hq' and so on, in a folder and part kit of their own.
 const dir=standard+'/'+(own?.buildings||'buildings')
 if(own)id=own.prefix+id
 const file=fs.readdirSync('vehicle-models/'+dir).find(f=>new RegExp("id: ?'"+id+"'").test(read(dir+'/'+f)))
 if(!file)throw Error('No building model '+id)
 const ctx=standardFiles[file]??=(()=>{
  const ctx=vm.createContext({THREE,console})
  ctx.window=ctx
  ctx.viewerOnly=viewerOnly
  vm.runInContext(stub+'\nvar document={createElement:()=>({getContext:()=>fakeCtx()})};\n'+kit+'\n'+helpers,ctx)
  vm.runInContext(standardKit,ctx,{filename:'building-kit.js'})
  for(const k of own?.kits||(own?[own.buildings]:[]))vm.runInContext(read(standard+'/'+k+'-kit.js'),ctx,{filename:k+'-kit.js'})
  vm.runInContext(read(dir+'/'+file),ctx,{filename:file})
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
 return {root,groups,team:ctx.KIT.mats.team,spec,file:standard+'/'+(own?id:file.slice(0,-3)),standard:true}
}
const realistic=folder=>[ground,navies,rounds,civil,special].includes(folder)||own?.folder===folder
function load(folder,id,aim=false){
 if(folder===standard)return loadStandard(id)
 const filename=fs.readdirSync('vehicle-models/'+folder).find(f=>parseInt(f)===id),mine=own?.folder===folder
 if(!filename)throw Error('No model '+folder+' '+id)
 const real=realistic(folder)
 const ctx=vm.createContext({THREE,console,...real&&{document:{createElement:()=>createCanvas(300,150)}}})
 ctx.window=ctx
 ctx.tagPart=(name,g)=>{g.userData.part=name;return g}
 vm.runInContext(real?(folder===navies?navyKit:landKit):stub+'\nvar document={createElement:()=>({getContext:()=>fakeCtx()})};\n'+kit+'\n'+helpers,ctx)
 // Preserve the viewer's group origins while combining the small pieces into rigid parts.
 let src=read(folder+'/'+filename)
  .replace(/const (T|G|MG|GN|TG|BG|TR|U|E|P|B|cr|cornG|DISH) *= *group\(([^()\n]*)\)/g,(all,name,args)=>name==='B'&&!mine&&id!==13&&id!==14?all:'const '+name+'=tagPart("'+name+'",group('+args+'))')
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
 if(folder===ground&&id===15){
  src=src.replace('// 6 containers:', 'const tubes=P.children.length; // 6 containers:')
   .replace('// gun cradle below','P.children.slice(tubes).forEach(m=>m.userData.tube=true); const guns=P.children.length; // gun cradle below')
   .replace('// case ejector','P.children.slice(guns).forEach(m=>m.userData.cannon=true); // case ejector')
   // The clamps and flash plate belong to the containers, so they leave with them.
   .replace('[-1.12,-.22,.72,1.32].forEach','const clamps=P.children.length; [-1.12,-.22,.72,1.32].forEach')
   .replace('// ammunition feed from','P.children.slice(clamps).forEach(m=>m.userData.clamp=true); // ammunition feed from')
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
 if(folder===air&&[71,96,163].includes(id)||mine&&own.tape?.includes(id))src=src.replace('0.0575, 0.0575, 0.034','0.062, 0.062, 0.082')
  .replace('s*58*D, s*122*D, 1.035, team, 0.0075','s*16*D, s*164*D, 1.05, team, 0.019').replace('add(tube(e, 0.0085, 26, 6), team','add(tube(e, 0.019, 26, 6), team')
 if(id===19&&folder===ground)src=src.replace('const px = hx + 0.42;', '$& K.root.userData.start=K.root.children.length;')
  .replace('// antennas on bases','K.root.children.slice(K.root.userData.start).forEach(m=>m.userData.part="pintle"); // antennas on bases')
 if(folder===air&&id===91||mine&&own.tube===id)src=src.replace('// tube: breech piece','const startTube=root.children.length; // tube: breech piece')
  .replace('// bipod collar','root.children.slice(startTube).forEach(o=>o.userData.tube=true); // bipod collar')
 if(aim&&(mine?own.level:[93,101,118,163,187]).includes(id))src=src.replace(/const qR = qEuler\([^)]+\)/,'const qR = qEuler(0,0,0)')
 // The Gurkha carries a blade: no gun sling, spare barrel or hanging belt.
 if(aim==='blade')src=src.replace(/\{ const all = body\.concat[\s\S]*?(?=\n\n  root\.userData\.skeleton)/,'')
 if(aim)src=src.replace('0.136, 0.08, 0.112','0.058, 0.12, 0.092').replace('qEuler(6*D, 32*D, -30*D','qEuler(0, 0, 0')
 if(src.includes("worldLeader(")||src.includes("presidentModel("))vm.runInContext(read("presidents.js"),ctx,{filename:"presidents.js"})
 if(src.includes("worldLeader("))ctx.keepLeaderRig=true
 if(src.includes("worldLeader("))vm.runInContext(read("world-leaders.js"),ctx,{filename:"world-leaders.js"})
 vm.runInContext(src,ctx,{filename})
 const root=new THREE.Group(), K={THREE,root,team:ctx.KIT.mats.team,...ctx.KIT,...ctx.makeHelpers(root)}
 // Bevels smaller than a pixel cost far more than the silhouette does.
 K.box=(x,y,z)=>new THREE.BoxGeometry(x,y,z)
 K.cyl=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,Math.min(n,10))
 if(!real)K.camo=cols=>K.paint(cols[0])
 const spec=ctx.VEHICLES.pop()
 spec.build(K)
 if(real)ctx.bakeShading(root)
 const groups={}
 root.traverse(o=>{if(o.userData.part)groups[o.userData.part]??=o})
 root.updateMatrixWorld(true)
 return {root,groups,team:K.team,spec,real,grain:ctx.KIT.GRAIN,file:filename.replace(/^\d+-/,'').slice(0,-3)}
}

// Each tip is in the local coordinates of the named socket, before model scaling.
// Entries without a turntable use hull heading.
const vehicles={
 lightTank:[2,.26,'T','GN','muzzle'],tank:[1,.315,'T','GN','muzzle'],
 heavyTank:[4,.314,'T','GN','muzzle'],bradley:[5,.285,'T','GN','muzzle'],
 lav:[8,.24,'T','GN','muzzle'],apc:[6,.26,'T','GN','muzzle'],
 destroyer:[10,.30,'T','GN','muzzle'],arty:[11,.30,'T','GN','muzzle'],
 mlrs:[13,.286,'T','B','muzzle'],aa:[15,.23,'T','P','muzzle'],
 sam:[15,.23,'T','P','muzzle'],radar:[15,.23],humvee:[19,.283,'pintle',null,[.97,2.81,0]],
 recovery:[9,.28],truck:[13,.235],
 // The TOS-1A, a heavy flamethrower system on a T-72 hull. Its launcher box turns.
 flameTank:[14,.30,'T','B','muzzle'],
 // Units of single doctrines (engine/doctrine.mjs) and the sea mine.
 superTank:[2,.33,'T','GN','muzzle',special],superArty:[3,.315,'T','GN','muzzle',special],
 seaMine:[45,.42,null,null,null,rounds]
}
const planes={drone:[69,2.05],strikeDrone:[39,2.75],apache:[31,4.7],lift:[32,4.95],
 fighter:[21,3.55],jet:[22,3.45],cas:[26,3.8],bomber:[27,5.3],airlift:[37,5.4],awacs:[38,5.55],heavyBomber:[1,6.1,,,,special]}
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
// Pixels of a drawn texture, or null for plain paint and its fine grain.
const drawn=new WeakMap()
function pixels(model,m){
 const t=m.map,image=t?.image
 if(!image?.width||t===model.grain)return null
 if(!drawn.has(t))drawn.set(t,{w:image.width,h:image.height,data:image.getContext('2d').getImageData(0,0,image.width,image.height).data})
 return drawn.get(t)
}
const TEXEL=[0,0,0],bright=Float32Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4)
const code=x=>Math.max(0,Math.min(255,Math.round(255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055))))
function texel(map,t,u,v){
 u=u*t.repeat.x+t.offset.x;v=v*t.repeat.y+t.offset.y
 if(t.wrapS===THREE.RepeatWrapping)u-=Math.floor(u)
 if(t.wrapT===THREE.RepeatWrapping)v-=Math.floor(v)
 const x=Math.max(0,Math.min(map.w-1,Math.floor(u*map.w))),y=Math.max(0,Math.min(map.h-1,Math.floor((1-v)*map.h))),p=4*(y*map.w+x)
 for(let i=0;i<3;i++)TEXEL[i]=bright[map.data[p+i]]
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
  if(model.real){
   // Paint each face in its material, texture and baked shade. Faces under a
   // drawn texture are split until camouflage and stencils keep their shape.
   const base=mat===team||mat.color===team.color?null:mat.color,map=base&&pixels(model,mat),uv=g.attributes.uv
   const base_=parts[part]||origin,cc=mat.vertexColors?g.attributes.color:null,fine=model.fine??.05
   const at=i=>{pt.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld).sub(base_).multiplyScalar(scale);return [pt.x,pt.z,pt.y,uv?uv.getX(i):0,uv?uv.getY(i):0,cc?cc.getX(i):1,...model.tinted&&cc?[cc.getY(i),cc.getZ(i)]:[]]}
   const face=(A,B,C,depth)=>{
    if(map&&depth<6){
     const ab=Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2]),bc=Math.hypot(C[0]-B[0],C[1]-B[1],C[2]-B[2]),ca=Math.hypot(A[0]-C[0],A[1]-C[1],A[2]-C[2])
     const most=Math.max(ab,bc,ca)
     if(most>fine){
      const mid=(p,q)=>p.map((x,i)=>(x+q[i])/2)
      if(most===ab){const m=mid(A,B);face(A,m,C,depth+1);face(m,B,C,depth+1)}
      else if(most===bc){const m=mid(B,C);face(A,B,m,depth+1);face(A,m,C,depth+1)}
      else{const m=mid(C,A);face(A,B,m,depth+1);face(m,B,C,depth+1)}
      return
     }
    }
    const n=b.vertices.length/3
    for(const p of [A,B,C])b.vertices.push(p[0],p[1],p[2])
    b.indices.push(n,n+1,n+2)
    if(!base){b.paint.push(-1);return}
    const k=(A[5]+B[5]+C[5])/3;let rgb=[base.r*k,base.g*k,base.b*k];if(A.length>6)rgb=[rgb[0],base.g*(A[6]+B[6]+C[6])/3,base.b*(A[7]+B[7]+C[7])/3]
    if(map){texel(map,mat.map,(A[3]+B[3]+C[3])/3,(A[4]+B[4]+C[4])/3);rgb=rgb.map((x,i)=>x*TEXEL[i])}
    else if(mat.map)rgb=rgb.map(x=>x*.95)
    if(model.light)rgb=rgb.map((x,i)=>Math.min(1,x*(model.light[i]??model.light)))
    b.paint.push(code(rgb[0])<<16|code(rgb[1])<<8|code(rgb[2]))
   }
   for(let i=0;i<(idx?.length??v.count);i+=3){const [x,y,z]=idx?[idx[i],idx[i+1],idx[i+2]]:[i,i+1,i+2];face(at(x),at(y),at(z),0)}
   return
  }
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
// A top-down height map per realistic model. The shader reads it for sky
// occlusion and cast shadows, so turrets and masts shade the decks below them.
// Green holds the underside of what floats above open air (a T-tail, a radar
// dome) on aircraft. It is zero wherever the column is solid to the ground.
const TOP=256,tops=new PNG({width:TOP*8,height:TOP*8});let topNext=0
function realize(batches,parts={},kind=0,flying=false){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,h0=Infinity,h1=-Infinity
 const list=Object.entries(batches).map(([key,m])=>[m,parts[key]||[0,0,0]])
 for(const [m,[ox,oy,oz]] of list)for(const i of m.indices){
  const x=m.vertices[3*i]+ox,z=m.vertices[3*i+1]+oz,h=m.vertices[3*i+2]+oy
  x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);h0=Math.min(h0,h);h1=Math.max(h1,h)
 }
 const W=Math.max(x1-x0,z1-z0,(h1-h0)*.8)*1.08,cx=(x0+x1)/2,cz=(z0+z1)/2,floor=kind===2?0:h0,tile=topNext++
 if(tile>=64)throw Error('Height map atlas overflow')
 const map=new Float32Array(TOP*TOP),facing=new Int8Array(TOP*TOP),under=new Float32Array(TOP*TOP)
 // Turning blades sweep over everything, so they shade nothing.
 const still=flying?Object.entries(batches).flatMap(([key],i)=>/^(rotor2?|tail)$/.test(key)?[]:[list[i]]):list
 const each=visit=>{for(const [m,[ox,oy,oz]] of still){
  const v=m.vertices
  for(let i=0;i<m.indices.length;i+=3){
   const p=[0,1,2].map(j=>{const q=3*m.indices[i+j];return [((v[q]+ox-cx)/W+.5)*TOP,((v[q+1]+oz-cz)/W+.5)*TOP,(v[q+2]+oy-floor)/W]})
   const [[x,y,z],b,c]=p,dx=b[0]-x,dy=b[1]-y,ex=c[0]-x,ey=c[1]-y,det=dx*ey-dy*ex
   // Whips and wires are thinner than a texel. They would smear into slabs.
   if(Math.abs(det)<.02)continue
   for(let j=Math.max(0,Math.ceil(Math.min(y,b[1],c[1])-.5));j<=Math.min(TOP-1,Math.max(y,b[1],c[1])-.5);j++)for(let k=Math.max(0,Math.ceil(Math.min(x,b[0],c[0])-.5));k<=Math.min(TOP-1,Math.max(x,b[0],c[0])-.5);k++){
    const m1=((k+.5-x)*ey-(j+.5-y)*ex)/det,m2=((j+.5-y)*dx-(k+.5-x)*dy)/det
    if(m1<0||m2<0||m1+m2>1)continue
    const h=z+m1*(b[2]-z)+m2*(c[2]-z)
    visit(j*TOP+k,h,Math.sign(det))
   }
  }
 }}
 each((at,h,way)=>{if(h>map[at]){map[at]=h;facing[at]=way}})
 if(flying)each((at,h,way)=>{if(way===-facing[at]&&h<map[at]-.002&&h>under[at])under[at]=h})
 for(let j=0;j<TOP;j++)for(let k=0;k<TOP;k++){
  const p=4*(((tile>>3)*TOP+j)*tops.width+(tile&7)*TOP+k)
  tops.data[p]=Math.min(255,Math.round(map[j*TOP+k]*510));tops.data[p+1]=Math.min(255,Math.round(under[j*TOP+k]*510));tops.data[p+2]=0;tops.data[p+3]=255
 }
 return (m,key)=>{const [ox,oy,oz]=parts[key]||[0,0,0];return Object.assign(m,{real:{W,cx:cx-ox,cz:cz-oz,floor:floor-oy,tile,kind}})}
}
// Enlarge the two truck roles across all nations. Scale the mesh tolerances
// with them so a convoy keeps the same triangle budget.
const TRUCK_SCALE=2
function mobile(k,config,folder,types,catalog,encode,mounts){
 // A unit taken out of the game keeps its model files but is not baked.
 if(!types[k])return
 const [id,ratio,yaw,socket,tip,from]=config
 folder=from||folder
 const model=load(folder,id),{root,spec,groups}=model,d=types[k]
 const rotor=k==='apache'||k==='lift'
 // The anchor and most of its chain lie too deep to see.
 if(k==='seaMine'){
  const deep=[]
  root.traverse(o=>{if(o.isMesh&&new THREE.Box3().setFromObject(o).max.y<-1)deep.push(o)})
  for(const o of deep)o.parent.remove(o)
 }
 // How finely camouflage is cut into triangles, in tiles.
 if(own?.patch&&!d.air)model.fine=own.patch
 // Lifts dark army paint to the brightness of the shared vehicles. One number, or one each for red, green and blue.
 // `lit` names planes that wear the same paint and need the same lift.
 if(own?.light&&(!d.air||rotor||own.lit?.includes(k))&&!d.b)model.light=own.light
 // Its dark coat washes out in the field's light.
 if(k==='heavyBomber')model.light=[.6,.66,.74]
 if(yaw&&yaw!=='pintle')groups[yaw].rotation.y=0
 if(k==='atGun')groups.BG.rotation.z=.08
 if(k==='mlrs')(groups.B||groups.GN).rotation.z=.23
 // A radar that keeps turning on its own, whatever the hull does.
 const dome=own?.domes?.[k]

 const bbox=new THREE.Box3().setFromObject(root),size=bbox.getSize(new V())
 const growth=k==='truck'?TRUCK_SCALE:1
 const scale=d.b?d.size/(2*Math.max(...[bbox.min.x,bbox.max.x,bbox.min.z,bbox.max.z].map(Math.abs))):d.air?ratio/Math.max(size.x,size.z):ratio*growth
 if(k==='truck')model.fine=(model.fine??.05)*growth
 const origin=new V()
 const pivot=yaw==='pintle'?new V(-.33,2.81,0):yaw?world(groups[yaw]):origin
 const points={turret:pivot,barrel:pivot}
 if(dome)points.dome=world(groups[dome])
 if(rotor){
  points.rotor=world(groups.rotor)
  // A tandem helicopter has a second main rotor in place of the tail rotor.
  if(groups.rotor2)points.rotor2=world(groups.rotor2)
  else points.tail=world(groups.tail||groups.TR)
 }
 // Local spanwise axes through the boom fairings. All panel details
 // use the same hinge as the skin so they move as one rigid surface.
 // The propeller of a nation's own one-way drone.
 const prop=k==='fpv'&&groups.prop
 if(prop)points.prop=world(prop)
 const hinge=own?own.hinges[k]:k==='fighter'?[-6.4,1.98,1.78]:k==='jet'?[-5.85,1.92,1.1]:null
 if(hinge){
  points.stabR=world(root,hinge)
  points.stabL=world(root,[hinge[0],hinge[1],-hinge[2]])
 }
 const parts=Object.fromEntries(Object.entries(points).map(([key,v])=>[key,arr(v.clone().multiplyScalar(scale))]))
 const choose=(o,names,center,extent)=>{
  if(hinge){
   const z=Math.abs(center.z)
   const detail=!own&&k==='fighter'&&center.x<-5.45&&z>1.88&&z<4.5&&
    Math.abs(center.y-1.98)<.14&&extent.y<.28&&(!o.name||o.name==='leStrip')
   if(o.name==='stab'||names.includes('stab')||detail)return center.z<0?'stabL':'stabR'
  }
  if(dome&&names.includes(dome))return 'dome'
  if((own||k==='heavyBomber')&&names.includes('gear'))return 'gear'
  if(prop&&names.includes('prop'))return 'prop'
  if(!own&&k==='truck'&&(names.includes('T')||center.x<-.34&&center.y>1.45))return null
  if(!own&&(k==='aa'&&(o.userData.tube||o.userData.clamp)||k==='sam'&&o.userData.cannon))return null
  if(!own&&k==='radar'&&names.includes('P'))return null
  if(rotor){
   if(names.includes('rotor2'))return 'rotor2'
   if(names.includes('rotor'))return 'rotor'
   if(names.includes('tail')||names.includes('TR'))return 'tail'
  }else if(!own&&k!=='heavyBomber'&&d.air&&center.y+extent.y*.5<size.y*.23)return 'gear'
  if(!yaw||!names.includes(yaw))return 'body'
  if(['mlrs','aa','sam','flameTank'].includes(k))return 'turret'
  if(yaw==='pintle')return /MG|ammo|brake/.test(o.name)?'barrel':'turret'
  if(socket!==yaw)return names.includes(socket)?'barrel':'turret'
  return center.x-pivot.x>1.55&&Math.abs(center.z-pivot.z)<.23?'barrel':'turret'
 }
 const batches=collect(model,scale,origin,points,choose,d.air?.055:d.b?.021:.031*growth)
 const keys=Object.keys(batches)
 if(hinge){
  const counts=['stabL','stabR'].map(name=>batches[name]?.paint.length||0)
  if(counts[0]<60||counts[0]!==counts[1])throw Error(k+' mismatched stabilators '+counts)
 }
 for(const part of ['body',...(yaw?['turret']:[]),...(rotor?['rotor',groups.rotor2?'rotor2':'tail']:[]),...(prop?['prop']:[])]){
  if(!keys.includes(part))throw Error(k+' missing '+part)
 }
 let muzzle=null
 if(tip==='muzzle'){
  // The forward end of the authored gun, launch tube or rocket pack.
  root.updateMatrixWorld(true)
  let end=null
  const all=new THREE.Box3()
  groups[socket].traverse(o=>{
   if(!o.isMesh||!own&&(k==='aa'&&!o.userData.cannon||k==='sam'&&!o.userData.tube))return
   const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new V()).setX(b.max.x)
   all.union(b)
   if(!end||c.x>end.x)end=c
  })
  if(k==='mlrs'||k==='flameTank'){
   // Center of the raised tube mouths.
   const half=(all.max.x-all.min.x)/2
   all.getCenter(end).add(new V(half,half*Math.tan(k==='mlrs'?.23:0),0))
  }
  muzzle=end.sub(pivot)
 }else if(tip)muzzle=world(socket?groups[socket]:root,tip).sub(pivot)
 else if(d.damage&&!d.buoy){
  const socket=own?own.sockets[k]:{apache:[4.82,.57,0],cas:[8.14,1.4,-.06],bomber:[0,1.1,0],heavyBomber:[-.1,1.8,0],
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
 const portrait=next++,frame=model.real?photo(atlas,portrait,side,batches,parts,0,null,{meters:1/scale}):raster(atlas,portrait,side,batches,parts,0,null,1.16,Infinity,d.b)
 const real=model.real&&realize(batches,parts,0,!!d.air)
 for(const key of keys){
  const b=batches[key]
  if(b.paint.length>(model.real?6000:16000))batches[key]=simplify(b,model.real?d.air?.032:.02*growth:.014)
  if(real)real(batches[key],key)
 }
 const frames=[keys.map(p=>[encode(batches[p]),...parts[p]||[0,0,0]])]
 const tipPart=keys.includes('barrel')?'barrel':yaw?'turret':'body'
 const footprint=d.b?[d.size,d.size]:d.air?[ratio*.72,ratio*.64]:[scale*size.z*2.25,scale*size.z*1.15]
 // Socket centers at the authored F-22 and F-35 nozzle exits.
 const outlets=own?own.outlets:{fighter:[[-8.39,1.9,-.62],[-8.39,1.9,.62]],jet:[[-7.54,1.9,0]],heavyBomber:[[-4,3.75,-3.75],[-4,3.75,3.75]]}
 const exhaust=outlets[k]?.map(p=>arr(world(root,p).multiplyScalar(scale)))
 catalog[k]={kit:true,name:spec.name,source:model.file,portrait,...frame,footprint,exhaust,
  s:1,keys,frames,tip:muzzle?arr(muzzle.multiplyScalar(scale)):null,tipPart:keys.indexOf(tipPart),
  ...d.b?siteStates(k,portrait):{},
  ...own?.canards?.includes(k)?{canard:true}:{},
  turret:!!yaw,recoil:['tank','heavyTank','superTank','superArty','lightTank','arty','atGun'].includes(k)?.113:.046}
 if(!d.sea)catalog[k].cast=machine(sunKey(k),batches,parts)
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
// Special soldiers of one nation (engine/doctrine.mjs). Not part of `people`, so a
// custom civ never has to dress them. A fourth value draws the figure that much larger.
const elites={sas:[96,'rifle',.72],exo:[163,'rifle',.80,1.24]}
// People of a custom civ can be shorter or taller than the skeleton.
function sized(root,look){
 const all=new THREE.Group()
 all.scale.setScalar(look.height||1);all.add(root);all.updateMatrixWorld(true)
 return all
}
// In the order of the reference sheet. The existing Trump model keeps
// its source key, portrait slot and default selection for old profiles.
import {heroModels as presidents} from '../engine/heroes.mjs'
function bakePresidents(catalog){
 const models=new Map()
 for(const id of [...presidents].sort((a,b)=>a-b)){
  const out={}
  infantry(out,'president',id)
  out.president.heroModel=id
  models.set(id,out.president)
 }
 const skins=presidents.map(id=>models.get(id))
 catalog.president={...skins[1],skins}
}
// The Prophet and the Invoker, and one figure per type of dress for leaders who
// only have a portrait. Same 24-way sheet as the hero models, drawn with the
// realistic light. The aim and fire rows are a raised-arm cast.
// Leaders and gun crews have no peacetime rows.
const {salute:_s,saluteFrames:_sf,cheer:_c,cheerFrames:_cf,all:_a,...fieldClips}=clips
const figures={prophet:[10],invoker:[11],commander:[12,13,14,15,16,17]}
function characters(catalog){
 for(const [k,files] of Object.entries(figures)){
  const skins=files.map(id=>{
   const base=load(special,id),n=112,dirs=24,poses=clips.fall+clips.fallFrames,scale=.49,texture='infantry_'+base.spec.id,frames=[]
   for(let i=0;i<poses;i++){
    const root=base.root.clone(true)
    poseFigure(THREE,root,i,root.userData)
    root.updateMatrixWorld(true)
    const batches=collect({...base,root},scale,new V(),{},()=>'body',.009)
    batches.body=simplify(batches.body,.009)
    frames.push(batches)
   }
   const frame=frameOf(frames,.94,1.08,.77),portrait=next++,look={meters:1/scale,grime:.4,gain:1.2}
   if(id===files[0])retainStudy(k,frames[0].body)
   photo(atlas,portrait,side,frames[clips.idle],{},0,null,look)
   fs.writeFileSync('art/'+texture+'.png',lighter(drawSheet('photo',frames,{n,dirs,frame,look})))
   console.log('Baked',k,base.spec.id,dirs*poses)
   return {kit:true,marine:true,source:base.spec.id,name:base.spec.name,texture,tip:null,turret:false,tips:{},clips:fieldClips,footprint:[.68,.51],portrait,...frame,dirs,poses}
  })
  // `neutral` keeps an entry that isn't a unit of its own out of the 3D viewer's list.
  catalog[k]=skins.length>1?{...skins[0],neutral:true,skins}:skins[0]
 }
}
// One ground origin and span that holds every frame with a clear border.
function frameOf(frames,radius,top,bottom){
 for(const {body:{vertices:v}} of frames)for(let j=0;j<v.length;j+=3){
  const r=Math.sqrt(v[j]**2+v[j+1]**2)
  radius=Math.max(radius,r)
  top=Math.max(top,r*.5+.866026*v[j+2])
  bottom=Math.max(bottom,r*.5-.866026*v[j+2])
 }
 const span=Math.max(2*radius,top+bottom)*1.055
 return {span,anchor:.5+(top-bottom)/(2*span)}
}
// Neutral animals (tools/wildlife.mjs): 16-way sheets, one per coat, and the den
// as a single picture per shape. They belong to no seat and have no portrait.
function neutrals(catalog){
 const herd=wildlife(THREE)
 for(const [k,count] of Object.entries(herd.variants)){
  const den=k==='cave',n=den?256:88,dirs=den?1:16,poses=den?1:wildClips.poses,scale=den?1:wildScale[k]
  const look={meters:1.8,grime:den?.3:.25,gain:den?1.05:.98},skins=[]
  for(let v=0;v<count;v++){
   const frames=[]
   for(let i=0;i<poses;i++){
    const root=den?herd.den(v):herd[k](v)
    if(!den)poseWild(THREE,root,k,i)
    frames.push(collect({root,team:{},real:true,tinted:true},scale,new V(),{},()=>'body',.004))
   }
   const frame=frameOf(frames,.3,.3,.2),texture='infantry_'+k+'_'+v
   fs.writeFileSync('art/'+texture+'.png',lighter(drawSheet('photo',frames,{n,dirs,frame,look})))
   skins.push({kit:true,neutral:true,source:'tools/wildlife.mjs '+k+' '+v,name:k,texture,...frame,dirs,poses})
   console.log('Baked wild',k,v,dirs*poses)
  }
  catalog[k]={...skins[0],skins,...den?{}:{clips:{...wildClips,stride:wildStride[k].map(m=>m*scale)}}}
 }
}
function infantry(catalog,k,portraitId,geometryOnly=false){
 const hero=k==='president'
 const [id,joint,bore,folder=own?.folder||air]=hero?[portraitId,null,0]:elites[k]?.slice(0,3)||(own?.soldiers||soldiers)[k],mortar=k==='mortar'
 const texture=hero&&portraitId!==189?'infantry_president_'+portraitId:own?'infantry_'+k+'_'+own.key:k==='rifle'?'marine':k==='operator'?'operator':'infantry_'+k
 // The rifleman and the drone operator have larger sheets with 24 directions.
 const legacy=k==='rifle'||k==='operator'
 const grow=elites[k]?.[3]||1,n=hero?112:legacy?(k==='rifle'?128:88):grow>1?96:80,dirs=legacy||hero?24:16,
  // Gun and mortar crews stay at their work. Everyone else can salute and cheer.
  peace=!hero&&!mortar,poses=peace?clips.all:clips.fall+clips.fallFrames
 const scale=.49*grow,models=[load(folder,id),load(folder,id,joint==='rifle'||joint==='weapon')]
 // A custom civ draws its own person around the same pose and weapon.
 const look=own?.looks?.[k]
 if(look)for(const m of models)dress(THREE,m.root,look,m.team)
 const tips={},frames=[]
 let radius=.94,top=1.08,bottom=.77
 for(let i=0;i<poses;i++){
  const aim=i>=clips.aim&&i<clips.fall||i>=clips.salute
  const base=models[Number(aim)]
  const root=base.root.clone(true),hips=root.getObjectByName('hips')
  const running=i>=clips.run&&i<clips.aim
  if(hero&&(running||i>=clips.fall)){
   // Stow carried objects and counter-swing each arm against its leg.
   const prop=root.getObjectByName('accessory')
   if(prop?.parent)prop.parent.remove(prop)
   const swing=running?.64*Math.cos(2*Math.PI*(i-clips.run)/clips.strides):0
   for(const s of [-1,1]){
    const arm=joint=>root.getObjectByName((s>0?'r_':'l_')+joint)
    arm('upperarm').rotation.set(-s*(running?.21:.45),0,running?-.53+s*swing:-.24)
    arm('forearm').rotation.set(0,0,running?1.10:.39)
    arm('hand').rotation.set(0,0,0)
    arm('thumb').rotation.set(s*.79,0,.43)
    arm('thumb2').rotation.set(s*.61,0,-.63)
    for(const finger of ['index','middle','ring','pinky']){
     arm(finger).rotation.set(s*.72,0,0)
     arm(finger+'2').rotation.set(s*.84,0,0)
    }
   }
  }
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
  const batches=collect({...base,root:look?sized(root,look):root},scale,new V(),{},()=> 'body',legacy?.006:.009)
  if(i>=clips.salute)tips[i]=tips[clips.idle]
  else if(!hero){
   const tip=mortar&&!running?world(root,[.66,.075+1.15*Math.sin(55*Math.PI/180),-.5+1.15*Math.cos(55*Math.PI/180)]):
    world(root.getObjectByName(joint),[bore,k==='operator'?.015:0,0])
   tips[i]=arr(tip.multiplyScalar(scale))
  }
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
 if(geometryOnly)return frames.map(frame=>frame.body)
 if(!hero||portraitId===189)retainStudy(k,frames[0].body)
 const span=Math.max(2*radius,top+bottom)*1.055
 const frame=legacy?{span:1.92,anchor:.576}:{span,anchor:.5+(top-bottom)/(2*span)}
 // Paint graded for the realistic viewer is darker than the older flat colours.
 // own.photo draws them with the artifact's light, grain and dirt instead.
 const light=models[0].real?2.1:1.33,draw=(...a)=>own?.photo?photo(...a,{meters:1/scale,grime:.4,gain:1.2}):raster(...a,light)
 const portrait=next++,spec=models[0].spec
 draw(atlas,portrait,side,frames[clips.aim],{},0,null)
 catalog[k]={kit:true,marine:true,source:spec.id,name:spec.name,texture,tip:hero?null:tips[clips.aim],turret:false,tips,clips:grow>1?{...clips,strideLength:clips.strideLength*grow}:peace?clips:fieldClips,
  footprint:[.68*grow,.51*grow],portrait,...frame,dirs,poses}
 const pictures=own?.photo?drawSheet('photo',frames,{n,dirs,frame,look:{meters:1/scale,grime:.4,gain:1.2},border:k}):drawSheet('raster',frames,{n,dirs,frame,look:light,border:k})
 // The modelled heroes keep their sheets exactly as drawn.
 fs.writeFileSync('art/'+texture+'.png',hero?pictures:lighter(pictures))
 console.log('Baked',k,spec.id,dirs*poses)
}
// Hand-to-hand soldiers come from a table of their own (tools/melee_sprites.mjs).
// A `gun` row there is an ordinary armed soldier.
const bench=()=>({THREE,load,collect,simplify,raster,drawSheet,lighter,atlas,side,retainStudy,portrait:()=>next++,
 write:(name,png)=>fs.writeFileSync('art/'+name+'.png',png)})
function melee(catalog,only=Object.keys(MELEE)){
 for(const k of only)if(MELEE[k]?.gun){const [folder,id,joint,bore]=MELEE[k].gun;soldiers[k]??=[id,joint,bore,folder];infantry(catalog,k)}
 meleeSprites(bench(),catalog,only)
}
// One sheet at a time for looking at: tools/melee_preview.mjs.
export function bakeMelee(only){const catalog={};melee(catalog,only);return catalog}
// The comparison uses the exact posed meshes that the regular benchmark's
// infantry sprite sheets were baked from. This build-only path skips raster
// output and doesn't add entries to the normal model inventory.
export function benchmarkInfantry(){
 return Object.fromEntries(['rifle','rocket'].map(k=>[k,infantry({},k,null,true)]))
}
// Shared workers keep the builder's hard hat, vest and team colours. The
// other civilian rigs supply the tool and its two-handed grip. Custom civs
// can still dress each trade. Each 16-way sheet has stand, walk, walk
// with a load, one 8-frame work swing and fall. The clip numbers below run over
// all four swings; visuals.gd folds them onto the rows of one sheet.
export const workerClips={idle:0,run:1,strides:12,strideLength:.97,carry:13,work:25,workFrames:8,chop:33,mine:41,farm:49,fall:57,fallFrames:clips.fallFrames}
const trades=[[1,'work'],[5,'chop'],[7,'mine'],[3,'farm']]
// Swing shape per clip: arm sweep, torso lean, torso twist. Each clip
// raises the tool overhead, holds, then brings it down hard in front.
const SWINGS={work:[1.3,.3,0],chop:[1.3,.25,.3],mine:[1.7,.38,0],farm:[.9,.4,0]}
const STROKE=[.6,.25,.06,0,.08,.5,1,.9]
// These civilians share joint names and arm lengths. Copy the shoulder
// spacing and pose down to the fingers, never the donor's clothing meshes.
function equipBuilder(builder,trade){
 const root=builder.root.clone(true)
 const joint=name=>root.getObjectByName(name)
 joint('r_hand').remove(joint('tool'))
 joint('l_clavicle').remove(joint('load'))
 for(const name of ['spine','chest'])joint(name).quaternion.copy(trade.root.getObjectByName(name).quaternion)
 for(const side of ['l_','r_']){
  trade.root.getObjectByName(side+'clavicle').traverse(part=>{
   if(!part.name.startsWith(side)||!part.isGroup)return
   const target=joint(part.name)
   target.position.copy(part.position)
   target.quaternion.copy(part.quaternion)
  })
 }
 joint('r_hand').add(trade.root.getObjectByName('tool').clone(true))
 root.updateMatrixWorld(true)
 return {...builder,root,spec:trade.spec}
}
export function workerSprite(catalog){
 const k='worker',n=80,dirs=16,carry=13,work=25,fall=33,poses=fall+clips.fallFrames,scale=.49,people=[]
 const sack=new THREE.MeshStandardMaterial({color:new THREE.Color(0x6d5a3e).convertSRGBToLinear()}),tie=new THREE.MeshStandardMaterial({color:new THREE.Color(0x4a3826).convertSRGBToLinear()})
 let radius=.94,top=1.08,bottom=.77
 const jobs=own?.trades||trades,folder=own?.folder||civil
 const builder=own?.civ?null:load(folder,jobs.find(([,job])=>job==='work')[0])
 for(const [id,job] of jobs){
  const source=job==='work'&&builder?builder:load(folder,id)
  const base=builder&&job!=='work'?equipBuilder(builder,source):source
  const frames=[]
  if(!base.root.getObjectByName('tool'))throw Error('Worker tool missing: '+base.file)
  const look=own?.jobs?.[job]
  if(look)dress(THREE,base.root,look,base.team)
  for(let i=0;i<poses;i++){
   const carrying=i>=carry&&i<work
   // Carry timber on the builder's braced shoulder. Other resources use a sack.
   const root=(builder&&carrying?builder:base).root.clone(true),node=name=>root.getObjectByName(name)
   if(i>=1&&i<work)poseInfantry(THREE,root,clips.run+(i-1)%12)
   else if(i>=fall)poseInfantry(THREE,root,clips.fall+i-fall)
   const planks=node('load')
   if(planks)planks.visible=carrying&&(!builder||job==='chop')
   if(carrying)node('tool').visible=false
   if(carrying&&!planks?.visible){
    // a full sack over the left shoulder, tied at the neck
    const load=new THREE.Group(),bag=new THREE.Mesh(new THREE.SphereGeometry(1,10,8).scale(.2,.13,.15),sack)
    load.add(bag);const knot=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.08,8),tie);knot.position.set(.2,.02,0);knot.rotation.z=Math.PI/2;load.add(knot)
    load.position.set(-.04,.36,-.17);load.rotation.set(.2,0,.25);node('chest').add(load)
   }
   if(i>=work&&i<fall){
    // Swing both arms about the body's left-right axis, expressed in the
    // shoulder's frame: over the top, down in front.
    const [sweep,lean,twist]=SWINGS[job],f=STROKE[i-work]
    root.updateMatrixWorld(true)
    for(const name of job==='work'?['r_upperarm']:['r_upperarm','l_upperarm']){
     const arm=node(name),parent=new THREE.Quaternion()
     arm.parent.getWorldQuaternion(parent)
     arm.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,0,1).applyQuaternion(parent.invert()),.2-(sweep+.2)*f))
    }
    node('spine').rotation.z-=lean*f
    node('spine').rotation.y+=twist*(f-.5)
    node('chest').rotation.z-=.12*f
    node('head').rotation.z+=.1+.1*f
   }
   root.updateMatrixWorld(true)
   const batches=collect({...base,root:look?sized(root,look):root},scale,new V(),{},()=>'body',.009)
   batches.body=simplify(batches.body,.009)
   frames.push(batches)
   const v=batches.body.vertices
   for(const q of batches.body.indices){
    const j=q*3,r=Math.sqrt(v[j]**2+v[j+1]**2)
    radius=Math.max(radius,r)
    top=Math.max(top,r*.5+.866026*v[j+2])
    bottom=Math.max(bottom,r*.5-.866026*v[j+2])
   }
  }
  people.push({base,frames})
 }
 const span=Math.max(2*radius,top+bottom)*1.055,frame={span,anchor:.5+(top-bottom)/(2*span)}
 retainStudy("worker",people[0].frames[0].body)
 const portrait=next++,looks=[]
 for(const [index,{base,frames}] of people.entries()){
  const texture='infantry_worker'+(index||'')+(own?'_'+own.key:'')
  if(!index)photo(atlas,portrait,side,frames[0],{},0,null,{meters:1/scale,gain:1.2})
  fs.writeFileSync('art/'+texture+'.png',lighter(drawSheet('photo',frames,{n,dirs,frame,look:{meters:1/scale,grime:.4,gain:1.2}})))
  looks.push({texture,source:base.spec.id})
  console.log('Baked',k,base.spec.id,dirs*poses)
 }
 catalog[k]={kit:true,marine:true,source:looks[0].source,name:'Worker',texture:looks[0].texture,looks,tip:null,turret:false,tips:[],clips:workerClips,
  footprint:[.68,.51],portrait,...frame,dirs,poses}
}
// Placeholder scout dog (a proper model and effects come later): a low-poly
// shepherd-type dog in a team-colour harness, built here from boxes and
// cylinders on a few pivots. Clips: stand, an 8-frame gallop, a 4-frame
// sniff with the head down, and a roll onto its side to die. Same 16-way
// sheet as the infantry.
export const dogClips={idle:0,run:1,strides:8,strideLength:1.7,sniff:9,sniffFrames:4,fall:13,fallFrames:6}
// The attack dog wears a plate vest and opens its jaws: a crouch, a leap, the bite,
// a shake of the head and the landing come after the scout dog's own rows.
export const warDogClips={...dogClips,bite:19,biteFrames:5}
function armDog(root,team){
 const mat=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),flatShading:true})
 const vest=mat(0x3d4436),plate=mat(0x5c6650),metal=mat(0x9aa0a4),red=mat(0x8c2a24),white=mat(0xf2efe2)
 const box=(on,m,x,y,z,w,h,d,rz=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.z=rz;on.add(o)}
 const body=root.getObjectByName('body'),neck=root.getObjectByName('neck'),head=root.getObjectByName('head')
 box(body,vest,.04,.015,0,.46,.25,.27)
 for(const z of [-1,1]){
  box(body,plate,.13,.03,z*.142,.17,.17,.02)
  box(body,plate,-.07,.03,z*.142,.17,.17,.02)
  box(body,team,.03,.075,z*.156,.34,.05,.012)
 }
 box(body,plate,.29,-.02,0,.035,.22,.22,-.15)
 box(body,team,.04,.148,0,.30,.02,.12)
 box(body,metal,.02,.185,0,.14,.018,.03)
 box(neck,vest,.03,.03,0,.10,.19,.18,.6)
 box(neck,team,.075,.09,0,.035,.18,.17,.6)
 const jaw=new THREE.Group();jaw.name='jaw';jaw.position.set(.07,-.055,0);head.add(jaw)
 box(jaw,red,.065,.002,0,.12,.014,.06)
 box(jaw,mat(0xc0a77c),.065,-.016,0,.13,.026,.066)
 for(const z of [-.024,.024]){box(jaw,white,.115,.016,z,.016,.028,.012);box(head,white,.18,-.07,z,.016,.028,.012)}
}
function poseBite(root,f){
 const n=name=>root.getObjectByName(name),[x,y,pitch,front,frontKnee,back,backKnee,neck,head,twist,jaw]=[
  [-.10,.34,-.10,.55,-.85,.50,-.95,.25,-.30,0,-.25],
  [.10,.60,.42,1.25,-.55,-.85,-.10,-.10,-.05,0,-.75],
  [.26,.56,.16,1.15,-.25,-1.0,-.05,-.35,.15,0,-.70],
  [.24,.47,.02,.70,-.25,-.55,-.20,-.50,.05,.55,-.10],
  [.10,.42,-.06,.25,-.20,-.05,-.20,-.20,.05,-.35,-.15]][f]
 n('body').position.set(x,y,0);n('body').rotation.z=pitch
 for(const k of ['fl','fr']){n(k).rotation.z=front-(k==='fr'?.2:0);n(k+'2').rotation.z=frontKnee}
 for(const k of ['bl','br']){n(k).rotation.z=back+(k==='br'?.15:0);n(k+'2').rotation.z=backKnee}
 n('neck').rotation.z=neck;n('head').rotation.z=head;n('head').rotation.x=twist;n('jaw').rotation.z=jaw
 n('tail').rotation.z=-.5
}
function dogModel(){
 const root=new THREE.Group(),mat=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),flatShading:true})
 const team=mat(0x306ae0),coat=mat(0xb58a52),saddle=mat(0x5a3e24),pale=mat(0xd8c39a),dark=mat(0x2a201a),nose=mat(0x111111)
 const piv=(parent,name,x,y,z)=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
 const box=(parent,m,x,y,z,w,h,d,rz=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.z=rz;parent.add(o);return o}
 const leg=(parent,m,len,r)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.8,len,6),m);o.position.y=-len/2;parent.add(o);return o}
 const body=piv(root,'body',0,.43,0)
 box(body,coat,0,0,0,.62,.22,.2)
 box(body,saddle,-.04,.09,0,.5,.07,.21)
 box(body,coat,.2,-.02,0,.2,.26,.22)                      // deep chest
 box(body,pale,.22,-.11,0,.16,.08,.16)
 box(body,team,.08,.06,0,.24,.12,.235)                    // harness
 box(body,team,.24,.03,0,.04,.2,.235)
 const neck=piv(body,'neck',.3,.06,0)
 box(neck,coat,.06,.06,0,.14,.16,.14,.6)
 const head=piv(neck,'head',.12,.14,0)
 box(head,coat,.03,0,0,.16,.13,.13)
 box(head,saddle,.02,.06,0,.12,.03,.12)
 box(head,pale,.14,-.03,0,.12,.07,.08)                    // muzzle
 box(head,nose,.205,-.015,0,.025,.035,.04)
 for(const z of [-.04,.04]){
  const ear=new THREE.Mesh(new THREE.ConeGeometry(.032,.09,4),saddle);ear.position.set(-.01,.1,z);head.add(ear)
  box(head,dark,.07,.02,z*.9,.015,.015,.015)               // eyes
 }
 const tail=piv(body,'tail',-.31,.06,0)
 const t=new THREE.Mesh(new THREE.CylinderGeometry(.025,.04,.3,6),saddle);t.position.set(-.1,.08,0);t.rotation.z=1.0;tail.add(t)
 for(const [name,x,z] of [['fl',.22,.07],['fr',.22,-.07],['bl',-.23,.07],['br',-.23,-.07]]){
  const hip=piv(body,name,x,-.06,z)
  leg(hip,coat,.2,.038)
  const knee=piv(hip,name+'2',0,-.19,0)
  leg(knee,name[0]==='b'?saddle:coat,.17,.03)
  box(knee,dark,.025,-.17,0,.06,.025,.045)
 }
 return {root,team}
}
function poseDog(root,c,i){
 const n=name=>root.getObjectByName(name)
 if(i>=c.run&&i<c.run+c.strides){
  // rotary gallop: fronts and backs half a cycle apart, back flexing
  const a=(i-c.run)/c.strides*Math.PI*2
  for(const [k,phase] of [['fl',0],['fr',.5],['bl',Math.PI],['br',Math.PI+.5]]){
   const s=Math.sin(a+phase)
   n(k).rotation.z=.65*s
   n(k+'2').rotation.z=(k[0]==='f'?-1:1)*(.35+.35*Math.cos(a+phase))
  }
  n('body').position.y=.43+.04*Math.sin(a*2)
  n('body').rotation.z=.08*Math.sin(a)
  n('neck').rotation.z=-.15+.08*Math.sin(a)
  n('tail').rotation.z=-.3+.15*Math.sin(a*2)
 }else if(i>=c.sniff&&i<c.sniff+c.sniffFrames){
  const a=(i-c.sniff)/c.sniffFrames*Math.PI*2
  n('neck').rotation.z=-1.05+.08*Math.sin(a)
  n('head').rotation.z=.35
  n('fl').rotation.z=.12;n('fr').rotation.z=.12
  n('tail').rotation.z=.15*Math.sin(a*2)
 }else if(i>=c.fall){
  const t=Math.min(1,(i-c.fall+1)/c.fallFrames)
  n('body').rotation.x=t*Math.PI/2*.95
  n('body').position.y=.43-.27*t
  for(const k of ['fl','fr','bl','br'])n(k).rotation.z=(k[0]==='f'?.5:-.5)*t
  n('neck').rotation.z=-.4*t
 }
}
function dogSprite(types,catalog,k='dog'){
 const war=k==='warDog',c=war?warDogClips:dogClips,n=80,dirs=16,poses=c.fall+c.fallFrames+(war?c.biteFrames:0),texture='infantry_'+k+(own?'_'+own.key:''),scale=.62,authored=!war&&own&&load(own.folder,own.dog)
 if(!types[k])throw Error('Dog missing from roster')
 const frames=[]
 let radius=.5,top=.6,bottom=.4
 for(let i=0;i<poses;i++){
  const model=authored?{...authored,root:authored.root.clone(true)}:dogModel()
  if(war)armDog(model.root,model.team)
  if(war&&i>=c.bite)poseBite(model.root,i-c.bite)
  else poseDog(model.root,c,i)
  const batches=collect(model,scale,new V(),{},()=>'body',.006)
  if(authored)batches.body=simplify(batches.body,.009)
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
 retainStudy(k,frames[c.idle].body)
 raster(atlas,portrait,side,frames[c.idle],{},-.6,null,1.1)
 catalog[k]={kit:true,marine:true,source:authored?authored.spec.id:war?'kit-war-dog':'kit-dog',name:war?'Attack dog':'Scout dog',texture,tip:null,turret:false,tips:[],clips:c,
  footprint:[.6,.25],portrait,...frame,dirs,poses}
 fs.writeFileSync('art/'+texture+'.png',lighter(drawSheet('raster',frames,{n,dirs,frame,look:1.33})))
 console.log('Baked',k,'placeholder',dirs*poses)
}
// After every older model, so their portrait slots stay where they were.
export function bakeElites(catalog,types,only=[...Object.keys(elites),...Object.keys(meleeFigures),'warDog']){
 for(const k of only)if(elites[k])infantry(catalog,k);else if(k==='warDog')dogSprite(types,catalog,k);else nationalMelee(catalog,k)
}
// A soldier with a blade (tools/national_melee.mjs). Same 16-way sheet as the rest.
function nationalMelee(catalog,k){
 const f=meleeFigures[k],base=load(air,f.id,'blade'),n=88,dirs=16,poses=meleePoses,c=meleeClips,scale=.49,texture='infantry_'+k,frames=[],light=1.33
 f.wear(THREE,base.root,base.team)
 for(let i=0;i<poses;i++){
  const root=base.root.clone(true)
  poseMelee(THREE,root,i,k)
  root.updateMatrixWorld(true)
  const batches=collect({...base,root},scale,new V(),{},()=>'body',.009)
  batches.body=simplify(batches.body,.009)
  frames.push(batches)
 }
 const frame=frameOf(frames,.94,1.08,.77),portrait=next++
 retainStudy(k,frames[c.idle].body)
 raster(atlas,portrait,side,frames[c.idle],{},0,null,light)
 fs.writeFileSync('art/'+texture+'.png',lighter(drawSheet('raster',frames,{n,dirs,frame,look:light,border:k})))
 catalog[k]={kit:true,marine:true,source:'melee-'+k,name:f.name,texture,tip:null,turret:false,tips:{},clips:c,footprint:[.68,.51],portrait,...frame,dirs,poses}
 console.log('Baked',k,f.name,dirs*poses)
}
// A truck drops the entire trailer, including the frame and rear axles.
// Some national models put the container beside the trailer in the tree.
// Ships keep the hull and drop only their deck cargo.
function freight(types,catalog,encode){
 for(const [k,id,length] of own?.freight||[['trade',30,3.2],['cargo',48,7.5]]){
  const model=load(own?.folder||civil,id),{root,spec}=model,ship=k==='cargo'
  const box=new THREE.Box3().setFromObject(root),size=box.getSize(new V())
  const growth=ship?1:TRUCK_SCALE
  // Nation manifests already specify final lengths. The renderer scales cargo by 1.5.
  const scale=ship?length/(1.5*size.x):Math.min(length/size.x,.82/size.z)
  const origin=new V((box.min.x+box.max.x)/2,box.min.y+(ship?spec.draft:0),(box.min.z+box.max.z)/2)
  model.fine=.06*growth
  const batches=collect(model,scale,origin,{},o=>{
   for(let p=o;p;p=p.parent)if(p.name==='cargo'||!ship&&p.name==='trailer')return 'freight'
   return 'body'
  },.012*growth)
  const keys=['body','freight']
  if(Object.keys(batches).sort().join()!==keys.join())throw Error('Freight parts missing: '+k)
  const portrait=next++,frame=photo(atlas,portrait,side,batches,{},0,null,{meters:1/scale})
  for(const key of keys)batches[key]=simplify(batches[key],ship?.014:.01*growth)
  if(!ship){
   // Tilted parts inflate their boxes, so seat the truck on its lowest vertex.
   let low=Infinity
   for(const key of keys)for(const i of batches[key].indices)low=Math.min(low,batches[key].vertices[3*i+2])
   for(const key of keys)for(let i=2;i<batches[key].vertices.length;i+=3)batches[key].vertices[i]-=low
  }
  const real=realize(batches,{},ship?2:0);for(const key of keys)real(batches[key],key)
  catalog[k]={kit:true,name:types[k].name,source:model.file,portrait,...frame,footprint:[size.x,size.z].map(x=>+(x*scale).toFixed(4)),s:1,keys,
   frames:[keys.map(key=>[encode(batches[key]),0,0,0])],tip:null,tipPart:0,turret:false}
  if(!ship)catalog[k].cast=machine(sunKey(k),batches)
  console.log(k,model.file,keys.map(key=>batches[key].paint.length).join('/'))
 }
}
// The world navies, sat at their real draft so the waterline is y = 0.
// [folder, file number, length in tiles]. Triangles wholly under water are dropped.
// Hulls are drawn slightly wider than life so a frigate still reads as a ship from above.
const navy={fishing:[civil,47,2.8],boat:[navies,39,3.0],corvette:[navies,30,3.6],landing:[ground,27,3.0],frigate:[navies,11,4.6],
 ship:[navies,2,5.2],tender:[navies,40,5.0],cruiser:[navies,14,5.8],battleship:[navies,3,6.6],carrier:[navies,1,7.4]},BEAM=1.12
function warships(types,catalog,encode){
 for(const [k,[folder,id,length]] of Object.entries(own?.navy||navy)){
  const model=load(folder,id),{root,spec}=model,d=types[k]
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V())
  const scale=length/size.x,waterline=bounds.min.y+(spec.draft||0)
  const origin=new V((bounds.min.x+bounds.max.x)/2,waterline,(bounds.min.z+bounds.max.z)/2)
  model.fine=.09
  const b=collect(model,scale,origin,{},()=>"body",.012).body,keep={vertices:[],indices:[],paint:[]},seen=new Map()
  for(let i=0;i<b.indices.length;i+=3){
   const t=[b.indices[i],b.indices[i+1],b.indices[i+2]]
   if(Math.max(...t.map(j=>b.vertices[j*3+2]))<-.012)continue
   for(const j of t){
    if(!seen.has(j)){seen.set(j,keep.vertices.length/3);keep.vertices.push(b.vertices[j*3],b.vertices[j*3+1]*BEAM,b.vertices[j*3+2])}
    keep.indices.push(seen.get(j))
   }
   keep.paint.push(b.paint[i/3])
  }
  const top=(bounds.max.y-waterline)*scale,portrait=next++,frame=photo(atlas,portrait,side,{body:keep},{},0,null,{meters:1/scale})
  const batches={body:simplify(keep,.011)}
  realize(batches,{},2)(batches.body,'body')
  catalog[k]={kit:true,name:spec.name,source:k==='tender'&&!own?'navies/'+model.file:model.file,portrait,...frame,footprint:[+length.toFixed(4),+(size.z*scale*BEAM).toFixed(4)],s:1,keys:['body'],
   frames:[[[encode(batches.body),0,0,0]]],tip:d.damage?[+(length*.3).toFixed(4),+(top*.35).toFixed(4),0]:null,tipPart:0,turret:false}
  console.log(k,spec.id,batches.body.paint.length)
 }
}

// The attack boat is the Virginia class and the missile boat the Ohio class.
// Ohio's authored covers are lifted off the hull and drawn as one hinged mesh.
function submarines(catalog,encode){
 for(const [k,id,length,raise,tubes=24,inboard=1.33] of own?.submarines||[['sub',38,4.94,1.2],['missileSub',4,6.12,1.4]]){
  const model=load(own?.folder||navies,id),{root,spec,file}=model,lids=[]
  root.traverse(o=>{if(k==='missileSub'&&/^hatch_\d+$/.test(o.name))lids.push(o)})
  // Forward tubes first, starboard then port.
  const at=o=>world(o)
  lids.sort((a,b)=>Math.round(at(b).x)-Math.round(at(a).x)||at(b).z-at(a).z)
  if(k==='missileSub'&&(lids.length!==tubes||lids.some((o,i)=>(at(o).z>0)===(i%2===1))))throw Error('Launch deck changed: '+file)
  const mouths=lids.map(o=>{
   const cover=new THREE.Box3().setFromObject(o),c=cover.getCenter(new V()),s=Math.sign(at(o).z)
   const r=Math.min(cover.max.x-cover.min.x,cover.max.z-cover.min.z)*.42
   // The empty tube under the cover.
   const hole=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.12,20),new THREE.MeshStandardMaterial({color:0x040506}))
   hole.position.set(at(o).x,at(o).y-.01,s*(Math.abs(at(o).z)-inboard));hole.name='silo-mouth';root.add(hole)
   return hole
  })
  root.updateMatrixWorld(true)
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new V()),origin=bounds.getCenter(new V())
  // Expose more of the casing than in the viewer so the boat reads at field
  // zoom. The dive animation takes it down past the design waterline.
  origin.y=bounds.min.y+spec.draft-raise
  const scale=length/size.x,local=v=>arr(v.clone().sub(origin).multiplyScalar(scale))
  const under=(o,list)=>{for(let p=o;p;p=p.parent)if(list.includes(p))return p;return null}
  // The surface hides everything under the waterline, red paint included.
  const afloat=b=>{const keep={vertices:b.vertices,indices:[],paint:[]}
   for(let i=0;i<b.indices.length;i+=3){const t=b.indices.slice(i,i+3);if(Math.max(...t.map(j=>b.vertices[j*3+2]))>-.008){keep.indices.push(...t);keep.paint.push(b.paint[i/3])}}
   return keep}
  const all=collect(model,scale,origin,{},o=>o.name==='silo-mouth'?null:'body')
  all.body=afloat(all.body)
  const portrait=next++,frame=photo(atlas,portrait,side,all,{},0,null,{meters:1/scale,gain:1.15})
  const parts=lids.length?{lid:arr(world(lids[0]).multiplyScalar(scale))}:{}
  const batches=collect(model,scale,origin,lids.length?{lid:world(lids[0])}:{},o=>{const lid=under(o,lids);return lid?lid===lids[0]?'lid':null:'body'})
  const body=simplify(afloat(batches.body),.008),hinge=lids.length?local(world(lids[0])):null
  const real=realize({body},{},2);real(body,'body')
  const entry=catalog[k]={kit:true,name:k==='missileSub'?'Missile submarine':'Attack submarine',source:file,
   portrait,...frame,footprint:[length,size.z*scale],s:1,keys:['body'],frames:[[[encode(body),0,0,0]]],
   tip:local(new V(bounds.max.x,bounds.min.y+spec.draft,0)),tipPart:0,turret:false,dive:.11}
  if(lids.length){
   // The port bank is the same rigid cover rotated 180 degrees around Y.
   const {real:hull}=body
   entry.lidMesh=encode(Object.assign(batches.lid,{real:{...hull,cx:hull.cx-hinge[0],cz:hull.cz-hinge[2],floor:hull.floor-hinge[1]}}))
   entry.tubes=lids.map((lid,i)=>({hinge:local(world(lid)),mouth:local(world(mouths[i]))}))
  }
  console.log(k,file,body.paint.length)
 }
}

// Rounds in flight, nose at the origin and facing +X, as projectiles.gd aims
// them. [file number, length in tiles]
const flying={dart:[5,.36],shell:[7,.55],naval:[9,.55],slug:[4,.2],bullet:[3,.13],mortar:[10,.26],rocket:[19,.82],missile:[23,.7],aam:[25,.7],sam:[27,.7],
 rpg:[16,.34],bomb:[34,.6],torpedo:[41,.7],slbm:[31,1.4]}
export function projectiles(encode){
 const out={}
 for(const [key,[id,length]] of Object.entries(flying)){
  const model=load(rounds,id),{root}=model,plumes=[]
  root.traverse(o=>{if(o.name==='plume')plumes.push(o)})
  for(const o of plumes)o.parent.remove(o)
  root.updateMatrixWorld(true)
  const box=new THREE.Box3().setFromObject(root),size=box.getSize(new V()),scale=length/size.x
  model.fine=length*.05
  const batches=collect(model,scale,new V(box.max.x,0,0),{},()=>'body')
  batches.body=simplify(batches.body,length*.006)
  realize(batches,{},1)(batches.body,'body')
  out[key]={mesh:encode(batches.body),length,file:'vehicle-models/'+rounds+'/'+fs.readdirSync('vehicle-models/'+rounds).find(f=>parseInt(f)===id)}
  console.log('round',key,model.file,batches.body.paint.length)
 }
 return out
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
let sprites=JSON.parse(fs.readFileSync('data/building-sprites.json','utf8'))
const spriteSheets={}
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
 // A building that can face four ways has a site and wrecks for each of them.
 const turns=e.variants.length>1?e.variants.map((_,row)=>{const {work,ruin,ruin2}=spriteTile(e,row);return {work,ruin,ruin2,face:spriteFrame(e,e.variants[row],'build')}}):undefined
 return {slot,portrait,portraitSpan:v.span,portraitAnchor:v.anchor,work,ruin,ruin2,...(turns?{turns}:{})}
}
// Taken out of the game on Dec 27; their art stays in the repository.
const REMOVED=new Set(['dock','power','lookout','outpost','wall','research','droneBase'])
// Reuse the standing building's geometry, origin and quarter turn from
// building-standard/bake/bake.cjs. No viewer terrain or runtime geometry.
function buildingCast(name,e,variant,tile,footprint,center,fit){
 const id=own?.prefix&&variant.id.startsWith(own.prefix)?variant.id.slice(own.prefix.length):variant.id
 let m
 try{m=loadStandard(id)}catch(error){
  // A registered sprite can outlive its viewer source. Keep that style
  // playable and trace its opaque roofline until the mesh returns.
  console.warn('Sprite shadow fallback',variant.id,error.message)
  return roof(name,spriteSheets[e.texture],tile,footprint)
 }
 if(!center.origin){
  const bounds=new THREE.Box3()
  m.root.traverseVisible(o=>{if(o.isMesh)bounds.union(new THREE.Box3().setFromObject(o))})
  center.origin=bounds.getCenter(new V()).setY(bounds.min.y)
 }
 const batches=collect(m,e.scale*fit,center.origin,{},()=>'body',.006)
 const v=batches.body.vertices
 const angle=(variant.turn||0)*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle)
 for(let i=0;i<v.length;i+=3){
  const x=v[i],z=v[i+1]
  v[i]=c*x-s*z;v[i+1]=s*x+c*z
 }
 if(!own&&!center.study)center.study=batches.body
 return machine(name,batches,{},1)
}
// The standard guard and keep merge the tubes, sight, breech and turret
// into one mesh. Separate whole faces in the artist's local coordinates
// before fitting the sweep. The guard ring also extends past the breech.
function splitTubes(k,batches,scale,tall){
 const {vertices,indices,paint}=batches.turret
 const batch=()=>({vertices,indices:[],paint:[]})
 const gun=batch(),housing=batch()
 const onTube=i=>{
  const x=vertices[i*3]/scale,z=vertices[i*3+1]/scale,h=vertices[i*3+2]/scale
  return k==='guard'?x>1.54&&Math.abs(z)<.23&&Math.abs(h-1.1)<.3:
   x>1.69&&Math.abs(z)<.56&&Math.abs(h/tall-1.2)<.21
 }
 for(let i=0;i<indices.length;i+=3){
  const face=indices.slice(i,i+3)
  const part=face.every(onTube)?gun:housing
  part.indices.push(...face)
  part.paint.push(paint[i/3])
 }
 if(!gun.indices.length||!housing.indices.length)throw Error(k+' lost its gun or turret')
 batches.turret=housing
 batches.barrel=gun
}

// Use the source weapon itself as a separate mesh. Reuse each nation's
// materials, footprint, construction frames and ruins. X is barrel forward.
function gunSite(k,e,tile,encode){
 const id=e.variants[0].id
 const m=loadStandard(own?.prefix&&id.startsWith(own.prefix)?id.slice(own.prefix.length):id)
 const gun=m.root.getObjectByName(k==='coastal'?'gun':'turret')
 if(!gun)return
 const bounds=new THREE.Box3()
 m.root.traverseVisible(o=>{if(o.isMesh)bounds.union(new THREE.Box3().setFromObject(o))})
 const center=bounds.getCenter(new V()).setY(bounds.min.y)
 // The nations' forts are still drawn taller than they were modelled. The shared
 // fortress is modelled at its true height, so its building stages match it.
 const tall=k==='fort'&&own?1.62:1
 m.root.scale.y*=tall
 gun.rotation.y=0
 gun.userData.part='turret'
 m.root.updateMatrixWorld(true)
 const pivot=gun.getWorldPosition(new V())
 const offset=arr(pivot.clone().sub(center).multiplyScalar(e.scale))
 // National kits can have entirely different assemblies. Only the shared
 // battery has the separate inclined barrel group on the gun house.
 const tube=!own&&k==='coastal'&&gun.children.find(c=>c.children.length&&c.rotation.z>0)
 if(tube)tube.userData.part='barrel'
 const batches=collect(m,e.scale,center,{turret:pivot,barrel:pivot},(_,names)=>
  tube&&names.includes('barrel')?'barrel':names.includes('turret')?'turret':'body',.009)
 const scale=e.scale*gun.scale.x
 if(!own&&k!=='coastal')splitTubes(k,batches,scale,tall)
 const v=(batches.barrel||batches.turret).vertices
 // Keep the complete traverse (including the breech) over the lot.
 // Merged source meshes share one vertex array after the face split.
 const sweep=new Set([batches.turret.vertices,v])
 let radial=0
 for(const points of sweep)for(let i=0;i<points.length;i+=3)radial=Math.max(radial,Math.hypot(points[i],points[i+1]))
 const fit=Math.min(1,(Math.max(...tile.footprint)/2-Math.max(Math.abs(offset[0]),Math.abs(offset[2]))-.005)/radial)
 for(const points of sweep)for(let i=0;i<points.length;i+=3){points[i]*=fit;points[i+1]*=fit}
 let x=-Infinity,y=0,z=0,n=0
 for(let i=0;i<v.length;i+=3)x=Math.max(x,v[i])
 for(let i=0;i<v.length;i+=3)if(v[i]>x-.012){y+=v[i+2];z+=v[i+1];n++}
 const tip=[x,y/n,z/n],keys=['body','turret'],offsets={turret:offset}
 if(batches.barrel){
  keys.push('barrel')
  offsets.barrel=offset
  // Both moving parts share a yaw center. Only the tube pitches and
  // recoils. Preserve the battery's built-in upward rake at rest.
  tile.trunnion=tube?[tube.position.x*scale*fit,tube.position.y*scale,0]:
   [(k==='guard'?1.55:1.7)*scale*fit,tip[1],0]
  if(k==='fort')tile.bore=.35*scale*fit
 }
 // Clear the old portrait before replacing the standing sprite.
 const left=(tile.portrait%16)*side,top=Math.floor(tile.portrait/16)*side
 for(let y=top;y<top+side;y++)atlas.data.fill(0,(y*atlas.width+left)*4,(y*atlas.width+left+side)*4)
 const frame=raster(atlas,tile.portrait,side,batches,offsets,0,null,1,Infinity,true)
 const cast=machine(sunKey(k+'-mounted'),{body:batches.body},{},1)
 const frames=[keys.map(key=>[encode(simplify(batches[key],.008)),...offsets[key]||[0,0,0]])]
 if(k==='fort'&&tile.fire)tile.fire=tile.fire.map(([x,y,z])=>[x,y*tall,z])
 delete tile.texture
 delete tile.cols
 delete tile.rows
 delete tile.anim
 delete tile.flat
 Object.assign(tile,frame,{cast,keys,frames,tip,tipPart:keys.length-1,turret:true,emplacement:true,s:1,recoil:.075,slot:tile.portrait})
}
function standardSites(types,catalog,encode){
 const skins={}
 for(const [key,e] of Object.entries(sprites)){
  const k=e.game
  if(['atGun','flak','silo','airport'].includes(k))continue
  // Ground art under every oil reserve: no portrait, no states, drawn by visuals.gd.
  if(k==='oilfield'){catalog.oilfield={kit:true,flat:true,name:e.name,source:standard+'/oilfield',...spriteTile(e,0),footprint:e.footprint};continue}
  // Buildings taken out of the game keep their sprite sheets but are not baked.
  if(!types[k]&&REMOVED.has(k))continue
  if(!types[k])throw Error('Unknown building '+k)
  const variants=e.variants.map((_,row)=>spriteTile(e,row))
  // Open gates share the closed gate's site and wrecks on the same axis.
  if(k==='gate')variants.forEach((t,i)=>{if(!t.work)Object.assign(t,{work:variants[i-2].work,ruin:variants[i-2].ruin,ruin2:variants[i-2].ruin2})})
  if(k==='field')variants[0].slot=e.variants[0].frames.grow1
  const portrait=next++
  spritePortrait(e,e.variants[0],portrait)
  // The market's art was drawn for a 6 x 6 lot; the lot is smaller now, so
  // the picture, its building stages and its wrecks shrink to fit.
  const fit=k==='market'?types[k].size/Math.max(...e.footprint):1
  if(fit!==1)for(const t of variants){
   for(const f of [t,...(t.work||[]),t.ruin,t.ruin2])if(f)f.span*=fit
   if(t.fire)t.fire=t.fire.map(p=>p.map(c=>+(c*fit).toFixed(4)))
  }
  const footprint=k==='gate'?[1,6]:['wall','reinforced'].includes(k)?[1,1]:e.footprint.map(x=>+(x*fit).toFixed(4))
  const center={}
  if(!types[k].surface&&k!=='field')variants.forEach((t,row)=>{
   const dims=k==='gate'&&row%2?[6,1]:footprint
   t.cast=buildingCast(sunKey(key+'-'+row),e,e.variants[row],t,dims,center,fit)
  })
  const tile={kit:true,flat:true,name:e.name,source:standard+'/'+e.variants[0].id,...variants[0],portrait,footprint,tip:null,turret:false}
  if(['guard','fort','coastal'].includes(k))gunSite(k,e,tile,encode)
  if(!own&&tile.flat&&!studies.has(k)){
   if(!center.study){
    // Fields and paved tiles normally skip shadow generation entirely.
    try{
     const model=loadStandard(e.variants[0].id)
     const bounds=new THREE.Box3().setFromObject(model.root)
     center.study=collect(model,e.scale*fit,bounds.getCenter(new V()),{},()=>'body').body
    }catch(error){console.warn('No authored study for',k,error.message)}
   }
   retainStudy(k,center.study)
  }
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
 standardSites(types,catalog,encode)
 pipeline(catalog,encode)
 facilities(types,catalog,encode)
 droneModel(catalog,encode)
 submarines(catalog,encode)
 warships(types,catalog,encode)
 freight(types,catalog,encode)
 const shots=projectiles(encode)
 for(const k of Object.keys(soldiers))if(k!=="rifle")infantry(catalog,k)
 melee(catalog)
 workerSprite(catalog)
 dogSprite(types,catalog)
 bakePresidents(catalog)
 characters(catalog)
 neutrals(catalog)
 bakeElites(catalog,types)
 for(const [k,body] of studies)if(catalog[k])catalog[k].studyMesh=encode(body)
 if(catalog.townCenter)catalog.townCenter.studyMesh=catalog.hq.studyMesh
 for(const skin of catalog.president.skins)skin.studyMesh=catalog.president.studyMesh
 studies.clear()
 if(next>256)throw Error('Shared atlas overflow')
 fs.writeFileSync('art/shared.png',PNG.sync.write(atlas))
 fs.writeFileSync('art/tops.png',PNG.sync.write(tops))
 fs.writeFileSync('engine/mounts.mjs','// Generated by tools/kit.mjs. Hull-local pivot X/Z and lateral muzzle offset.\nexport const mounts='+JSON.stringify(mounts,null,1)+'\n')
 return shots
}
// A nation with its own look. Same steps as bakeKit, for the models its table
// names. Whatever it leaves out falls back to the shared set in the client.
export function bakeNation(nation,types,catalog,encode){
 own=nation
 // Trial bake of a few soldiers: only their sheets are written.
 if(own.only){
  for(const k of own.only){
   if(k==='worker')workerSprite(catalog)
   else infantry(catalog,k)
  }
  return
 }
 // A nation of units only (no "buildings") keeps every shared building.
 const builds=!!own.buildings
 if(builds)sprites=JSON.parse(fs.readFileSync('data/building-sprites-'+own.key+'.json','utf8'))
 const share='shared-'+own.key,top='tops-'+own.key
 for(const [folder,list] of [[own.folder,own.vehicles],[own.folder,own.planes],...builds?[[standard,guns]]:[]])
  for(const [k,config] of Object.entries(list))mobile(k,config,folder,types,catalog,encode,{})
 if(builds){standardSites(types,catalog,encode);facilities(types,catalog,encode)}
 submarines(catalog,encode)
 warships(types,catalog,encode)
 freight(types,catalog,encode)
 for(const k of Object.keys(own.soldiers))infantry(catalog,k)
 workerSprite(catalog)
 // Without a file of its own a nation shares the scout dog and the small drone.
 if(own.dog)dogSprite(types,catalog)
 if(own.fpv)fileDrone(catalog,encode,own.folder,own.fpv)
 if(next>256)throw Error('Portrait atlas overflow: '+own.name)
 for(const entry of Object.values(catalog)){entry.shared=share;entry.tops=top;for(const s of entry.skins||[])s.shared=share}
 fs.writeFileSync('art/'+share+'.png',PNG.sync.write(atlas))
 fs.writeFileSync('art/'+top+'.png',PNG.sync.write(tops))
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
   // A nation's own silo keeps the missile it was drawn with.
   if(!own){const slot=root.getObjectByName('missile'),icbm=load(sites,125),rocket=icbm.root.getObjectByName('missile')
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
   slot.add(rocket)}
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
  catalog[k]={kit:true,cast:machine(sunKey(k),batches,offsets,4),source:standard+'/'+m.spec.id,name:m.spec.name,portrait,...frame,footprint,...sockets,s:1,keys,
   ...siteStates(k,portrait),preview:{slot:closed,...preview},
   frames:[keys.map(key=>[encode(simplify(batches[key],.009)),0,0,0])],tip:null,tipPart:0,turret:false}
 }
}

// A real FPV strike quad, about half a tile across: carbon X frame, four motors with
// two-blade props, battery on top, camera up front and an RPG warhead strapped below.
function droneModel(catalog,encode){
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
  droneTile(catalog,encode,collect({root,team},1,new V(),parts,o=>o.name),parts,'kit')
}
// A nation's own drone comes from a file, resting on the ground. The game flies
// it by the middle of its frame, just under the four propellers.
function fileDrone(catalog,encode,folder,id){
 const base=load(folder,id),parts={}
 base.root.updateMatrixWorld(true)
 base.root.traverse(o=>{const p=o.userData.part;if(p?.startsWith('blade'))parts[p]=o.getWorldPosition(new V())})
 const blades=Object.values(parts)
 if(blades.length!==4)throw Error('A drone needs four propellers: '+base.file)
 const lift=new V(0,.038-blades.reduce((t,p)=>t+p.y,0)/4,0)
 base.root.position.add(lift);base.root.updateMatrixWorld(true)
 for(const p of blades)p.add(lift)
 const part=o=>{for(let q=o;q;q=q.parent)if(parts[q.userData.part])return q.userData.part;return 'body'}
 droneTile(catalog,encode,collect(base,1,new V(),parts,part),parts,base.file)
}
function droneTile(catalog,encode,batches,parts,source){
  const key='fpv',portrait=next++,frame=raster(atlas,portrait,side,batches,Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v.toArray()])),0,null,1.29)
  const keys=Object.keys(batches),width=.5
  catalog[key]={kit:true,cast:machine(sunKey(key),batches,Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v.toArray()]))),name:key,source,portrait,...frame,footprint:[width,width],s:1,keys,
   frames:[keys.map(k=>[encode(batches[k]),...(parts[k]||new V()).toArray()])],tip:null,tipPart:0,turret:false}
 }

// Custom civs (civs/<key>/, explained in civs/README.md). Anything a civ does not
// bring itself is left out of its catalog, and the game shows the shared model or
// the one borrowed from another nation.
const NO_PICTURE=new Set(['airport','silo','atGun','flak','pipe','gate','reinforced','road','bridge','runway','field'])
export const pictured=d=>!!d.b&&!d.surface&&!NO_PICTURE.has(d.k)
const NO_MODEL=new Set(['fpv','seaMine','dog','missileSub','worker'])
export const modelled=d=>!d.b&&!d.tech&&!NO_MODEL.has(d.k)&&d.category!=='Infantry'
export const JOBS={builder:'work',lumberjack:'chop',miner:'mine',farmer:'farm'}
export const people=Object.keys(soldiers)
// Hull length, width and wingspan of the shared vehicles in tiles, guns not counted.
const SIZES={lightTank:[1.95,.98],tank:[2.45,1.2],heavyTank:[2.6,1.17],lav:[1.9,.75],apc:[1.89,.8],destroyer:[2.1,1.15],flameTank:[2.4,1.09],arty:[2.3,1.1],mlrs:[2.25,.9],
 aa:[2.2,.9],sam:[2.2,.9],radar:[2.2,.9],humvee:[1.6,.85],recovery:[1.78,.88],truck:[3.7,1.36],trade:[3.2,.9],superTank:[3.1,1.39],superArty:[3.1,1.33],drone:[1.6,2.05],strikeDrone:[2.1,2.75]}
function civModel(file){
 const dir='civs/'+own.civ+'/models/',glb=dir+file+'.glb'
 if(fs.existsSync(glb)){return {...readGlb(glb,{THREE,createCanvas,Image}),real:true,file:own.civ+'/'+file,spec:{name:file}}}
 // A model written as code, in the form the built-in vehicles use.
 const src=fs.readFileSync(dir+file+'.js','utf8'),ctx=vm.createContext({THREE,console,document:{createElement:()=>createCanvas(300,150)}})
 ctx.window=ctx
 vm.runInContext(landKit,ctx);vm.runInContext(src,ctx,{filename:file+'.js'})
 const root=new THREE.Group(),K={THREE,root,team:ctx.KIT.mats.team,...ctx.KIT,...ctx.makeHelpers(root)},spec=ctx.VEHICLES.pop()
 spec.build(K);ctx.bakeShading(root)
 root.traverse(o=>{const p=PARTS.find(p=>p===o.name);if(p)o.userData.part=p})
 return {root,team:K.team,real:true,grain:ctx.KIT.GRAIN,file:own.civ+'/'+file,spec}
}
const FACING={x:0,z:90,'-x':180,'-z':-90}
function civUnit(k,{file,size=1,up=0,facing='x'},base,d,catalog,encode){
 const model=civModel(file),{root}=model,turned=new THREE.Group()
 if(!(facing in FACING))throw Error(file+': facing must be x, -x, z or -z')
 turned.rotation.y=FACING[facing]*Math.PI/180;turned.add(root);turned.updateMatrixWorld(true);model.root=turned
 const part=o=>{for(let p=o;p;p=p.parent)if(p.userData.part)return p.userData.part;return 'body'}
 const boxes={},all=new THREE.Box3(),nodes={}
 turned.traverse(o=>{
  if(o.userData.part)nodes[o.userData.part]??=o
  if(!o.isMesh||part(o)==='muzzle')return
  const b=new THREE.Box3().setFromObject(o);(boxes[part(o)]??=new THREE.Box3()).union(b);all.union(b)
 })
 if(all.isEmpty())throw Error(file+' has no shapes in it')
 const heli=k==='apache'||k==='lift'
 if(heli&&!nodes.rotor)throw Error(file+' needs an object named rotor')
 if((k==='trade'||k==='cargo')&&!nodes.freight)throw Error(file+' needs an object named freight: the load that shows when it carries goods')
 const hull=(boxes.body||all).clone();if(boxes.freight)hull.union(boxes.freight)
 const s=(heli?all:hull).getSize(new V()),wide=d.air&&!heli
 // As long as the vehicle it stands in for, and not much wider.
 const want=SIZES[k]||(d.sea?[base.footprint[0]*(k==='cargo'?.75:1),base.footprint[0]*.42]:[base.footprint[0]/.72,base.footprint[0]/.72])
 const scale=size*(wide?Math.max(...want)/Math.max(s.x,s.z):Math.min(want[0]/s.x,want[1]*1.45/s.z))
 // Hulls are centred. Ships float with height 0 of the model on the water, the rest stand on the ground.
 const origin=new V((hull.min.x+hull.max.x)/2,(d.sea?0:all.min.y)-up/scale,(hull.min.z+hull.max.z)/2)
 // A part turns about its own origin; one whose origin was left at zero turns about its middle.
 const pivot=p=>{
  const at=world(nodes[p]),b=boxes[p]
  if(b&&at.length()<1e-6&&!b.containsPoint(at)||b&&(at.x<b.min.x-s.x*.3||at.x>b.max.x+s.x*.3))b.getCenter(at).setY(p==='turret'?b.min.y:(b.min.y+b.max.y)/2)
  return at
 }
 const parts={}
 if(nodes.turret||nodes.barrel)parts.turret=parts.barrel=pivot(nodes.turret?'turret':'barrel')
 for(const p of ['rotor','rotor2','tail'])if(nodes[p])parts[p]=pivot(p)
 const local=Object.fromEntries(Object.entries(parts).map(([p,v])=>[p,arr(v.clone().sub(origin).multiplyScalar(scale))]))
 const allowed=['body','gear',...!d.sea?['turret','barrel']:[],...heli?['rotor','rotor2','tail']:[],...k==='trade'||k==='cargo'?['freight']:[]]
 model.fine=d.sea?.09:.05
 const batches=collect(model,scale,origin,parts,o=>{const p=part(o);return p==='muzzle'?null:p==='gear'&&!d.air?'body':allowed.includes(p)?p:'body'},.008)
 // Triangles wholly under water are never seen.
 if(d.sea){const b=batches.body,keep={vertices:b.vertices,indices:[],paint:[]};for(let i=0;i<b.indices.length;i+=3){const t=b.indices.slice(i,i+3);if(Math.max(...t.map(j=>b.vertices[j*3+2]))>-.012){keep.indices.push(...t);keep.paint.push(b.paint[i/3])}}batches.body=keep}
 const count=()=>Object.values(batches).reduce((n,b)=>n+b.paint.length,0),before=count()
 // Too fine for a unit this small on the screen: merge the smallest detail first.
 for(let cell=.008;count()>MOST&&cell<.05;cell*=1.25)for(const p of Object.keys(batches))batches[p]=simplify(batches[p],cell)
 const keys=Object.keys(batches)
 if(!keys.includes('body'))throw Error(file+' has only moving parts. The hull must not be under an object named '+keys.join(' or '))
 let tip=null
 if(base.tip){
  const gun=batches.barrel?'barrel':batches.turret?'turret':'body',v=batches[gun].vertices,o=local[gun]||[0,0,0]
  if(nodes.muzzle)tip=world(nodes.muzzle).sub(origin).multiplyScalar(scale).sub(new V(...o))
  else{let far=-Infinity;for(let i=0;i<v.length;i+=3)far=Math.max(far,v[i]);const near=[];for(let i=0;i<v.length;i+=3)if(v[i]>far-.05)near.push([v[i+2],v[i+1]]);const mid=j=>near.reduce((n,p)=>n+p[j],0)/near.length;tip=new V(far,mid(0),mid(1))}
 }
 const portrait=next++,frame=photo(atlas,portrait,side,batches,local,0,null,{meters:1/scale})
 const real=realize(batches,local,d.sea?2:0,!!d.air);for(const p of keys)real(batches[p],p)
 catalog[k]={kit:true,name:own.names?.[k]||d.name,source:model.file,portrait,...frame,footprint:base.footprint.map(x=>+(x*size).toFixed(4)),s:1,keys,
  frames:[keys.map(p=>[encode(batches[p]),...local[p]||[0,0,0]])],tip:tip?arr(tip):null,tipPart:Math.max(0,keys.indexOf(batches.barrel?'barrel':batches.turret?'turret':'body')),
  turret:!!parts.turret&&!d.sea,recoil:base.recoil??.046,...base.dive?{dive:base.dive}:{}}
 if(!d.sea)catalog[k].cast=machine(sunKey(k),batches,local)
 console.log(own.civ,k,file,keys.join('/'),count()+(before>count()?' of '+before:''))
}
const MOST=24000
function civBuilding(k,files,base,d,catalog){
 // The lot comes from the rules: the committed atlas may be older than they are.
 const m=d.size
 const tiles=files.map(({file,lot,scale=1},i)=>{
  const image=PNG.sync.read(fs.readFileSync('civs/'+own.civ+'/buildings/'+file+'.png')),texture=own.key+'/'+k+(i?'-'+(i+1):'')
  const {image:all,entry}=sheet(image,d.size*scale,lot&&{width:lot[0],x:lot[1],y:lot[2]})
  const e={...entry,texture,variants:[entry]}
  fs.writeFileSync('art/buildings/'+texture+'.png',PNG.sync.write(Object.assign(new PNG({width:all.width,height:all.height}),{data:all.data})))
  spriteSheets[texture]=all
  const tile=spriteTile(e,0),portrait=next++
  spritePortrait(e,entry,portrait)
  tile.cast=roof(sunKey(k+'-'+i),all,tile,[m,m])
  console.log(own.civ,k,file+'.png',entry.side+' px')
  return {kit:true,flat:true,name:own.names?.[k]||d.name,source:own.civ+'/'+file,...tile,portrait,footprint:[m,m],tip:null,turret:false}
 })
 catalog[k]=base.skins?{...tiles[0],skins:base.skins.map((_,i)=>tiles[i%tiles.length])}:tiles[0]
}
// `plan` comes from tools/civ_plan.mjs: which file stands for which role.
export function bakeCiv(plan,types,catalog,encode,shared){
 own={key:'civ-'+plan.key,civ:plan.key,name:plan.name,names:plan.names,photo:true,soldiers,outlets:{},hinges:{},sockets:{},looks:plan.looks,jobs:Object.fromEntries(Object.entries(JOBS).flatMap(([name,job])=>plan.jobs[name]?[[job,plan.jobs[name]]]:[]))}
 const why=(k,work)=>{try{work()}catch(e){e.message='civs/'+plan.key+', '+k+': '+e.message;throw e}}
 for(const [k,config] of Object.entries(plan.models))why(k,()=>civUnit(k,config,shared[k],types[k],catalog,encode))
 for(const [k,files] of Object.entries(plan.buildings))why(k,()=>civBuilding(k,files,shared[k],types[k],catalog))
 if(catalog.hq&&!catalog.townCenter&&types.townCenter)catalog.townCenter={...catalog.hq,name:own.names?.townCenter||types.townCenter.name}
 for(const k of Object.keys(plan.looks))why(k,()=>infantry(catalog,k))
 if(Object.keys(own.jobs).length)why('worker',()=>workerSprite(catalog))
 if(next>256||topNext>64)throw Error('Too many own models in civs/'+plan.key)
 for(const e of Object.values(catalog)){e.shared='shared-'+own.key;e.tops='tops-'+own.key;for(const s of e.skins||[])s.shared=e.shared}
 fs.writeFileSync('art/shared-'+own.key+'.png',PNG.sync.write(atlas))
 fs.writeFileSync('art/tops-'+own.key+'.png',PNG.sync.write(tops))
}

// For tools/figure_preview.mjs.
export {load as loadModel,collect as collectModel,simplify as simplifyModel}
