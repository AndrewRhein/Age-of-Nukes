extends Node3D
# Isolated rendering/movement trial, NOT an authoritative game simulation.
# Native Godot MultiMesh batches, textured real triangle meshes, analytic
# controlled movement, no weapon logic, no bridge or profile changes.
const Models=preload("res://trial3d_models.gd")
const SkinShader=preload("res://trial3d_skin.gdshader")
const DEFAULT_COUNT=3000
const PRESETS=[500,1000,2000,3000,4000]
const CHUNK_GRID=5
const CHUNK_SIZE=56.0
const MAP_SIZE=CHUNK_GRID*CHUNK_SIZE
const STEP=.1
const OVERVIEW=360.0
const LOD_THRESHOLD=112.0
const LIGHT_TEXT=Color("e9eef6")
const MUTED=Color("b8c8da")
const GOLD=Color("d7bd78")
const ATLAS="res://art/trial3d_skin.webp"
var models:Array=[]
var groups:Array=[]
var chunks:Array=[]
var total=DEFAULT_COUNT
var model_root=Node3D.new()
var camera=Camera3D.new()
var paint=ShaderMaterial.new()
var camera_target=Vector3(MAP_SIZE*.5,0,MAP_SIZE*.5)
var camera_yaw=PI*.25
var camera_size=OVERVIEW
var demo_time=0.0
var tick_time=-1.0
var running=true
var submitted=0
var submitted_batches=0
var near_batches=0
var submitted_triangles=0
var pose_cpu_usec=0
var upload_cpu_usec=0
var updated_instances=0
var averaged_frame_ms=0.0
var frame_samples=0
var ui_clock=0.0
var stage_label:Label
var fps_label:Label
var pause_button:Button
var panel:Control
var drag=false
var has_real_atlas=false
var last_camera=Vector3.INF
var last_size=-1.0
var last_yaw=INF
var last_view=Vector2.ZERO
class Batch:
 var role:int
 var chunk:int
 var count:int
 var node:MultiMeshInstance3D
 var multi:MultiMesh
 var origins=PackedVector2Array()
 var phases=PackedFloat32Array()
 var moving=PackedByteArray()
 var buffer=PackedFloat32Array()
 var near=false
 var active=false
 var last_tick=-1.0

func _ready():
 name="3DTrial"
 get_window().min_size=Vector2i(1024,600)
 add_child(model_root)
 name="3DTrial"
 models=Models.make_models()
 paint.shader=SkinShader
 var skin:Texture2D
 if ResourceLoader.exists(ATLAS):
  skin=load(ATLAS)
  has_real_atlas=skin!=null
 if skin==null:
  # Defensive input only for a missing/corrupt asset. User-visible banner
  # identifies this failure; normal packaged trial always has the atlas.
  var img=Image.create(4,4,false,Image.FORMAT_RGB8)
  img.fill(Color("ff00cc"))
  skin=ImageTexture.create_from_image(img)
 paint.set_shader_parameter("skin",skin)
 build_environment()
 build_ground()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.near=.1
 camera.far=1100.0
 add_child(camera)
 camera.make_current()
 update_camera()
 build_ui()
 rebuild(DEFAULT_COUNT)
 update_labels()

func build_environment():
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("71848b")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("b9c9bb")
 env.ambient_light_energy=.64
 var we=WorldEnvironment.new()
 we.environment=env
 add_child(we)
 var sun=DirectionalLight3D.new()
 sun.rotation_degrees=Vector3(-49,-32,0)
 sun.light_energy=1.22
 sun.light_color=Color("fff1d1")
 # No dynamic per-unit shadow maps; this isolates instanced mesh throughput.
 sun.shadow_enabled=false
 add_child(sun)

static func ground_height(x:float,z:float)->float:
 return .36*sin(x*.041)*cos(z*.052)+.13*sin(x*.113+z*.071)

