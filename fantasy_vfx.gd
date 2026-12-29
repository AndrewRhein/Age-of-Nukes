extends RefCounted
# Purely decorative, original RTS effects. The caller supplies visible world
# positions. No spell sends orders, changes health, creates damaging objects,
# checks hidden units, changes terrain, or affects movement.
const SHADER=preload("res://fantasy_vfx.gdshader")
const Fire=preload("res://fireball_preview.gd")
const CAPACITY=320
const MAX_CASTS=12
const IDS=["fireball","azureComet","violetOrb","sunLance","emberFan","dawnWave","stormArc","cinderBloom","voidCollapse","verdantMend","sanctuaryVeil","earthwake","brimstoneRain","frostNova","shadowMist","tideSurge"]
const NAMES=["Fireball","Azure Comet","Violet Orb","Sun Lance","Ember Fan","Dawn Wave","Storm Arc","Cinder Bloom","Void Collapse","Verdant Mend","Sanctuary Veil","Earthwake","Brimstone Rain","Frost Nova","Shadow Mist","Tide Surge"]
const SHORT=["FIRE","COMET","ORB","LANCE","FAN","WAVE","ARC","BLOOM","VOID","MEND","VEIL","QUAKE","RAIN","FROST","MIST","TIDE"]
const COLORS=[Color("#ff6a20"),Color("#35b8ff"),Color("#c66aff"),Color("#ffc853"),Color("#ff832b"),Color("#ffecb6"),Color("#a9d7ff"),Color("#ff4a16"),Color("#9862df"),Color("#76e58a"),Color("#f0c95d"),Color("#c5a179"),Color("#ef653d"),Color("#7ddcfa"),Color("#8c70c7"),Color("#39aed6")]
const DURATIONS=[7.0,3.0,3.0,1.55,2.6,2.5,1.5,4.5,2.7,4.1,4.0,3.6,5.0,3.2,4.5,3.0]
var active=[]
var sprites=[]
var node:MultiMeshInstance3D
var original=Fire.new()

static func index(id:String)->int:return IDS.find(id)
static func name_for(id:String)->String:
 var i=index(id)
 return NAMES[i] if i>=0 else ""
static func order_id(id:String)->String:return "testVfx_"+id
static func id_from_order(key:String)->String:
 return key.trim_prefix("testVfx_") if key.begins_with("testVfx_") and index(key.trim_prefix("testVfx_"))>=0 else ""
static func orders()->Array:
 return Array(IDS).map(func(id):return order_id(id))

func clear():
 active.clear()
 sprites.clear()
 original.clear()
 node=null

func play(id:String,origin:Vector3,destination:Vector3,born:float)->bool:
 var i=index(id)
 if i<0 or not origin.is_finite() or not destination.is_finite() or not is_finite(born):return false
 if active.size()>=MAX_CASTS:return false
 var seed=fposmod(origin.x*.173+destination.z*.319+born*.137+float(i)*.071,1.)
 active.append({"id":id,"i":i,"a":origin,"b":destination,"born":born,"seed":seed,"cue":-1,"impact":false})
 return true

func sprite(kind:float,at:Vector3,size:float,c:Color,seed:float,phase:float,alpha:float,aspect=1.):
 if sprites.size()>=CAPACITY or alpha<=0. or size<=0.:return
 sprites.append([Transform3D(Basis.from_scale(Vector3(size,size*aspect,size)),at),Color(c,alpha),Color(kind,seed,phase,0.)])

func strip(kind:float,from:Vector3,to:Vector3,width:float,c:Color,seed:float,phase:float,alpha:float):
 if sprites.size()>=CAPACITY or alpha<=0. or width<=0.:return
 var axis=to-from
 if axis.length_squared()<.001:return
 var side=Vector3(-axis.z,0,axis.x).normalized()*width
 if side==Vector3.ZERO:side=Vector3(0,0,width)
 var basis=Basis(axis,Vector3.UP*width,side)
 sprites.append([Transform3D(basis,to),Color(c,alpha),Color(kind,seed,phase,0.)])

