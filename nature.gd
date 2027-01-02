extends RefCounted

# Close views of the same species, colours and stages as building-standard/nature.
# One surface per model, shared across the map. No simulation or global RNG.
const BARK=Color("805e3e")
const CUT=Color("e2b476")
const OAK=[Color("51822d"),Color("648c36"),Color("416e30"),Color("71953a"),Color("b48532")]
const PINE=[Color("436b38"),Color("386240"),Color("4a7433")]
const WELL=9
# UV.x selects the surface grain. UV.y is the strength of the sun glint.
enum { PLAIN, BARK_GRAIN, LEAVES, STONE }
var surfaces=PackedVector2Array()
# UV2.x is an integer material layer + 1 (zero keeps the old grain).
# Every layer is a separate texture array image, so repeating and filtering
# never borrow color from a neighboring atlas cell.
const PAINT_SOURCE="res://art/nature-materials.png"
const PAINT_SIDE=128
const PAINT_LAYERS=16
static var painted_bank:Texture2DArray
var paint_layers=PackedVector2Array()
var paint_kind=0
var material=ShaderMaterial.new()
var models={}
var rng=RandomNumberGenerator.new()
var points=PackedVector3Array()
var normals=PackedVector3Array()
var colors=PackedColorArray()

func _init(fog):
 material.shader=preload("res://nature.gdshader")
 material.set_shader_parameter("sight",fog)
 material.set_shader_parameter("grain",make_grain())
 var paint=make_paint()
 if paint:material.set_shader_parameter("painted_detail",paint)
 material.set_shader_parameter("paint_ready",paint!=null)

# Artist-painted source material atlas, 4x4 edge-to-edge cells, in row order:
# broadleaf x4 / needles x2, palms, shrub / 3 barks, end grain /
# ore, silver seam, berry skin, gravel. Extract each into its own mipmapped
# layer. Normalizing each channel to mid gray retains the established tree
# palettes and sun; painted shapes, grooves and flecks now supply relief.
# The bank is shared by all maps. The shader still takes only one detail sample.
func prepare_paint_images(source:Image)->Array[Image]:
 var layers:Array[Image]=[]
 if not source or source.is_empty():return layers
 if source.is_compressed() and source.decompress()!=OK:return layers
 var w=source.get_width()
 var h=source.get_height()
 if w<256 or h<256 or w!=h:return layers
 for row in 4:
  for col in 4:
   # Crop two pixels from each border before reducing; the source is not
   # required to have dimensions divisible by four.
   var lo=Vector2i(floori(col*w/4.),floori(row*h/4.))+Vector2i(2,2)
   var hi=Vector2i(floori((col+1)*w/4.),floori((row+1)*h/4.))-Vector2i(2,2)
   var tile=source.get_region(Rect2i(lo,hi-lo))
   tile.resize(PAINT_SIDE,PAINT_SIDE,Image.INTERPOLATE_LANCZOS)
   tile.convert(Image.FORMAT_RGB8)
   var bytes=tile.get_data()
   var mean=Vector3.ZERO
   for i in range(0,bytes.size(),3):
    mean+=Vector3(bytes[i],bytes[i+1],bytes[i+2])
   mean/=float(PAINT_SIDE*PAINT_SIDE)
   # Keep the measured channel mean as the center even for a very dark
   # channel. Only the denominator needs a floor to limit contrast.
   var scale=mean.max(Vector3.ONE*32.)
   var clipped_mean=Vector3.ZERO
   for i in range(0,bytes.size(),3):
    for channel in 3:
     # Signed, bounded detail rather than baking a second direction of
     # light into the mesh. Keep crevices and bright material variations.
     bytes[i+channel]=clampi(roundi(128.+108.*(bytes[i+channel]-mean[channel])/scale[channel]),18,238)
    clipped_mean+=Vector3(bytes[i],bytes[i+1],bytes[i+2])
   # Correct only remaining bias from bounded quantization. This constant
   # offset does not reduce the painted pattern's local contrast.
   var bias=Vector3.ONE*128.-clipped_mean/float(PAINT_SIDE*PAINT_SIDE)
   if bias.length_squared()>1.:
    for i in range(0,bytes.size(),3):
     for channel in 3:
      bytes[i+channel]=clampi(roundi(bytes[i+channel]+bias[channel]),18,238)
   tile=Image.create_from_data(PAINT_SIDE,PAINT_SIDE,false,Image.FORMAT_RGB8,bytes)
   tile.generate_mipmaps()
   layers.append(tile)
 return layers