func build_ground():
 var n=72
 var vertices=PackedVector3Array()
 var normals=PackedVector3Array()
 var colors=PackedColorArray()
 var indices=PackedInt32Array()
 for z in n+1:
  for x in n+1:
   var wx=MAP_SIZE*float(x)/n
   var wz=MAP_SIZE*float(z)/n
   var h=ground_height(wx,wz)
   vertices.append(Vector3(wx,h,wz))
   var dx=(ground_height(wx+.15,wz)-ground_height(wx-.15,wz))/.3
   var dz=(ground_height(wx,wz+.15)-ground_height(wx,wz-.15))/.3
   normals.append(Vector3(-dx,1,-dz).normalized())
   var v=.5+.5*sin(wx*.18)*cos(wz*.13)
   var sand=.5+.5*sin(wx*.047+wz*.053)
   var grass=Color("526d42").lerp(Color("849257"),v*.65+sand*.18)
   var road=minf(absf(fposmod(wx+CHUNK_SIZE*.5,CHUNK_SIZE)-CHUNK_SIZE*.5),absf(fposmod(wz+CHUNK_SIZE*.5,CHUNK_SIZE)-CHUNK_SIZE*.5))
   if road<2.0:grass=grass.lerp(Color("888270"),(2.0-road)*.36)
   colors.append(grass)
 for z in n:
  for x in n:
   var i=x+z*(n+1)
   # clockwise triangles, positive ground normal
   indices.append_array([i,i+1,i+n+2,i,i+n+2,i+n+1])
 var data=[]
 data.resize(Mesh.ARRAY_MAX)
 data[Mesh.ARRAY_VERTEX]=vertices
 data[Mesh.ARRAY_NORMAL]=normals
 data[Mesh.ARRAY_COLOR]=colors
 data[Mesh.ARRAY_INDEX]=indices
 var mesh=ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
 var ground=MeshInstance3D.new()
 ground.mesh=mesh
 var mat=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.roughness=1.0
 ground.material_override=mat
 ground.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 ground.name="RollingTerrain"
 add_child(ground)

func rebuild(count:int):
 if not PRESETS.has(count):return
 for c in model_root.get_children():
  model_root.remove_child(c)
  c.queue_free()
 groups.clear()
 chunks.clear()
 total=count
 demo_time=0.0;tick_time=-1.0
 var per_type=count/4
 for cz in CHUNK_GRID:
  for cx in CHUNK_GRID:
   var chunk_id=cx+cz*CHUNK_GRID
   var start=Vector2(cx*CHUNK_SIZE,cz*CHUNK_SIZE)
   var members=[]
   for role in 4:
    var qty:int=per_type/(CHUNK_GRID*CHUNK_GRID)+(1 if chunk_id<per_type%(CHUNK_GRID*CHUNK_GRID) else 0)
    var g=make_batch(role,chunk_id,start,qty)
    groups.append(g)
    members.append(g)
   chunks.append({"start":start,"groups":members,"active":false})
 update_visibility(true)
 refresh_pose(0.0,true)
 tick_time=0.0
 paint.set_shader_parameter("demo_time",0.0)
 paint.set_shader_parameter("step_alpha",0.0)
 update_labels()

func make_batch(role:int,chunk_id:int,start:Vector2,qty:int)->Batch:
 var g=Batch.new()
 g.role=role;g.chunk=chunk_id;g.count=qty
 g.multi=MultiMesh.new()
 g.multi.transform_format=MultiMesh.TRANSFORM_3D
 g.multi.use_custom_data=true
 g.multi.mesh=models[role].far
 g.multi.instance_count=qty
 g.multi.visible_instance_count=qty
 # Explicit per-chunk AABB covers analytic paths and animation. Godot can
 # frustum-cull the batches independently; no scene per civilian/vehicle.
 g.multi.custom_aabb=AABB(Vector3(start.x-2.0,-1.2,start.y-2.0),Vector3(CHUNK_SIZE+4.0,5.2,CHUNK_SIZE+4.0))
 g.node=MultiMeshInstance3D.new()
 g.node.name="Chunk%d_%s"%[chunk_id,models[role].id]
 g.node.multimesh=g.multi
 g.node.material_override=paint
 g.node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 model_root.add_child(g.node)
 g.origins.resize(qty);g.phases.resize(qty);g.moving.resize(qty);g.buffer.resize(qty*16)
 var columns=ceili(sqrt(float(qty)))
 var rows=ceili(float(qty)/columns)
 var spacing=3.5 if role<2 else 2.3
 var quadrant=start+Vector2((role%2+.5)*CHUNK_SIZE*.5,(floori(role/2.0)+.5)*CHUNK_SIZE*.5)
 for i in qty:
  var col=i%columns
  var row=floori(float(i)/columns)
  g.origins[i]=quadrant+Vector2((col-(columns-1)*.5)*spacing,(row-(rows-1)*.5)*spacing)
  g.phases[i]=fposmod((i+1)*.61803398875+chunk_id*.137+role*.271,1.0)
  g.moving[i]=0 if (i+chunk_id+role)%10==0 else 1
 return g

