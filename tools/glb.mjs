// Reads a .glb 3D model (Blender, Blockbench, SketchUp, most AI model makers)
// into three.js groups for the bake. Shapes, plain colours, vertex colours and
// PNG/JPEG textures; no animation. A material with "team" in its name takes the
// player's colour. An object named turret, barrel, rotor, rotor2, tail, gear,
// freight or muzzle becomes that part, with everything under it.
import fs from 'node:fs'
import {LIGHT} from './figure.mjs'
export const PARTS=['turret','barrel','rotor2','rotor','tail','gear','freight','muzzle']
export const partOf=name=>PARTS.find(p=>new RegExp('^'+p+'([ ._-]|\\d|$)','i').test(name||''))
const SIZE={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},TYPES={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
export function readGlb(path,{THREE,createCanvas,Image}){
 const file=fs.readFileSync(path)
 if(file.toString('latin1',0,4)!=='glTF')throw Error(path+' is not a .glb file. Export as "glTF Binary (.glb)"')
 let json,bin
 for(let at=12;at<file.length;){const n=file.readUInt32LE(at),kind=file.readUInt32LE(at+4),part=file.subarray(at+8,at+8+n);if(kind===0x4e4f534a)json=JSON.parse(part.toString('utf8'));else if(kind===0x4e4942)bin=part;at+=8+n}
 const need=(json.extensionsRequired||[]).filter(x=>!['KHR_materials_unlit','KHR_texture_transform','KHR_mesh_quantization'].includes(x))
 if(need.length)throw Error(path+' uses '+need.join(', ')+'. Export it again without compression')
 const view=i=>{const v=json.bufferViews[i];return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
 const accessor=i=>{
  const a=json.accessors[i],T=TYPES[a.componentType],n=SIZE[a.type],v=json.bufferViews[a.bufferView],out=new Float32Array(a.count*n)
  const raw=view(a.bufferView),step=v.byteStride||n*T.BYTES_PER_ELEMENT,top=a.normalized?{5120:127,5121:255,5122:32767,5123:65535}[a.componentType]:1
  const at=new DataView(raw.buffer,raw.byteOffset+(a.byteOffset||0)),get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType]
  for(let j=0;j<a.count;j++)for(let k=0;k<n;k++)out[j*n+k]=at[get](j*step+k*T.BYTES_PER_ELEMENT,true)/top
  return {data:out,n,count:a.count}
 }
 const pictures={},picture=i=>pictures[i]??=(()=>{
  const im=new Image(),src=json.images[json.textures[i].source]
  im.src=Buffer.from(view(src.bufferView))
  if(!im.width)throw Error(path+' has a texture that is not a PNG or JPEG')
  const c=createCanvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);return c
 })()
 const team=new THREE.MeshStandardMaterial({color:new THREE.Color(0x306ae0).convertSRGBToLinear()})
 const materials=(json.materials||[]).map(m=>{
  if(/team/i.test(m.name||''))return team
  const p=m.pbrMetallicRoughness||{},[r,g,b]=p.baseColorFactor||[1,1,1],glow=m.emissiveFactor||[0,0,0]
  const out=new THREE.MeshStandardMaterial({color:new THREE.Color(Math.min(1,r+glow[0]),Math.min(1,g+glow[1]),Math.min(1,b+glow[2])).multiplyScalar(LIGHT)})
  if(p.baseColorTexture){out.map=new THREE.CanvasTexture(picture(p.baseColorTexture.index));out.map.wrapS=out.map.wrapT=THREE.RepeatWrapping}
  return out
 })
 const plain=new THREE.MeshStandardMaterial({color:new THREE.Color(.4,.4,.4)})
 const node=i=>{
  const d=json.nodes[i],o=new THREE.Group();o.name=d.name||''
  if(d.matrix)o.applyMatrix4(new THREE.Matrix4().fromArray(d.matrix))
  else{if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale)}
  const part=partOf(o.name);if(part)o.userData.part=part
  if(d.mesh!==undefined)for(const p of json.meshes[d.mesh].primitives){
   if((p.mode??4)!==4||p.attributes.POSITION===undefined)continue
   const g=new THREE.BufferGeometry(),set=(name,i,fix)=>{if(i===undefined)return;const a=accessor(i);if(fix)fix(a);g.setAttribute(name,new THREE.BufferAttribute(a.data,a.n))}
   set('position',p.attributes.POSITION);set('color',p.attributes.COLOR_0)
   set('uv',p.attributes.TEXCOORD_0,a=>{for(let j=1;j<a.data.length;j+=2)a.data[j]=1-a.data[j]})
   if(p.indices!==undefined)g.setIndex(new THREE.BufferAttribute(new Uint32Array(accessor(p.indices).data),1))
   let m=materials[p.material]||plain
   if(g.attributes.color&&m!==team){m=m.clone();m.vertexColors=true}
   const mesh=new THREE.Mesh(g,m);mesh.name=o.name;o.add(mesh)
  }
  for(const c of d.children||[])o.add(node(c))
  return o
 }
 const root=new THREE.Group()
 for(const i of json.scenes?.[json.scene||0]?.nodes||json.nodes.map((_,i)=>i))root.add(node(i))
 root.updateMatrixWorld(true)
 return {root,team,tinted:true}
}
