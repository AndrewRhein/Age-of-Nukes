extends SceneTree
const Visuals=preload("res://visuals.gd")
const Ground=preload("res://terrain.gd")
var failures=0
func check(value,why):
 if not value:
  printerr(why)
  failures+=1
func _initialize():
 call_deferred("run")
func run():
 var scene=Node3D.new()
 root.add_child(scene)
 # The editor constructor shares the host's assets, but this test only needs
 # its real shader/material/cache code. Tiny texture stubs avoid art loading.
 var image=Image.create_empty(2,2,false,Image.FORMAT_RGBA8)
 image.fill(Color.WHITE)
 var tex=ImageTexture.create_from_image(image)
 var source={"surface_edges":"smooth","db":{"types":{}},"textures":{"grass":tex,"ground_atlas":tex},"meshes":[],"nation_art":{},"nature_mask":BitMap.new(),"nature_frame":Vector2i.ONE,"nature":{},"base_palette":[],"base_mats":[],"shades":[],"burnt":null,"assignments":null,"unit_models":{},"detailed_nature":false}
 var vis=Visuals.new(scene,source)
 vis.resize_map(112)
 var raw=PackedByteArray()
 raw.resize(112*112)
 raw.fill(200)
 var mat=vis.editor_terrain_material(raw,Ground.style({},"grass"))
 var land=mat.get_shader_parameter("land")
 var hills=mat.get_shader_parameter("hills")
 var count=vis.editor_terrain_rebuilds
 check(count==1 and land!=null and hills!=null,"Initial geometry missing")
 var appearance=PackedByteArray()
 appearance.resize(raw.size())
 appearance.fill(4)
 for name in ["snow","dead_grass","desert","grass"]:
  var paint=Ground.style({},name)
  check(vis.editor_terrain_material(raw,paint,mat,appearance)==mat,"Material replaced on climate edit")
  check(mat.get_shader_parameter("land")==land and mat.get_shader_parameter("hills")==hills and mat.get_shader_parameter("climate")==paint[0],"Climate edit changed geometry or failed tint")
  check(vis.editor_terrain_rebuilds==count and vis.hills_usec==0,"Climate edit rebuilt relief")
 check(mat.get_shader_parameter("has_authored_surface")==true,"Appearance layer missing")
 var edited=raw.duplicate()
 edited[0]=100
 vis.editor_terrain_material(edited,Ground.style({},"snow"),mat)
 check(vis.editor_terrain_rebuilds==count+1 and mat.get_shader_parameter("land")!=land and mat.get_shader_parameter("hills")!=hills,"Actual terrain edit did not invalidate geometry")
 check(mat.get_shader_parameter("has_authored_surface")==false,"Cleared appearance still active")
 vis.editor_terrain_material(raw,Ground.style({},"desert"),mat)
 check(vis.editor_terrain_rebuilds==count+1 and mat.get_shader_parameter("land")==land and mat.get_shader_parameter("hills")==hills,"Undo did not reuse exact accepted geometry")
 # A map of another dimension must not reuse texture references; old
 # entries remain bounded by the existing three-entry LRU.
 vis.resize_map(208)
 var large=PackedByteArray()
 large.resize(208*208)
 large.fill(200)
 var other=vis.editor_terrain_material(large,Ground.style({},"grass"))
 check(vis.editor_terrain_rebuilds==count+2 and other.get_shader_parameter("land")!=land,"Dimension change did not invalidate geometry")
 var changed=large.duplicate()
 changed[0]=140
 vis.editor_terrain_material(changed,Ground.style({},"grass"),other)
 check(vis.editor_terrain_cache.size()==3 and vis.editor_terrain_order.size()==3,"Cache did not stay bounded")
 scene.queue_free()
 if failures==0:print("Pass: actual editor material climate-only reuse, edit, undo, appearance independence, resize and bounded LRU")
 quit(1 if failures else 0)
