extends RefCounted
# Effects use only the visible snapshots and interpolated game clock.
const Cloud=preload("res://operation_cloud.gdshader")
const Ground=preload("res://operation_ground.gdshader")
const Glow=preload("res://operation_light.gdshader")
const IDS=["recon","smoke","emp","blitz","propaganda","covid","nano","stimulus","firestorm","boom","quake","oilFind","tornado"]
const LENGTH=[20.,14.,3.7,3.9,5.,4.,12.,5.,10.,5.,5.,5.,14.]
const Y=Vector3.UP
const RIGHT=Vector3(.707107,0,-.707107)
const BACK=Vector3(.707107,0,.707107)
const FACE=Vector3(.612372,.5,.612372)
const UP=Vector3(-.353553,.866025,-.353553)
const BILL=Basis(RIGHT,UP,FACE)
var root
var layers={}
var batches={}
var cells
var snapshot
var affected={}
var sources=[]
var time=0.
var fade=1.
var origin=Vector3.ZERO


func reset():
 if is_instance_valid(root):root.queue_free()
 snapshot=null
 affected.clear()
 root=null
 batches.clear()
 layers.clear()

func setup(scene):
 root=Node3D.new()
 scene.add_child(root)
 var rng=RandomNumberGenerator.new()
 rng.seed=74003
 var bytes=PackedByteArray()
 bytes.resize(256*256*2)
 for i in 65536:bytes[i*2]=rng.randi()&255
 for i in 65536:bytes[i*2+1]=bytes[2*((i+37)&255)+512*(((i>>8)+17)&255)]
 cells=ImageTexture.create_from_image(Image.create_from_data(256,256,false,Image.FORMAT_RG8,bytes))
 var ball=SphereMesh.new()
 ball.radius=.5
 ball.height=1.
 ball.radial_segments=12
 ball.rings=6
 var disc=CylinderMesh.new()
 disc.top_radius=.5
 disc.bottom_radius=.5
 disc.height=1.
 disc.radial_segments=18
 var horn=CylinderMesh.new()
 horn.top_radius=.5
 horn.bottom_radius=.16
 horn.height=1.
 horn.radial_segments=18
 var cap=SphereMesh.new()
 cap.is_hemisphere=true
 cap.radius=.5
 cap.height=.5
 cap.radial_segments=20
 cap.rings=8
 sources=[BoxMesh.new(),ball,disc,horn,cap,QuadMesh.new(),BoxMesh.new(),QuadMesh.new()]
 var rock=SphereMesh.new()
 rock.radius=.5
 rock.height=1.
 rock.radial_segments=5
 rock.rings=2
 sources.append(rock)
 for i in sources.size():
  var inst=MultiMeshInstance3D.new()
  inst.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.use_colors=true
  mm.mesh=sources[i]
  inst.multimesh=mm
  if i==5:
   var light=ShaderMaterial.new()
   light.shader=Glow
   inst.material_override=light
  else:
   var m=StandardMaterial3D.new()
   m.vertex_color_use_as_albedo=true
   m.vertex_color_is_srgb=true
   m.cull_mode=BaseMaterial3D.CULL_DISABLED
   m.roughness=.54
   if i in [6,7]:m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
   if i==7:
    m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
    m.blend_mode=BaseMaterial3D.BLEND_MODE_ADD
   inst.material_override=m
  root.add_child(inst)
  batches[i]={"mm":mm,"n":0}

func put(i,p,s,c,b=Basis.IDENTITY):
 var batch=batches[i]
 var mm=batch.mm
 if batch.n>=8192:return
 if mm.instance_count<=batch.n:
  var old=mm.buffer
  mm.instance_count=maxi(128,mm.instance_count*2)
  old.resize(mm.instance_count*16)
  mm.buffer=old
 var basis=b.scaled_local(s*maxf(.001,fade if i!=5 else 1.))
 if i==5:c.a*=fade
 mm.set_instance_transform(batch.n,Transform3D(basis,origin+p))
 mm.set_instance_color(batch.n,c)
 batch.n+=1

