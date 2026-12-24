extends RefCounted

# Close views of the same species, colours and stages as building-standard/nature.
# One surface per model, shared across the map. No simulation or global RNG.
const BARK=Color("805e3e")
const CUT=Color("e2b476")
const OAK=[Color("51822d"),Color("648c36"),Color("416e30"),Color("71953a"),Color("b48532")]
const PINE=[Color("345f38"),Color("2c553c"),Color("426833")]
const WELL=9
var material=ShaderMaterial.new()
var models={}
var rng=RandomNumberGenerator.new()
var points=PackedVector3Array()
var normals=PackedVector3Array()
var colors=PackedColorArray()

func _init(fog):
 material.shader=preload("res://nature.gdshader")
 material.set_shader_parameter("sight",fog)

func model(kind:int,stage:int)->ArrayMesh:
 var key=Vector2i(kind,stage)
 if models.has(key):return models[key]
 rng.seed=173+kind*31
 match kind:
  8:ore(stage)
  WELL:wellhead(stage)
  10:berries(stage)
  _:
   if stage>0:timber()
   elif kind>=11:palms(kind)
   elif kind in [4,5,6]:pine(kind-4)
   else:oak(4 if kind==7 else kind)
 var arrays=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=points
 arrays[Mesh.ARRAY_NORMAL]=normals
 arrays[Mesh.ARRAY_COLOR]=colors
 var result=ArrayMesh.new()
 result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 models[key]=result
 points=PackedVector3Array()
 normals=PackedVector3Array()
 colors=PackedColorArray()
 return result

func radial(angle:float,r:float,y:float=0.)->Vector3:
 return Vector3(cos(angle)*r,y,sin(angle)*r)

# Oil pads keep the contributor's stained ground, survey stakes and drums.
# Add a raised casing and a three-window reserve gauge facing the camera.
func column(base:Vector3,r:float,h:float,color:Color,sides=12):
 var rise=Vector3.UP*h
 for i in sides:
  var a=base+radial(i*TAU/sides,r)
  var b=base+radial((i+1)*TAU/sides,r)
  face(a,a+rise,b,color)
  face(b,a+rise,b+rise,color)
  face(base+rise,b+rise,a+rise,color)

func plate(center:Vector3,size:Vector3,color:Color,yaw=0.):
 var axes=[Vector3.RIGHT.rotated(Vector3.UP,yaw)*size.x*.5,Vector3.UP*size.y*.5,Vector3.BACK.rotated(Vector3.UP,yaw)*size.z*.5]
 for i in 3:
  var u=axes[(i+1)%3]
  for side in [-1,1]:
   var v=axes[(i+2)%3]*side
   var p=center+axes[i]*side
   face(p-u-v,p+u-v,p+u+v,color)
   face(p-u-v,p+u+v,p-u+v,color)

func wellhead(level:int):
 var iron=Color("343c40")
 var steel=Color("949ea1")
 var red=Color("d13922")
 var gold=Color("ffb832")
 plate(Vector3(0,.042,0),Vector3(.85,.08,.85),Color("a29c8b"))
 column(Vector3.UP*.082,.32,.08,iron)
 for i in 8:
  column(radial(i*TAU/8.,.268,.162),.032,.044,steel,4)
 if level==0:
  column(Vector3.UP*.162,.23,.075,steel)
  plate(Vector3.UP*.245,Vector3(.38,.02,.07),red)
  plate(Vector3.UP*.246,Vector3(.07,.02,.38),red)
  return
 column(Vector3.UP*.162,.143,.53,steel)
 for y in [.23,.47,.67]:column(Vector3.UP*y,.195,.058,iron)
 # Red handwheel with a hollow rim, four spokes and a steel hub.
 column(Vector3.UP*.728,.064,.13,steel)
 for i in 12:
  var angle=i*TAU/12.
  plate(radial(angle,.225,.84),Vector3(.045,.048,.13),red,-angle)
 plate(Vector3.UP*.84,Vector3(.43,.028,.029),red)
 plate(Vector3.UP*.841,Vector3(.029,.028,.43),red)
 column(Vector3.UP*.855,.045,.03,iron,6)
 var post=Vector3(.61,0.,-.43)
 column(post,.049,.54,steel,8)
 plate(post+Vector3.UP*.59,Vector3(.25,.58,.125),iron,PI/4.)
 for i in 3:
  var light=post+Vector3(.049,.43+i*.16,.049)
  plate(light,Vector3(.175,.103,.022),gold if i<level else Color("58595a"),PI/4.)

