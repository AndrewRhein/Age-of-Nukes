extends SceneTree
const Maker=preload("res://leader_figure.gd")
const Profiles=preload("res://leader_profiles.gd")
func _init():
 DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://leader_exports"))
 for i in Profiles.NAMES.size():
  var model=Maker.new().make(1001+i)
  var root_node=Node3D.new()
  root_node.name="Commander"
  root_node.add_child(model)
  model.owner=root_node
  var path="user://leader_exports/%04d-%s.glb"%[1001+i,Profiles.NAMES[i].replace(" ","-")]
  var writer=GLTFDocument.new()
  var state=GLTFState.new()
  if writer.append_from_scene(root_node,state)!=OK or writer.write_to_filesystem(state,path)!=OK:
   print("FAIL ",path)
   quit(1)
   return
  root_node.free()
  var check=GLTFDocument.new()
  var back=GLTFState.new()
  if check.append_from_file(path,back)!=OK:
   print("READ ERROR ",path)
   quit(1)
   return
  var scene=check.generate_scene(back)
  var meshes=scene.find_children("*","MeshInstance3D")
  if meshes.size()!=1 or meshes[0].mesh.get_surface_count()!=2 or not meshes[0].mesh.surface_get_material(0).albedo_texture or not meshes[0].mesh.surface_get_material(1).albedo_texture:
   print("BAD MESH ",path)
   quit(1)
   return
  scene.free()
 print("Verified all 48 embedded faces and meshes")
 quit()