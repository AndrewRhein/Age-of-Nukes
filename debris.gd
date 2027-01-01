extends RefCounted
# Chunks thrown by explosions and small hits, in one draw call. A burst is one
# MultiMesh instance written once; debris.gdshader throws its chunks, so the
# script cost of an explosion's rubble is a single slot however many fly.
const CHUNKS=14
const CAP=220
var node
var slot=0
var until=0.
static var clump:ArrayMesh

func build(root):
 if not clump:clump=make_clump()
 var mm=MultiMesh.new()
 mm.transform_format=MultiMesh.TRANSFORM_3D
 mm.use_colors=true
 mm.use_custom_data=true
 mm.mesh=clump
 mm.instance_count=CAP
 mm.visible_instance_count=0
 node=MultiMeshInstance3D.new()
 node.name="Debris"
 node.multimesh=mm
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://debris.gdshader")
 node.material_override=mat
 node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 node.custom_aabb=AABB(Vector3(-100,-60,-100),Vector3(420,260,420))
 root.add_child(node)
 slot=0
 until=0.

# A full ring of slots overwrites the oldest burst.
func throw(at:Vector3,born,life,size,speed,lift,spread,color:Color,kind=0,count=CHUNKS,lean=Vector2.ZERO,seed=0.):
 var mm:MultiMesh=node.multimesh
 mm.set_instance_transform(slot,Transform3D(at,Vector3(born,life,size),Vector3(speed,lift,spread),Vector3(lean.x,lean.y,seed)))
 mm.set_instance_color(slot,color)
 mm.set_instance_custom_data(slot,Color(kind,mini(count,CHUNKS),0.,0.))
 slot=(slot+1)%CAP
 if mm.visible_instance_count<CAP:mm.visible_instance_count=maxi(mm.visible_instance_count,slot if slot else CAP)
 until=maxf(until,born+life)

# An empty field draws nothing and starts over at the front.
func sweep(now):
 if node and node.multimesh.visible_instance_count and now>until:
  node.multimesh.visible_instance_count=0
  slot=0
  until=0.

static func make_clump():
 # Octahedra: eight flat faces read as a broken clod at field zoom.
 var v=PackedVector3Array()
 var n=PackedVector3Array()
 var uv=PackedVector2Array()
 for id in CHUNKS:
  for sx in [-1.,1.]:for sy in [-1.,1.]:for sz in [-1.,1.]:
   var tri=[Vector3(sx,0,0),Vector3(0,sy,0),Vector3(0,0,sz)]
   if sx*sy*sz>0.:tri=[tri[0],tri[2],tri[1]]
   for p in tri:
    v.append(p*.5)
    n.append(Vector3(sx,sy,sz).normalized())
    uv.append(Vector2(id,0))
 var arrays=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=v
 arrays[Mesh.ARRAY_NORMAL]=n
 arrays[Mesh.ARRAY_TEX_UV]=uv
 var mesh=ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 return mesh