func face(a:Vector3,b:Vector3,c:Vector3,color:Color,flex:float=0.):
 var n=(b-a).cross(c-a).normalized()
 var pigment=Color(color,flex)
 for p in [a,b,c]:
  points.push_back(p)
  normals.push_back(n)
  colors.push_back(pigment)

# Tapered branches and logs, with contrasting end grain on cut surfaces.
func limb(a:Vector3,b:Vector3,r:float,tip:float,cut=false):
 var axis=(b-a).normalized()
 var u=axis.cross(Vector3.RIGHT if absf(axis.x)<.9 else Vector3.UP).normalized()
 var v=axis.cross(u)
 for i in 6:
  var t=i*TAU/6.
  var p=u*cos(t)+v*sin(t)
  var q=u*cos(t+TAU/6.)+v*sin(t+TAU/6.)
  var wood=BARK*rng.randf_range(.8,1.15)
  face(a+p*r,a+q*r,b+p*tip,wood)
  face(b+p*tip,a+q*r,b+q*tip,wood)
  if cut:
   face(b,b+p*tip,b+q*tip,CUT)
   face(a,a+q*r,a+p*r,CUT)

# Offset rings give each leafy mass and stone a broken, faceted contour.
func clump(at:Vector3,size:Vector3,color:Color,flex=0.,sides=6):
 var low=[]
 var high=[]
 var phase=rng.randf()*TAU
 for i in sides:
  var a=phase+i*TAU/sides
  low.append(at+size*radial(a,rng.randf_range(.78,1.12),-.32))
  high.append(at+size*radial(a+PI/sides,rng.randf_range(.68,1.),rng.randf_range(.24,.65)))
 for i in sides:
  var j=(i+1)%sides
  face(at-Vector3.UP*size.y,low[i],low[j],color*.73,flex)
  face(low[i],high[i],low[j],color*.91,flex)
  face(high[i],high[j],low[j],color,flex)
  face(high[i],at+Vector3.UP*size.y,high[j],color*1.08,flex)

func trunk(height:float,r:float):
 limb(Vector3.ZERO,Vector3.UP*height,r,r*.55)
 for i in 5:
  limb(Vector3.UP*r*2.,radial(i*TAU/5.,r*2.25),r*.65,r*.19)

func oak(k:int):
 var h=[1.85,1.59,2.08,1.77,1.89][k]
 var radius=[.72,.85,.61,.76,.69][k]
 trunk(h*.65,.112)
 for i in 12:
  var t=i/12.
  var p=radial(i*2.4,radius*(.94-.65*t),h*(.47+.39*t))
  if i<6:limb(Vector3.UP*h*.27,p,.063,.025)
  var r=radius*rng.randf_range(.45,.64)
  var leaf=OAK[k]*(.83+t*.24)
  clump(p,Vector3(r,r*.93,r),leaf,.35+t*.58)
  for j in 3:
   var bud=p+radial(j*2.1+i,r*.74,r*.38)
   clump(bud,Vector3.ONE*r*.41,leaf*1.08,.42+t*.58,4)

func pine(k:int):
 var h=[2.55,2.25,2.76][k]
 var tiers=[7,6,8][k]
 trunk(h*.85,.088)
 for i in tiers:
  var t=float(i)/tiers
  var y=h*(.2+t*.71)
  var r=[.69,.75,.59][k]*(1.-.82*t)
  var ring=[]
  for j in 18:
   ring.append(radial(j*TAU/18.+i*.94,r*rng.randf_range(.91,1.08)*(1. if j%2 else .63),y+(.04 if j%2==0 else -.086)))
  for j in 18:
   var col=PINE[k]*rng.randf_range(.86,1.16)
   var tip=Vector3.UP*minf(h,y+r*.83+.16)
   face(ring[j],tip,ring[(j+1)%18],col,.2+.75*t)
   face(ring[j],ring[(j+1)%18],Vector3.UP*(y-.045),col*.65,.2+.75*t)
   if j%2:
    var bough=ring[j].lerp(tip,.23)
    clump(bough,Vector3(.23,.28,.23)*r,col*1.11,.2+.75*t,4)

