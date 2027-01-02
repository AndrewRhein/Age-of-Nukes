extends SceneTree
const Visuals=preload("res://visuals.gd")
func _init():run.call_deferred()
func angle_for(i):return TAU*float(i)/16.
func run():
 var scene=Node3D.new();root.add_child(scene)
 var atlas=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var img=Image.create_empty(16,16,false,Image.FORMAT_RGBA8);img.fill(Color.WHITE)
 var texture=ImageTexture.create_from_image(img)
 var textures={}
 for k in ["horse","cow","sheep","wolf","cave"]:
  assert(atlas.catalog.has(k))
  for look in atlas.catalog[k].skins:textures[look.texture]=texture
 var material=StandardMaterial3D.new()
 var source={"surface_edges":"smooth","db":atlas,"textures":textures,"meshes":[],"nation_art":{},"nature_mask":BitMap.new(),"nature_frame":Vector2i(1,1),"nature":{},"base_palette":[Color.WHITE],"base_mats":[],"shades":[material,material],"burnt":null,"assignments":{},"unit_models":{},"detailed_nature":false}
 var vis=Visuals.new(scene,source)
 var rows=[];var id=0
 for k in ["horse","cow","sheep","wolf"]:
  for i in 16:
   id+=1;rows.append({"id":id,"k":k,"x":float(i*3),"y":float(id),"angle":angle_for(i),"move":false,"food":0})
 rows.append({"id":999,"k":"cave","x":1.,"y":2.,"angle":0.,"move":false,"food":0})
 # Actual baked atlas direction count and real native material-sheet frame.
 vis.wildlife(rows,.1,0.)
 for v in rows:
  if v.k=="cave":continue
  var a=vis.animals[v.id];var expected=posmod(roundi(float(v.angle)*16./TAU),16)
  assert(is_equal_approx(a.yaw,float(v.angle)))
  assert(posmod(int(a.frame),16)==expected,"Wrong neutral heading "+str(v))
  var rect=a.sprite.material_override.get_shader_parameter("rect")
  assert(is_equal_approx(rect.x,float(expected)/16.))
 # Update all through directional turns and interpolation, then resting.
 for v in rows:
  if v.k=="cave":continue
  v.angle=fposmod(float(v.angle)+PI*.5,TAU);v.x+=cos(v.angle);v.y+=sin(v.angle);v.move=true
 for j in 90:vis.wildlife(rows,.1,float(j)*.1)
 for v in rows:
  if v.k=="cave":continue
  var a=vis.animals[v.id];var expected=posmod(roundi(float(v.angle)*16./TAU),16)
  assert(absf(angle_difference(a.yaw,float(v.angle)))<.001)
  assert(posmod(int(a.frame),16)==expected)
  v.move=false;v.food=12
 vis.wildlife(rows,.1,10.)
 for v in rows:
  if v.k=="cave":continue
  var a=vis.animals[v.id];assert(int(a.pose)==int(atlas.catalog[v.k].clips.rest));assert(posmod(int(a.frame),16)==posmod(roundi(float(v.angle)*16./TAU),16))
 assert(vis.animals[999].node.position==Vector3(1,0,2))
 # Native camera projection follows the same +X,+Z screen basis as photo.mjs.
 var camera=Camera3D.new();scene.add_child(camera);camera.projection=Camera3D.PROJECTION_ORTHOGONAL;camera.size=40.;camera.position=Vector3(20,16.3299,20);camera.look_at(Vector3.ZERO)
 for i in 16:
  var a=angle_for(i);var delta=camera.unproject_position(Vector3(cos(a),0,sin(a)))-camera.unproject_position(Vector3.ZERO)
  var expected=Vector2(cos(a)-sin(a),.5*(cos(a)+sin(a)))
  assert(delta.normalized().dot(expected.normalized())>.999)
 print("Pass: actual native wildlife material frames, 16 headings each horse/cow/sheep/wolf, moving/interpolated/rest headings, cave unchanged, native camera basis; baked atlas metadata (pixel artwork unavailable in source checkout)")
 scene.queue_free();await process_frame;quit(0)
