extends RefCounted

# Mobile rows carry an optional start tick. The same tail on a construction
# site is a boolean. Neither a fog reveal nor unloading starts an animation.
static func active(u)->bool:
 return u.size()>37 and (u[37] is float or u[37] is int)

# Level through the entire release window. Pitch follows the path tangent.
static func pass_height(t:float,first:float,last:float,start:float,end:float)->float:
 return 4.+8.*(1.-smoothstep(start,first,t)+smoothstep(last,end,t))

static func support_height(age:float)->float:
 # From 19 tiles out, release at four, then three more bombs over .3s.
 # Accommodate both standard and boosted aircraft speed.
 return pass_height(age,2.,3.15,0.,5.8)

static func fly(body:Node3D,age:float,speed:float):
 body.position.y=support_height(age)
 body.rotation.z=atan2(support_height(age+.02)-support_height(age-.02),.04*speed)
 body.rotation.x=.27*smoothstep(3.15,5.4,age)-.21*(1.-smoothstep(0.,1.85,age))

const TOUCHDOWN=1.75
const PACKED=2.15
const PANELS=12
static var canopy:ArrayMesh

# A vented, scalloped dome with sewn gores and four groups of suspension
# lines. All sizes use one opaque mesh, independent of the vehicle's skin.
static func cloth(i:int,r:float)->Vector3:
 var theta=TAU*i/(PANELS*4.)
 var billow=sin(PI*(i%4)*.25)
 var radius=(1.+.045*billow)*sin(r*PI*.5)
 return Vector3(radius*cos(theta),1.56+.63*cos(r*PI*.5)+.075*billow*r,radius*sin(theta))

static func quad(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3,color:Color):
 st.set_color(color)
 for v in [a,b,c,a,c,d]:st.add_vertex(v)

static func make_canopy()->ArrayMesh:
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 var colors=[Color("ddd3a6"),Color("758058"),Color("596746")]
 for i in PANELS*4:
  var panel=floori(i*.25)
  for j in 6:
   var inner=.07+.155*j
   var outer=inner+.155
   var shade=colors[panel%3].darkened(.055*j)
   quad(st,cloth(i,inner),cloth(i,outer),cloth(i+1,outer),cloth(i+1,inner),shade)
  var a=cloth(i,1.)
  var b=cloth(i+1,1.)
  quad(st,a,a-Vector3.UP*.055,b-Vector3.UP*.055,b,Color("394531"))
  if i%4==0:
   var corner=Vector3(.38 if a.x>.01 else -.38,0.,.23 if a.z>.01 else -.23)
   for width in [Vector3.RIGHT*.012,Vector3.BACK*.012]:
    quad(st,corner-width,corner+width,a+width,a-width,Color("463f32"))
 st.generate_normals()
 var mat=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.cull_mode=BaseMaterial3D.CULL_DISABLED
 mat.roughness=1.
 st.set_material(mat)
 return st.commit()

static func clear(rig):
 rig.erase("suspended")
 if rig.has("chute"):
  rig.chute.queue_free()
  rig.erase("chute")

static func lower(rig,age:float,fx,sea:bool):
 var body=rig.body
 var t=clampf(age/TOUCHDOWN,0.,1.)
 # Quick initial fall, tension under the canopy, then a short flare.
 var height=7.8*(1.-t)*(1.-.38*t)
 if t<1. or not sea or rig.prog==0.:body.position.y=height
 if t<1.:
  rig.suspended=true
 elif rig.erase("suspended"):
  # Only a visible crossing emits dust or spray. Panning back to a
  # landed unit or holding the clock on touchdown cannot repeat it.
  var tint=Color(.85,.95,.99,.60) if sea else Color(.65,.55,.38,.51)
  for i in 8:
   var out=Vector3.RIGHT.rotated(Vector3.UP,TAU*i/8.)
   fx.puff(rig.root.position+out*.46+Vector3.UP*.08,out*1.8+Vector3.UP*(1.2 if sea else .26),fx.clock,.68,.28,.87,tint,2.,.05)
 if age>=PACKED:
  clear(rig)
  return
 if not rig.has("chute"):
  if not canopy:canopy=make_canopy()
  var chute=MeshInstance3D.new()
  chute.mesh=canopy
  chute.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  rig.root.add_child(chute)
  rig.chute=chute
 var size=clampf(.67*rig.get("length",2.),1.05,2.6)
 var fold=smoothstep(TOUCHDOWN,PACKED,age)
 var sway=sin(4.6*age+rig.look)*.10*(1.-t)
 var spread=lerpf(.65,1.,smoothstep(0.,.25,age))*(1.-fold*.97)
 rig.chute.position=Vector3(.65*fold,height+size*.21,0.)
 rig.chute.rotation=Vector3(sway,-rig.yaw,sway*.55+.82*fold)
 rig.chute.scale=Vector3(spread,1.-.98*fold,spread)*size
