extends RefCounted
# Original hoofed wildlife art. The simulation owns position, direction and
# movement; this palette/pose layer never sends an order or changes a match.
# All body, neck, tail and two-part leg meshes are cached per coat. Animals
# share a material and geometry, while their joints remain independently posed.
const HORSES=[
 ["a66337","392a24","e4cdb0","382b28"],
 ["79412c","291d18","e5d3bc","332725"],
 ["59524e","292a2d","e8ded0","343233"],
 ["ad8a65","594634","f5e5c9","514035"]
]
const COWS=[
 ["e7dfcb","372e2c","d5897e","c7ae83"],
 ["ba8a52","704c37","b8806e","e4c99e"],
 ["e7d8bd","8b5036","ca8a79","ddc49c"],
 ["d2b894","494039","b98072","d7bd98"]
]
var caches={}
var material=StandardMaterial3D.new()

func _init():
 material.vertex_color_use_as_albedo=true
 material.vertex_color_is_srgb=true
 material.roughness=.94
 material.cull_mode=BaseMaterial3D.CULL_DISABLED
 material.texture_repeat=true
 material.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
 material.albedo_texture=coat_grain()

# Small repeatable hide/fibre detail. A fixed seed and mipmaps keep the
# coat grain gentle at close range and clean, not noisy, at normal RTS zoom.
func coat_grain()->ImageTexture:
 var rng=RandomNumberGenerator.new()
 rng.seed=919
 var img=Image.create_empty(64,64,false,Image.FORMAT_RGB8)
 for y in 64:
  for x in 64:
   var wave=sin(TAU*(x*3.+y*5.)/64.)*.024+sin(TAU*(x*11.-y*7.)/64.)*.018
   var shade=clampf(.96+wave-rng.randf()*.05,.84,1.)
   img.set_pixel(x,y,Color(shade,shade,shade))
 img.generate_mipmaps()
 return ImageTexture.create_from_image(img)