func make_paint()->Texture2DArray:
 if painted_bank:return painted_bank
 var asset=load(PAINT_SOURCE) as Texture2D
 if not asset:return null
 var layers=prepare_paint_images(asset.get_image())
 if layers.size()!=PAINT_LAYERS:return null
 var result=Texture2DArray.new()
 if result.create_from_images(layers)!=OK:return null
 painted_bank=result
 return result

func painted_layer(surface:int,color:Color,gloss:float)->int:
 if paint_kind==WELL:return -1
 if surface==LEAVES:
  if paint_kind>=11:return 6
  if paint_kind==10:return 7
  if paint_kind==7:return 3
  if paint_kind in [4,5,6]:return 4 if paint_kind!=5 else 5
  return [0,1,2,0][clampi(paint_kind,0,3)]
 if surface==BARK_GRAIN:
  if paint_kind>=11:return 10
  if paint_kind in [4,5,6]:return 9
  return 8
 if surface==STONE:
  if gloss>.4:return 13
  return 15 if color.r>color.b*.9 else 12
 return -1

# One small, tileable detail map shared by every kind. The red channel
# has overlapping leaflets, green has mineral flecks and fine bark grain.
func make_grain()->ImageTexture:
 var pixels=PackedByteArray()
 pixels.resize(128*128*2)
 rng.seed=471
 for i in 128*128:
  pixels[2*i]=43
  pixels[2*i+1]=rng.randi()%256
 for i in 900:
  var origin=Vector2i(128+rng.randi()%128,128+rng.randi()%128)
  var angle=rng.randf()*TAU
  var direction=Vector2(cos(angle),sin(angle))
  var across=direction.orthogonal()
  var value=rng.randi_range(92,240)
  for j in 9:
   var width=mini(2,mini(j,8-j))
   for k in range(-width,width+1):
    var p=(origin+Vector2i((direction*j+across*k).round()))%128
    pixels[2*(p.x+p.y*128)]=int(value*.68) if k<0 else value
 var img=Image.create_from_data(128,128,false,Image.FORMAT_RG8,pixels)
 img.generate_mipmaps()
 return ImageTexture.create_from_image(img)

# A fixed sun lets the whole forest share three small, soft silhouettes.
# Project foliage onto the ground along the same light as nature.gdshader.
# Use maximum coverage so overlapping fronds don't turn the ground black.
const SHADOW_SIZE=64
const SHADOW_SPAN=Vector2(3.6,2.8)
const SHADOW_OFFSET=.76
const AWAY=Vector2(-1.,.42)
var canopies={}

func shade_patch(img:Image,center:Vector2,axis:Vector2,width:float,opacity:float):
 var scale=Vector2.ONE*SHADOW_SIZE/SHADOW_SPAN
 var middle=(center-AWAY*SHADOW_OFFSET)*scale+Vector2.ONE*(SHADOW_SIZE-1)*.5
 var wing=axis.normalized().orthogonal()*width
 var extent=(axis.abs()+wing.abs())*scale
 var along=axis/axis.length_squared()
 var across=wing/wing.length_squared()
 var lo=Vector2i((middle-extent).ceil()).max(Vector2i.ZERO)
 var hi=Vector2i((middle+extent).floor()).min(Vector2i.ONE*(SHADOW_SIZE-1))
 for y in range(lo.y,hi.y+1):
  for x in range(lo.x,hi.x+1):
   var d=(Vector2(x,y)-middle)/scale
   var r=Vector2(d.dot(along),d.dot(across)).length_squared()
   var alpha=opacity*(1.-smoothstep(.13,1.,r))
   if alpha>img.get_pixel(x,y).a:img.set_pixel(x,y,Color(1.,1.,1.,alpha))

