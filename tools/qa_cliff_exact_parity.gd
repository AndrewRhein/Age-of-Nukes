extends SceneTree
const Current=preload("res://figures.gd")
const Reference=preload("res://tools/qa_ref_cliff_figures.gd")
func _initialize():
 var data=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_CLIFF_FIXTURE")))
 var stage=Node3D.new();root.add_child(stage)
 var total=0;var count=0;var ctx=HashingContext.new();ctx.start(HashingContext.HASH_SHA256)
 for record in data:
  for run in record.runs:
   var before=Reference.new().ridge(stage,run)
   var after=Current.new().ridge(stage,run)
   var old_arrays=before.mesh.surface_get_arrays(0)
   var new_arrays=after.mesh.surface_get_arrays(0)
   if old_arrays!=new_arrays:
    printerr("ERROR: Exact mesh array mismatch");quit(1);return
   for type in [Mesh.ARRAY_VERTEX,Mesh.ARRAY_NORMAL,Mesh.ARRAY_COLOR]:
    ctx.update(var_to_bytes(new_arrays[type]))
   total+=new_arrays[Mesh.ARRAY_VERTEX].size();count+=1
   before.free();after.free()
 var before_tex=Reference.rock_material().albedo_texture.get_image()
 var after_tex=Current.rock_material().get_shader_parameter("mineral").get_image()
 if before_tex.get_format()!=after_tex.get_format() or before_tex.get_size()!=after_tex.get_size() or before_tex.get_data()!=after_tex.get_data():
  printerr("ERROR: Exact generated mineral texture mismatch");quit(1);return
 ctx.update(after_tex.get_data())
 print("PASS exact #748 complete native ridge arrays and mineral bytes, runs=",count," vertices=",total," digest=",ctx.finish().hex_encode())
 stage.free();quit(0)