class Builder:
 var surface=SurfaceTool.new()
 func _init():
  surface.begin(Mesh.PRIMITIVE_TRIANGLES)
 func coat_patch(pos:Vector3)->bool:
  # Two asymmetric, broken silhouettes. Assign a whole facet a pigment
  # instead of smearing black into white across a coarse triangle.
  var side=1. if pos.z>0. else -1.
  var a=Vector2((pos.x+.36)*3.8+side*.32,(pos.y-.84)*5.2)
  var b=Vector2((pos.x-.22)*4.9-side*.31,(pos.y-.61)*6.0)
  var c=Vector2((pos.x+.07)*5.3+side*.5,(pos.y-.94)*8.0)
  var edge=.95+.15*sin(pos.x*24.+pos.z*14.)+.14*cos(pos.y*19.)
  return a.length_squared()<edge or b.length_squared()<edge*.83 or c.length_squared()<edge*.55
 func pigment(pos:Vector3,n:Vector3,base:Color,mark:int)->Color:
  var col=base
  if mark<0:
   # A horse's darker belly and slightly lighter shoulders are baked
   # into the coat, with a subtle ridge over the back.
   var belly=.87+.13*smoothstep(.54,.8,pos.y)
   var ridge=.035*sin((pos.x+.13)*6.)*smoothstep(.76,1.02,pos.y)
   col=Color(col.r*(belly+ridge),col.g*(belly+ridge),col.b*(belly+ridge),1.)
  var tone=clampf(.94+.07*n.y+.025*cos(pos.x*26.+pos.z*31.),.79,1.06)
  return Color(col.r*tone,col.g*tone,col.b*tone,1.)
 func triangle(a,b,c,na,nb,nc,base,patch,mark=0):
  var color=patch if mark>0 and coat_patch((a+b+c)/3.) else base
  for v in [[a,na],[b,nb],[c,nc]]:
   surface.set_normal(v[1])
   surface.set_color(pigment(v[0],v[1],color,mark))
   # UVs stay fixed on each face, including moving joints.
   var n:Vector3=v[1].abs()
   var p:Vector3=v[0]
   var uv=Vector2(p.x,p.z) if n.y>maxf(n.x,n.z) else (Vector2(p.z,p.y) if n.x>n.z else Vector2(p.x,p.y))
   surface.set_uv(uv*5.)
   surface.add_vertex(v[0])
 func loft(profile:Array,sides:int,base:Color,patch:Color,mark:int=0):
  # Profile rows are x, centre-height, vertical radius, side radius.
  # Ring lofts produce a connected sculpted outline with soft normals,
  # unlike stacking disconnected stock spheres.
  var rings=[]
  var normals=[]
  for j in profile.size():
   var p=profile[j]
   var prev=profile[maxi(0,j-1)]
   var next=profile[mini(profile.size()-1,j+1)]
   var span=maxf(.001,next[0]-prev[0])
   var ring=[]
   var normal=[]
   for i in sides:
    var a=TAU*i/sides
    var y=cos(a)
    var z=sin(a)
    ring.append(Vector3(p[0],p[1]+p[2]*y,p[3]*z))
    var slope=(next[1]-prev[1]+(next[2]-prev[2])*y)/span
    var width=(next[3]-prev[3])*z/span
    var axis=Vector3(1.,slope,width)
    var round_normal=Vector3(0.,y/maxf(.02,p[2]),z/maxf(.02,p[3])).normalized()
    normal.append((round_normal-axis.normalized()*round_normal.dot(axis.normalized())).normalized())
   rings.append(ring)
   normals.append(normal)
  for j in range(profile.size()-1):
   for i in sides:
    var k=(i+1)%sides
    triangle(rings[j][i],rings[j][k],rings[j+1][i],normals[j][i],normals[j][k],normals[j+1][i],base,patch,mark)
    triangle(rings[j][k],rings[j+1][k],rings[j+1][i],normals[j][k],normals[j+1][k],normals[j+1][i],base,patch,mark)
  for j in [0,profile.size()-1]:
   var cap=Vector3(profile[j][0],profile[j][1],0.)
   var n=Vector3.LEFT if j==0 else Vector3.RIGHT
   for i in sides:
    var k=(i+1)%sides
    triangle(cap,rings[j][i],rings[j][k],n,n,n,base,patch,mark)
 func oval(at:Vector3,r:Vector3,base:Color,sides:int=8,bands:int=4):
  # Small anatomical details are rounded, not another full body part.
  var rings=[]
  var normals=[]
  for j in range(bands+1):
   var a=-PI*.5+PI*j/bands
   var x=sin(a)
   var radial=maxf(.0002,cos(a))
   var ring=[]
   var normal=[]
   for i in sides:
    var b=TAU*i/sides
    var n=Vector3(x,cos(b)*radial,sin(b)*radial)
    ring.append(at+n*r)
    normal.append((n/r).normalized())
   rings.append(ring);normals.append(normal)
  for j in bands:
   for i in sides:
    var k=(i+1)%sides
    triangle(rings[j][i],rings[j][k],rings[j+1][i],normals[j][i],normals[j][k],normals[j+1][i],base,base)
    triangle(rings[j][k],rings[j+1][k],rings[j+1][i],normals[j][k],normals[j+1][k],normals[j+1][i],base,base)
 func tube(a:Vector3,b:Vector3,ra:Vector2,rb:Vector2,col:Color,sides:int=8):
  # Tapered anatomical segments; caps make both joints complete.
  var axis=(b-a).normalized()
  var u=axis.cross(Vector3.FORWARD if absf(axis.z)<.91 else Vector3.UP).normalized()
  var v=axis.cross(u)
  var ring_a=[];var ring_b=[];var norms=[]
  for i in sides:
   var ang=TAU*i/sides
   var y=cos(ang);var z=sin(ang)
   ring_a.append(a+u*(ra.x*y)+v*(ra.y*z))
   ring_b.append(b+u*(rb.x*y)+v*(rb.y*z))
   norms.append((u*y+v*z).normalized())
  for i in sides:
   var j=(i+1)%sides
   triangle(ring_a[i],ring_a[j],ring_b[i],norms[i],norms[j],norms[i],col,col)
   triangle(ring_a[j],ring_b[j],ring_b[i],norms[j],norms[j],norms[i],col,col)
   triangle(a,ring_a[i],ring_a[j],-axis,-axis,-axis,col,col)
   triangle(b,ring_b[j],ring_b[i],axis,axis,axis,col,col)
 func finish()->ArrayMesh:
  surface.index()
  return surface.commit()

