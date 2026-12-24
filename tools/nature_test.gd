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
 field.scene.free()
 quit(1 if failures else 0)