static func demo_position(origin:Vector2,phase:float,role:int,moving:bool,t:float)->Vector2:
 if not moving:return origin
 var radius=.58 if role<2 else .74
 var rate=.55 if role<2 else 1.05
 var angle=phase*TAU+t*rate
 return origin+Vector2(cos(angle),sin(angle))*radius

func refresh_pose(t:float,force=false):
 var filled=0;var uploaded=0;var count=0
 for g:Batch in groups:
  if not g.active:continue
  if not force and is_equal_approx(g.last_tick,t):continue
  var begin=Time.get_ticks_usec()
  for i in g.count:
   var moving=g.moving[i]!=0
   var a=demo_position(g.origins[i],g.phases[i],g.role,moving,t)
   var b=demo_position(g.origins[i],g.phases[i],g.role,moving,t+STEP)
   var dy=ground_height(b.x,b.y)-ground_height(a.x,a.y)
   var delta=b-a
   var angle=atan2(delta.x,delta.y) if moving else g.phases[i]*TAU
   var cs=cos(angle);var sn=sin(angle)
   var j=i*16
   # MultiMesh buffer is row-major Transform3D (12 floats) + custom (4).
   g.buffer[j]=cs;g.buffer[j+1]=0;g.buffer[j+2]=sn;g.buffer[j+3]=a.x
   g.buffer[j+4]=0;g.buffer[j+5]=1;g.buffer[j+6]=0;g.buffer[j+7]=ground_height(a.x,a.y)+.015
   g.buffer[j+8]=-sn;g.buffer[j+9]=0;g.buffer[j+10]=cs;g.buffer[j+11]=a.y
   g.buffer[j+12]=g.phases[i];g.buffer[j+13]=1.0 if moving else 0.0
   g.buffer[j+14]=delta.length();g.buffer[j+15]=clampf(.5+dy,0.0,1.0)
  var ready=Time.get_ticks_usec()
  g.multi.buffer=g.buffer
  var sent=Time.get_ticks_usec()
  filled+=ready-begin
  uploaded+=sent-ready
  count+=g.count
  g.last_tick=t
 if count>0:
  pose_cpu_usec=filled
  upload_cpu_usec=uploaded
  updated_instances=count

func update_camera():
 camera.size=camera_size
 var y=sin(deg_to_rad(55.0))*500.0
 var xz=cos(deg_to_rad(55.0))*500.0
 camera.position=camera_target+Vector3(cos(camera_yaw)*xz,y,sin(camera_yaw)*xz)
 camera.look_at(camera_target,Vector3.UP)

func chunk_visible(start:Vector2,view:Vector2)->bool:
 # Project conservative chunk-box corners with the actual orthographic
 # camera. The screen bounds may over-include some edges; Godot's own
 # MultiMesh AABB culling is still active.
 var lo=Vector2(INF,INF);var hi=Vector2(-INF,-INF)
 for y in [-1.2,4.0]:
  for z in [start.y-2.0,start.y+CHUNK_SIZE+2.0]:
   for x in [start.x-2.0,start.x+CHUNK_SIZE+2.0]:
    var p=camera.unproject_position(Vector3(x,y,z))
    lo=lo.min(p);hi=hi.max(p)
 return hi.x>=0 and hi.y>=0 and lo.x<=view.x and lo.y<=view.y