func canopy(kind:int)->StandardMaterial3D:
 var family="palm" if kind>=11 else ("pine" if kind in [4,5,6] else "oak")
 if canopies.has(family):return canopies[family]
 var img=Image.create_empty(SHADOW_SIZE,SHADOW_SIZE,false,Image.FORMAT_RGBA8)
 img.fill(Color(1.,1.,1.,0.))
 var ray=AWAY/1.55
 shade_patch(img,Vector2.ZERO,Vector2(.41,0.),.34,.54)
 shade_patch(img,ray,ray*1.13,.126,.38)
 match family:
  "pine":
   for i in 7:
    var radius=.77-.091*i
    var center=ray*(.59+.3*i)
    shade_patch(img,center,AWAY*radius,radius*.86,.49-.024*i)
    for side in [-1,1]:
     var branch=(AWAY.orthogonal()*side-AWAY*(.25+.04*i))*radius
     shade_patch(img,center+branch*.53,branch*.46,radius*.25,.36)
  "palm":
   shade_patch(img,ray*1.94,Vector2(.28,0.),.27,.48)
   for i in 14:
    var blade=Vector2.from_angle(i*2.4)*(.55-.014*i)
    var tip=ray*(1.94+.022*i)+blade
    shade_patch(img,tip,blade*1.12,.135,.4)
    var side=blade.orthogonal()
    for sign_x in [-1,1]:
     shade_patch(img,tip+side*sign_x*.21,blade*.51+side*sign_x*.17,.072,.31)
  "oak":
   shade_patch(img,ray*1.29,Vector2(.91,0.),.8,.47)
   for i in 9:
    var bough=Vector2.from_angle(i*2.4)*(.63-.027*i)
    var center=ray*(.91+.09*i)+bough
    shade_patch(img,center,bough*.86,.43,.42)
    shade_patch(img,center+bough.orthogonal()*.56,bough*.52,.19,.32)
 img.generate_mipmaps()
 var mat=StandardMaterial3D.new()
 mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 mat.depth_draw_mode=BaseMaterial3D.DEPTH_DRAW_DISABLED
 mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
 mat.albedo_color=Color(.055,.039,.014)
 mat.albedo_texture=ImageTexture.create_from_image(img)
 mat.texture_repeat=false
 mat.render_priority=-5
 canopies[family]=mat
 return mat

func model(kind:int,stage:int)->ArrayMesh:
 var key=Vector2i(kind,stage)
 if models.has(key):return models[key]
 rng.seed=173+kind*31
 paint_kind=kind
 match kind:
  8:ore(stage)
  WELL:wellhead(stage)
  10:berries(stage)
  _:
   if kind>=11:palms(kind,stage>0)
   elif kind in [4,5,6]:pine(kind-4,stage>0)
   else:oak(4 if kind==7 else kind,stage>0)
 var arrays=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=points
 arrays[Mesh.ARRAY_NORMAL]=normals
 arrays[Mesh.ARRAY_COLOR]=colors
 arrays[Mesh.ARRAY_TEX_UV]=surfaces
 arrays[Mesh.ARRAY_TEX_UV2]=paint_layers
 var result=ArrayMesh.new()
 result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 models[key]=result
 points=PackedVector3Array()
 normals=PackedVector3Array()
 colors=PackedColorArray()
 surfaces=PackedVector2Array()
 paint_layers=PackedVector2Array()
 return result

func radial(angle:float,r:float,y:float=0.)->Vector3:
 return Vector3(cos(angle)*r,y,sin(angle)*r)

# Oil pads keep the contributor's stained ground, survey stakes and drums.
# Add a raised casing and a three-window reserve gauge facing the camera.
func column(base:Vector3,r:float,h:float,color:Color,sides=12,cap_layer=-1):
 var rise=Vector3.UP*h
 for i in sides:
  var a=base+radial(i*TAU/sides,r)
  var b=base+radial((i+1)*TAU/sides,r)
  face(a,a+rise,b,color)
  face(b,a+rise,b+rise,color)
  face(base+rise,b+rise,a+rise,color,0.,PLAIN,0.,cap_layer)

func plate(center:Vector3,size:Vector3,color:Color,yaw=0.):
 var axes=[Vector3.RIGHT.rotated(Vector3.UP,yaw)*size.x*.5,Vector3.UP*size.y*.5,Vector3.BACK.rotated(Vector3.UP,yaw)*size.z*.5]
 for i in 3:
  var u=axes[(i+1)%3]
  for side in [-1,1]:
   var v=axes[(i+2)%3]*side
   var p=center+axes[i]*side
   face(p-u-v,p+u-v,p+u+v,color)
   face(p-u-v,p+u+v,p-u+v,color)

