extends SubViewport
const Figure=preload("res://leader_figure.gd")
var actor
var cam=Camera3D.new()
func _init():
 own_world_3d=true
 size=Vector2i(640,800)
 msaa_3d=Viewport.MSAA_4X
 render_target_update_mode=SubViewport.UPDATE_ONCE
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("172534")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("dee6ff")
 env.ambient_light_energy=.64
 cam.environment=env
 cam.projection=Camera3D.PROJECTION_ORTHOGONAL
 add_child(cam)
 for d in [[-32,-37,.81,"fff1df"],[-18,54,.24,"b3ccff"],[-30,148,1.21,"ffe6bf"]]:
  var light=DirectionalLight3D.new()
  light.rotation_degrees=Vector3(d[0],d[1],0.)
  light.light_energy=d[2]
  light.light_color=Color(d[3])
  add_child(light)
func show_model(id,angle=0.,full=false):
 if actor:actor.queue_free()
 actor=Figure.new().make(id)
 add_child(actor)
 view(angle,full)
func view(angle,full):
 var s=actor.scale.y
 var center=Vector3.UP*(.903 if full else 1.59)*s
 cam.size=(1.97 if full else .52)*s
 cam.position=center+Vector3(sin(angle),.033,cos(angle))*4.
 cam.look_at(center)
 render_target_update_mode=SubViewport.UPDATE_ONCE
