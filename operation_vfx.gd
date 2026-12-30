extends RefCounted
# Effects use only the visible snapshots and interpolated game clock.
const Soft=preload("res://operation_shadow.gdshader")
const Cloud=preload("res://operation_cloud.gdshader")
const Ground=preload("res://operation_ground.gdshader")
const Glow=preload("res://operation_light.gdshader")
const IDS=["recon","smoke","emp","blitz","propaganda","covid","nano","stimulus","firestorm","boom","quake","oilFind","tornado"]
const LENGTH=[20.,14.,3.7,3.9,5.,4.,12.,5.,10.,5.,5.,2.6,14.]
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

# Round parachute with stitched gores and an open apex vent.
func canopy():
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 for j in 10:
  for i in 72:
   for v in [Vector2(0,0),Vector2(1,0),Vector2(1,1),Vector2(1,1),Vector2(0,1),Vector2(0,0)]:
    var a=(i+v.x)*TAU/72.
    var b=.12+(j+v.y)*.145
    var seam=pow(absf(sin(6.*a)),.65)
    var p=radial(a)*sin(b)*(1.+.08*seam)+Y*(.74*cos(b)+.09*seam)
    st.set_normal(p.normalized())
    st.set_color((Color("b4a778") if i%36<6 else Color("62694a"))*(.68+.32*seam))
    st.add_vertex(p)
 return st.commit()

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
 sources.append(canopy())
 sources.append(disc)
 sources.append(QuadMesh.new())
 for i in sources.size():
  var inst=MultiMeshInstance3D.new()
  inst.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.use_colors=true
  mm.mesh=sources[i]
  inst.multimesh=mm
  if i in [5,11]:
   var light=ShaderMaterial.new()
   light.shader=Glow if i==5 else Soft
   inst.material_override=light
  else:
   var m=StandardMaterial3D.new()
   m.vertex_color_use_as_albedo=true
   m.vertex_color_is_srgb=true
   m.cull_mode=BaseMaterial3D.CULL_DISABLED
   m.roughness=.54
   if i==10:
    m.metallic=.61
    m.roughness=.26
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

func shade(p,size,strength=.56):
 put(11,p+Y*.092,Vector3(size,size*.85,1.),Color(.044,.029,.018,strength),Basis(Vector3.RIGHT,-PI*.5))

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
  mat.set_shader_parameter("samples",(46 if kind==1 else 36) if layers.size()<9 else 20)
  mat.set_shader_parameter("seed",float(absi(hash(id))%37)*.11)
 else:mat.set_shader_parameter("hue",c)

func bolt(a,b,j,c):
 var last=a
 for i in range(1,14):
  var u=i/13.
  var p=a.lerp(b,u)+sin(u*PI)*(RIGHT*(jitter_value(i+j)-.5)+UP*(jitter_value(i+j+23)-.5))*.83
  beam(last,p,.048,c)
  beam(last+FACE*.03,p+FACE*.03,.021,Color.WHITE)
  if i%4==0:
   var q=p+RIGHT*(jitter_value(j+i)-.5)*.86-Y*.26
   beam(p,q,.025,c)
   beam(q,q+(b-a)*.08-Y*.19,.016,Color.WHITE)
  glow(p,.85,c,.46)
  last=p

func satellite(t,r):
 var a=t*1.85
 var point=Vector3(cos(a),0.,-sin(a))*r*.64
 var hub=Y*6.4+RIGHT*(sin(t*.44)*5.)
 var frame=Basis(BACK,.25*sin(t))*Basis(Y,-.65)*Basis(Vector3.RIGHT,.48)
 var metal=Color("adbbc7")
 put(0,hub,Vector3(1.1,1.1,.94),metal,frame)
 for signum in [-1,1]:
  var wing=frame.x*signum
  beam(hub,hub+wing*2.5,.12,metal,false)
  for j in 5:
   var panel=hub+wing*(.9+j*.43)
   put(0,panel,Vector3(.42,.09,1.3),metal,frame)
   put(0,panel+frame.y*.06,Vector3(.38,.055,1.23),Color("182e4d"),frame)
   beam(panel-frame.z*.61+frame.y*.095,panel+frame.z*.61+frame.y*.095,.022,Color("76929d"))
 var look=(point-hub).normalized()
 put(3,hub+look*.75,Vector3(1.45,.7,1.45),metal,Basis(Quaternion(Y,look)))
 beam(hub+look,point,.035,Color("73eaff"))
 glow(hub+look,1.3,Color.CYAN)
 glow(point,3.,Color.CYAN)
 for i in 3:
  var v=hub+frame.z*(.49+.08*i)
  put(10,v,Vector3(.63-i*.14,.11,.63-i*.14),Color("bc9458"),Basis(Quaternion(Y,frame.z)))
 for s in [-1,1]:
  beam(hub+frame.x*.36*s,hub+frame.x*.36*s+frame.y*1.16,.034,metal,false)