# A turned part: rings of [distance along the axis, radius] with smooth sides, so
# pipes and flanges read as machined steel. Repeat a distance for a sharp step.
func lathe(base:Vector3,axis:Vector3,rings:Array,color:Color,sides=10,gloss=.5):
 axis=axis.normalized()
 var u=axis.cross(Vector3.RIGHT if absf(axis.x)<.9 else Vector3.UP).normalized()
 var v=axis.cross(u)
 for k in rings.size()-1:
  var a=rings[k]
  var b=rings[k+1]
  var rise=b[0]-a[0]
  var tilt=Vector2(rise,a[1]-b[1]).normalized()
  for i in sides:
   var p=u*cos(i*TAU/sides)+v*sin(i*TAU/sides)
   var q=u*cos((i+1)*TAU/sides)+v*sin((i+1)*TAU/sides)
   var quad=[base+axis*a[0]+p*a[1],base+axis*b[0]+p*b[1],base+axis*b[0]+q*b[1],base+axis*a[0]+q*a[1]]
   var lean=[p*tilt.x+axis*tilt.y,q*tilt.x+axis*tilt.y]
   for n in ([0,2,1] if b[1]<.004 else [0,3,2] if a[1]<.004 else [0,2,1,0,3,2]):
    points.push_back(quad[n])
    normals.push_back(lean[0 if n<2 else 1].normalized())
    colors.push_back(Color(color,0.))
    surfaces.push_back(Vector2(PLAIN,gloss))

# A spoked handwheel facing along `axis`.
func handwheel(center:Vector3,axis:Vector3,r:float,color:Color):
 lathe(center,axis,[[-.018,r],[.018,r],[.012,r*.76]],color,7,.4)
 axis=axis.normalized()
 var u=axis.cross(Vector3.RIGHT if absf(axis.x)<.9 else Vector3.UP).normalized()
 for turn in 3:
  var d=u.rotated(axis,turn*PI/3.)*r*.85
  var w=axis.cross(d).normalized()*r*.09
  face(center-d-w,center+d-w,center+d+w,color*.86,0.,PLAIN,.3)
  face(center-d-w,center+d+w,center-d+w,color*.86,0.,PLAIN,.3)

# The capped well over an oil reserve. Two lamps go out as it empties; a dry well
# keeps only a blind plate on its cracked cellar pad. The soaked ground around it
# is building-standard/buildings/oilfield.js.
func wellhead(level:int):
 var iron=Color("2f373a")
 var steel=Color("8b9496")
 var green=Color("3f5a4c")
 var red=Color("b8321f")
 var dry=level==0
 # Cellar pad with chipped edges, casing flange.
 lathe(Vector3.ZERO,Vector3.UP,[[0.,.60],[.085,.56],[.105,.50],[.105,.2]],Color("8d887a") if dry else Color("a39d8d"),8,.05)
 lathe(Vector3.UP*.06,Vector3.UP,[[.0,.27],[.055,.27],[.055,0.]],iron,8,.3)
 if dry:
  # Sawn off, plated over and left to rust.
  var rust=Color("6e4a35")
  lathe(Vector3.UP*.1,Vector3.UP,[[0.,.15],[.075,.15],[.075,.215],[.115,.215],[.13,.19],[.13,0.]],rust,12,.1)
  for i in 8:lathe(radial(i*TAU/8.,.175,.215),Vector3.UP,[[0.,.02],[.035,.018],[.035,0.]],iron,5,.2)
  plate(Vector3(0,.255,0),Vector3(.2,.02,.05),rust*1.25,.6)
  plate(Vector3(.36,.115,.22),Vector3(.2,.05,.13),Color("6f6a5f"),.7)
  return
 # Christmas tree: casing, flanges, master valve, cross and cap.
 lathe(Vector3.UP*.1,Vector3.UP,[[0.,.125],[.10,.125],[.10,.19],[.15,.19],[.15,.11],[.24,.155],[.33,.11],[.33,.18],[.38,.18],[.38,.10],[.60,.10],[.60,.165],[.64,.165],[.66,.085],[.80,0.]],green,8,.55)
 # Wing valves either side with their wheels toward the camera.
 for side in [-1.,1.]:
  lathe(Vector3.UP*.60,Vector3(side,0.,0.),[[.08,.055],[.17,.055],[.18,.10],[.29,.085],[.38,.095],[.39,0.]],green,6,.5)
  var stem=Vector3(side*.29,.60,0.)
  lathe(stem,Vector3.BACK,[[.06,.03],[.19,.02]],steel,4,.7)
  handwheel(stem+Vector3(0.,0.,.19),Vector3.BACK,.115,red)
 lathe(Vector3.UP*.345,Vector3.BACK,[[.12,.035],[.27,.022]],steel,4,.7)
 handwheel(Vector3(0.,.345,.27),Vector3.BACK,.15,red)
 # The flow line dives into the ground beside it.
 lathe(Vector3(.39,.60,0.),Vector3(.55,-1.,0.),[[0.,.045],[.50,.045]],steel,6,.6)
 # Reserve lamps on their own post: three full, two and one as it runs down.
 var post=Vector3(.50,0.,-.44)
 lathe(post,Vector3.UP,[[0.,.034],[.52,.03]],steel,5,.5)
 plate(post+Vector3.UP*.62,Vector3(.21,.56,.10),iron,PI/4.)
 for i in 3:
  var glass=Color("ffb52e") if i<level else Color("4a4c4c")
  plate(post+Vector3(.045,.465+i*.155,.045),Vector3(.15,.10,.03),glass,PI/4.)