func mesh_instance(parent,mesh):
 var item=MeshInstance3D.new()
 item.mesh=mesh
 item.material_override=material
 # A soft ground shadow already accompanies each animal.
 item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(item)
 return item

func coat_for(k:String,variant:int)->Array:
 return (HORSES if k=="horse" else COWS)[posmod(variant,4)]

func body_mesh(horse:bool,base:Color,mark:Color)->ArrayMesh:
 var b=Builder.new()
 if horse:
  b.loft([[-.66,.82,.043,.052],[-.59,.825,.155,.166],[-.49,.825,.23,.222],[-.29,.815,.255,.238],[-.08,.81,.225,.194],[.11,.825,.23,.193],[.29,.86,.25,.216],[.46,.88,.204,.177],[.54,.87,.082,.075]],12,base,mark,-1)
 else:
  b.loft([[-.69,.68,.05,.055],[-.62,.68,.16,.208],[-.52,.685,.245,.298],[-.33,.69,.276,.326],[-.13,.69,.287,.34],[.08,.702,.29,.343],[.26,.717,.274,.31],[.43,.73,.244,.254],[.55,.73,.177,.177],[.62,.73,.073,.081]],14,base,mark,1)
  # Small shaded udder. At normal zoom it helps distinguish a cow's
  # silhouette without relying entirely on coat colour.
  b.oval(Vector3(-.34,.41,0),Vector3(.15,.077,.12),Color("c88d82"),6,3)
 return b.finish()

func head_mesh(horse:bool,base:Color,mark:Color,accent:Color,dark:Color)->ArrayMesh:
 var b=Builder.new()
 if horse:
  # A sloping neck, angular poll, narrow cheek and broad soft muzzle.
  b.tube(Vector3(-.065,-.05,0),Vector3(.195,.36,0),Vector2(.158,.178),Vector2(.086,.106),base)
  b.loft([[.113,.376,.062,.07],[.176,.39,.104,.094],[.267,.36,.108,.101],[.345,.292,.094,.085],[.405,.213,.07,.071],[.445,.207,.058,.064]],9,base,base)
  b.oval(Vector3(.431,.199,0),Vector3(.07,.057,.079),dark.lightened(.08),8,3)
  b.tube(Vector3(-.08,.051,0),Vector3(.122,.439,0),Vector2(.054,.061),Vector2(.047,.064),mark,7)
  b.oval(Vector3(.156,.468,0),Vector3(.12,.035,.068),mark,8,3)
  b.oval(Vector3(.274,.368,0),Vector3(.10,.032,.026),accent,6,3)
  for s in [-1.,1.]:
   b.tube(Vector3(.17,.443,s*.056),Vector3(.135,.563,s*.081),Vector2(.038,.024),Vector2(.008,.009),base.lightened(.08),5)
   b.tube(Vector3(.181,.473,s*.058),Vector3(.15,.546,s*.081),Vector2(.016,.01),Vector2(.002,.002),dark.lightened(.23),4)
   b.oval(Vector3(.245,.393,s*.088),Vector3(.029,.021,.009),dark,6,3)
   b.oval(Vector3(.438,.213,s*.066),Vector3(.019,.012,.009),Color("272020"),6,3)
 else:
  # Broad neck and dewlap, long face, square pink muzzle, side-facing
  # ears and two short cream horns (no horse-like narrow poll).
  b.tube(Vector3(-.08,-.045,0),Vector3(.22,.036,0),Vector2(.19,.207),Vector2(.117,.17),base)
  b.loft([[.147,.082,.092,.108],[.211,.08,.137,.152],[.304,.025,.118,.147],[.403,-.038,.083,.125],[.47,-.037,.052,.10]],10,base,mark)
  b.oval(Vector3(.441,-.047,0),Vector3(.086,.066,.126),accent,8,4)
  for s in [-1.,1.]:
   b.oval(Vector3(.271,.112,s*.137),Vector3(.028,.024,.013),dark,6,3)
   b.oval(Vector3(.487,-.026,s*.072),Vector3(.021,.014,.014),dark,6,3)
   b.tube(Vector3(.179,.151,s*.112),Vector3(.113,.174,s*.231),Vector2(.042,.047),Vector2(.012,.023),base.lightened(.02),6)
   b.tube(Vector3(.167,.162,s*.121),Vector3(.091,.186,s*.202),Vector2(.017,.024),Vector2(.006,.012),accent,5)
   b.tube(Vector3(.176,.193,s*.082),Vector3(.138,.28,s*.128),Vector2(.022,.024),Vector2(.012,.014),Color("dfccaa"),6)
   b.tube(Vector3(.138,.28,s*.128),Vector3(.17,.312,s*.155),Vector2(.012,.014),Vector2(.003,.004),Color("a68c67"),5)
 return b.finish()

