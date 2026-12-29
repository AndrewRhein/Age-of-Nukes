extends SceneTree
# Native staged gameplay visualization: confirmed World frames from
# dome_surge_test.mjs, exact game rifleman/worker source-art sheets and the
# production sprite shader, SurgeAnimation and SurgeVisual renderer.
# No fake movement, combat simulation, or pose is invented in this clip.
const FX=preload("res://projectiles.gd")
const Terrain=preload("res://terrain.gd")
const Reaction=preload("res://surge_animation.gd")
var camera:Camera3D
var world:Node3D
var ground:MeshInstance3D
var people={}
var catalog={}
var textures={}
var materials={}
var sight:ImageTexture
var fx
var stage_label:Label
var title_label:Label
var detail_label:Label
var palette=[Color("#4f93e5"),Color("#d45e46")]

func _initialize():call_deferred("run")

func add_label(layer,text:String,pos:Vector2,size:int,col:Color)->Label:
 var l=Label.new()
 layer.add_child(l)
 l.position=pos
 l.add_theme_font_size_override("font_size",size)
 l.add_theme_color_override("font_color",col)
 l.add_theme_color_override("font_shadow_color",Color("#101826"))
 l.add_theme_constant_override("shadow_offset_x",2)
 l.add_theme_constant_override("shadow_offset_y",2)
 l.text=text
 return l

func frame_material(k:String,pose:int,angle:float,seat:int)->ShaderMaterial:
 var m=catalog[k]
 var dirs=int(m.dirs)
 var direction=posmod(roundi(angle*dirs/TAU),dirs)
 var row=pose
 if k=="worker" and row>=int(m.clips.fall):row-=3*int(m.clips.workFrames)
 var key="%s:%d:%d:%d"%[k,row,direction,seat]
 if materials.has(key):return materials[key]
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://sprite.gdshader")
 mat.set_shader_parameter("sheet",textures[k])
 mat.set_shader_parameter("sight",sight)
 mat.set_shader_parameter("rect",Vector4(float(direction)/dirs,float(row)/int(m.poses),1./dirs,1./int(m.poses)))
 mat.set_shader_parameter("anchor",float(m.anchor))
 mat.set_shader_parameter("team",Vector3(palette[seat].r,palette[seat].g,palette[seat].b))
 materials[key]=mat
 return mat

func setup_ground():
 var n=208
 var land=Image.create_empty(n,n,false,Image.FORMAT_L8)
 land.fill(Color(200./255.,200./255.,200./255.))
 var vis=Image.create_empty(n,n,false,Image.FORMAT_L8)
 vis.fill(Color.WHITE)
 sight=ImageTexture.create_from_image(vis)
 var hills=Image.create_empty(n,n,false,Image.FORMAT_RG8)
 hills.fill(Color(.5,.5,0.))
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://map.gdshader")
 mat.set_shader_parameter("ground",load("res://art/grass.webp"))
 mat.set_shader_parameter("materials",Terrain.load_ground())
 mat.set_shader_parameter("land",ImageTexture.create_from_image(land))
 mat.set_shader_parameter("visibility_map",sight)
 mat.set_shader_parameter("hills",ImageTexture.create_from_image(hills))
 mat.set_shader_parameter("climate",0)
 var plane=PlaneMesh.new()
 plane.size=Vector2(n,n)
 ground=MeshInstance3D.new()
 ground.mesh=plane
 ground.material_override=mat
 ground.position=Vector3(n*.5,-.025,n*.5)
 world.add_child(ground)

