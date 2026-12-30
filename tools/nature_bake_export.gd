extends SceneTree

# Export the actual shared nature ArrayMesh and prepared artist material
# layers. Nothing is written unless --output-dir is supplied. The paired
# offline rasterizer makes a review candidate, never overwrites game art.
func _init():
 var output=""
 for arg in OS.get_cmdline_user_args():
  if arg.begins_with("--output-dir="):output=arg.substr(13)
 if output.is_empty():
  printerr("Usage: godot --headless --script tools/nature_bake_export.gd -- --output-dir=/absolute/review")
  quit(1)
  return
 output=ProjectSettings.globalize_path(output) if output.begins_with("user://") or output.begins_with("res://") else output
 if not output.is_absolute_path():
  printerr("Provide an absolute output directory")
  quit(1)
  return
 if DirAccess.make_dir_recursive_absolute(output)!=OK:
  printerr("Cannot create export directory ",output)
  quit(1)
  return
 var fog_image=Image.create_empty(2,2,false,Image.FORMAT_L8)
 fog_image.fill(Color.WHITE)
 var grove=preload("res://nature.gd").new(ImageTexture.create_from_image(fog_image))
 var source=load(grove.PAINT_SOURCE) as Texture2D
 if not source:
  printerr("Material source unavailable")
  quit(1)
  return
 var layers=grove.prepare_paint_images(source.get_image())
 if layers.size()!=grove.PAINT_LAYERS:
  printerr("Incomplete material source")
  quit(1)
  return
 for i in layers.size():
  if layers[i].save_png(output.path_join("paint-%02d.png"%i))!=OK:
   printerr("Cannot export paint layer ",i)
   quit(1)
   return
 var grain=grove.material.get_shader_parameter("grain").get_image()
 grain.convert(Image.FORMAT_RGB8)
 if grain.save_png(output.path_join("grain.png"))!=OK:
  printerr("Cannot export fallback grain")
  quit(1)
  return
 var book=JSON.parse_string(FileAccess.get_file_as_string("res://data/nature-derived-sprites.json"))
 if not book is Dictionary:
  printerr("Missing derived nature atlas metadata")
  quit(1)
  return
 var models=[]
 for key in book.kinds:
  var kind=int(key)
  for stage in book.kinds[key].size():
   var mesh=grove.model(kind,stage)
   if mesh.get_surface_count()!=1:
    printerr("Expected one surface for ",kind,"/",stage)
    quit(1)
    return
   var d=mesh.surface_get_arrays(0)
   var vertices=[]
   var normals=[]
   var colors=[]
   var uv=[]
   var paint=[]
   for i in d[Mesh.ARRAY_VERTEX].size():
    var p=d[Mesh.ARRAY_VERTEX][i]
    var normal=d[Mesh.ARRAY_NORMAL][i]
    var color=d[Mesh.ARRAY_COLOR][i]
    var params=d[Mesh.ARRAY_TEX_UV][i]
    var layer=d[Mesh.ARRAY_TEX_UV2][i]
    vertices.append([p.x,p.y,p.z])
    normals.append([normal.x,normal.y,normal.z])
    colors.append([color.r,color.g,color.b,color.a])
    uv.append([params.x,params.y])
    paint.append(layer.x)
   models.append({"kind":kind,"stage":stage,"slot":int(book.kinds[key][stage]),"vertices":vertices,"normals":normals,"colors":colors,"uv":uv,"paint":paint})
 var records=FileAccess.open(output.path_join("nature-meshes.json"),FileAccess.WRITE)
 if not records:
  printerr("Cannot open mesh export")
  quit(1)
  return
 records.store_string(JSON.stringify({"version":1,"book":book,"models":models,"source":"native Godot shared nature model arrays"}))
 records.close()
 print("Pass: exported ",models.size()," actual nature mesh stages, ",layers.size()," paint layers and the existing atlas anchors")
 quit(0)
