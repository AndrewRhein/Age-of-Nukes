extends SceneTree
# Native source inspection. Writes actual mesh arrays/texture, not a game screenshot.
# Works on both parent source and revised renderer, so no hand-reconstructed baseline.
func _init():
 var output=""
 for arg in OS.get_cmdline_user_args():
  if arg.begins_with("--output-dir="):output=arg.substr(13)
 if not output.is_absolute_path() or DirAccess.make_dir_recursive_absolute(output)!=OK:
  printerr("Provide --output-dir=/absolute/review")
  quit(1)
  return
 var fixtures=[
  ["straight",[[12.5,14.5],[13.5,14.5],[14.5,14.5],[15.5,14.5],[16.5,14.5]],0],
  ["turn",[[12.5,14.5],[13.5,14.5],[14.5,14.5],[14.5,15.5],[14.5,16.5]],0],
  ["stair",[[12.5,14.5],[13.5,14.5],[13.5,15.5],[14.5,15.5],[14.5,16.5],[15.5,16.5]],3],
  ["gap",[[12.5,14.5],[13.5,14.5],[15.5,14.5],[16.5,14.5]],2]
 ]
 var records=[]
 var texture_saved=false
 for fixture in fixtures:
  var parent=Node3D.new()
  var figures=preload("res://figures.gd").new()
  var new_style=false
  for method in figures.get_method_list():
   if method.name=="ridge":new_style=method.args.size()>=3
  if new_style:figures.callv("ridge",[parent,fixture[1],fixture[2]])
  else:figures.callv("ridge",[parent,fixture[1]])
  if parent.get_child_count()!=1 or not parent.get_child(0) is MeshInstance3D:
   printerr("Unexpected cliff source node ",fixture[0])
   quit(1)
   return
  var node=parent.get_child(0)
  var mesh=node.mesh
  var arrays=mesh.surface_get_arrays(0)
  var vertices=[]
  var normals=[]
  var colors=[]
  var uv=[]
  var indexes=arrays[Mesh.ARRAY_INDEX]
  if indexes==null or indexes.is_empty():
   indexes=range(arrays[Mesh.ARRAY_VERTEX].size())
  for idx in indexes:
   var p=arrays[Mesh.ARRAY_VERTEX][idx]
   var n=arrays[Mesh.ARRAY_NORMAL][idx]
   var c=arrays[Mesh.ARRAY_COLOR][idx]
   var u=Vector2.ZERO
   if arrays[Mesh.ARRAY_TEX_UV]!=null and not arrays[Mesh.ARRAY_TEX_UV].is_empty():u=arrays[Mesh.ARRAY_TEX_UV][idx]
   vertices.append([p.x,p.y,p.z])
   normals.append([n.x,n.y,n.z])
   colors.append([c.r,c.g,c.b,c.a])
   uv.append([u.x,u.y])
  if vertices.is_empty():
   printerr("Empty cliff source mesh")
   quit(1)
   return
  var textured=node.material_override.albedo_texture!=null
  if textured and not texture_saved:
   var image=node.material_override.albedo_texture.get_image()
   if image.save_png(output.path_join("cliff-detail.png"))!=OK:
    printerr("Cannot save actual cliff detail texture")
    quit(1)
    return
   texture_saved=true
  records.append({"name":fixture[0],"run":fixture[1],"style":fixture[2],"vertices":vertices,"normals":normals,"colors":colors,"uv":uv,"textured":textured})
  print(fixture[0],": ",vertices.size()/3," actual triangles")
  parent.free()
 var file=FileAccess.open(output.path_join("cliff-meshes.json"),FileAccess.WRITE)
 if not file:
  printerr("Cannot write review records")
  quit(1)
  return
 file.store_string(JSON.stringify({"version":1,"models":records,"source":"actual native Godot cliff source mesh arrays"}))
 file.close()
 print("Pass: exported ",records.size()," actual native cliff fixtures")
 quit(0)