func arc(a:Vector3,b:Vector3,u:float,height:float)->Vector3:
 return a.lerp(b,u)+Vector3.UP*(4.*height*u*(1.-u))

func fade(u:float,in_time=.12,out_time=.70)->float:
 return smoothstep(0.,in_time,u)*(1.-smoothstep(out_time,1.,u))

func radial(at:Vector3,angle:float,radius:float,h=0.)->Vector3:
 return at+Vector3(cos(angle)*radius,h,sin(angle)*radius)

func smoke(fx,at:Vector3,velocity:Vector3,born:float,life:float,s0:float,s1:float,c:Color,seed:float):
 fx.add_puff([at,velocity,born,life,s0,s1,c,-1,seed*TAU,.16,1.25,.38,seed])

func mote_ring(cast,at:Vector3,age:float,u:float,c:Color,n:int,radius:float,height:float,alpha:float,kind=5.):
 for j in n:
  var v=fposmod(float(j)/n+age*.43+float(cast.seed),1.)
  var theta=float(cast.seed)*TAU+j*2.399963+age*.84
  var spot=radial(at,theta,radius*(.60+.40*v),height*v)
  sprite(kind,spot,.22+.11*(1.-v),c,fposmod(float(cast.seed)+j*.119,1.),u,alpha*fade(v,.12,.55),1.33)

func original_fire(fx,event,age:float):
 var a:Vector3=event.a
 var b:Vector3=event.b
 var u=clampf(age/1.15,0.,1.)
 var seed=float(event.seed)
 if u<1.:
  var p=arc(a,b,u,1.65)
  var old=arc(a,b,maxf(0.,u-.16),1.65)
  original.ribbon(p,old,1.09,seed)
  original.sprite(p,1.42-.24*smoothstep(.88,1.,u),0.,seed,u,1.)
  fx.light(p,2.45,Color(1.,.25,.035,.26))
  var st=mini(24,floori(age/.0625))
  if st>int(event.cue):
   event.cue=st
   original.smoke(fx,p,Vector3(0,.17,0),fx.clock,2.05,.57,1.47,Color(.22,.18,.15,.77),seed+st*.23)
 elif not event.impact:
  event.impact=true
  original.impact(fx,b,event.born+1.15)