func palms(kind:int):
 for i in (2 if kind==13 else 1):
  var base=Vector3.RIGHT*(.18 if i else 0.)
  var h=1.48 if i else (1.72 if kind==12 else 2.04)
  var lean=radial([.2,1.9,2.6][kind-11],.24) if not i else Vector3.RIGHT*.31
  var crown=base
  for j in 7:
   var t=(j+1)/7.
   var p=base+lean*t*t+Vector3.UP*t*h
   limb(crown,p,.087-t*.021,.069-t*.021)
   crown=p
  clump(crown-Vector3.UP*.063,Vector3.ONE*.14,Color("a5672c"))
  for j in 14:
   var a=j*2.4
   var reach=.96-.027*j
   var side=radial(a+PI/2.,.139)
   var green=Color("739433")*(.73+.025*j)
   var last=crown
   var edge=Vector3.ZERO
   for l in 6:
    var t=(l+1)/6.
    var p=crown+radial(a,reach*t,.25*sin(PI*t)+t*(j*.049-.39))
    var width=side*sin(PI*t)
    for sign_x in [-1,1]:
     var old=last+edge*sign_x-Vector3.UP*.54*edge.length()
     var end=p+width*sign_x-Vector3.UP*.54*width.length()
     var tone=green if sign_x==1 else green*.79
     if l<5:face(last,p,end,tone,.68)
     if l>0:face(last,end,old,tone*.91,.68)
    last=p
    edge=width

func timber():
 limb(Vector3.ZERO,Vector3.UP*.25,.128,.111,true)
 for i in 2:
  var z=.23 if i else -.24
  limb(Vector3(-.4,.09,z),Vector3(.49,.09,z+.072),.09,.074,true)
 for i in 7:
  clump(radial(i*2.4,.34,.018),Vector3(.049,.024,.03),CUT,0.,4)

func berries(stage:int):
 # Generate the same branches for all three stages. Remove fruit in place.
 for i in 5:
  var p=radial(i*TAU/4.,.35 if i<4 else 0.,.23 if i<4 else .38)
  limb(Vector3.ZERO,p,.042,.014)
  clump(p,Vector3(.32,.255,.32),Color("52812e"))
  for j in 4:
   clump(p+radial(j*TAU/4.,.21,.105),Vector3(.15,.135,.15),Color("629133"),0.,5)
 for i in 5:
  var p=radial(i*TAU/4.,.35 if i<4 else 0.,.23 if i<4 else .38)
  for j in [6,3,1][stage]:
   var a=i+j*2.4
   var center=p+radial(a,.245,.17)
   for k in 3:
    var fruit=center+radial(k*TAU/3.,.046,.04 if k==1 else 0.)
    for side in 4:
     var left=fruit+radial(side*PI/2.,.058)
     var right=fruit+radial((side+1)*PI/2.,.058)
     face(left,fruit+Vector3.UP*.06,right,Color("ee3928"))
     face(right,fruit-Vector3.UP*.06,left,Color("be2425"))

func ore(stage:int):
 var scale=[1.,.74,.48][stage]
 for i in 14:
  var r=rng.randf_range(.068,.143)
  clump(radial(i*2.4,rng.randf_range(.34,.78)*sqrt(scale),r*.28),Vector3(r,r*.51,r),Color("50545c"),0.,4)
 for i in [13,9,6][stage]:
  var d=sqrt(i/13.)
  var r=(.41-.19*d)*scale
  var h=r*(1.18-.52*d)
  var p=radial(i*2.4,d*.61*scale,h*.74)
  clump(p,Vector3(r,h,r*.87),Color("7995ac")*rng.randf_range(.79,1.12))
  clump(p+Vector3(0,h*.82,0),Vector3(r*.51,r*.18,r*.38),Color("c2d9e7"),0.,4)