func coins(t,r):
 for i in 14:
  var p=radial(i*2.4)*(.55+jitter_value(i)*r*.56)
  shade(p,1.78)
  var height=4+int(jitter_value(i+16)*11)
  for j in height:
   var u=clampf(t*2.45-j*.32-jitter_value(i)*1.24,0.,1.)
   if u==0.:continue
   var v=p+Y*(.14+j*.079+(1.-u*u)*3.2)+RIGHT*.055*sin(i+j)
   var b=Basis(RIGHT,(1.-u)*TAU)
   put(10,v,Vector3(.73,.072,.73),Color("c58935"),b)
   put(10,v+b.y*.035,Vector3(.65,.018,.65),Color("f2c864"),b)
   if j==height-1:
    put(10,v+b.y*.05,Vector3(.42,.023,.42),Color("d9a64d"),b)
    glow(v+RIGHT*.29,1.28,Color("ffd780"),maxf(0.,sin(4.*t+i))*.72)
  glow(p,2.9,Color("ffb257"),.22)
 for j in 62:
  var v=fposmod(jitter_value(j)+t*.44,1.)
  var p=radial(j*2.4)*r*.68*jitter_value(j+5)+Y*(.3+v*3.2)
  glow(p,.27,Color("ffd77a"),sin(v*PI)*.8)

func drops(t,r):
 for j in 4:
  var dir=radial(1.57*j+.4)
  var h=maxf(0.,6.7-2.15*t+jitter_value(j)*2.)
  var p=dir*r*.48+RIGHT*h*.24
  var hub=p+Y*(.55+h)
  shade(p+RIGHT*h*.32,4.3,.46)
  shade(p,2.7,.68*exp(-h))
  var wood=Color("8a693f")
  var frame=Basis(Y,.42*j)
  put(0,hub,Vector3(1.32,.91,1.13),wood,frame)
  for k in 5:
   put(0,hub+Y*.48+frame.x*(k-2)*.258,Vector3(.244,.08,1.15),Color("aa885c"),frame)
  for s in [-1,1]:
   put(0,hub+frame.x*s*.43,Vector3(.084,1.08,1.17),Color("423d2f"),frame)
   put(0,hub+Y*s*.41,Vector3(1.39,.09,1.19),Color("755739"),frame)
  var collapse=smoothstep(0.,.65,h)
  if collapse>0.:
   var cap=hub+Y*2.1*collapse+RIGHT*sin(t*2.+j)*.33
   for i in 12:
    var d=radial(i*PI/6.)
    beam(hub+d*.48,cap+d*1.69*collapse,.022,Color("baa989"),false)
   put(9,cap,Vector3.ONE*1.69*collapse,Color.WHITE)
  else:glow(hub,2.,Color("ffe5ad"),.24)

# visuals.sync_discoveries already places the permanent oilfield sprite.
# Keep the valve clear and let a short survey flash travel along the rim.
func oil(id,t):
 layer(id,7,2.78,Color("f5be61"))
 for j in 44:
  var u=clampf((t-.28*jitter_value(j))/(.92+.72*jitter_value(j+7)),0.,1.)
  if u<=0. or u>=1.:continue
  var d=radial(j*2.4)
  var p=d*(1.04+.38*jitter_value(j+8)+u*1.02)+Y*(.12+u*.54)
  var size=.43+u*1.48
  put(11,p,Vector3(size,size*.72,1.),Color(.62,.51,.36,.39*sin(PI*u)),BILL)
 for j in 5:
  var a=TAU*j/5.
  var u=clampf((t-.15*j)*.82,0.,1.)
  glow(radial(a)*1.45+Y*.19,.9,Color("ffc878"),sin(PI*u)*.86)

func propaganda(t,r):
 shade(Vector3.ZERO,2.5)
 var steel=Color("414b57")
 put(0,Y*1.5,Vector3(.28,3.,.28),steel)
 for j in 3:
  var d=radial(j*2.094+.9)+Y*.12
  var b=Basis(Quaternion(Y,d.normalized()))
  var p=Y*3.1+d*.97
  put(3,p,Vector3(1.6,1.85,1.6),Color("97553a"),b)
  put(2,p+d*.93,Vector3(1.69,.14,1.69),Color("a69d8b"),b)
  put(2,p+d*1.02,Vector3(1.43,.05,1.43),steel,b)
  put(3,p+d*1.13,Vector3(.42,.4,.42),Color("221f1c"),b)
  glow(p+d*1.34,1.8,Color("ff8951"),.5+.4*sin(10.*t))
 for j in 60:
  var u=fposmod(jitter_value(j)+t*.36,1.)
  var b=Basis(RIGHT,t*3.+j)*Basis(Y,t+j)
  var p=radial(j*2.4+u*.78)*u*r+Y*(3.1*(1.-u)+sin(u*PI)*(jitter_value(j+6)*3.5))
  put(0,p,Vector3(.36,.012,.52),Color("ede2c4"),b)
  put(0,p+b.z*.13,Vector3(.27,.018,.093),Color("ac3c2a"),b)
  for line in 3:put(0,p-b.z*line*.075,Vector3(.26,.019,.026),steel,b)