func update_visibility(force=false):
 var view=get_viewport().get_visible_rect().size
 if not force and camera_target.is_equal_approx(last_camera) and is_equal_approx(camera_size,last_size) and is_equal_approx(camera_yaw,last_yaw) and view==last_view:return
 last_camera=camera_target;last_size=camera_size;last_yaw=camera_yaw;last_view=view
 submitted=0;submitted_batches=0;near_batches=0;submitted_triangles=0
 var near=camera_size<LOD_THRESHOLD
 for c in chunks:
  var active=chunk_visible(c.start,view)
  c.active=active
  for g:Batch in c.groups:
   if active and not g.active:g.last_tick=-1.0
   g.active=active
   g.node.visible=active
   if g.near!=near:
    g.near=near
    g.multi.mesh=models[g.role].near if near else models[g.role].far
    # Re-upload the current rows after an LOD mesh swap.
    g.last_tick=-1.0
   if active:
    submitted+=g.count
    submitted_batches+=1
    if near:near_batches+=1
    submitted_triangles+=g.count*(models[g.role].near_triangles if near else models[g.role].far_triangles)

func advance_demo(delta:float):
 if running:demo_time+=maxf(0.0,minf(delta,.25))
 var new_tick=floor(demo_time/STEP)*STEP
 if new_tick>tick_time+0.00001:
  tick_time=new_tick
  refresh_pose(tick_time)
 else:
  # A newly visible chunk or LOD change needs this same analytical sample.
  refresh_pose(tick_time)
 paint.set_shader_parameter("demo_time",demo_time)
 paint.set_shader_parameter("step_alpha",clampf((demo_time-tick_time)/STEP,0.0,1.0))

func _process(delta:float):
 if delta>0:
  averaged_frame_ms=delta*1000.0 if frame_samples==0 else lerpf(averaged_frame_ms,delta*1000.0,.075)
  frame_samples+=1
 var right=camera.global_transform.basis.x
 right.y=0;right=right.normalized()
 var forward=-camera.global_transform.basis.z
 forward.y=0;forward=forward.normalized()
 var pan=Vector3.ZERO
 if Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP):pan+=forward
 if Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN):pan-=forward
 if Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT):pan-=right
 if Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT):pan+=right
 if pan.length_squared()>0:camera_target+=pan.normalized()*camera_size*.62*delta
 if Input.is_physical_key_pressed(KEY_Q):camera_yaw-=delta*.8
 if Input.is_physical_key_pressed(KEY_E):camera_yaw+=delta*.8
 camera_target.x=clampf(camera_target.x,0,MAP_SIZE)
 camera_target.z=clampf(camera_target.z,0,MAP_SIZE)
 update_camera()
 update_visibility()
 advance_demo(delta)
 ui_clock+=delta
 if ui_clock>=.35:ui_clock=0.0;update_labels()

func _unhandled_input(event):
 if event is InputEventMouseButton:
  if event.button_index==MOUSE_BUTTON_WHEEL_UP and event.pressed:camera_size=clampf(camera_size*.86,35,OVERVIEW)
  elif event.button_index==MOUSE_BUTTON_WHEEL_DOWN and event.pressed:camera_size=clampf(camera_size/.86,35,OVERVIEW)
  elif event.button_index==MOUSE_BUTTON_MIDDLE or event.button_index==MOUSE_BUTTON_RIGHT:drag=event.pressed
 elif event is InputEventMouseMotion and drag:
  var right=camera.global_transform.basis.x
  right.y=0;right=right.normalized()
  var forward=-camera.global_transform.basis.z
  forward.y=0;forward=forward.normalized()
  var scale=camera_size/maxf(1.0,get_viewport().get_visible_rect().size.y)
  camera_target+=(-right*event.relative.x+forward*event.relative.y)*scale
 elif event is InputEventKey and event.pressed and not event.echo:
  if event.keycode==KEY_ESCAPE:return_to_menu()
  elif event.keycode==KEY_O:overview()
  elif event.keycode==KEY_SPACE:toggle_pause()

func overview():
 camera_target=Vector3(MAP_SIZE*.5,0,MAP_SIZE*.5)
 camera_yaw=PI*.25;camera_size=OVERVIEW
 update_camera();update_visibility(true)

func detail_view():
 camera_target=Vector3(CHUNK_SIZE*.5,0,CHUNK_SIZE*.5)
 camera_size=48.0
 update_camera();update_visibility(true)

