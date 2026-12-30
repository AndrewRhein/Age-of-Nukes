extends SceneTree

# Real native renderer review, not a match or a simulated screenshot.
# Run with a display/rendering driver (e.g. Xorg), not --headless:
# godot --path . --script tools/nature_render_review.gd -- --output-dir=/tmp/nature-gpu-review
class ReviewField extends "res://visuals.gd":
 func _init():
  scene=Node3D.new()
  shadow_plane.size=Vector2.ONE
  shades=[null,null]
  palette=[Color.WHITE]
  var img=Image.create_empty(208,208,false,Image.FORMAT_L8)
  img.fill(Color.WHITE)
  fog=ImageTexture.create_from_image(img)
  load_nature()
  crowd=preload("res://crowd.gd").new(self)
  scene.add_child(crowd)

func _init():
 call_deferred("run")

func output_path()->String:
 for arg in OS.get_cmdline_user_args():
  if arg.begins_with("--output-dir="):return arg.substr(13)
 return ""

func capture(view:SubViewport,path:String,anchors:Array)->bool:
 # Let the actual MultiMesh/texture bindings reach the rendering server.
 for i in 3:
  await process_frame
  await RenderingServer.frame_post_draw
 var image=view.get_texture().get_image()
 if not image or image.is_empty():
  printerr("Renderer supplied no captured image")
  return false
 # A nonempty image can still be a clear frame. Verify real draw variation.
 var base=image.get_pixel(20,image.get_height()-20)
 for i in anchors.size():
  var at:Vector2=anchors[i]
  var variation=0
  # Sample only the actual resource region above/beside its anchor,
  # never the caption placed below it. Require a colored difference
  # from the bare grass rather than simply counting darker shadows.
  for y in range(maxi(0,int(at.y)-175),mini(image.get_height(),int(at.y)+10),4):
   for x in range(maxi(0,int(at.x)-100),mini(image.get_width(),int(at.x)+100),4):
    var c=image.get_pixel(x,y)
    var chroma=absf(c.r*base.g-c.g*base.r)+absf(c.b*base.g-c.g*base.b)
    if chroma>.007 and absf(c.r-base.r)+absf(c.g-base.g)+absf(c.b-base.b)>.10:variation+=1
  if variation<3:
   printerr("No visible colored resource pixels at stage index ",i)
   return false
 if image.save_png(path)!=OK:
  printerr("Cannot save native review image ",path)
  return false
 return true

func run():
 if DisplayServer.get_name()=="headless":
  printerr("Native review needs an actual display/rendering driver, not --headless")
  quit(1)
  return
 var output=output_path()
 if not output.is_absolute_path():
  printerr("Provide --output-dir=/absolute/review")
  quit(1)
  return
 if DirAccess.make_dir_recursive_absolute(output)!=OK:
  printerr("Cannot create review directory")
  quit(1)
  return
 var near_path=output.path_join("nature-near-native.png")
 var far_path=output.path_join("nature-far-native.png")
 if FileAccess.file_exists(near_path) or FileAccess.file_exists(far_path):
  printerr("Review outputs already exist. Choose a fresh output directory.")
  quit(1)
  return
 RenderingServer.global_shader_parameter_set("map_edge",208.)
 var view=SubViewport.new()
 view.size=Vector2i(1600,1000)
 view.own_world_3d=true
 view.render_target_update_mode=SubViewport.UPDATE_ALWAYS
 view.msaa_3d=Viewport.MSAA_2X
 root.add_child(view)
 var field=ReviewField.new()
 view.add_child(field.scene)
 var center=Vector3(60.,0.,60.)
 var ground=MeshInstance3D.new()
 var tile=PlaneMesh.new()
 tile.size=Vector2(100.,100.)
 ground.mesh=tile
 var grass=StandardMaterial3D.new()
 grass.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 grass.albedo_color=Color("4d673e")
 ground.material_override=grass
 field.scene.add_child(ground)
 ground.position=center-Vector3.UP*.025
 var camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.keep_aspect=Camera3D.KEEP_HEIGHT
 camera.size=17.5
 camera.far=1000.
 field.scene.add_child(camera)
 camera.position=center+Vector3(1.,.81649658,1.)*100.
 camera.look_at(center)
 camera.make_current()
 var canvas=CanvasLayer.new()
 view.add_child(canvas)
 var heading=Label.new()
 heading.position=Vector2(24,12)
 heading.add_theme_font_size_override("font_size",23)
 canvas.add_child(heading)
 var right=Vector3(1.,0.,-1.).normalized()
 var down=Vector3(1.,0.,1.).normalized()
 var nodes=[]
 var anchors=[]
 for key in field.nature.kinds:
  var kind=int(key)
  for stage in field.nature.kinds[key].size():
   var count=nodes.size()
   var at=center+right*(float(count%7)-3.)*4.1+down*((float(floori(float(count)/7.))-1.5)*7.2+1.8)
   var node=[500+count,at.x,at.z,kind,1.,2 if kind==8 else (0 if kind==10 else 1),stage]
   nodes.append(node)
   var label=Label.new()
   label.text="%s %s / stage %s"%[field.nature.names[key],key,stage]
   label.add_theme_font_size_override("font_size",15)
   label.size=Vector2(210,24)
   label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
   var anchor=camera.unproject_position(at)
   anchors.append(anchor)
   label.position=anchor+Vector2(-105,15)
   canvas.add_child(label)
 if nodes.size()!=28:
  printerr("Unexpected resource stage count ",nodes.size())
  quit(1)
  return
 field.detailed_nature=true
 for node in nodes:field.plant(node)
 heading.text="NEAR — actual Godot shared meshes + painted material | source asset review"
 if not (await capture(view,near_path,anchors)):
  quit(1)
  return
 field.detailed_nature=false
 for node in nodes:field.plant(node)
 heading.text="FAR — actual Godot production atlas batch | source asset review"
 if not (await capture(view,far_path,anchors)):
  quit(1)
  return
 print("Native actual near/far resource review saved (28 stages each), renderer: ",RenderingServer.get_video_adapter_name())
 print(near_path)
 print(far_path)
 quit(0)
