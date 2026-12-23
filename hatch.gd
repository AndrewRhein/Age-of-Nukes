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
 return part

func _init():
 disc(self,.097,.009,Vector3.ZERO,Color("91a6ac"))
 disc(self,.083,.011,Vector3.UP*.004,Color("263840"))
 disc(self,.071,.012,Vector3.UP*.006,Color("060e13"))
 add_child(hinge)
 # Mirror the hinge with the active bank, keeping the lid outside the bore.
 disc(hinge,.097,.022,Vector3(0,.013,-.101),Color("738890"))
 disc(hinge,.077,.029,Vector3(0,.013,-.101),Color("293943"))
 disc(hinge,.036,.034,Vector3(0,.013,-.101),Color("4e6369"))
 disc(hinge,.016,.19,Vector3.ZERO,Color("899b9f")).rotation.z=PI*.5
 # Locking dogs at both ends of the pin and a raised inner seal.
 for end in [-1.,1.]:
  disc(hinge,.022,.035,Vector3(.074*end,0,0),Color("495961")).rotation.z=PI*.5
 disc(hinge,.061,.005,Vector3(0,-.005,-.101),Color("819098"))
 disc(hinge,.052,.006,Vector3(0,-.008,-.101),Color("38454e"))
 disc(hinge,.016,.009,Vector3(0,-.011,-.101),Color("bcc8c8"))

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
