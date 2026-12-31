extends RefCounted
# Only the playable render benchmark loads this library. These are authored
# pose meshes from the same infantry art used to bake the directional sheets.
const INDEX="res://data/stress-geometry.json"
const MESHES="res://data/meshes-stress.bin"
const ROLES=["rifle","rocket"]
var poses={}
var error=""

func prepare()->bool:
 if not poses.is_empty():return true
 if not FileAccess.file_exists(INDEX) or not FileAccess.file_exists(MESHES):
  error="Benchmark geometry not installed. Rebuild the game content."
  return false
 var index=JSON.parse_string(FileAccess.get_file_as_string(INDEX))
 if not index is Dictionary or int(index.get("version",0))!=2:
  error="Benchmark geometry index is invalid."
  return false
 var map=index.get("poses",{})
 var expected=0
 for role in ROLES:
  if not map.get(role) is Array or map[role].size()!=31:
   error="Benchmark geometry is missing poses."
   return false
  var unique={}
  for i in map[role]:unique[int(i)]=true
  expected+=unique.size()
 var f=FileAccess.open(MESHES,FileAccess.READ)
 if not f:
  error="Benchmark geometry file unavailable."
  return false
 var decoded=[]
 while f.get_position()<f.get_length() and decoded.size()<expected:
  if f.get_length()-f.get_position()<16:break
  var count=f.get_32()
  var indices=f.get_32()
  var packed=f.get_32()
  var width=f.get_32()
  if count<=0 or count>500000 or indices<count or indices%3 or indices>2000000 or width not in [2,4] or packed<=0 or packed>f.get_length()-f.get_position():break
  var raw=f.get_buffer(packed).decompress(count*16+indices*width,FileAccess.COMPRESSION_ZSTD)
  if raw.size()!=count*16+indices*width:break
  var vertices=PackedVector3Array()
  var normals=PackedVector3Array()
  var colors=PackedColorArray()
  var uv=PackedVector2Array()
  vertices.resize(count);normals.resize(count);colors.resize(count);uv.resize(count)
  for j in count:
   var at=j*16
   var point=Vector3(raw.decode_s16(at),raw.decode_s16(at+2),raw.decode_s16(at+4))/4096.
   var normal=Vector3(raw.decode_s16(at+6),raw.decode_s16(at+8),raw.decode_s16(at+10))/32767.
   var color=Color8(raw[at+12],raw[at+13],raw[at+14],raw[at+15])
   vertices[j]=point
   normals[j]=normal.normalized()
   colors[j]=color
   var axis=normal.abs()
   uv[j]=Vector2(point.x,point.z) if axis.y>=.94 else Vector2(point.z if axis.x>axis.z else point.x,-point.y*(1.7 if roundi(color.a*8.)==2 and axis.y>.4 else 1.))
  var tris=PackedInt32Array()
  if width==4:tris=raw.slice(count*16).to_int32_array()
  else:
   tris.resize(indices)
   for i in indices:tris[i]=raw.decode_u16(count*16+i*2)
  if tris.size()!=indices:break
  var valid=true
  for i in tris:
   if i<0 or i>=count:valid=false;break
  if not valid:break
  var data=[]
  data.resize(Mesh.ARRAY_MAX)
  data[Mesh.ARRAY_VERTEX]=vertices
  data[Mesh.ARRAY_NORMAL]=normals
  data[Mesh.ARRAY_COLOR]=colors
  data[Mesh.ARRAY_TEX_UV]=uv
  data[Mesh.ARRAY_INDEX]=tris
  var mesh=ArrayMesh.new()
  mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
  decoded.append(mesh)
 if decoded.size()!=expected or f.get_position()!=f.get_length():
  error="Benchmark geometry is incomplete."
  return false
 var used={}
 var result={}
 for role in ROLES:
  var frames=[]
  for i in map[role]:
   if int(i)!=i or int(i)<0 or int(i)>=decoded.size() or used.has(int(i)) and used[int(i)]!=role:
    error="Benchmark geometry pose index is invalid."
    return false
   used[int(i)]=role
   frames.append(decoded[int(i)])
  result[role]=frames
 poses=result
 error=""
 return true

func frame(role,pose:int):
 var list=poses.get(role,[])
 # Salutes and cheers come after the baked poses: stand instead.
 return list[pose if pose>=0 and pose<list.size() else 0] if not list.is_empty() else null
