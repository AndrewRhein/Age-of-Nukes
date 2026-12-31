extends RefCounted
# Tracks and tyre prints pressed into the ground behind vehicles. One batch of
# flat quads used as a ring: the oldest print gives way to the newest, and the
# shader fades each by the match clock. Drawn only; nothing reads it back.
const CAP=1400
const STEP=.5
const LIFE=24.
# Models that run on the other kind of gear than the rest of their class:
# tracked carriers and launchers, wheeled guns and tank destroyers.
const TRACKS=["bmp2m","btr-mdm","buk-m3","cn-arv","cn-hq17","cn-type63a","fr-dcl","fr-lru","il-nemmera","il-zelda","ir-arv","ir-boragh","jp-mlrs","jp-type11-arv","jp-type73","ru-brem1"]
const WHEELS=["cn-ztl11","fr-amx10rc","fr-caesar","fr-jaguar","il-roem","ir-zu23","jp-type16","pantsir-s1"]
var node:MultiMeshInstance3D
var next=0
var last={}

func clear():
 # The scene that owned the node is going away.
 node=null
 next=0
 last.clear()

func ensure(vis):
 var plane=PlaneMesh.new()
 plane.size=Vector2.ONE
 plane.center_offset=Vector3.ZERO
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://treads.gdshader")
 mat.render_priority=-6
 mat.set_shader_parameter("sight",vis.fog)
 mat.set_shader_parameter("life",LIFE)
 plane.material=mat
 node=MultiMeshInstance3D.new()
 node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 node.multimesh=MultiMesh.new()
 node.multimesh.transform_format=MultiMesh.TRANSFORM_3D
 node.multimesh.use_custom_data=true
 node.multimesh.mesh=plane
 node.multimesh.instance_count=CAP
 node.multimesh.visible_instance_count=0
 # The whole field, so prints never vanish with the camera.
 node.custom_aabb=AABB(Vector3(-8.,-1.,-8.),Vector3(1040.,2.,1040.))
 vis.scene.add_child(node)

# A vehicle's center after this step. Prints join up along its real path.
func roll(vis,id:int,at:Vector2,wide:float,tracks:bool,now:float):
 var from=last.get(id)
 if from==null or from.distance_squared_to(at)>4.:
  last[id]=at
  return
 var way:Vector2=at-from
 var length=way.length()
 if length<STEP:return
 last[id]=at
 if node==null or not is_instance_valid(node):ensure(vis)
 var mid:Vector2=(from+at)*.5
 var dir:Vector2=way/length
 # A little overlap hides the joint in a curve.
 var across=Vector3(-dir.y,0.,dir.x)*wide
 var basis=Basis(Vector3(dir.x,0.,dir.y)*(length+.06),Vector3.UP,across)
 var many=node.multimesh
 many.set_instance_transform(next,Transform3D(basis,Vector3(mid.x,.006,mid.y)))
 many.set_instance_custom_data(next,Color(now,length,.44 if tracks else .32,1. if tracks else 0.))
 next=(next+1)%CAP
 many.visible_instance_count=mini(CAP,many.visible_instance_count+1)

# The unit left the view: its next print starts afresh.
func forget(id:int):last.erase(id)

func advance(now:float):
 if node!=null and is_instance_valid(node):node.multimesh.mesh.material.set_shader_parameter("now",now)

func tracked(source,wheeled:bool)->bool:return source in TRACKS or not wheeled and not source in WHEELS