func face(a:Vector3,b:Vector3,c:Vector3,color:Color,flex:float=0.,surface:int=PLAIN,gloss:float=0.,layer:int=-1):
 var n=(b-a).cross(c-a).normalized()
 var pigment=Color(color,flex)
 var paint=painted_layer(surface,color,gloss) if layer<0 else layer
 for p in [a,b,c]:
  points.push_back(p)
  normals.push_back(n)
  colors.push_back(pigment)
  surfaces.push_back(Vector2(surface,gloss))
  paint_layers.push_back(Vector2(paint+1,0.))

# Tapered branches and logs, with contrasting end grain on cut surfaces.
func limb(a:Vector3,b:Vector3,r:float,tip:float,cut=false):
 var axis=(b-a).normalized()
 var u=axis.cross(Vector3.RIGHT if absf(axis.x)<.9 else Vector3.UP).normalized()
 var v=axis.cross(u)
 for i in 6:
  var t=i*TAU/6.
  var p=u*cos(t)+v*sin(t)
  var q=u*cos(t+TAU/6.)+v*sin(t+TAU/6.)
  var wood=BARK*rng.randf_range(.75,1.15)
  face(a+p*r,a+q*r,b+p*tip,wood,0.,BARK_GRAIN)
  face(b+p*tip,a+q*r,b+q*tip,wood,0.,BARK_GRAIN)
  if cut and absf(axis.y)<.25:
   # A narrow bevel keeps the bark rim distinct from the exposed end
   # grain, even when the cut is nearly edge-on to the camera.
   log_end(a,-axis,q,p,r,wood)
   log_end(b,axis,p,q,tip,wood)
  elif cut:
   face(b,b+p*tip,b+q*tip,CUT,0.,PLAIN,0.,11)

func log_end(base:Vector3,axis:Vector3,p:Vector3,q:Vector3,r:float,wood:Color):
 var end=base+axis*r*.12
 var x=end+p*r*.8
 var y=end+q*r*.8
 face(base+p*r,base+q*r,x,wood*1.28,0.,BARK_GRAIN)
 face(x,base+q*r,y,wood*1.28,0.,BARK_GRAIN)
 face(end,x,y,CUT,0.,PLAIN,0.,11)

