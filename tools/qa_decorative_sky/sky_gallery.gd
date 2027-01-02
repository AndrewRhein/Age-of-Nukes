extends SceneTree
# Isolated nonfunctional native art scene. Existing terrain material and
# organic art only; no match, user commands, entities, weapons or game state.
const SkyArt=preload("res://sky_burst.gd")
const Terrain=preload("res://terrain.gd")
class ArtCanvas extends Control:
 var cues:Array=[]
 var low=false
 var rendered=0
 var stamp_count=0
 var paint_usec=0
 func _draw():
  var start=Time.get_ticks_usec()
  var stamps=SkyArt.batch(cues,low);stamp_count=stamps.size()
  SkyArt.paint(self,stamps);paint_usec=Time.get_ticks_usec()-start
  rendered+=1
var camera:Camera3D
var stage:Node3D
var canvas:ArtCanvas
var title:Label
var folder=""
var failed=false
func _initialize():call_deferred("run")
func check(ok,why):
 if not ok:failed=true;printerr("ERROR: NATIVE SKY GALLERY "+why)
func make_ground():
 var n=208
 var land=Image.create_empty(n,n,false,Image.FORMAT_L8);land.fill(Color(200./255.,200./255.,200./255.))
 var sight=Image.create_empty(n,n,false,Image.FORMAT_L8);sight.fill(Color.WHITE)
 var hills=Image.create_empty(n,n,false,Image.FORMAT_RG8);hills.fill(Color(.5,.5,0.))
 var mat=ShaderMaterial.new();mat.shader=preload("res://map.gdshader")
 mat.set_shader_parameter("ground",load("res://art/grass.webp"))
 mat.set_shader_parameter("materials",Terrain.load_ground())
 mat.set_shader_parameter("land",ImageTexture.create_from_image(land))
 mat.set_shader_parameter("visibility_map",ImageTexture.create_from_image(sight))
 mat.set_shader_parameter("hills",ImageTexture.create_from_image(hills))
 mat.set_shader_parameter("climate",0)
 var plane=PlaneMesh.new();plane.size=Vector2(n,n)
 var ground=MeshInstance3D.new();ground.mesh=plane;ground.material_override=mat
 ground.position=Vector3(n*.5,-.025,n*.5);stage.add_child(ground)
func cue(center:Vector2,extent:float,phase:float,seed:int):
 return {"center":center,"extent":extent,"phase":phase,"seed":seed}
func draw_frame(cues:Array,low:bool,label_text:String):
 canvas.cues=cues;canvas.low=low;title.text=label_text
 canvas.queue_redraw()
 var start=Time.get_ticks_usec()
 await process_frame;await RenderingServer.frame_post_draw
 return [Time.get_ticks_usec()-start,canvas.paint_usec,canvas.stamp_count]
func capture(name:String):
 var im=root.get_texture().get_image()
 check(im!=null and not im.is_empty() and im.get_size()==Vector2i(1280,720),"true framebuffer "+name)
 if im==null or im.is_empty():return
 check(im.save_png(folder.path_join(name+".png"))==OK,"save actual native frame "+name)
 var varied=0;var sample=im.get_pixel(640,430)
 for y in range(80,680,20):
  for x in range(40,1240,20):
   if not im.get_pixel(x,y).is_equal_approx(sample):varied+=1
 check(varied>100,"nonempty native terrain framebuffer "+name)
 print("SKY_NATIVE_FRAME ",JSON.stringify({"name":name,"climate":"neutral-synthetic-land","camera_size":camera.size,"low":canvas.low,"phases":canvas.cues.map(func(c):return c.phase),"cues":canvas.cues.size(),"stamps":canvas.stamp_count,"nonuniform_samples":varied,"backend":DisplayServer.get_name()}))
func quant(a:Array):
 a.sort();return [a[a.size()/2],a[ceili(a.size()*.95)-1]]
