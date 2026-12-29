extends RefCounted
# Confirmed timed presentation of the original dome effect. Event coordinates,
# clocks and visible rifleman reactions come from the local fantasy game.
const Dome=preload("res://surge_dome.gdshader")
const Wave=preload("res://surge_wave.gdshader")
var events={}
var rigs={}
var sphere:SphereMesh
var ring:PlaneMesh
var torus:TorusMesh

func clear():
 for key in rigs:
  var rig=rigs[key]
  if is_instance_valid(rig.root):rig.root.queue_free()
 events.clear()
 rigs.clear()

func observe(rows:Array,corrected=false):
 if corrected:clear()
 for e in rows:
  if not e is Dictionary or not e.has("id"):continue
  var key=str(e.id)
  if e.get("canceled",false):
   remove(key)
   continue
  if not e.has("start") or not e.has("release") or not e.has("end"):continue
  if events.size()>=4 and not events.has(key):continue
  events[key]=e.duplicate()

func remove(key):
 if rigs.has(key):
  var rig=rigs[key]
  if is_instance_valid(rig.root):rig.root.queue_free()
  rigs.erase(key)
 events.erase(key)

func create_piece(parent:Node3D,mesh:Mesh,shader:Shader,priority:int)->MeshInstance3D:
 var m=ShaderMaterial.new()
 m.shader=shader
 m.render_priority=priority
 var n=MeshInstance3D.new()
 n.mesh=mesh
 n.material_override=m
 n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(n)
 return n

func make_rig(parent:Node3D,at:Vector3)->Dictionary:
 if sphere==null:
  sphere=SphereMesh.new()
  sphere.radius=1.
  sphere.height=2.
  sphere.radial_segments=64
  sphere.rings=32
  ring=PlaneMesh.new()
  ring.size=Vector2(2.,2.)
  torus=TorusMesh.new()
  torus.inner_radius=.84
  torus.outer_radius=1.02
  torus.rings=80
  torus.ring_segments=14
 var container=Node3D.new()
 container.name="ConfirmedDomeSurge"
 parent.add_child(container)
 container.position=at
 var dome=create_piece(container,sphere,Dome,8)
 var floor_wave=create_piece(container,ring,Wave,7)
 var front=create_piece(container,torus,Wave,8)
 dome.position.y=.28
 floor_wave.position.y=.055
 front.position.y=.30
 floor_wave.material_override.set_shader_parameter("crest_mesh",0.)
 front.material_override.set_shader_parameter("crest_mesh",1.)
 return {"root":container,"dome":dome,"ground":floor_wave,"front":front,"popped":false,"mist_step":-1}

func burst_mist(fx,event,at:Vector3):
 var born=float(event.release)*.1
 var seed=fposmod(at.x*.13+at.z*.27+born*.11,1.)
 # A discontinuous set of small mist clouds adds depth to the continuous
 # crest; the geometry, not individual puffs, defines the shockwave.
 for j in 34:
  var theta=seed*TAU+j*2.399963
  var dir=Vector3(cos(theta),0.,sin(theta))
  var r=float(event.get("dome",5.))*.80+.36*(j%4)
  var p=at+dir*r+Vector3.UP*(.18+.1*(j%3))
  fx.add_puff([p,dir*(4.0+.29*(j%5))+Vector3.UP*.16,born+.012*(j%7),1.7+.16*(j%4),.65+.18*(j%3),2.1+.32*(j%5),Color(.62,.77,.86,.38),-1,theta,.12,1.25,.32,seed+j*.19])

