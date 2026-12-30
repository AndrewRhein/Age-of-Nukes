extends SubViewportContainer
# A single private world, with no battlefield nodes, effects or selection IDs.
var viewport=SubViewport.new()
var turn=Node3D.new()
var camera=Camera3D.new()
var active=false
var angle=-.61
var elapsed=0.
var radius=1.
var last_key=""
var height=1.

func _ready():
 mouse_filter=Control.MOUSE_FILTER_IGNORE
 stretch=true
 viewport.own_world_3d=true
 viewport.transparent_bg=true
 viewport.msaa_3d=Viewport.MSAA_4X
 viewport.handle_input_locally=false
 viewport.gui_disable_input=true
 add_child(viewport)
 viewport.add_child(turn)
 viewport.add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.near=.01
 camera.far=150.
 camera.position=Vector3(0,5.4,10.)
 camera.look_at(Vector3.ZERO)
 camera.current=true
 resized.connect(fit)
 clear()

func clear():
 active=false
 visible=false
 viewport.render_target_update_mode=SubViewport.UPDATE_DISABLED
 last_key=""
 for child in turn.get_children():
  turn.remove_child(child)
  child.queue_free()

func fit():
 var aspect=size.x/maxf(1.,size.y)
 camera.size=1.13*turn.scale.x*maxf(height*.88+radius*.48,radius/maxf(.1,aspect))

func show_role(vis,role,civ,seat):
 var token=str([role,civ,seat])
 if token==last_key:return active
 clear()
 last_key=token
 if not vis or not vis.has_method("native_model"):return false
 var source=vis.db.types.get(role,{})
 var k=role if vis.db.catalog.has(role) else source.get("look",source.get("art",role))
 var shared=vis.db.catalog.get(k,{})
 var model=vis.model_for(k,civ,seat)
 if not model:model=shared
 if not model:return false
 var parts=[]
 if not model.get("frames",[]) and not model.has("studyMesh"):model=shared
 if model.get("frames",[]):parts=model.frames[0]
 elif model.has("studyMesh"):parts=[[model.studyMesh,0.,0.,0.]]
 if not parts:return false
 var paint=vis.armor(maxi(0,seat),model)
 var bounds=AABB()
 var first=true
 for part in parts:
  var index=int(part[0])
  if index<0 or index>=vis.meshes.size():continue
  var item=MeshInstance3D.new()
  item.mesh=vis.meshes[index]
  item.material_override=paint
  item.lod_bias=12.
  item.position=Vector3(part[1],part[2],part[3])
  var box=item.get_aabb()
  box.position+=item.position
  bounds=box if first else bounds.merge(box)
  first=false
  turn.add_child(item)
 if first:return false
 for item in turn.get_children():item.position-=bounds.get_center()
 radius=maxf(.01,Vector2(bounds.size.x,bounds.size.z).length())
 var scale_factor=3./maxf(radius,bounds.size.y)
 turn.scale=Vector3.ONE*scale_factor
 height=bounds.size.y
 fit()
 angle=-.65
 turn.rotation.y=angle
 elapsed=0.
 active=true
 visible=true
 viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
 return true

func _process(dt):
 if not active or not is_visible_in_tree():return
 elapsed+=dt
 if elapsed<1./30.:return
 angle=fposmod(angle+minf(elapsed,.12)*.56,TAU)
 turn.rotation.y=angle
 elapsed=0.
 viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
