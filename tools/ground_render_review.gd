extends SceneTree
# Real Godot map shader review on a disclosed synthetic terrain fixture.
# Requires an authorized display/rendering backend. No game screenshot or FPS.
const Ground=preload("res://terrain.gd")
const Mood=preload("res://atmosphere.gd")

func _init():
 call_deferred("run")

func capture(view:SubViewport,path:String)->Image:
 for i in 4:
  await process_frame
  await RenderingServer.frame_post_draw
 var image=view.get_texture().get_image()
 if not image or image.is_empty() or image.save_png(path)!=OK:return null
 return image

func run():
 if DisplayServer.get_name()=="headless":
  printerr("Actual native terrain render requires a display/rendering driver")
  quit(1)
  return
 var output=""
 for arg in OS.get_cmdline_user_args():
  if arg.begins_with("--output-dir="):output=arg.substr(13)
 if not output.is_absolute_path() or DirAccess.make_dir_recursive_absolute(output)!=OK:
  printerr("Provide --output-dir=/absolute/review")
  quit(1)
  return
 var bank=Ground.load_ground()
 var grain=load("res://art/grass.webp")
 if not bank or not grain:
  printerr("Missing actual ground source or detail texture")
  quit(1)
  return
 var n=208
 var land=Image.create_empty(n,n,false,Image.FORMAT_L8)
 for z in n:
  for x in n:
   # Disclosed visual fixture, not a game or generated match.
   var shore=27.+11.*sin(z*.047)+6.*sin(z*.115)
   var raw=clampf((x-shore)*.06+.5,.18,.88)
   land.set_pixel(x,z,Color(raw,raw,raw))
 var hills=Image.create_empty(n,n,false,Image.FORMAT_RG8)
 hills.fill(Color(.5,.5,0.))
 var fog=Image.create_empty(n,n,false,Image.FORMAT_L8)
 fog.fill(Color.WHITE)
 fog.generate_mipmaps()
 RenderingServer.global_shader_parameter_set("map_edge",float(n))
 Mood.apply("daylight")
 var view=SubViewport.new()
 view.size=Vector2i(1280,720)
 view.own_world_3d=true
 view.render_target_update_mode=SubViewport.UPDATE_ALWAYS
 root.add_child(view)
 var surface=MeshInstance3D.new()
 var plane=PlaneMesh.new()
 plane.size=Vector2(n,n)
 surface.mesh=plane
 var material=ShaderMaterial.new()
 material.shader=preload("res://map.gdshader")
 material.set_shader_parameter("land",ImageTexture.create_from_image(land))
 material.set_shader_parameter("hills",ImageTexture.create_from_image(hills))
 material.set_shader_parameter("visibility_map",ImageTexture.create_from_image(fog))
 material.set_shader_parameter("ground",grain)
 material.set_shader_parameter("materials",bank)
 surface.material_override=material
 view.add_child(surface)
 surface.position=Vector3(n*.5,0.,n*.5)
 var camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.keep_aspect=Camera3D.KEEP_HEIGHT
 camera.far=1000.
 view.add_child(camera)
 var center=Vector3(75.,0.,104.)
 camera.position=center+Vector3(1.,.81649658,1.)*150.
 camera.look_at(center)
 camera.make_current()
 var previous_colors=[]
 for climate in 4:
  material.set_shader_parameter("climate",climate)
  for mode in 2:
   camera.size=32. if mode==0 else 170.
   var name="ground-%d-%s-native.png"%[climate,"close" if mode==0 else "strategic"]
   var path=output.path_join(name)
   if FileAccess.file_exists(path):
    printerr("Choose fresh native review output directory")
    quit(1)
    return
   var image=await capture(view,path)
   if not image:
    printerr("Native renderer provided no image")
    quit(1)
    return
   # At close center, a sample patch is inland and wholly visible.
   if mode==0:
    var sum=Vector3.ZERO
    var variation=0.
    var first=image.get_pixel(640,360)
    for y in range(320,401,8):
     for x in range(600,681,8):
      var c=image.get_pixel(x,y)
      sum+=Vector3(c.r,c.g,c.b)
      variation+=absf(c.r-first.r)+absf(c.g-first.g)+absf(c.b-first.b)
    previous_colors.append(sum/121.)
    if variation<.6:
     printerr("Native terrain fixture is blank or lacks texture in climate ",climate)
     quit(1)
     return
 if previous_colors[0].distance_to(previous_colors[3])<.15:
  printerr("Actual map shader did not visibly distinguish grass and snow")
  quit(1)
  return
 print("Native map shader fixture rendered all four climates at two camera scales; adapter: ",RenderingServer.get_video_adapter_name())
 quit(0)