func animate(fx,event,age:float,low:bool):
 var id=String(event.id)
 var a:Vector3=event.a
 var b:Vector3=event.b
 var seed=float(event.seed)
 var born=float(event.born)
 var i=int(event.i)
 var c=COLORS[i]
 var u=clampf(age/float(DURATIONS[i]),0.,1.)
 var power=fade(u,.08,.72)
 var floor_b=Vector3(b.x,b.y+.06,b.z)
 var dir=Vector3(b.x-a.x,0,b.z-a.z).normalized()
 if dir==Vector3.ZERO:dir=Vector3.RIGHT
 var count=6 if low else 12
 if id=="fireball":
  original_fire(fx,event,age)
  return
 match id:
  "azureComet","violetOrb":
   var flight=1.25 if id=="azureComet" else 1.6
   var q=clampf(age/flight,0.,1.)
   if q<1.:
    var head=arc(a,b,q,2.25 if id=="azureComet" else 1.0)
    strip(2.,arc(a,b,maxf(0.,q-.20),2.25 if id=="azureComet" else 1.0),head,.86,c,seed,q,.92)
    sprite(0.,head,1.7 if id=="azureComet" else 1.95,c,seed,q,.95)
    mote_ring(event,head,age,q,c,4 if low else 8,.62,.6,.8)
   else:
    var v=clampf((age-flight)/(float(DURATIONS[i])-flight),0.,1.)
    sprite(1.,floor_b,1.1+4.6*v if id=="azureComet" else 4.8*(1.-v)+.45,c,seed,v,1.-v)
    sprite(0.,b+Vector3.UP*.50,3.0*(1.-v)+.45,c,seed,v,fade(v,.09,.4))
    mote_ring(event,b,age,v,c,count,1.8*v,.95,1.-v)
  "sunLance":
   var pulse=fade(u,.09,.35)
   strip(2.,a,b+Vector3.UP*.45,.42,c,seed,u,pulse)
   strip(2.,a,b+Vector3.UP*.45,.16,Color("#fff9d6"),seed+.1,u,pulse)
   sprite(0.,b+Vector3.UP*.38,2.1*(1.-u)+.5,c,seed,u,pulse)
   for j in (3 if low else 7):
    var q=fposmod(u*1.28+j*.17,1.)
    sprite(5.,a.lerp(b+Vector3.UP*.45,q)+Vector3.UP*.12,.20,c,seed+j*.07,u,pulse,1.6)
  "emberFan","tideSurge":
   var length=lerpf(.5,5.9 if id=="emberFan" else 7.1,smoothstep(0.,.67,u))
   var end=a+dir*length
   strip(9.,a+Vector3.UP*.07,end+Vector3.UP*.07,length*.95,c,seed,u,power)
   var side=Vector3(-dir.z,0,dir.x)
   for j in (4 if low else 8):
    var off=(float(j)/maxf(1.,float((4 if low else 8)-1))-.5)*length*.81
    var spot=end+side*off-dir*(absf(off)*.21+.20*(j%3))+Vector3.UP*(.25+.13*(j%3))
    sprite(4. if id=="emberFan" else 3.,spot,1.4+.15*(j%3),c,fposmod(seed+j*.091,1.),u,power*.89,.78 if id=="emberFan" else 1.05)
    if id=="tideSurge":sprite(0.,spot+Vector3.UP*.18-dir*.15,.68,Color("#c8ecf1"),seed+j*.091,u,power*.45,.55)
   if id=="tideSurge":
    sprite(3.,end-dir*.40+Vector3.UP*.24,2.2,Color("#65b9df"),seed,u,power*.58,.53)
  "dawnWave","frostNova":
   var size=lerpf(.5,8.0 if id=="dawnWave" else 6.5,1.-pow(1.-u,1.8))
   sprite(1.,floor_b,size,c,seed,u,power)
   sprite(1.,floor_b+Vector3.UP*.025,size*.78,c,seed+.1,u,power*.34)
   var n=6 if low else 14
   for j in n:
    var theta=seed*TAU+j*2.399963
    var radius=size*(.27+.10*float((j*7)%5)/4.)
    var crest=radial(b,theta,radius,.12+.13*(j%3))
    sprite(3.,crest,.58+.18*(j%4),c,seed+j*.031,u,power*.52,.65+.1*(j%3))
    if id=="frostNova":
     var rise=sin(PI*clampf(u*1.6-.07*(j%4),0.,1.))
     var point=radial(b,theta,radius*.93,.22+rise*(.22+.25*(j%3)))
     sprite(5.,point,.27+.14*(j%3),Color("#b8eaff"),seed+j*.07,u,power*rise,.95+rise*.83)
    else:
     sprite(0.,crest+Vector3.UP*.14,.28+.10*(j%3),Color("#fff1c7"),seed+j*.07,u,power*.58)
  "stormArc":
   var flash=fade(u,.045,.46)*(.79+.21*sin(age*27.))
   var n=5 if low else 9
   var prev=a
   var side=Vector3(-dir.z,0,dir.x)
   for j in range(1,n+1):
    var q=float(j)/n
    var spot=a.lerp(b+Vector3.UP*.48,q)+side*(sin(q*29.+seed*TAU)*.30*sin(q*PI))+Vector3.UP*(sin(q*38.+u*3.)*.22*sin(q*PI))
    strip(2.,prev,spot,.27,c,seed+j*.06,u,flash)
    strip(2.,prev,spot,.09,Color("#f5faff"),seed,u,flash)
    if not low and j%3==0 and j<n:
     strip(2.,spot,spot+side*sin(j*4.)*.74+Vector3.UP*.58,.15,c,seed,u,flash*.63)
    prev=spot
   sprite(0.,b+Vector3.UP*.56,1.8,c,seed,u,flash)
  "cinderBloom":
   var growth=1.-pow(1.-clampf(age/.72,0.,1.),2.)
   var quick=fade(clampf(age/1.45,0.,1.),.08,.35)
   for j in (3 if low else 6):
    var angle=seed*TAU+j*2.399963
    var spot=radial(b,angle,growth*(.22+j*.13),.32+growth*(.55+j*.13))
    sprite(0.,spot,1.1+growth*(1.8-j*.10),c,fposmod(seed+j*.14,1.),u,quick)
   sprite(1.,floor_b,.7+5.9*growth,c,seed,u,quick*.72)
   if not event.impact:
    event.impact=true
    for j in (4 if low else 8):
     smoke(fx,radial(b,j*2.4,.45,.45),Vector3(cos(j)*.72,1.12,sin(j)*.72),born+j*.037,2.9,.65,2.45,Color(.27,.20,.17,.78),seed+j*.15)
   mote_ring(event,b,age,u,c,count,1.6+growth*.6,1.4,power*.75)
  "voidCollapse":
   var collapse=1.-smoothstep(0.,.67,u)
   var n=7 if low else 16
   sprite(1.,floor_b,1.0+6.0*collapse,c,seed,u,power*.54)
   sprite(0.,b+Vector3.UP*.5,.60+2.*collapse,Color("#4c2e74"),seed,u,power)
   for j in n:
    var theta=j*TAU/n+age*2.6
    var pos=radial(b,theta,2.6*collapse+.1,.68+.3*sin(theta*2.))
    var tail=radial(b,theta-.30,2.6*collapse+.65,.68)
    strip(2.,tail,pos,.31,c,seed+j*.03,u,power*.72)
    if j%2==0:sprite(3.,pos,.78,Color("#66518a"),seed+j*.09,u,power*.56)
  "verdantMend":
   sprite(6.,floor_b,3.7,Color("#65ba6c"),seed,u,power*.72)
   sprite(1.,floor_b,2.5,c,seed,u,power*.43)
   for j in (3 if low else 6):
    var v=fposmod(age*.30+j*.17,1.)
    sprite(3.,radial(b,seed*TAU+j*2.4+age*.55,1.24,.25+v*.85),.86,Color("#75a879"),seed+j*.1,u,power*.36,.85)
   mote_ring(event,b,age,u,c,8 if low else 18,1.52,2.4,power,5.)
   for j in (3 if low else 6):
    var v=fposmod(age*.32+float(j)/6.,1.)
    var spot=radial(b,age*1.5+j*2.4,1.1*(1.-v),v*2.05+.16)
    sprite(0.,spot,.34,Color("#d1ffbd"),seed+j*.13,u,power*fade(v,.10,.70))
  "sanctuaryVeil":
   var radius=3.6*smoothstep(0.,.14,u)
   sprite(6.,floor_b,maxf(.15,radius),c,seed,u,power)
   sprite(7.,b+Vector3.UP*(radius*.36),maxf(.15,radius),Color("#8bcfe5"),seed,u,power*.65,.79)
   sprite(1.,floor_b+Vector3.UP*.06,radius*.85,c,seed,u,power*.58)
   for j in (3 if low else 6):
    var angle=seed*TAU+j*2.4+age*.5
    sprite(3.,radial(b,angle,radius*.36,.28+.38*(j%3)),.84,Color("#a6d8db"),seed+j*.12,u,power*.30,1.3)
   mote_ring(event,b,age,u,c,6 if low else 12,1.65,2.3,power*.62,5.)
  "earthwake":
   var size=lerpf(.35,7.6,1.-pow(1.-u,1.5))
   sprite(1.,floor_b,size,Color("#9a7959"),seed,u,power*.28)
   for j in (4 if low else 9):
    var theta=j*2.399963+seed*TAU
    var length=size*.45*(.70+.30*sin(j*3.+1.))
    strip(8.,floor_b+Vector3.UP*.02,radial(floor_b,theta,length,.02),.42,Color("#765343"),seed+j*.12,u,power*.92)
    var h=sin(PI*clampf(u*1.8-j*.035,0.,1.))*.62
    sprite(5.,radial(b,theta,length*.48,h+.12),.27+.12*(j%3),Color("#705441"),seed+j*.13,u,power,.70+.35*(j%3))
    sprite(3.,radial(b,theta,length*.74,.16+.07*(j%3)),.8+.30*(j%4),Color("#8b765c"),seed+j*.19,u,power*.57,.61)
   if not event.impact:
    event.impact=true
    for j in (4 if low else 8):
     smoke(fx,radial(b,j*2.4,.45,.1),Vector3(cos(j)*1.2,.15,sin(j)*1.2),born+j*.06,2.45,.55,2.2,Color(.52,.44,.33,.60),seed+j*.16)
  "brimstoneRain":
   var n=5 if low else 10
   for j in n:
    var delay=j*.15
    var q=clampf((age-delay)/.85,0.,1.)
    if age<delay:continue
    var target=radial(b,j*2.399963+seed*TAU,1.8*sqrt(float(j)/n),.07)
    if q<1.:
     var head=target+Vector3(.7*(1.-q),5.0*(1.-q),.5*(1.-q))
     var tail=head+Vector3(.28,1.4,.22)
     strip(2.,tail,head,.50,c,seed+j*.11,u,.89)
     sprite(0.,head,.64,c,seed+j*.05,u,.95)
    else:
     var v=clampf((age-delay-.85)/3.1,0.,1.)
     sprite(4.,target+Vector3.UP*.33,1.1,c,seed+j*.07,v,(1.-v)*smoothstep(0.,.12,v),.66)
     sprite(0.,target+Vector3.UP*.05,.96,Color("#d45f25"),seed+j*.11,v,(1.-v)*.34,.30)
   if age>1.4 and not event.impact:
    event.impact=true
    for j in (4 if low else 8):
     smoke(fx,radial(b,j*2.4,.98,.30),Vector3(0,.64,0),born+1.1+j*.12,2.8,.61,1.85,Color(.27,.21,.17,.75),seed+j*.17)
  "shadowMist":
   var n=5 if low else 12
   for j in n:
    var angle=seed*TAU+j*2.399963+age*.35
    var radius=(.22+1.85*smoothstep(0.,.56,u))*(.60+.40*float(j%4)/3.)
    var spot=radial(b,angle,radius,.24+.18*(j%3))
    sprite(3.,spot,2.0+1.05*u,Color("#51445e"),fposmod(seed+j*.10,1.),u,power*.63,.74+.1*(j%3))
   sprite(3.,b+Vector3.UP*.3,3.3+1.6*u,Color("#594b69"),seed,u,power*.43,.46)

