extends SceneTree
# Cliff meshes: whole, cheap, on their tiles, and sharing the ground's fog.
const Cliffs=preload("res://cliffs.gd")
var failures=0
func check(ok,text):
 if not ok:
  failures+=1
  push_error(text)
func line(x,y,count,turn=99):
 var out=[]
 var p=Vector2(x,y)
 for i in count:
  out.append([p.x,p.y])
  p+=Vector2.DOWN if i>=turn else Vector2.RIGHT
 return out
func _init():
 var world=Node3D.new()
 root.add_child(world)
 var land=MeshInstance3D.new()
 var plane=PlaneMesh.new()
 plane.size=Vector2(208,208)
 land.mesh=plane
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://map.gdshader")
 var fog=ImageTexture.create_from_image(Image.create_empty(8,8,false,Image.FORMAT_L8))
 mat.set_shader_parameter("visibility_map",fog)
 mat.set_shader_parameter("climate",3)
 land.material_override=mat
 world.add_child(land)
 var runs=[]
 for i in 30:runs.append(line(12.5+(i%5)*38,12.5+(i/5)*32,30,12+i%9))
 var t=Time.get_ticks_usec()
 var made=Cliffs.build(world,runs)
 var cost=(Time.get_ticks_usec()-t)/1000.
 var tris=0
 for item in made:
  tris+=item.mesh.surface_get_array_index_len(0)/3
  for v in item.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
   if not v.is_finite() or v.y<0. or v.y>2.05:
    check(false,"Vertex outside the modest height range "+str(v))
    break
 check(made.size()<=50,"Too many draw calls: "+str(made.size()))
 check(tris<250000,"Too many triangles: "+str(tris))
 var rock=made[0].material_override
 check(rock.get_shader_parameter("sight")==fog and rock.get_shader_parameter("climate")==3 and rock.get_shader_parameter("span")==208.,"Ground fog or climate not shared")
 # A turning run covers each blocked tile and stays off open ground.
 var run=line(50.5,50.5,16,8)
 var one=Cliffs.build(world,[run])
 check(one.size()==2,"One run is one wall and one shadow")
 var verts=one[0].mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
 for tile in run:
  var covered=false
  for v in verts:
   if v.y>.5 and Vector2(v.x,v.z).distance_to(Vector2(tile[0],tile[1]))<.75:covered=true
  check(covered,"Bare blocked tile "+str(tile))
 for v in verts:
  var near=99.
  for tile in run:near=minf(near,Vector2(v.x,v.z).distance_to(Vector2(tile[0],tile[1])))
  if near>1.35:
   check(false,"Rock on open ground "+str(v))
   break
 check(Cliffs.build(world,[]).is_empty() and Cliffs.build(world,[[]]).is_empty(),"Empty runs")
 check(Cliffs.build(world,[[[4.5,4.5]]]).size()==2,"Single tile")
 check(Cliffs.pieces([[4.5,4.5],[5.5,4.5],[9.5,4.5]]).size()==2,"Gap not split")
 preload("res://figures.gd").new().ridge(world,run)
 if not failures:print("Pass: 30 runs of 30 tiles in ",cost," ms, ",made.size()," meshes, ",tris," triangles; tiles covered, fog and climate shared")
 quit(1 if failures else 0)
