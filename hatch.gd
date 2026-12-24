extends MultiMeshInstance3D
# All twenty covers share the contributor's lid mesh. Change the transform
# of the active instance only, keeping one draw call for the whole bank.
var tubes
var slot=-1
var launch_tick=-1
var elapsed=0.
var angle=0.

func _init(model,cover,paint):
 tubes=model.tubes
 material_override=paint
 cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 multimesh=MultiMesh.new()
 multimesh.transform_format=MultiMesh.TRANSFORM_3D
 multimesh.mesh=cover
 multimesh.instance_count=tubes.size()
 for i in tubes.size():pose(i,0.)

func lid_transform(i,pitch):
 var h=tubes[i].hinge
 var turn=Basis(Vector3.UP,PI if h[2]<0. else 0.)
 var basis=turn*Basis(Vector3.RIGHT,pitch)
 return Transform3D(basis,Vector3(h[0],h[1],h[2]))

func pose(i,pitch):
 multimesh.set_instance_transform(i,lid_transform(i,pitch))

func socket():
 var p=tubes[maxi(0,slot)].mouth
 return to_global(Vector3(p[0],p[1],p[2]))

func open(tick,progress):
 if launch_tick!=tick:
  if slot>=0:pose(slot,0.)
  launch_tick=tick
  slot=(slot+1)%tubes.size()
 elapsed=0.
 angle=progress*1.85
 pose(slot,angle)

func advance(dt):
 if angle<=0.:return
 elapsed+=dt
 if elapsed>.34:
  angle=1.85*(1.-smoothstep(.34,.83,elapsed))
  pose(slot,angle)
