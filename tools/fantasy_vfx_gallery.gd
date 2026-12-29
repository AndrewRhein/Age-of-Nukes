extends SceneTree
# Native Godot gallery: actual game terrain shader and actual batched spell
# renderer; staged visual comparison, not gameplay or a performance benchmark.
const FX=preload("res://projectiles.gd")
const Catalog=preload("res://fantasy_vfx.gd")
const Terrain=preload("res://terrain.gd")
var camera:Camera3D
var scene:Node3D
var heading:Label
var labels=[]
var centers=[]
var right=Vector3(1.,0.,-1.).normalized()
var depth=Vector3(1.,0.,1.).normalized()
var atlas

func _initialize():call_deferred("run")

func add_label(layer,text:String,pos:Vector2,size:int,color:Color)->Label:
 var l=Label.new()
 layer.add_child(l)
 l.position=pos
 l.add_theme_font_size_override("font_size",size)
 l.add_theme_color_override("font_color",color)
 l.add_theme_color_override("font_shadow_color",Color("#111820"))
 l.add_theme_constant_override("shadow_offset_x",2)
 l.add_theme_constant_override("shadow_offset_y",2)
 l.text=text
 return l

func make_ground():
 var n=208
 var land=Image.create_empty(n,n,false,Image.FORMAT_L8)
 land.fill(Color(200./255.,200./255.,200./255.))
 var vis=Image.create_empty(n,n,false,Image.FORMAT_L8)
 vis.fill(Color.WHITE)
 var hills=Image.create_empty(n,n,false,Image.FORMAT_RG8)
 hills.fill(Color(.5,.5,0.))
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://map.gdshader")
 mat.set_shader_parameter("ground",load("res://art/grass.webp"))
 mat.set_shader_parameter("materials",Terrain.load_ground())
 mat.set_shader_parameter("land",ImageTexture.create_from_image(land))
 mat.set_shader_parameter("visibility_map",ImageTexture.create_from_image(vis))
 mat.set_shader_parameter("hills",ImageTexture.create_from_image(hills))
 mat.set_shader_parameter("climate",0)
 var plane=PlaneMesh.new()
 plane.size=Vector2(n,n)
 var ground=MeshInstance3D.new()
 ground.mesh=plane
 ground.material_override=mat
 ground.position=Vector3(n*.5,-.025,n*.5)
 scene.add_child(ground)

func run():
 if DisplayServer.get_name()=="headless":
  printerr("Gallery needs a graphical display with native movie recording.")
  quit(1)
  return
 scene=Node3D.new()
 root.add_child(scene)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.size=17.6
 camera.far=700
 root.add_child(camera)
 var center=Vector3(104,0,104)
 camera.position=center+Vector3(1,.81649658,1)*190
 camera.look_at(center)
 RenderingServer.global_shader_parameter_set("map_edge",208.)
 RenderingServer.global_shader_parameter_set("field_atmosphere",0)
 make_ground()
 var layer=CanvasLayer.new()
 root.add_child(layer)
 heading=add_label(layer,"AGE OF NUKES  |  PROPHET SPELLBOOK",Vector2(20,9),22,Color("#f4e1b0"))
 for row in 2:
  for col in 2:
   # Four well-spaced positions in the actual orthographic view.
   var at=center+camera.global_basis.x*(float(col)*14.4-7.2)+depth*(float(row)*16.4-8.2)
   centers.append(at)
   var pos=camera.unproject_position(at)+Vector2(-105,-112)
   if row==0:pos.y=maxf(43.,pos.y)
   labels.append(add_label(layer,"",pos,20,Color.WHITE))
 atlas=load("res://art/effects.webp")
 for k in 4:
  var effect_scene=Node3D.new()
  scene.add_child(effect_scene)
  var fx=FX.new(effect_scene,atlas,[StandardMaterial3D.new()],[],{})
  heading.text="AGE OF NUKES  |  PROPHET SPELLBOOK  %d / 4"%(k+1)
  for slot in 4:
   var i=k*4+slot
   labels[slot].text="%02d   %s"%[i+1,Catalog.NAMES[i]]
   labels[slot].add_theme_color_override("font_color",Catalog.COLORS[i].lightened(.30))
   var at:Vector3=centers[slot]
   var start=at-camera.global_basis.x*3.+Vector3.UP*1.
   var end=at+camera.global_basis.x*(1.0 if i in [0,1,2,3,4,6,15] else 0.)
   fx.play_fantasy(Catalog.IDS[i],start,end,.33)
  # Longer first/last groups permit the lingering fire, frost and mist.
  var seconds=5.8 if k in [0,3] else 4.7
  for frame in roundi(30.*seconds):
   fx.set_clock(float(frame)/30.)
   fx.advance()
   await process_frame
  effect_scene.free()
 quit(0)
