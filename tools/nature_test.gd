extends SceneTree

# Use the real plant and sheet paths with a tiny stand-in texture. No full art bake.
class Field extends "res://visuals.gd":
 func _init():
  scene=Node3D.new()
  shades=[null,null]
  palette=[Color.WHITE]
  var img=Image.create_empty(208,208,false,Image.FORMAT_L8)
  fog=ImageTexture.create_from_image(img)
  textures.nature=fog

var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)

func check_wells(field):
 var tile=Vector2i(17,22)
 field.visibility=Image.create_empty(208,208,false,Image.FORMAT_L8)
 field.visibility.set_pixelv(tile,Color.WHITE)
 var deposit=[17.5,22.5,4800.,4800.]
 field.update_wells([deposit])
 var rig=field.wells[tile]
 check(rig.root.position.is_equal_approx(Vector3(17.5,.009,22.5)),"Misaligned oil field")
 check(rig.body.layers==1 and rig.body.material_override==field.grove.material,"Oil outline or fog")
 var full=rig.body.mesh
 var stages={}
 for pair in [[4800,3],[3201,3],[3200,2],[1601,2],[1600,1],[1,1],[0,0]]:
  deposit[2]=pair[0]
  field.update_wells([deposit])
  check(field.wells[tile].body==rig.body and rig.level==pair[1],"Reserve gauge threshold")
  var mesh=rig.body.mesh
  stages[mesh]=true
  var bounds=mesh.get_aabb()
  check(bounds.position.x>=-1.5 and bounds.position.z>=-1.5 and bounds.end.x<=1.5 and bounds.end.z<=1.5,"Oil pad overflow")
  var data=mesh.surface_get_arrays(0)
  check(mesh.get_surface_count()==1 and data[Mesh.ARRAY_VERTEX].size()<=1800,"Oil geometry budget")
  var gold=0
  for c in data[Mesh.ARRAY_COLOR]:
   if c.a!=0.:
    check(false,"Wellhead bends in the wind")
    break
   if c.r>.95 and c.g>.6 and c.b<.3:gold+=1
  check(gold==36*pair[1],"Gauge does not match stock")
 check(stages.size()==4 and rig.body.mesh.get_aabb().end.y<.3,"Missing sealed well")
 field.visibility.set_pixelv(tile,Color8(108,108,108))
 field.update_wells([])
 check(field.wells.has(tile) and rig.level==0,"Forgot last observed well under fog")
 field.visibility.set_pixelv(tile,Color.WHITE)
 deposit[2]=4800
 field.update_wells([deposit])
 check(rig.body.mesh==full,"Replay failed to restore full well")
 field.update_wells([])
 check(field.wells.is_empty() and rig.root.is_queued_for_deletion(),"Wellhead overlaps visible pump")
 field.update_wells([deposit])
 field.visibility.fill(Color.WHITE)
 field.update_wells([[17.5,22.5,0.,4800.],[7.5,8.5,1200.,4800.]],true)
 check(field.wells[tile].level==0 and field.wells.size()==2,"Missing full vision wells")
 field.update_wells([[7.5,8.5,1200.,4800.]],true)
 field.visibility.fill(Color.BLACK)
 field.update_wells([])
 check(field.wells.keys()==[tile] and field.wells[tile].level==3,"Did not restore scouted gauge after full vision")
 field.visibility.fill(Color.WHITE)
 field.update_wells([[17.5,22.5,0.,4800.]],true)
 field.update_wells([])
 check(field.wells.is_empty(),"Restored an obsolete well in current sight")

func _init():
 var book=JSON.parse_string(FileAccess.get_file_as_string("res://data/nature-sprites.json"))
 var field=Field.new()
 var fog=field.fog
 var grove=preload("res://nature.gd").new(fog)
 var start=Time.get_ticks_usec()
 var peak=0
 var count=0
 for key in book.kinds:
  var kind=int(key)
  var previous=INF
  for stage in book.kinds[key].size():
   var label=book.names[key]+" "+str(kind)+" stage "+str(stage)
   var mesh=grove.model(kind,stage)
   var bounds=mesh.get_aabb()
   var data=mesh.surface_get_arrays(0)
   var verts=data[Mesh.ARRAY_VERTEX]
   var triangles=verts.size()/3
   peak=maxi(triangles,peak)
   count+=1
   check(triangles>0 and triangles<=1800 and mesh.get_surface_count()==1,label+" geometry budget")
   var node=[count,11.5,12.5,kind,1.,0 if kind==10 else (2 if kind==8 else 1),stage]
   field.plant(node)
   var rig=field.objs[count]
   var body=rig.img
   var original=body.transform
   check(verts==body.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX],label+" seed changed")
   check(body.layers==1 and body.material_override==field.grove.material,label+" silhouette or shader")
   field.detailed_nature=false
   field.plant(node)
   var rect=body.material_override.get_shader_parameter("rect")
   var slot=roundi(rect.x*book.cols)+roundi(rect.y*book.rows)*int(book.cols)
   check(body.mesh==field.quad and slot==int(book.kinds[key][stage]),label+" distant frame")
   field.detailed_nature=true
   field.plant(node)
   check(body.mesh==field.grove.model(kind,stage) and body.transform.is_equal_approx(original),label+" zoom changed pose")
   check(rig.root.position==Vector3(11.5,0.,12.5) and rig.root.get_child_count()==2,label+" placement")
   check(mesh==grove.model(kind,stage),label+" cache miss")
   check(bounds.position.y>=-.21 and bounds.position.y<.01 and bounds.end.y<=3.,label+" off ground")
   check(bounds.size.x<3. and bounds.size.z<3.,label+" too wide")
   for normal in data[Mesh.ARRAY_NORMAL]:
    if not normal.is_finite() or normal.length_squared()<.98:
     check(false,label+" invalid normal")
     break
   if kind==10:
    var fruit=0
    for c in data[Mesh.ARRAY_COLOR]:
     if c.r>.75 and c.g<.35:fruit+=1
    check(fruit>0 and fruit<previous,label+" fruit count")
    previous=fruit
   else:
    check(bounds.end.y<previous,label+" did not shrink")
    if stage and kind!=8:check(bounds.end.y<.35,label+" standing after cut")
    previous=bounds.end.y
 check(grove.models.size()==count,"Missing nature stages")
 check(grove.material.get_shader_parameter("sight")==fog,"Lost battlefield visibility")
 print("Built ",count," shared nature meshes twice in ",(Time.get_ticks_usec()-start)/1000," ms, peak ",peak," triangles")
 check_wells(field)
 field.scene.free()
 if not failures:print("Pass: oil gauges, dry caps, fog memory and replay")
 quit(1 if failures else 0)
