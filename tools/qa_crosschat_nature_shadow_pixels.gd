extends SceneTree
# QA-only actual batched nature stump shadows, with renderer-lit ground.
# Hide the stump mesh solely to isolate the real crowd shadow pixel result.
class Field extends "res://visuals.gd":
 func _init():
  scene=Node3D.new()
  shadow_plane.size=Vector2.ONE
  shades=[null,null]
  palette=[Color.WHITE]
  var img=Image.create_empty(208,208,false,Image.FORMAT_L8)
  img.fill(Color.WHITE)
  img.generate_mipmaps()
  fog=ImageTexture.create_from_image(img)
  load_nature()

var failures=0
func check(v,label):
 if not v:
  failures+=1
  printerr(label)
func _init():run.call_deferred()
func light_mask(kind:int):
 var img=Image.create_empty(208,208,false,Image.FORMAT_L8)
 img.fill(Color.WHITE if kind==0 else Color.BLACK)
 if kind==2:img.fill_rect(Rect2i(0,0,104,208),Color.WHITE)
 img.generate_mipmaps()
 return img
func snap():
 for i in 6:
  await process_frame
  await RenderingServer.frame_post_draw
 return root.get_texture().get_image()
func mass(reference:Image,current:Image,center:Vector2)->float:
 var total=0.0
 for y in range(int(center.y)-28,int(center.y)+29):
  for x in range(int(center.x)-28,int(center.x)+29):
   var a=reference.get_pixel(x,y)
   var b=current.get_pixel(x,y)
   total+=maxf(0.,(a.r+a.g+a.b-b.r-b.g-b.b)/3.)
 return total
func changed_bounds(before:Image,after:Image)->String:
 var minp=Vector2i(before.get_width(),before.get_height())
 var maxp=Vector2i(-1,-1)
 var count=0
 var total=0.
 for y in range(before.get_height()):
  for x in range(before.get_width()):
   var a=before.get_pixel(x,y)
   var b=after.get_pixel(x,y)
   var delta=absf(a.r-b.r)+absf(a.g-b.g)+absf(a.b-b.b)
   if delta>.025:
    minp=Vector2i(mini(minp.x,x),mini(minp.y,y))
    maxp=Vector2i(maxi(maxp.x,x),maxi(maxp.y,y))
    count+=1
    total+=delta
 return str(minp)+".."+str(maxp)+" count="+str(count)+" delta="+str(total)
func save_capture(image:Image,label:String):
 var dir=OS.get_environment("AON_FOG_CAPTURE")
 if not dir.is_empty():check(image.save_png(dir.path_join(label+".png"))==OK,"Unable to save actual render")
func run():
 var field=Field.new()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 root.size=Vector2i(1000,640)
 root.add_child(field.scene)
 RenderingServer.global_shader_parameter_set("map_edge",208.)
 RenderingServer.global_shader_parameter_set("battle_clock",0.)
 RenderingServer.global_shader_parameter_set("field_atmosphere",0)
 var ground=MeshInstance3D.new()
 var plane=PlaneMesh.new()
 plane.size=Vector2(52.,40.)
 ground.mesh=plane
 ground.position=Vector3(104.,0.,104.)
 var material=StandardMaterial3D.new()
 material.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 material.albedo_color=Color(.72,.74,.66)
 ground.material_override=material
 field.scene.add_child(ground)
 var camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.size=29.
 camera.near=.1
 camera.far=100.
 camera.position=Vector3(104.,24.,104.)
 camera.rotation_degrees=Vector3(-90.,0.,0.)
 field.scene.add_child(camera)
 camera.current=true
 field.grove=preload("res://nature.gd").new(field.fog)
 field.crowd=preload("res://crowd.gd").new(field)
 field.scene.add_child(field.crowd)
 for row in [[51,94.5,104.5,1,1.8,1,1],[52,113.5,104.5,1,1.8,1,1]]:
  field.plant(row)
  var rig=field.objs[row[0]]
  check(rig.spots[0][0]==field.crowd.shadows,"Real natural stump did not use crowd shadow batch")
  rig.spots[1][0].node.visible=false
 check(field.crowd.shadows.used==2,"Actual crowd shadow count")
 field.crowd.shadows.node.visible=false
 var reference:Image=await snap()
 var left=camera.unproject_position(Vector3(94.5,0.,104.5))
 var right=camera.unproject_position(Vector3(113.5,0.,104.5))
 print("Viewport ",reference.get_size()," root ",root.size," centers ",left," ",right," ground center ",reference.get_pixelv(Vector2i(left))," ",reference.get_pixelv(Vector2i(right)))
 field.crowd.shadows.node.visible=true
 var lit:Image=await snap()
 field.fog.update(light_mask(1))
 var dark:Image=await snap()
 print("Visible changed ",changed_bounds(reference,lit)," fogged changed ",changed_bounds(reference,dark))
 field.fog.update(light_mask(2))
 var split:Image=await snap()
 field.fog.update(light_mask(0))
 var relit:Image=await snap()
 print("Split changed ",changed_bounds(reference,split))
 var a=mass(reference,lit,left)
 var b=mass(reference,lit,right)
 var da=mass(reference,dark,left)
 var db=mass(reference,dark,right)
 var sa=mass(reference,split,left)
 var sb=mass(reference,split,right)
 var ra=mass(reference,relit,left)
 var rb=mass(reference,relit,right)
 check(a>10. and b>10.,"Ordinary nature shadows are not actually visible")
 var fixed=OS.get_environment("AON_FOG_FIXED")=="1"
 if fixed:
  check(da<a*.025 and db<b*.025,"Fogged nature shadow still leaked dark pixels")
  check(sa>a*.94 and sb<b*.025,"Half-fogged ground did not sample distinct world positions")
 else:
  check(da>a*.94 and db>b*.94 and sa>a*.94 and sb>b*.94,"Baseline unexpectedly already hides ordinary crowd nature shadows")
 check(ra>a*.94 and rb>b*.94,"Actual existing fog texture update did not restore visible ground shadows")
 print("Shadow mass fixed=",fixed," white=",a,",",b," dark=",da,",",db," split=",sa,",",sb," restored=",ra,",",rb)
 save_capture(reference,"plain-ground")
 save_capture(lit,"visible")
 save_capture(dark,"fogged")
 save_capture(split,"split")
 save_capture(relit,"restored")
 field.scene.queue_free()
 await process_frame
 if failures==0:print("Pass: actual rendered ordinary nature shadow pixels and fog texture update (fixed=",fixed,")")
 quit(int(failures>0))