func beam(a,b,w,c,lit=true):
 var d=b-a
 if d.length_squared()<.00001:return
 put(6 if lit else 0,(a+b)*.5,Vector3(w,d.length(),w),c,Basis(Quaternion(Y,d.normalized())))

func glow(p,s,c,a=.8):
 put(5,p,Vector3(s,s,1),Color(c,a),BILL)

func radial(a):
 return RIGHT*cos(a)+BACK*sin(a)

func jitter_value(i):
 return fposmod(sin(i*78.233+41.6)*43758.5453,1.)

func layer(id,kind,r,c,cloud=false):
 var sea=kind==1 and cloud
 var h=r*(1.24 if kind==0 else .25 if sea else .4) if cloud else .065
 var size=r*(3.9 if cloud and kind==0 else 2.45 if cloud else 2.)
 if not layers.has(id):
  var node=MeshInstance3D.new()
  node.mesh=QuadMesh.new() if cloud else PlaneMesh.new()
  node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  var m=ShaderMaterial.new()
  m.shader=Cloud if cloud else Ground
  m.set_shader_parameter("cells",cells)
  node.material_override=m
  root.add_child(node)
  layers[id]=node
 var v=layers[id]
 v.visible=true
 v.position=origin+Y*h
 v.mesh.size=Vector2.ONE*size
 var mat=v.material_override
 mat.set_shader_parameter("age",time)
 mat.set_shader_parameter("fade",fade)
 mat.set_shader_parameter("kind",kind)
 if cloud:
  mat.set_shader_parameter("radius",r)
  mat.set_shader_parameter("width",size)
  mat.set_shader_parameter("high",h)
  mat.set_shader_parameter("samples",34 if layers.size()<9 else 18)
  mat.set_shader_parameter("seed",float(absi(hash(id))%37)*.11)
 else:mat.set_shader_parameter("hue",c)

func bolt(a,b,j,c):
 var last=a
 for i in range(1,14):
  var u=i/13.
  var p=a.lerp(b,u)+sin(u*PI)*(RIGHT*(jitter_value(i+j)-.5)+UP*(jitter_value(i+j+23)-.5))*.83
  beam(last,p,.077,c)
  beam(last+FACE*.05,p+FACE*.05,.028,Color.WHITE)
  glow(p,.85,c,.46)
  last=p

func satellite(t,r):
 var a=t*1.85
 var point=Vector3(cos(a),0.,-sin(a))*r*.64
 var hub=Y*5.7+RIGHT*(sin(t*.68)*3.)
 var frame=Basis(BACK,.28*sin(t))*Basis(Y,-.65)
 var metal=Color("adbbc7")
 put(0,hub,Vector3(1.1,1.1,.94),metal,frame)
 for signum in [-1,1]:
  var wing=frame.x*signum
  beam(hub,hub+wing*2.5,.12,metal,false)
  for j in 5:
   var panel=hub+wing*(.9+j*.43)
   put(0,panel,Vector3(.42,.09,1.3),metal,frame)
   put(0,panel+frame.y*.06,Vector3(.38,.055,1.23),Color("13488d"),frame)
   beam(panel-frame.z*.61+frame.y*.095,panel+frame.z*.61+frame.y*.095,.022,Color("7fdfff"))
 var look=(point-hub).normalized()
 put(3,hub+look*.75,Vector3(1.45,.7,1.45),metal,Basis(Quaternion(Y,look)))
 beam(hub+look,point,.035,Color("73eaff"))
 glow(hub+look,1.3,Color.CYAN)
 glow(point,3.,Color.CYAN)
 for i in 16:beam(hub+look,point+radial(TAU*i/16.)*1.5,.012,Color("28abbe"))

