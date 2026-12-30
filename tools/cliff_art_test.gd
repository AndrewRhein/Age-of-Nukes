extends SceneTree
const Cliff=preload("res://cliff_art.gd")
var failures=0
func check(ok,msg):
 if not ok:
  failures+=1
  printerr(msg)
func tiles(run:Array)->Dictionary:
 var result={}
 for p in run:result[Vector2i(floori(p[0]),floori(p[1]))]=true
 return result
func inside(p:Vector3,occupied:Dictionary)->bool:
 # Boundary vertices are valid when either adjacent blocked tile owns them.
 for dx in [-.0001,.0001]:
  for dz in [-.0001,.0001]:
   if occupied.has(Vector2i(floori(p.x+dx),floori(p.z+dz))):return true
 return false
func inspect(run:Array):
 var art=Cliff.new()
 var mesh=art.build(run)
 check(mesh!=null and mesh.get_surface_count()==1,"Missing single cliff surface")
 if not mesh:return
 var data=mesh.surface_get_arrays(0)
 var v:PackedVector3Array=data[Mesh.ARRAY_VERTEX]
 var n:PackedVector3Array=data[Mesh.ARRAY_NORMAL]
 var c:PackedColorArray=data[Mesh.ARRAY_COLOR]
 var uv:PackedVector2Array=data[Mesh.ARRAY_TEX_UV]
 var occupied=tiles(run)
 var exposed=0
 for tile in occupied:
  for dir in Cliff.DIRS:
   if not occupied.has(tile+dir):exposed+=1
 # 8 cap + 18 broken-cap triangles per cell, 20 per exposed edge.
 var expected=26*occupied.size()+20*exposed
 check(v.size()==3*expected and n.size()==v.size() and c.size()==v.size() and uv.size()==v.size(),"Duplicated interior walls, cap gaps or excess triangles")
 check(expected<=106*occupied.size(),"Cliff exceeded fixed visual triangle budget")
 for i in v.size():
  check(inside(v[i],occupied),"Cliff art crossed an unblocked tile "+str(v[i]))
  check(v[i].y>=-.001 and v[i].y<=1.72,"Cliff relief exceeded visual height envelope")
  check(is_equal_approx(n[i].length(),1.),"Nonunit cliff normal")
 var reversed=run.duplicate(true)
 reversed.reverse()
 var repeat=art.build(reversed).surface_get_arrays(0)
 check(v==repeat[Mesh.ARRAY_VERTEX] and c==repeat[Mesh.ARRAY_COLOR] and uv==repeat[Mesh.ARRAY_TEX_UV],"Cliff visual depends on run ordering")
 # Every shared edge has the same cap midpoint with the expected height,
 # shared by both neighbor caps. No separate face exists inside the joint.
 for tile in occupied:
  for dir in [Vector2i.RIGHT,Vector2i.DOWN]:
   if not occupied.has(tile+dir):continue
   var p=Vector2(tile)+Vector2(.5,.5)+Vector2(dir)*.5
   var at=Vector3(p.x,Cliff.height(p.x,p.y),p.y)
   var matches=0
   for value in v:
    if value.is_equal_approx(at):matches+=1
   check(matches==4,"Shared cap seam not welded at "+str(at)+" count "+str(matches))
 print("Cliff fixture: ",occupied.size()," tiles, ",exposed," exposed sides, ",expected," triangles")
func _init():
 inspect([[12.5,14.5],[13.5,14.5],[14.5,14.5],[15.5,14.5]])
 inspect([[12.5,14.5],[13.5,14.5],[14.5,14.5],[14.5,15.5],[14.5,16.5]])
 inspect([[12.5,14.5],[13.5,14.5],[13.5,15.5],[14.5,15.5],[14.5,16.5],[15.5,16.5]])
 inspect([[12.5,14.5],[13.5,14.5],[15.5,14.5],[16.5,14.5]])
 inspect([[12.5,14.5],[13.5,15.5],[15.5,14.5],[15.5,14.5]])
 check(Cliff.new().build([])==null,"Empty cliff has geometry")
 var art=Cliff.new()
 var run=[[12.5,14.5],[13.5,14.5]]
 var grass=art.build(run,0).surface_get_arrays(0)
 var snow=art.build(run,3).surface_get_arrays(0)
 var desert=art.build(run,2).surface_get_arrays(0)
 check(grass[Mesh.ARRAY_VERTEX]==snow[Mesh.ARRAY_VERTEX] and grass[Mesh.ARRAY_VERTEX]==desert[Mesh.ARRAY_VERTEX],"Climate changed cliff geometry")
 check(grass[Mesh.ARRAY_COLOR]!=snow[Mesh.ARRAY_COLOR] and desert[Mesh.ARRAY_COLOR]!=snow[Mesh.ARRAY_COLOR],"Climate supplied no distinct art tint")
 var texture=Cliff.detail_image()
 check(texture!=null and texture.get_size()==Vector2i(128,128) and texture.has_mipmaps(),"Original stone texture missing or without mips")
 if texture:
  var bytes=texture.get_data()
  var lo=255
  var hi=0
  for i in range(0,128*128*3,3):
   lo=mini(lo,bytes[i])
   hi=maxi(hi,bytes[i])
  check(hi-lo>=20,"Stone texture flattened to solid paint")
 var parent=Node3D.new()
 var f=preload("res://figures.gd").new()
 var a=f.ridge(parent,run,0)
 var b=f.ridge(parent,run,3)
 check(a is MeshInstance3D and b is MeshInstance3D and parent.get_child_count()==2 and a.get_child_count()==0 and b.get_child_count()==0,"Cliff renderer added non-visual nodes")
 check(a.material_override==b.material_override and a.material_override.albedo_texture!=null,"Cliff runs did not share the original detail material")
 parent.free()
 if not failures:print("Pass: connected/reversed cliff caps, exact occupied visual footprint, turns and gaps, climate art only, no collision nodes, shared mipmapped cliff material")
 quit(1 if failures else 0)
