extends SceneTree
# Native viewport capture of the actual game presentation renderer on game
# terrain and the shared artillery model. Isolated visual demonstration, not
# a live match or a performance benchmark.
var vis
var camera:Camera3D
var world:Node3D
var label:Label

func _initialize():
 call_deferred("run")

func unit(id,k,x,y,angle):
 return [id,k,0,x,y,angle,angle,100,100,0,0.,0,false,false,0,"",0,[],[],[],0]

func frame(t:float):
 vis.fx.set_clock(t)
 vis.fx.advance()
 await process_frame

func run():
 if DisplayServer.get_name()=="headless":
  printerr("Use a real display and --write-movie for the preview")
  quit(1)
  return
 root.size=Vector2i(960,540)
 world=Node3D.new()
 root.add_child(world)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=700
 root.add_child(camera)
 vis=preload("res://visuals.gd").new(world)
 var raw=PackedByteArray()
 raw.resize(208*208)
 raw.fill(200)
 vis.battlefield({"stress":false,"players":[{"civ":1},{"civ":1}],"terrain":Marshalls.raw_to_base64(raw),"nodes":[]})
 var center=Vector3(104.5,0.,102.)
 camera.size=13.4
 camera.position=center+Vector3(1.,.81649658,1.)*190
 camera.look_at(center)
 var overlay=CanvasLayer.new()
 root.add_child(overlay)
 label=Label.new()
 overlay.add_child(label)
 label.position=Vector2(20,12)
 label.add_theme_font_size_override("font_size",20)
 label.add_theme_color_override("font_color",Color("#f5dfb9"))
 label.add_theme_color_override("font_shadow_color",Color("#202020"))
 label.add_theme_constant_override("shadow_offset_x",2)
 label.add_theme_constant_override("shadow_offset_y",2)
 label.text="AGE OF NUKES  |  EXPERIMENTAL FIREBALL"
 var bearing=atan2(4.,9.)
 var gun=unit(3,"arty",100.,100.,bearing)
 vis.update(gun,.1,0.)
 for i in range(3):
  vis.update(unit(10+i,"rifle",109.9+i*.8,105.2,.3),.1,0.)
 for i in 10:
  await process_frame
 var tip=vis.muzzle({"x":100.,"y":100.,"k":"arty","from":3,"angle":bearing})
 var target=Vector3(109.,.14,104.)
 var born=.65
 vis.fx.fireball_enabled=true
 vis.fx.fire(tip,target,"arty",{"born":born,"flight":1.25,"launcher":vis.launcher_length({"from":3})})
 vis.fx.blast(Vector3(target.x,0.,target.z),"arty",born+1.25)
 for i in 224:
  await frame(i/30.)
 quit(0)