func coins(t,r):
 for i in 11:
  var a=i*2.4
  var p=radial(a)*(.8+jitter_value(i)*r*.65)
  var height=3+int(jitter_value(i+16)*8)
  for j in height:
   var z=clampf(t*6.-j*.5-jitter_value(i)*2.,0.,1.)
   if z==0.:continue
   var v=p+Y*(.22+j*.17+sin(z*PI)*1.8)
   put(2,v,Vector3(1.04,.15,1.04)*z,Color("eda127"),Basis(RIGHT,(1.-z)*PI))
   put(2,v+Y*.08,Vector3(.88,.032,.88)*z,Color("ffe690"))
  glow(p+Y*(height*.17),2.8,Color("ffc130"),.52)
  var w=fposmod(t*.73+jitter_value(i),1.)
  var top=p+Y*(2.1+w*2.6)
  var gold=Color("ffdc51")
  beam(top,top-Y*1.25,.12,gold)
  for s in [-1,1]:beam(top,top-UP*.44+RIGHT*s*.46,.13,gold)

func drops(t,r):
 for j in 5:
  var p=radial(2.4*j)*(1.+j*r*.16)
  var h=maxf(0.,6.7-2.15*t+jitter_value(j)*2.)
  var hub=p+Y*(.55+h)
  var wood=Color("825321")
  var pack=Color("62be74")
  put(0,hub,Vector3(1.42,1.,1.32),wood)
  put(0,hub+Y*.46,Vector3(1.38,.2,1.3),pack)
  for s in [-1,1]:
   put(0,hub+RIGHT*s*.43,Vector3(.11,1.2,1.91),Color("ffe7a8"),Basis(Y,-.785))
  if h>0.:
   var cap=hub+Y*2.2+RIGHT*sin(t*2.+j)*.3
   for i in 8:
    var d=radial(i*PI/4.)
    put(4,cap+d*.63,Vector3(1.62,1.8,1.62),Color("eeeacf") if i%2 else Color("37a875"))
    beam(hub+d*.52,cap+d*1.19,.025,Color("e7e0bd"))
   put(4,cap,Vector3(1.93,2.12,1.93),Color("f4efde"))
  else:glow(hub,3.,Color("65fc9b"))
 for i in 46:
  var v=fposmod(t*.42+jitter_value(i),1.)
  put(0,radial(2.4*i+t*.42)*r*jitter_value(i+13)+Y*(1.-v)*6.,Vector3(.66,.04,.36),Color("9ddf85"),Basis(Vector3(1,.3,.6).normalized(),t*4.+i))

func oil(t):
 var black=Color("171826")
 for j in 12:
  put(2,radial(j*2.4)*jitter_value(j)*1.68+Y*.08,Vector3(2.5,.055,2.5),black)
 for i in 185:
  var age=fposmod(jitter_value(i)+t*.51,1.)
  var p=radial(i*2.4)*(age*age*4.5*jitter_value(i+13))+Y*(.25+sin(age*PI)*(6.+jitter_value(i+5)*2.5))
  var v=(radial(i*2.4)*age*9.*jitter_value(i+13)+Y*cos(age*PI)*23.).normalized()
  var w=.1+jitter_value(i+20)*.36
  put(1,p,Vector3(w,w*2.7,w),Color("3e4655") if i%7==0 else black,Basis(Quaternion(Y,v)))
 for s in [-1,1]:
  beam(RIGHT*s*1.2,RIGHT*s*.44+Y*4.3,.18,Color("cc5020"),false)
 for j in 6:
  var h=.72*j
  var a=RIGHT*(1.2-h*.17)
  beam(a+Y*h,-a+Y*h,.14,Color("efaa45"),false)
  beam(-a+Y*h,a+Y*(h+.72),.09,Color("ac4931"),false)

func propaganda(t,r):
 var steel=Color("414b57")
 put(0,Y*1.5,Vector3(.28,3.,.28),steel)
 for j in 3:
  var d=radial(j*2.094+.9)+Y*.12
  var b=Basis(Quaternion(Y,d.normalized()))
  var p=Y*3.1+d*.97
  put(3,p,Vector3(1.6,1.85,1.6),Color("cf3922"),b)
  put(2,p+d*.93,Vector3(1.69,.14,1.69),Color("ffd9ad"),b)
  put(2,p+d*1.02,Vector3(1.43,.05,1.43),steel,b)
  put(3,p+d*1.13,Vector3(.42,.4,.42),Color("ff5734"),b)
  glow(p+d*1.34,1.8,Color("ff8951"),.5+.4*sin(10.*t))
 for j in 85:
  var u=fposmod(jitter_value(j)+t*.36,1.)
  var b=Basis(RIGHT,t*3.+j)*Basis(Y,t+j)
  var p=radial(j*2.4+u*.78)*u*r+Y*(3.1*(1.-u)+sin(u*PI)*(jitter_value(j+6)*3.5))
  put(0,p,Vector3(.47,.024,.68),Color("fff4ce"),b)
  put(6,p+b.y*.019,Vector3(.32,.02,.17),Color("cf3720"),b)