# Offset rings give each leafy mass and stone a broken, faceted contour.
func clump(at:Vector3,size:Vector3,color:Color,flex=0.,sides=6,surface=LEAVES):
 var low=[]
 var high=[]
 var first=points.size()
 var phase=rng.randf()*TAU
 for i in sides:
  var a=phase+i*TAU/sides
  low.append(at+size*radial(a,rng.randf_range(.78,1.12),-.32))
  high.append(at+size*radial(a+PI/sides,rng.randf_range(.68,1.),rng.randf_range(.24,.65)))
 for i in sides:
  var j=(i+1)%sides
  face(at-Vector3.UP*size.y,low[i],low[j],color*.73,flex,surface)
  face(low[i],high[i],low[j],color*.91,flex,surface)
  face(high[i],high[j],low[j],color,flex,surface)
  face(high[i],at+Vector3.UP*size.y,high[j],color*1.08,flex,surface)
 if surface==LEAVES:
  # Round the light across each crown, keeping chips and stone angular.
  for v in range(first,points.size()):
   normals[v]=(normals[v]+(points[v]-at).normalized()*1.8).normalized()

func trunk(height:float,r:float,cut:bool):
 # Cut above the flared roots so the bark cannot cover the growth rings.
 var h=2.6*r if cut else height
 var tip=r*(1.-.45*h/height) if cut else r*.55
 limb(Vector3.ZERO,Vector3.UP*h,r,tip,cut)
 if cut:grain_rings(Vector3.UP*h,tip)
 for i in 5:
  limb(Vector3.UP*r*2.,radial(i*TAU/5.,r*2.25),r*.65,r*.19)

func oak(k:int,cut:bool):
 var h=[1.85,1.59,2.08,1.77,1.89][k]
 var radius=[.72,.85,.61,.76,.69][k]
 trunk(h*.65,.112,cut)
 if cut:
  var end=timber(.098,h*.55)
  for i in 5:
   var a=i*2.4
   var p=end+radial(a,.16,.015)
   limb(end,p,.032,.014)
   clump(p,Vector3(.153,.109,.145),OAK[k]*rng.randf_range(.74,1.06),.05,5)
   spray(p+Vector3.UP*.06,a,.13,OAK[k]*1.28,.06)
  return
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
   for side in [-1,0,1]:
    var a=j*2.1+i+side*.99
    spray(bud+radial(a,r*.26,r*(.12 if side else -.15)),a,r*.4,leaf*1.22,.42+t*.58)

func pine(k:int,cut:bool):
 var h=[2.55,2.25,2.76][k]
 var tiers=[7,6,8][k]
 trunk(h*.85,.088,cut)
 if cut:
  var end=timber(.078,h*.44)
  for i in 5:
   var p=end-Vector3.RIGHT*i*.104
   for side in [-1,1]:
    var a=side*(.64+.11*i)
    var b=p+radial(a,.105+i*.039,-.028)
    limb(p,b,.025,.01)
    spray(b,a,.15,PINE[k]*1.08,.05)
    spray(p.lerp(b,.56),a,.17,PINE[k]*.85,.05)
  return
 for i in tiers:
  var t=float(i)/tiers
  var y=h*(.2+t*.71)
  var r=[.69,.75,.59][k]*(1.-.82*t)
  var ring=[]
  for j in 18:
   ring.append(radial(j*TAU/18.+i*.94,r*rng.randf_range(.91,1.08)*(1. if j%2 else .63),y+(.04 if j%2==0 else -.086)))
  for j in 18:
   var col=PINE[k]*rng.randf_range(.82,1.13)*(.85+.22*t)
   var tip=Vector3.UP*minf(h,y+r*.83+.16)
   face(ring[j],tip,ring[(j+1)%18],col,.2+.75*t,LEAVES)
   face(ring[j],ring[(j+1)%18],Vector3.UP*(y-.045),col*.65,.2+.75*t,LEAVES)
   if j%2:
    # Drooping sprays of needles along the ridges of each whorl.
    var a=j*TAU/18.+i*.94
    for step in 4:
     var p=ring[j].lerp(tip,.13+.155*step)
     for side in [-1,1]:
      var end=p+radial(a+side*.56,r*(.36-.042*step),-r*.18)
      var wing=radial(a+PI*.5,r*.17,-r*.055)
      face(p,p+wing,end,col*1.08,.2+.75*t,LEAVES)
      face(p,end,p+Vector3(-wing.x,wing.y,-wing.z),col,.2+.75*t,LEAVES)