func tail_mesh(horse:bool,base:Color,mark:Color)->ArrayMesh:
 var b=Builder.new()
 if horse:
  b.tube(Vector3.ZERO,Vector3(-.14,-.22,0),Vector2(.064,.06),Vector2(.066,.052),mark,7)
  b.tube(Vector3(-.14,-.22,0),Vector3(-.18,-.52,0),Vector2(.066,.052),Vector2(.034,.025),mark,7)
  b.tube(Vector3(-.18,-.52,0),Vector3(-.145,-.64,0),Vector2(.034,.025),Vector2(.006,.006),mark.lightened(.055),6)
 else:
  b.tube(Vector3.ZERO,Vector3(-.105,-.26,0),Vector2(.02,.025),Vector2(.018,.02),base,6)
  b.tube(Vector3(-.105,-.26,0),Vector3(-.06,-.53,0),Vector2(.018,.02),Vector2(.011,.014),base,6)
  b.oval(Vector3(-.065,-.52,0),Vector3(.043,.075,.038),mark,7,3)
 return b.finish()

func leg_mesh(horse:bool,front:bool,base:Color,dark:Color)->Dictionary:
 var hip_y=.668 if horse else .511
 var knee=Vector3(.032 if front else -.074,-hip_y*.48,0)
 var lower=Vector3(-knee.x,-hip_y*.52+.056,0)
 var up=Builder.new()
 var down=Builder.new()
 var radius=.062 if horse else .092
 up.tube(Vector3(0,.034,0),knee,Vector2(radius,radius*.91),Vector2(radius*.56,radius*.60),base,8)
 # Lower limbs and square-ended hooves are modelled separately so their
 # articulation remains visible when the animal walks.
 up.oval(knee,Vector3(radius*.60,radius*.53,radius*.57),dark.lerp(base,.58),7,3)
 var hoof_r=.066 if horse else .08
 down.tube(Vector3.ZERO,lower,Vector2(radius*.53,radius*.56),Vector2(radius*.45,radius*.40),dark.lerp(base,.28),7)
 down.tube(lower+Vector3(0,.024,0),lower-Vector3(0,.056,0),Vector2(hoof_r*.85,hoof_r*.60),Vector2(hoof_r,hoof_r*.74),dark,7)
 return {"upper":up.finish(),"lower":down.finish(),"pivot":knee,"hip_y":hip_y}

func model(k:String,variant:int)->Dictionary:
 var key=Vector2i(0 if k=="horse" else 1,posmod(variant,4))
 if caches.has(key):return caches[key]
 var colors=coat_for(k,variant)
 var base=Color(colors[0]);var mark=Color(colors[1]);var accent=Color(colors[2]);var dark=Color(colors[3])
 var horse=k=="horse"
 var result={"body":body_mesh(horse,base,mark),"head":head_mesh(horse,base,mark,accent,dark),"tail":tail_mesh(horse,base,mark),"front":leg_mesh(horse,true,base,dark),"hind":leg_mesh(horse,false,base,dark)}
 result.far=combine_rest(result,horse)
 caches[key]=result
 return result