func dust(id,r):
 layer(id,4,r,Color.WHITE,true)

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
   layer(id+"base",4 if mode==3 else 8 if mode==1 else 6,r,Color("ff4e00") if mode==3 else Color("062432") if mode==1 else Color("221d1a"))
   for j in 90:
    var u=fposmod(jitter_value(j)+t*(.25 if mode==0 else .54),1.)
    var d=radial(2.4*j+t*3.2)
    if mode==0:
     var p=d*(.35+jitter_value(j+7)*1.2+u*u*r)+Y*u*8.
     put(0,p,Vector3(.16,.12,.32),Color("6c5239"),Basis(RIGHT,j+t*6.))
    if mode==1:
     var p=d*(.23+jitter_value(j+8)*.76)*r+Y*(.16+u*.32)
     put(11,p,Vector3(.83,.23,1.),Color(.81,.93,.98,.48*sin(PI*u)),BILL)
    if mode==3:
     var p=radial(2.4*j)*jitter_value(j+8)*r+Y*u*4.+RIGHT*u*.61
     glow(p,.31,Color("ff8d13"))
     beam(p,p+Y*.105,.034,Color("ffcf51"))
  "emp":
   c=Color("87baff")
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
   c=Color("73d8d7")
   layer(id,5,r,c)
   for j in 168:
    var group=j%7
    var a=j*2.4+t*(2.+jitter_value(j))
    var p=radial(group*2.4+t*.64)*r*(.32+.52*jitter_value(group+14))+radial(a)*(.24+jitter_value(j)*1.37)+Y*(1.16+.82*sin(j+t*4.))
    put(0,p,Vector3(.13,.072,.18),Color("39414a"),Basis(Y,a))
    glow(p,.41,c,.5)
    if j%6==0:
     beam(p,p+radial(a-PI*.5)*.24,.024,c)
     if sin(t*16.+j)>.51:
      var target=Vector3(p.x,.22,p.z)
      beam(p,target,.014,Color("b0eeff"))
      glow(target,.83,Color("fff4dc"))
  "stimulus":drops(t,r)
  "boom":
   layer(id,5,r,Color("ffb92a"))
   coins(t,r)
  "oilFind":oil(id,t)
  "propaganda":
   layer(id,3,r,Color("ff5625"))
   propaganda(t,r)
  "covid":
   layer(id,5,r,c,true)
   for j in 102:
    var u=fposmod(t*.43+jitter_value(j),1.)
    var p=radial(j*2.4+t*.25)*r*(.2+.7*jitter_value(j+11))+Y*(.23+u*1.9)
    glow(p,.14+.32*jitter_value(j+8),Color("dbea63"),sin(u*PI)*.76)
  "blitz":
   dust(id,r)
   for i in 62:
    var u=fposmod(t*.92+jitter_value(i),1.)
    var p=RIGHT*(u-.5)*r*1.66+BACK*(jitter_value(i+7)-.5)*r+Y*(.16+.46*jitter_value(i+12))
    var w=sin(u*PI)
    beam(p,p-RIGHT*jitter_value(i+6)*1.08,.024*w,Color("ffd48a"))
    glow(p,.56,Color("ffa14b"),w*.57)
  "quake":
   dust(id+"dust",r)
   layer(id,2,r,Color("ffb337"))
   for i in 72:
    var u=fposmod(t+jitter_value(i)*.52,1.)
    var p=radial(2.4*i)*r*jitter_value(i+7)*.9
    var w=.08+.38*jitter_value(i+1)
    put(8,p+Y*(w*.2+u*(1.-u)*5.2*jitter_value(i+6)),Vector3(1.1,.76,1.)*w,Color("845d45") if i%2 else Color("55433a"),Basis(RIGHT,u*3.+i)*Basis(Y,i))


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
   var tone=Color("e9a655") if meta.get("severe",false) else Color("cddf60")
   glow(Y*.92,1.52,tone,.54+.29*sin(clock*5.+id))
   for j in 3:
    var u0=fposmod(clock*.78+j*.33+id*.49,1.)
    glow(Y*(.64+u0*1.21)+RIGHT*sin(id+j*2.+clock)*.32,.39,tone,sin(PI*u0))
  if meta.get("emp",false) and sin(id*4.+clock*9.)>.18:
   bolt(Y*.79-RIGHT*.72,Y*1.15+RIGHT*.72,id+floor(clock*18.),Color("498eff"))
  if meta.get("blitz",false):
   var dir=Vector3(cos(u[5]),0,sin(u[5]))
   for s in [-1,1]:
    var start=dir.cross(Y)*s*.42-dir*.46
    var drift=fposmod(clock*2.+id*.11+s*.34,1.)
    var exhaust=start-dir*(.64+drift*1.43)+Y*(.14+drift*.49)
    put(11,exhaust,Vector3(1.74,1.47,1.),Color(.77,.61,.42,.67*sin(drift*PI)),BILL)
    beam(start,start-dir*1.25,.043,Color("ffcd7d"))
    glow(start,.69,Color("ff9549"),.64)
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