func palms(kind:int,cut:bool):
 for i in (2 if kind==13 else 1):
  var base=Vector3.RIGHT*(.18 if i else 0.)
  var h=1.48 if i else (1.72 if kind==12 else 2.04)
  var lean=radial([.2,1.9,2.6][kind-11],.24) if not i else Vector3.RIGHT*.31
  var crown=base
  for j in 7:
   var t=(j+1)/7.
   var p=base+lean*t*t+Vector3.UP*t*h
   var tip=.069-t*.021
   if cut:
    var stump=crown.lerp(p,.66)
    limb(crown,stump,.087-t*.021,tip,true)
    grain_rings(stump,tip)
    break
   limb(crown,p,.087-t*.021,tip)
   crown=p
  if cut:continue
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
    var width=side*sin(PI*t)*.62
    for sign_x in [-1,1]:
     var old=last+edge*sign_x-Vector3.UP*.54*edge.length()
     var end=p+width*sign_x-Vector3.UP*.54*width.length()
     var tone=green if sign_x==1 else green*.79
     var flip=sign_x<0
     if l<5:face(last,p if flip else end,end if flip else p,tone,.68,LEAVES)
     if l>0:face(last,end if flip else old,old if flip else end,tone*.91,.68,LEAVES)
     if l<5:
      var blade=end+width*sign_x*1.54+radial(a,.09,-.088)
      face(last,end if flip else blade,blade if flip else end,tone*1.21,.68,LEAVES)
    last=p
    edge=width
 if cut:
  var end=timber(.074,1.04)
  # Fold the fronds onto the ground in a fan around the fallen crown.
  for i in 9:
   var a=(i-4)*.43
   var palm=Color("739433")*rng.randf_range(.81,1.21)
   var tip=end+radial(a,rng.randf_range(.29,.44),-.051)
   var rib=end.lerp(tip,.49)+Vector3.UP*.059
   var wing=radial(a+PI*.5,.052)
   for side in [-1,1]:
    var edge=rib+wing*side-Vector3.UP*.046
    var flip=side>0
    face(end,edge if flip else rib,rib if flip else edge,palm,.06,LEAVES)
    face(rib,edge if flip else tip,tip if flip else edge,palm*1.18,.06,LEAVES)
    for j in 3:
     var root=rib.lerp(tip,.26*j)
     var blade=root+wing*1.7*side+radial(a,.08,-.05+.015*j)
     var next=root.lerp(tip,.25)
     face(root,blade if flip else next,next if flip else blade,palm*1.16,.06,LEAVES)

func grain_rings(top:Vector3,r:float):
 column(top,r*.74,.005,Color("bf8e52"),10,11)
 column(top+Vector3.UP*.005,r*.44,.004,CUT,9,11)

# Keep the stump visible between two cut lengths. Return the thinner end
# for the fallen crown, with the same rotation as the standing tree.
func timber(r:float,length:float)->Vector3:
 var end=Vector3.ZERO
 for i in 2:
  var z=.24 if i else -.24
  var a=Vector3(-length*.48,r,z)
  var b=Vector3(length*(.42 if i else .52),r*.85,z+rng.randf_range(-.08,.08))
  limb(a,b,r,r*.78,true)
  var knot=a.lerp(b,.39+i*.28)
  limb(knot,knot+Vector3(.086,r*1.58,.064),r*.38,r*.23,true)
  end=b
 for i in 12:
  var p=radial(i*2.4,rng.randf_range(.16,.51),.014)
  plate(p,Vector3(.066,.018,.032),CUT*rng.randf_range(.69,1.),i*1.9)
 return end

# Folded leaflets break up the edges of bushes and oak crowns.
func spray(p:Vector3,a:float,size:float,col:Color,flex:float):
 for i in [-1,0,1]:
  var t=a+i*.75
  var tip=p+radial(t,size,size*(.54 if i==0 else .13))
  var mid=p.lerp(tip,.48)
  var wing=radial(t+PI*.5,size*.31,-size*.13)
  face(p,mid+wing,tip,col,flex,LEAVES)
  face(p,tip,mid+Vector3(-wing.x,wing.y,-wing.z),col*.79,flex,LEAVES)

