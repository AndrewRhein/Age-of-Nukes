extends SceneTree
# Native exact geometry/material checks on real map ridge packets.
const F=preload("res://figures.gd")
# Exact former ridge renderer; benchmark only the actual native construction
# phase at the existing map entry call site, never infer GPU/FPS.
class ReferenceRidge extends F:
 func ridge(parent,run):
  var rng=RandomNumberGenerator.new()
  rng.seed=int(run[0][0]*137+run[0][1])
  var rock=Color("837364")
  for pt in run:
   var base=Vector3(pt[0],0.,pt[1])
   var h=1.25+.13*sin(pt[0]*.46+pt[1]*.5)
   for i in 6:
    var ang=TAU*i/6.
    var offset=Vector3(cos(ang),0,sin(ang))
    var tall=h+rng.randf_range(-.22,.11)
    var tint=rock.lerp(Color("493e38"),rng.randf()*.63)
    part(tint,base+offset*.29+Vector3.UP*tall*.42,Vector3(.54,tall,.53),rng.randf_range(-.17,.17),true)
    part(tint.lightened(.14),base+offset*.25+Vector3.UP*tall*.91,Vector3(.61,.34,.51))
    part(tint,base+offset*rng.randf_range(.46,.72),Vector3(.41,.49,.38))
  return finish(parent)

func stats(a):
 a.sort();return [a[a.size()/2],a[ceili(a.size()*.95)-1]]
func profile(record):
 var samples=[[],[]];var counts=[0,0]
 for round in 8:
  for j in 2:
   var i=(j+round)%2
   var stage=Node3D.new();root.add_child(stage)
   var script=[ReferenceRidge,F][i]
   var t=Time.get_ticks_usec()
   for ridge in record.runs:script.new().ridge(stage,ridge)
   var elapsed=Time.get_ticks_usec()-t
   if round>0:samples[i].append(elapsed)
   if round==0:
    for child in stage.get_children():counts[i]+=child.mesh.surface_get_array_len(0)
   stage.free()
 print(record.map,"/",record.n," ridges=",record.runs.size()," vertices=",counts," native ridge-entry CPU usec p50/p95 ",stats(samples[0])," -> ",stats(samples[1]))

var failed=0
func check(ok:bool,reason:String):
 if not ok:
  failed+=1
  printerr("Ridge QA: "+reason)
func inspect(run,stage):
 var cells={}
 for p in run:cells[Vector2i(floori(p[0]),floori(p[1]))]=true
 var item=F.new().ridge(stage,run)
 check(item!=null and item.mesh.get_surface_count()==1,"one mesh/surface per actual ridge")
 var data=item.mesh.surface_get_arrays(0)
 check(data[Mesh.ARRAY_VERTEX].size()==cells.size()*6*F.RIDGE_STEPS*F.RIDGE_STEPS,"exact native occupied tile coverage")
 check(item.material_override.vertex_color_use_as_albedo,"exposed rock vertex palette")
 var points={}
 var high=0.
 for i in data[Mesh.ARRAY_VERTEX].size():
  var v=data[Mesh.ARRAY_VERTEX][i]
  check(v.is_finite() and v.y>=0. and data[Mesh.ARRAY_NORMAL][i].is_finite(),"finite terrain vertex/normal")
  check(data[Mesh.ARRAY_NORMAL][i].y>=0.,"clockwise visible top faces")
  var key=Vector2(v.x,v.z)
  if points.has(key):check(is_equal_approx(points[key],v.y),"no elevation discontinuity at identical coordinate")
  points[key]=v.y
  high=maxf(high,v.y)
  # A positive-height point must remain inside a logical ridge footprint.
  if v.y>.00001:
   for ox in [-.00001,.00001]:
    for oz in [-.00001,.00001]:
     check(cells.has(Vector2i(floori(v.x+ox),floori(v.z+oz))),"no raised vertex beyond exact occupied cells")
 check(high>.5 and high<2.,"natural relief without terrain-height change")
 # Every exposed cardinal edge and concave corner must meet ground.
 for tile in cells:
  for dir in [Vector2i.LEFT,Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN]:
   if cells.has(tile+dir):continue
   for n in F.RIDGE_STEPS+1:
    var offset=Vector2(float(n)/F.RIDGE_STEPS,0.) if dir.y else Vector2(0.,float(n)/F.RIDGE_STEPS)
    offset+=Vector2(maxi(dir.x,0),maxi(dir.y,0))
    var key=Vector2(tile)+offset
    check(points.has(key) and absf(points.get(key,1.))<.00001,"natural ground blend at exact occupied boundary")
 # A second native generation creates exact geometry and palette, no RNG leak.
 var other=F.new().ridge(stage,run)
 check(data==other.mesh.surface_get_arrays(0),"deterministic vertex geometry/material")
 check(is_same(item.material_override,other.material_override),"shared immutable material")
 check(item.material_override.uv1_triplanar and item.material_override.albedo_texture.get_width()==128,"native seamless rock material projection")
 item.free();other.free()
func _initialize():
 var path=OS.get_environment("AON_CLIFF_FIXTURE")
 var records=JSON.parse_string(FileAccess.get_file_as_string(path))
 check(records is Array and records.size()==8,"actual ordinary map fixture")
 var stage=Node3D.new();root.add_child(stage)
 check(F.new().ridge(stage,[])==null,"empty ridge safe")
 for run in [[[1.5,2.5]],[[1.5,2.5],[1.5,3.5],[2.5,3.5],[3.5,3.5],[3.5,4.5]],[[1.5,2.5],[2.5,3.5]],[[1.5,2.5],[1.5,2.5]]]:inspect(run,stage)
 for record in records:
  check(record.runs.size()>0,"ordinary ridge map has actual runs")
  var total=0
  for run in record.runs:
   inspect(run,stage);total+=run.size()
  print("Ridge native map ",record.map," ",record.n,": ",record.runs.size()," runs/ ",total," source tiles")
 stage.free()
 if OS.get_environment("AON_CLIFF_PROFILE")=="1":
  for record in records:profile(record)
 if not failed:print("PASS actual native terrain ridge footprint, continuous seams, palette, finite faces and repeatability")
 quit(int(failed>0))