func advance(fx,clock:float,root_node:Node3D):
 sprites.clear()
 original.begin()
 var low=active.size()>4
 for j in range(active.size()-1,-1,-1):
  var event=active[j]
  var age=clock-float(event.born)
  if age<0.:continue
  if age>=float(DURATIONS[int(event.i)]):
   active.remove_at(j)
   continue
  animate(fx,event,age,low)
 original.draw_impacts(fx,clock)
 original.flush(root_node)
 flush(root_node)

func flush(root_node:Node3D):
 if sprites.is_empty() and not is_instance_valid(node):return
 if not is_instance_valid(node):
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.use_colors=true
  mm.use_custom_data=true
  mm.mesh=QuadMesh.new()
  mm.instance_count=CAPACITY
  mm.visible_instance_count=0
  node=MultiMeshInstance3D.new()
  node.name="FantasyVisualLibrary"
  node.multimesh=mm
  node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  var mat=ShaderMaterial.new()
  mat.shader=SHADER
  mat.render_priority=8
  node.material_override=mat
  node.custom_aabb=AABB(Vector3(-100,-60,-100),Vector3(420,260,420))
  root_node.add_child(node)
 var mm=node.multimesh
 for i in sprites.size():
  var s=sprites[i]
  mm.set_instance_transform(i,s[0])
  mm.set_instance_color(i,s[1])
  mm.set_instance_custom_data(i,s[2])
 mm.visible_instance_count=sprites.size()
