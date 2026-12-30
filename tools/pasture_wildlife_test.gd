extends SceneTree

const Art=preload("res://pasture_figures.gd")
var error_count=0

func _init():
 call_deferred("test")

func check(condition:bool,message:String):
 if not condition:
  error_count+=1
  push_error(message)

func descendants(node:Node)->Array:
 var out=[]
 if node is MeshInstance3D and node.is_visible_in_tree():out.append(node)
 for child in node.get_children():out.append_array(descendants(child))
 return out

func triangles(mesh:ArrayMesh)->int:
 var arrays=mesh.surface_get_arrays(0)
 return arrays[Mesh.ARRAY_INDEX].size()/3

func xyz(v:Vector3)->Array:
 return [v.x,v.y,v.z]

func export_model(node:Node)->Array:
 var out=[]
 for piece in descendants(node):
  var data=piece.mesh.surface_get_arrays(0)
  var vertices=[]
  var normals=[]
  var colors=[]
  var uv=[]
  for p in data[Mesh.ARRAY_VERTEX]:vertices.append(xyz(piece.global_transform*p))
  for n in data[Mesh.ARRAY_NORMAL]:normals.append(xyz((piece.global_transform.basis*n).normalized()))
  for c in data[Mesh.ARRAY_COLOR]:colors.append([c.r,c.g,c.b,c.a])
  for v in data[Mesh.ARRAY_TEX_UV]:uv.append([v.x,v.y])
  out.append({"vertices":vertices,"normals":normals,"colors":colors,"uv":uv,"indices":Array(data[Mesh.ARRAY_INDEX])})
 return out

func test():
 var art=Art.new()
 var stage=Node3D.new()
 root.add_child(stage)
 var counts={}
 var raw={}
 check(art.material.albedo_texture.get_image().has_mipmaps(),"Missing filtered coat texture")
 var horse_model=art.model("horse",0)
 var cow_model=art.model("cow",0)
 check(horse_model.body!=cow_model.body,"Species share the same silhouette")
 for k in ["horse","cow"]:
  var palette={}
  for variant in 4:
   var model=art.model(k,variant)
   check(art.model(k,variant).body==model.body,"Same coat rebuilt the model")
   var body_colors=model.body.surface_get_arrays(0)[Mesh.ARRAY_COLOR]
   palette[body_colors[0]]=true
   var parent=Node3D.new()
   stage.add_child(parent)
   var actor=art.figure(parent,k,variant)
   check(actor[1].size()==4 and actor[2].lower.size()==4,"Missing articulated limbs")
   var meshes=descendants(parent)
   var near_positions={}
   var count=0
   var minimum=Vector3(INF,INF,INF)
   var maximum=-minimum
   for item in meshes:
    var mesh:ArrayMesh=item.mesh
    var a=mesh.surface_get_arrays(0)
    check(mesh.get_surface_count()==1 and item.material_override==art.material,"Extra surface or material allocation")
    check(a[Mesh.ARRAY_VERTEX].size()==a[Mesh.ARRAY_NORMAL].size() and a[Mesh.ARRAY_VERTEX].size()==a[Mesh.ARRAY_COLOR].size() and a[Mesh.ARRAY_VERTEX].size()==a[Mesh.ARRAY_TEX_UV].size(),"Incomplete vertex data")
    count+=triangles(mesh)
    for p in a[Mesh.ARRAY_VERTEX]:
     check(p.is_finite(),"Invalid vertex")
     var v=item.global_transform*p
     near_positions[v.snapped(Vector3.ONE*.0001)]=true
     minimum=minimum.min(v);maximum=maximum.max(v)
    for n in a[Mesh.ARRAY_NORMAL]:check(n.is_finite() and n.length()>.95 and n.length()<1.05,"Invalid vertex normal")
   check(minimum.y>=-.025 and minimum.y<.02,"Standing hooves not grounded: "+str(minimum))
   check(maximum.x-minimum.x>1.2 and maximum.y>1.0-.1,"Missing visible body or head")
   check(count<=2200,"Wildlife geometry budget exceeded: "+str(count))
   counts[k]=count
   if variant==0:raw[k]={"rest":export_model(parent)}
   art.animate(actor,true,1.)
   art.animate(actor,true,1.1)
   var angles=[]
   for leg in actor[1]:angles.append(leg.rotation.z)
   check(absf(angles[0]+angles[1])<.001 and absf(angles[0]-angles[3])<.001 and absf(angles[0])>.005,"Diagonal gait is not alternating")
   check(absf(actor[2].lower[0].rotation.z)+absf(actor[2].lower[1].rotation.z)>.005,"Lower limbs do not bend")
   if variant==0:raw[k]["walking"]=export_model(parent)
   var paused=actor[1][0].rotation.z
   art.animate(actor,true,1.1)
   check(actor[1][0].rotation.z==paused,"Paused clock changed pose")
   for frame in range(1,18):art.animate(actor,false,1.1+frame*.1)
   check(absf(actor[1][0].rotation.z)<.001 and absf(actor[2].lower[1].rotation.z)<.001,"Stopped animal still strides")
   if variant==0:raw[k]["idle"]=export_model(parent)
   # A second same-colour animal must share each fixed mesh resource.
   # The far/high-load silhouette must be exactly one shared surface
   # assembled from the real near meshes, preserving geometry/UVs.
   art.animate(actor,false,3.,true)
   var far_nodes=descendants(parent)
   check(far_nodes.size()==1 and far_nodes[0].mesh==model.far,"Far mode did not reduce to one draw")
   check(triangles(model.far)==count,"Far silhouette lost mesh geometry")
   var far_positions={}
   for p in model.far.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
    far_positions[p.snapped(Vector3.ONE*.0001)]=true
   check(near_positions.size()==far_positions.size() and near_positions.has_all(far_positions.keys()),"Far source silhouette changed")
   art.animate(actor,false,3.,false)
   check(descendants(parent).size()==meshes.size(),"Near mode did not restore detail")
   art.animate(actor,true,.5)
   check(actor[2].motion==1.,"Rewind did not reset local gait")
   var other=Node3D.new()
   stage.add_child(other)
   var second=art.figure(other,k,variant+4)
   var replicas=descendants(other)
   check(replicas.size()==meshes.size(),"Inconsistent mesh count")
   for j in meshes.size():check(meshes[j].mesh==replicas[j].mesh,"Wildlife allocated duplicate mesh")
   parent.free();other.free()
  check(palette.size()==4,"Coat variants indistinguishable")
 check(art.caches.size()==8,"Cache must be bounded by two species and four coats")
 var args=OS.get_cmdline_user_args()
 if args.size()>0:
  var f=FileAccess.open(args[0],FileAccess.WRITE)
  check(f!=null,"Cannot write optional geometry proof")
  if f:f.store_string(JSON.stringify(raw))
  art.material.albedo_texture.get_image().save_png(args[0]+".grain.png")
 stage.free()
 if not error_count:print("Pass: eight original hoofed coats, shared meshes, grounded articulation, clock-safe gait and idle, triangles ",counts)
 quit(1 if error_count else 0)