func token(p,s,t):
 var b=Basis(Y,t)*Basis(RIGHT,t*.5)
 put(1,p,Vector3.ONE*s,Color("639845"))
 for i in 17:
  var v=(i-8)/8.5
  var d=b*(radial(2.4*i)*sqrt(1.-v*v)+Y*v)
  beam(p+d*s*.43,p+d*s*.7,.073*s,Color("e1fe71"))
  put(1,p+d*s*.74,Vector3.ONE*.18*s,Color("cced37"))
 glow(p,2.8*s,Color("91fe18"),.35)

func effect(e):
 var k=e.k
 var t=time
 var r=float(e.radius)
 var id=e.id
 var c=Color.WHITE
 match k:
  "recon":
   layer(id,0,r,Color("06d5ff"))
   satellite(t,r)
  "smoke","tornado","firestorm":
   var mode=2 if k=="smoke" else 3 if k=="firestorm" else 1 if e.get("hurricane",false) else 0
   if mode==3:r=minf(r,1.+.5*t)
   layer(id,mode,r,c,true)
   layer(id+"base",4 if mode==3 else 6,r,Color("ff4e00") if mode==3 else Color("062432") if mode==1 else Color("221d1a"))
   for j in 90:
    var u=fposmod(jitter_value(j)+t*(.25 if mode==0 else .54),1.)
    var d=radial(2.4*j+t*3.2)
    if mode==0:
     var p=d*(.35+jitter_value(j+7)*1.2+u*u*r)+Y*u*8.
     put(0,p,Vector3(.16,.12,.32),Color("6c5239"),Basis(RIGHT,j+t*6.))
    if mode==1:
     var p=d*(.23+jitter_value(j+8)*.76)*r+Y*(.16+u*.32)
     beam(p,p+d.cross(Y)*.78,.052,Color("e0fff7"))
    if mode==3:
     var p=radial(2.4*j)*jitter_value(j+8)*r+Y*u*4.+RIGHT*u*.61
     glow(p,.31,Color("ff8d13"))
     beam(p,p+Y*.105,.034,Color("ffcf51"))
  "emp":
   c=Color("309eff")
   layer(id,1,r,c)
   var u=fposmod(t*.87,1.)
   var tip=Y*(2.9+sin(t*9.)*.55)
   glow(tip,5.,c)
   glow(tip,2.,Color.WHITE)
   for j in 9:
    var p=radial(j*TAU/9.+t*.4)*r*(.32+.66*u)
    bolt(tip,p+Y*.31,floor(t*15.)+j*29,c)
    glow(p,1.7,c)
  "nano":
   c=Color("22ffbd")
   layer(id,5,r,c)
   for j in 120:
    var a=j*2.4+t*(1.+jitter_value(j))
    var p=radial(a)*r*(.22+.72*jitter_value(j+17))+Y*(1.45+sin(j+t*3.))
    put(0,p,Vector3(.18,.12,.18),Color("263947"),Basis(Y,a))
    glow(p,.81,c)
    beam(p,p+radial(a-PI*.5)*.29,.034,c)
    if j%14==0:
     var tip=p+Y*1.2
     beam(tip-UP*.44,tip+UP*.44,.17,c)
     beam(tip-RIGHT*.44,tip+RIGHT*.44,.17,c)
  "stimulus":drops(t,r)
  "boom":
   layer(id,5,r,Color("ffb92a"))
   coins(t,r)
  "oilFind":oil(t)
  "propaganda":
   layer(id,3,r,Color("ff5625"))
   propaganda(t,r)
  "covid":
   layer(id,4,r,Color("8abe2d"))
   for i in 10:token(radial(i*2.4+t*.45)*r*jitter_value(i+4)+Y*(1.6+sin(t*2.+i)),.66+jitter_value(i)*.86,t+i)
  "blitz":
   for i in 5:
    var u=fposmod(t*.65+i*.2,1.)
    var p=RIGHT*(u-.5)*r*1.8+Y*.42
    for s in [-1,1]:
     var end=p-RIGHT*1.9+BACK*2.4*s
     beam(p,end,.24,Color("ff890f"))
     beam(p+Y*.14,end+Y*.14,.078,Color("fff78a"))
     glow(p,2.,Color("ff8e09"))
   for i in 48:
    var p=RIGHT*(fposmod(t*1.1+jitter_value(i),1.)-.5)*r*1.8+BACK*(jitter_value(i+4)-.5)*r+Y*jitter_value(i+7)
    beam(p,p-RIGHT*jitter_value(i+6)*2.3,.045,Color("ffcc56"))
  "quake":
   layer(id,2,r,Color("ffb337"))
   for i in 105:
    var u=fposmod(t+jitter_value(i)*.52,1.)
    var p=radial(2.4*i)*r*jitter_value(i+7)*.9
    var w=.1+.54*jitter_value(i+1)
    put(8,p+Y*(w*.2+u*(1.-u)*5.2*jitter_value(i+6)),Vector3(1.1,.76,1.)*w,Color("845d45") if i%2 else Color("55433a"),Basis(RIGHT,u*3.+i)*Basis(Y,i))
    glow(p,.96,Color("f9781a"),.31)