# Far/high-load views share the identical resting silhouette in a
# single indexed surface with one draw per animal, instead of posing
# eleven individual surfaces. No separate art needs to be generated.
func combine_rest(meshes:Dictionary,horse:bool)->ArrayMesh:
 var joined=SurfaceTool.new()
 joined.begin(Mesh.PRIMITIVE_TRIANGLES)
 joined.append_from(meshes.body,0,Transform3D.IDENTITY)
 var h=Vector3(.36,.91,0) if horse else Vector3(.45,.72,0)
 var t=Vector3(-.575,.88,0) if horse else Vector3(-.63,.76,0)
 joined.append_from(meshes.head,0,Transform3D(Basis.IDENTITY,h))
 joined.append_from(meshes.tail,0,Transform3D(Basis.IDENTITY,t))
 for s in [-1.,1.]:
  for front in [false,true]:
   var part=meshes.front if front else meshes.hind
   var location=hip_at(horse,front,s,part.hip_y)
   joined.append_from(part.upper,0,Transform3D(Basis.IDENTITY,location))
   joined.append_from(part.lower,0,Transform3D(Basis.IDENTITY,location+part.pivot))
 joined.index()
 return joined.commit()

func hip_at(horse:bool,front:bool,s:float,height:float)->Vector3:
 return Vector3((.36 if front else -.39) if horse else (.40 if front else -.43),height,s*(.142 if horse else .20))

func figure(parent:Node3D,k:String,id:int)->Array:
 var horse=k=="horse"
 var meshes=model(k,id)
 var body=Node3D.new()
 parent.add_child(body)
 var details=Node3D.new()
 body.add_child(details)
 mesh_instance(details,meshes.body)
 var far=mesh_instance(body,meshes.far)
 far.visible=false
 var head=Node3D.new()
 head.position=Vector3(.36,.91,0) if horse else Vector3(.45,.72,0)
 details.add_child(head)
 mesh_instance(head,meshes.head)
 var tail=Node3D.new()
 tail.position=Vector3(-.575,.88,0) if horse else Vector3(-.63,.76,0)
 details.add_child(tail)
 mesh_instance(tail,meshes.tail)
 var legs=[]
 var lower=[]
 for s in [-1.,1.]:
  for front in [false,true]:
   var part=meshes.front if front else meshes.hind
   var hip=Node3D.new()
   hip.position=hip_at(horse,front,s,part.hip_y)
   details.add_child(hip)
   mesh_instance(hip,part.upper)
   var pivot=Node3D.new()
   pivot.position=part.pivot
   hip.add_child(pivot)
   mesh_instance(pivot,part.lower)
   legs.append(hip);lower.append(pivot)
 return [body,legs,{"head":head,"tail":tail,"lower":lower,"horse":horse,"phase":float(posmod(id*47,113))*.17,"motion":-1.,"last_time":-1.,"details":details,"far":far,"low":false}]

func animate(actor:Array,moving:bool,time:float,low_detail:bool=false):
 var state=actor[2]
 # Use the game's visual clock (frozen while paused), not a separate
 # timer. Blend into and out of stride instead of snapping legs straight.
 var rewound=state.last_time>=0. and time<state.last_time
 var delta=0. if state.last_time<0. else clampf(time-state.last_time,0.,.12)
 state.last_time=time
 var goal=1. if moving else 0.
 if state.motion<0. or rewound:state.motion=goal
 else:state.motion=move_toward(state.motion,goal,delta*6.)
 var motion:float=state.motion
 var phase=time*(8.2 if state.horse else 5.9)+state.phase
 if state.low!=low_detail:
  state.low=low_detail
  state.details.visible=not low_detail
  state.far.visible=low_detail
 actor[0].position.y=.019*(1.-cos(phase*2.))*motion
 if low_detail:return
 for index in actor[1].size():
  # Diagonal pairs alternate, with a visible bend at the lower joint.
  # Cattle walk more slowly and have a smaller stride than horses.
  var offset=0. if index==0 or index==3 else PI
  var wave=sin(phase+offset)
  actor[1][index].rotation.z=wave*motion*(.47 if state.horse else .34)
  state.lower[index].rotation.z=maxf(0.,-wave)*motion*(.56 if state.horse else .38)
 var idle_graze=smoothstep(.16,.77,sin(time*.48+state.phase))*(1.-motion)
 state.head.rotation.z=-idle_graze*(.82 if state.horse else .59)+sin(phase)*.035*motion
 state.tail.rotation.y=sin(time*(2.5 if state.horse else 1.8)+state.phase)*(.18+.14*motion)