# A rolling front deposits staggered, deterministic clusters of vapor.
# Each cast can submit at most five small batches, then the existing
# shader ages them without CPU animation or separate particle nodes.
func wave_mist(fx,event,at:Vector3,step:int,radius:float):
 var born=float(event.release)*.1+.16*step
 var seed=fposmod(at.x*.19+at.z*.31+float(event.start)*.07,1.)
 for j in 22:
  var theta=seed*TAU+j*2.399963+step*.27
  var d=Vector3(cos(theta),0.,sin(theta))
  var pos=at+d*(radius*(.83+.12*float(j%4)/3.))+Vector3.UP*(.12+.16*(j%3))
  var tone=Color(.52,.72,.87,.57+.06*(j%3))
  fx.add_puff([pos,d*(1.4+.42*(j%3))+Vector3.UP*.24,born+.012*(j%5),.76+.16*(j%4),.82+.21*(j%3),1.65+.35*(j%4),tone,-1,theta,.30,1.15,.44,seed+j*.173+step*.31])

func advance(fx,clock:float,parent:Node3D):
 for key in events.keys():
  var e=events[key]
  var now=clock*10.
  if now<float(e.start):continue
  if now>=float(e.end):
   remove(key)
   continue
  var at=Vector3(float(e.x),0.,float(e.y))
  if not rigs.has(key) or not is_instance_valid(rigs[key].root):rigs[key]=make_rig(parent,at)
  var rig=rigs[key]
  var max_radius=clampf(float(e.get("radius",14.)),2.,18.)
  var dome_radius=clampf(float(e.get("dome",5.)),1.,max_radius)
  var warm=clampf((now-float(e.start))/maxf(1.,float(e.release-e.start)),0.,1.)
  var wave_age=(now-float(e.release))*.1
  rig.dome.visible=wave_age<.12
  rig.ground.visible=wave_age>=0.
  rig.front.visible=wave_age>=0. and wave_age<1.35
  if wave_age<0.:
   var growth=1.-pow(1.-warm,2.2)
   var radius=lerpf(1.05,dome_radius,growth)
   rig.dome.scale=Vector3.ONE*radius
   var mat=rig.dome.material_override
   mat.set_shader_parameter("animation_time",clock)
   mat.set_shader_parameter("swell",warm)
   mat.set_shader_parameter("strength",smoothstep(0.,.10,warm))
   fx.light(at+Vector3.UP*.7,radius*2.0,Color(.15,.67,1.,.12+.16*warm))
  else:
   if not rig.popped:
    rig.popped=true
    burst_mist(fx,e,at)
   var u=clampf(wave_age/maxf(.1,float(e.get("wave",8.))*.1),0.,1.)
   # The moving crest follows the game wave's displayed extent; it grows
   # once, fades naturally, and does not oscillate or bounce around.
   var radius=lerpf(dome_radius,max_radius,u)
   var strength=1.-smoothstep(.52,1.85,wave_age)
   if wave_age<.12:
    var pop=clampf(wave_age/.12,0.,1.)
    rig.dome.scale=Vector3.ONE*dome_radius*(1.+.16*pop)
    var shell=rig.dome.material_override
    shell.set_shader_parameter("animation_time",clock)
    shell.set_shader_parameter("swell",1.)
    shell.set_shader_parameter("strength",1.-pop)
   var mist_stage=clampi(floori(wave_age/.16),0,4)
   if mist_stage>int(rig.mist_step):
    rig.mist_step=mist_stage
    wave_mist(fx,e,at,mist_stage,radius)
   rig.ground.scale=Vector3(radius*1.19,1.,radius*1.19)
   rig.front.scale=Vector3(radius,4.8-1.25*u,radius)
   for part in [rig.ground,rig.front]:
    var mat=part.material_override
    mat.set_shader_parameter("animation_time",clock)
    mat.set_shader_parameter("phase",u)
    mat.set_shader_parameter("strength",strength)
   if wave_age<.26:
    fx.light(at+Vector3.UP*.75,dome_radius*3.,Color(.64,.87,1.,.98*(1.-wave_age/.26)))
   if wave_age<1.15:
    for j in 22:
     var theta=j*2.399963+float(e.x)*.13
     var d=Vector3(cos(theta),0.,sin(theta))
     var off=radius*(.87+.11*float(j%4)/3.)
     var h=.18+.42*sin(PI*u)+.11*(j%3)
     fx.light(at+d*off+Vector3.UP*h,.28+.11*(j%3),Color(.35,.78,1.,strength*.46))