func advance(scene,events,clock,units={}):
 if not is_same(snapshot,units):
  snapshot=units
  affected.clear()
  for id in units:
   var row=units[id]
   if row.size()<=34 or not row[34] is Dictionary:continue
   var m=row[34]
   if m.has("covid") or m.has("riot") or m.get("emp",false) or m.get("blitz",false):affected[int(id)]=row
 if not is_instance_valid(root):
  if events.is_empty() and affected.is_empty():return
  setup(scene)
 for v in layers.values():v.visible=false
 for batch in batches.values():batch.n=0
 for e in events:
  var kind=IDS.find(e.k)
  if kind<0:continue
  time=clock-e.t*.1
  if time<0. or time>=LENGTH[kind]:continue
  origin=Vector3(e.x,0,e.y)
  fade=smoothstep(0.,.29,time)*smoothstep(0.,.52,LENGTH[kind]-time)
  effect(e)
 fade=1.
 for id in affected:
  var u=affected[id]
  var meta=u[34]
  origin=Vector3(u[3],.12,u[4])
  if meta.has("covid"):
   glow(Y*.92,.97,Color("b4ef12"),.61+.32*sin(clock*5.+id))
  if meta.get("emp",false) and sin(id*4.+clock*9.)>.18:
   bolt(Y*.79-RIGHT*.72,Y*1.15+RIGHT*.72,id+floor(clock*18.),Color("498eff"))
  if meta.get("blitz",false):
   var dir=Vector3(cos(u[5]),0,sin(u[5]))
   for s in [-1,1]:
    var start=dir.cross(Y)*s*.42-dir*.46
    beam(start,start-dir*1.18,.05,Color("ffad25"))
    glow(start,.7,Color("ff6e09"))
  if meta.has("riot") and meta.riot.get("flame"):
   var f=meta.riot.flame
   var dt=clock-f.t*.1
   if dt>=0. and dt<.81:
    var dest=Vector3(f.x,.15,f.y)-origin
    var t=clampf(dt*2.,0.,1.)
    var p=Y*(1.-t+6.*t*(1.-t))+dest*t
    glow(p,1.2 if t<1. else 4.,Color("ff6308"))
    for j in 12:glow(p+radial(j*2.4)*maxf(dt-.5,0.)*5.+Y*jitter_value(j)*dt,.66,Color("ffb420"))
 for b in batches.values():b.mm.visible_instance_count=b.n
 for id in layers.keys():
  if not layers[id].visible:
   layers[id].queue_free()
   layers.erase(id)