func pose_unit(a,b,t:float,clock:float):
 var id=int(a.id)
 var k="worker" if a.k=="prophet" else "rifle"
 var m=catalog[k]
 var u=people.get(id)
 if not u:
  u=MeshInstance3D.new()
  u.mesh=QuadMesh.new()
  u.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  u.scale=Vector3.ONE*float(m.span)
  u.custom_aabb=AABB(Vector3(-.9,-.3,-.9),Vector3(1.8,1.7,1.8))
  world.add_child(u)
  people[id]=u
 u.visible=float(b.hp)>0.
 var x=lerpf(float(a.x),float(b.x),t)
 var z=lerpf(float(a.y),float(b.y),t)
 u.position=Vector3(x,.012,z)
 var heading=lerp_angle(float(a.angle),float(b.angle),t)
 var pose=int(m.clips.idle)
 if k=="rifle":
  var r=a.reaction if a.reaction is Dictionary else b.reaction
  if r is Dictionary and clock>=float(r.start) and clock<float(r.end):
   pose=Reaction.frame(float(r.start),float(r.end),clock,int(m.clips.fall),int(m.clips.fallFrames))
 u.material_override=frame_material(k,pose,heading,int(a.seat))

func run():
 if DisplayServer.get_name()=="headless":
  printerr("Record this native staged gameplay fixture on a graphical display.")
  quit(1)
  return
 var file=OS.get_environment("AON_SURGE_FIXTURE")
 var people_file=OS.get_environment("AON_SURGE_PEOPLE")
 if file=="" or not FileAccess.file_exists(file):printerr("Run the actual Dome Surge simulation fixture first.");quit(1);return
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(file))
 if people_file!="":catalog=JSON.parse_string(FileAccess.get_file_as_string(people_file))
 else:catalog=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json")).catalog
 for k in ["rifle","worker"]:
  var path="res://art/"+str(catalog[k].texture)+".png"
  textures[k]=load(path)
  if not textures[k]:printerr("Missing actual baked "+k+" art.");quit(1);return
 world=Node3D.new()
 root.add_child(world)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.size=18.9
 camera.far=700
 root.add_child(camera)
 var center=Vector3(100,0,100)
 camera.position=center+Vector3(1,.81649658,1)*190
 camera.look_at(center)
 RenderingServer.global_shader_parameter_set("map_edge",208.)
 RenderingServer.global_shader_parameter_set("field_atmosphere",0)
 setup_ground()
 var effect_scene=Node3D.new()
 world.add_child(effect_scene)
 fx=FX.new(effect_scene,load("res://art/effects.webp"),[StandardMaterial3D.new()],[],{})
 var layer=CanvasLayer.new()
 root.add_child(layer)
 title_label=add_label(layer,"AGE OF NUKES   /   DOME SURGE",Vector2(24,14),25,Color("#e9e4d1"))
 stage_label=add_label(layer,"PROPHET   •   4 ENEMY SQUADS / 60 RIFLEMEN",Vector2(24,49),17,Color("#a8e4ff"))
 detail_label=add_label(layer,"",Vector2(24,675),18,Color("#e8edf2"))
 var rows=fixture.frames
 # Include a short pre-cast moment, then play actual World snapshots at
 # their 10 Hz cadence with native interpolation and real animation frames.
 for frame in 228:
  var clock=clampf((float(frame)/30.-.65)*10.,0.,float(rows.size()-1))
  var ai=mini(floori(clock),rows.size()-1)
  var bi=mini(ai+1,rows.size()-1)
  var a=rows[ai];var b=rows[bi]
  var blend=clock-float(ai)
  var damaged=0
  var recovering=0
  for i in a.units.size():
   pose_unit(a.units[i],b.units[i],blend,clock)
   var u=a.units[i]
   if u.k=="rifle":
    if u.hp<u.max:damaged+=1
    if u.reaction is Dictionary and clock<float(u.reaction.end):recovering+=1
  fx.surge.observe(a.events)
  # The recorded spell begins after the initial pause, rather than during
  # a synthetic visual-only charge. Use matching presentation seconds.
  fx.set_clock(clock*.1)
  fx.advance()
  if frame<20:detail_label.text="Actual simulation fixture   •   4 squads of 15"
  elif clock<float(fixture.warmup):detail_label.text="CHARGING  /  Energy dome swells"
  elif recovering>0:detail_label.text="%d / 60 HIT   •   %d HP each   •   %d recovering"%[damaged,int(fixture.damage),recovering]
  elif damaged>0:detail_label.text="%d / 60 HIT   •   All surviving riflemen recovered"%damaged
  else:detail_label.text="RELEASE   /   Expanding radial surge"
  await process_frame
 quit(0)