func toggle_pause():
 running=not running
 if is_instance_valid(pause_button):pause_button.text="Pause" if running else "Resume"

func return_to_menu():
 get_tree().change_scene_to_file("res://main.tscn")

func make_panel()->PanelContainer:
 var p=PanelContainer.new()
 var style=StyleBoxFlat.new()
 style.bg_color=Color(.032,.057,.086,.93)
 style.border_color=Color(.38,.48,.55,.9)
 style.set_border_width_all(1)
 style.corner_radius_top_left=8;style.corner_radius_top_right=8;style.corner_radius_bottom_left=8;style.corner_radius_bottom_right=8
 style.content_margin_left=14;style.content_margin_right=14;style.content_margin_top=11;style.content_margin_bottom=11
 p.add_theme_stylebox_override("panel",style)
 return p

func label(text:String,points:int=14,color=LIGHT_TEXT)->Label:
 var l=Label.new();l.text=text;l.add_theme_font_size_override("font_size",points);l.add_theme_color_override("font_color",color)
 return l

func button(text:String,callback:Callable)->Button:
 var b=Button.new();b.text=text;b.pressed.connect(callback);b.custom_minimum_size=Vector2(85,31)
 return b

func build_ui():
 var layer=CanvasLayer.new()
 add_child(layer)
 var ui=Control.new();layer.add_child(ui)
 ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
 var left=make_panel();ui.add_child(left);left.position=Vector2(15,15)
 var stack=VBoxContainer.new();left.add_child(stack);stack.add_child(label("TRUE 3D  /  MODEL STRESS TRIAL",18,GOLD))
 stack.add_child(label("Controlled visual demo, not full match simulation.",13,MUTED))
 var controls=HBoxContainer.new();stack.add_child(controls)
 var count=OptionButton.new()
 for i in PRESETS.size():count.add_item(str(PRESETS[i])+" models")
 count.selected=PRESETS.find(DEFAULT_COUNT)
 count.item_selected.connect(func(i):rebuild(PRESETS[i]))
 controls.add_child(count)
 pause_button=button("Pause",toggle_pause);controls.add_child(pause_button)
 controls.add_child(button("Overview",overview))
 controls.add_child(button("Detail",detail_view))
 var second=HBoxContainer.new();stack.add_child(second)
 second.add_child(button("Return to menu",return_to_menu))
 second.add_child(label("WASD / arrows  •  Q/E  •  wheel  •  drag",12,MUTED))
 if not has_real_atlas:stack.add_child(label("ERROR: texture atlas missing",14,Color("ff6499")))
 var right=make_panel();ui.add_child(right)
 right.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
 right.offset_left=-365;right.offset_right=-15;right.offset_top=15
 var stats=VBoxContainer.new();right.add_child(stats)
 stats.add_child(label("ACTUAL TRIAL COUNTERS",17,GOLD))
 stage_label=label("",14,LIGHT_TEXT);stats.add_child(stage_label)
 fps_label=label("",13,MUTED);stats.add_child(fps_label)

func actual_counts()->Array:
 var counts=[0,0,0,0]
 for g:Batch in groups:counts[g.role]+=g.multi.instance_count
 return counts

func update_labels():
 if not is_instance_valid(stage_label):return
 var counts=actual_counts()
 stage_label.text="Total %d  |  %d in view candidates\nOlive %d   Ochre %d   Worker %d   Crew %d\nBatches %d / %d   near %d\nSubmitted triangles ~%d\n10 Hz pose CPU %.2f ms  |  upload %.2f ms\nLast updated %d instances"%[total,submitted,counts[0],counts[1],counts[2],counts[3],submitted_batches,groups.size(),near_batches,submitted_triangles,pose_cpu_usec/1000.0,upload_cpu_usec/1000.0,updated_instances]
 if DisplayServer.get_name()=="headless":
  fps_label.text="Headless — no real GPU or FPS measurement."
 else:
  fps_label.text="Client FPS %d  |  frame %.2f ms\nRender draw calls %d  •  primitives %d"%[Engine.get_frames_per_second(),averaged_frame_ms,int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))]