func berries(stage:int):
 # Keep the shrub and remaining fruit fixed as clusters are picked.
 var bunches=[]
 for i in 7:
  var angle=i*2.4
  var height=.25+rng.randf_range(-.045,.045) if i<5 else .416
  var p=radial(angle,.38 if i<5 else .13,height)
  var green=Color("446829")*rng.randf_range(.88,1.09)
  limb(Vector3.ZERO,p,.042,.014)
  clump(p,Vector3(.32,.248,.32),green,.13)
  for j in 5:
   var a=angle+j*TAU/5.
   var bud=p+radial(a,.207,rng.randf_range(.06,.145))
   clump(bud,Vector3(.144,.127,.15),green*1.13,.18,4)
   spray(bud+Vector3.UP*.063,a,.158,green*1.44,.18)
   if j<3:bunches.append(bud+radial(a,.049,.099))
  spray(p+Vector3.UP*.193,angle,.165,green*1.35,.18)
 var stride=[1,2,6][stage]
 for i in range(0,bunches.size(),stride):
  for k in 3:
   var fruit=bunches[i]+radial(k*TAU/3.+i,.046,.041 if k==1 else 0.)
   var red=[Color("d72531"),Color("ed3735"),Color("b11d29")][k]
   for side in 5:
    var left=fruit+radial(side*TAU/5.,.057)
    var right=fruit+radial((side+1)*TAU/5.,.057)
    face(left,fruit+Vector3.UP*.054,right,red,.18,PLAIN,.64,14)
    face(right,fruit-Vector3.UP*.054,left,red*.81,.18,PLAIN,0.,14)
    # Smooth each berry without rounding the surrounding foliage.
    for v in range(-6,0):normals[v]=(points[v]-fruit).normalized()

# Broken slabs share a tilted bedding plane. Trace the exposed vein
# through adjoining faces instead of placing a white cap on each rock.
func slab(base:Vector3,r:float,h:float,angle:float):
 var foot=[]
 var rim=[]
 var top=[]
 var vein=[]
 var sides=rng.randi_range(5,7)
 var peak=base+Vector3(.21*r,h,-.08*r)
 var stone=Color("707884")*rng.randf_range(.82,1.19)
 for i in sides:
  var a=angle+i*TAU/sides
  var dir=radial(a,r*rng.randf_range(.84,1.14))
  dir.z*=.78
  foot.append(base+dir-Vector3.UP*.05)
  vein.append(rng.randf_range(.11,.51))
  rim.append(base+dir*.91+Vector3.UP*h*rng.randf_range(.44,.68))
  top.append(peak+dir*rng.randf_range(.45,.84)+Vector3.UP*(dir.x*.21-dir.z*.11))
 for i in sides:
  var j=(i+1)%sides
  var c=stone*rng.randf_range(.79,1.14)
  var a=rim[i]
  var b=rim[j]
  face(foot[i],a,foot[j],c*.54,0.,STONE)
  face(foot[j],a,b,c*.75,0.,STONE)
  var lo=a.lerp(top[i],vein[i])
  var hi=a.lerp(top[i],vein[i]+.23)
  var end=b.lerp(top[j],vein[j])
  var edge=b.lerp(top[j],vein[j]+.23)
  var metal=Color("c7ddec")*rng.randf_range(.77,1.12)
  face(a,lo,b,c*.86,0.,STONE)
  face(b,lo,end,c,0.,STONE)
  face(lo,hi,end,metal*.8,0.,STONE,.5)
  face(end,hi,edge,metal,0.,STONE,.85)
  face(hi,top[i],edge,c,0.,STONE,.23)
  face(edge,top[i],top[j],c*1.12,0.,STONE,.23)
  face(top[i],peak,top[j],c*1.14,0.,STONE,.18)

func ore(stage:int):
 # Gravel stays put. Mining lowers the outcrop, leaving the broken
 # lower benches visible in the same positions through all three stages.
 for i in 36:
  var r=rng.randf_range(.035,.118)
  var p=radial(i*2.4,rng.randf_range(.42,.84),r*.25)
  var c=Color("796857") if i%3==0 else Color("505761")
  clump(p,Vector3(r,r*.61,r),c*rng.randf_range(.78,1.24),0.,4,STONE)
 var scale=[1.,.71,.41][stage]
 for i in 15:
  var d=sqrt(i/15.)
  var a=i*2.4
  var p=radial(a,d*.625)
  var r=(.38-.184*d)*rng.randf_range(.85,1.12)
  var h=(.84-.69*d)*scale*rng.randf_range(.84,1.13)
  slab(p,r*(.43+.57*scale),h,a)
