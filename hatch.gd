extends Node3D
# Matches the two rows of eight dorsal sockets baked in tools/kit.mjs.
const DECK=.598
var hinge=Node3D.new()
var elapsed=0.
var slot=-1
var launch_tick=-1

func disc(parent,radius,thickness,offset,color):
 var mesh=CylinderMesh.new()
 mesh.top_radius=radius
 mesh.bottom_radius=radius
 mesh.height=thickness
 mesh.radial_segments=20
 var material=StandardMaterial3D.new()
 material.albedo_color=color
 material.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 var part=MeshInstance3D.new()
 part.mesh=mesh
 part.material_override=material
 part.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(part)
 part.position=offset

func _init():
 disc(self,.095,.009,Vector3.ZERO,Color("617780"))
 disc(self,.081,.011,Vector3.UP*.004,Color("0c171e"))
 add_child(hinge)
 # Mirror the hinge with the active bank, keeping the lid outside the bore.
 disc(hinge,.097,.022,Vector3(0,.013,-.101),Color("738890"))
 disc(hinge,.077,.029,Vector3(0,.013,-.101),Color("293943"))
 disc(hinge,.036,.034,Vector3(0,.013,-.101),Color("4e6369"))
 disc(hinge,.016,.21,Vector3.ZERO,Color("899b9f"))
 hinge.get_child(3).rotation.z=PI*.5

func open(tick,progress):
 if launch_tick!=tick:
  launch_tick=tick
  slot=(slot+1)%16
  var side=1 if slot%2==0 else -1
  position=Vector3(-1.14+floori(slot/2.)*.26,DECK,side*.114)
  rotation.y=0. if side==1 else PI
  hinge.position.z=.101
 visible=true
 elapsed=0.
 hinge.rotation.x=progress*1.94

func advance(dt):
 if not visible:return
 elapsed+=dt
 if elapsed>.34:
  hinge.rotation.x=1.94*(1.-smoothstep(.34,.83,elapsed))
  if elapsed>=.83:visible=false