func benchmark():
 var rid=root.get_viewport_rid()
 var can_measure=RenderingServer.has_method("viewport_set_measure_render_time") and RenderingServer.has_method("viewport_get_measured_render_time_cpu") and RenderingServer.has_method("viewport_get_measured_render_time_gpu")
 if can_measure:RenderingServer.call("viewport_set_measure_render_time",rid,true)
 for low in [false,true]:
  for count in [0,1,6]:
   var frame=[];var paint=[];var cpus=[];var gpus=[];var draws=[];var stamps=0
   for i in 76:
    var cues=[]
    for j in count:cues.append(cue(Vector2(620.+(j%3)*32.,305.+int(j/3)*36.),270.,.24,j*13))
    var result=await draw_frame(cues,low,"DECORATIVE NATIVE ART QA")
    if i>=16:
     frame.append(result[0]);paint.append(result[1]);stamps=result[2]
     draws.append(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
     if can_measure:
      var c=RenderingServer.call("viewport_get_measured_render_time_cpu",rid)
      var g=RenderingServer.call("viewport_get_measured_render_time_gpu",rid)
      if c>0.:cpus.append(c)
      if g>0.:gpus.append(g)
   print("SKY_RENDER_BENCH ",JSON.stringify({"low":low,"cues":count,"stamps":stamps,"frame_wall_us_p50_p95":quant(frame),"canvas_submit_us_p50_p95":quant(paint),"renderer_draw_calls_p50_p95":quant(draws),"viewport_cpu_ms_p50_p95":quant(cpus) if not cpus.is_empty() else null,"viewport_gpu_ms_p50_p95":quant(gpus) if not gpus.is_empty() else null}))
 if can_measure:RenderingServer.call("viewport_set_measure_render_time",rid,false)
func run():
 folder=OS.get_environment("AON_SKY_CAPTURE_DIR")
 if DisplayServer.get_name()=="headless" or folder.is_empty():printerr("ERROR: Native graphical sky gallery required");quit(1);return
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,720)
 stage=Node3D.new();root.add_child(stage)
 camera=Camera3D.new();camera.projection=Camera3D.PROJECTION_ORTHOGONAL;camera.size=17.6;camera.far=700.
 stage.add_child(camera);camera.current=true
 var center=Vector3(104.,0.,104.)
 camera.position=center+Vector3(1.,.81649658,1.)*190.;camera.look_at(center)
 RenderingServer.global_shader_parameter_set("map_edge",208.);RenderingServer.global_shader_parameter_set("field_atmosphere",0)
 make_ground()
 var layer=CanvasLayer.new();root.add_child(layer)
 canvas=ArtCanvas.new();layer.add_child(canvas);canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 title=Label.new();layer.add_child(title);title.position=Vector2(24,14)
 title.add_theme_font_size_override("font_size",23);title.add_theme_color_override("font_color",Color.WHITE)
 title.add_theme_color_override("font_shadow_color",Color("#102130"));title.add_theme_constant_override("shadow_offset_x",2);title.add_theme_constant_override("shadow_offset_y",2)
 # Still frames at identical presentation phases, normal and strategic zoom,
 # plus reduced art and dense overlaps. Actual native captures, no game state.
 await draw_frame([],false,"DECORATIVE SKY BURST  |  neutral reference (no cue)")
 await process_frame;await RenderingServer.frame_post_draw
 await capture("normal-reference")
 for view in ["normal","strategic","reduced"]:
  camera.size=35.2 if view=="strategic" else 17.6
  var extent=150. if view=="strategic" else 300.
  for phase in [.04,.18,.42,.72,.91]:
   await draw_frame([cue(Vector2(640,302),extent,phase,17)],view=="reduced","DECORATIVE SKY BURST  |  "+view+"  |  native art-only QA")
   await process_frame;await RenderingServer.frame_post_draw
   await capture(view+"-"+str(roundi(phase*100)))
 camera.size=17.6
 var overlap=[]
 for i in 6:overlap.append(cue(Vector2(590.+(i%3)*48.,280.+int(i/3)*54.),245.,.34,i*41))
 for low in [false,true]:
  await draw_frame(overlap,low,"DECORATIVE SKY BURST  |  six overlapping visual cues")
  await process_frame;await RenderingServer.frame_post_draw
  await capture("dense-"+str(int(low)))
 await benchmark()
 if not failed:print("PASS actual native decorative sky gallery and bounded visual capture")
 quit(int(failed))
