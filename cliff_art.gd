extends RefCounted
# Cosmetic cliff relief only. No collider, navigation region or terrain
# height is created. The mesh covers only the blocked tile union it receives.
const PAINT_SOURCE="res://art/nature-materials.png"
const DIRS=[Vector2i(0,-1),Vector2i(1,0),Vector2i(0,1),Vector2i(-1,0)]
const CORNERS=[Vector2i(0,0),Vector2i(1,0),Vector2i(1,1),Vector2i(0,1)]
const COLORS=[Color("969587"),Color("a8987f"),Color("bca47c"),Color("929c9f")]
const Y_LEVELS=[0.,.19,.40,.58,.79,1.]
const INSETS=[.18,.29,.51,.37,.77,1.]
const TONES=[.83,.93,1.03,.91,1.01,.96]
static var shared_material:StandardMaterial3D
var vertices=PackedVector3Array()
var normals=PackedVector3Array()
var colors=PackedColorArray()
var uvs=PackedVector2Array()
var cells={}
var style=0

# Position-based detail, not gameplay RNG. Every adjoining cell calculates
# the same corners and seam height even when a run turns or is reversed.
static func grain(x:float,z:float,seed:float=0.)->float:
 return fposmod(sin(x*127.1+z*311.7+seed*74.7)*43758.5453,1.)
static func height(x:float,z:float)->float:
 return 1.15+.12*sin(x*.43+z*.57)+.08*sin(x*.77-z*.31)+.30*(grain(x,z,4.)-.5)
static func world(p:Vector2,y:float)->Vector3:
 return Vector3(p.x,y,p.y)

func corner(tile:Vector2i,p:Vector2i)->Vector2:
 var around=[]
 for dz in [-1,0]:
  for dx in [-1,0]:
   var q=p+Vector2i(dx,dz)
   if cells.has(q):around.append(q)
 # Two diagonally touching cells are not connected along a tile side.
 if around.size()==2 and abs(around[0].x-around[1].x)+abs(around[0].y-around[1].y)==2:around=[tile]
 var mid=Vector2.ZERO
 for q in around:mid+=Vector2(q)+Vector2(.5,.5)
 if around.is_empty():return Vector2(p)
 mid/=float(around.size())
 var distance=[.0,.20,.091,.055,.0][around.size()]*(.72+.60*grain(p.x,p.y,18.))
 return Vector2(p)+(mid-Vector2(p)).normalized()*distance

func tri(a:Vector3,b:Vector3,c:Vector3,tint:Color,outer:Vector3,top=false):
 var normal=(b-a).cross(c-a).normalized()
 if normal.dot(outer)<0.:
  var swap=b
  b=c
  c=swap
  normal=-normal
 if normal.length_squared()<.99:return
 for p in [a,b,c]:
  vertices.append(p)
  normals.append(normal)
  colors.append(tint)
  # Continuous stone grain along each exposed wall, and across its cap.
  uvs.append(Vector2(p.x,p.z)*1.24 if top else Vector2(p.x+p.z,p.y)*1.42)

func cap_color(p:Vector2,part:float)->Color:
 var base=COLORS[style]*(.89+.24*grain(p.x,p.y,part+8.))
 if style==3:
  # Irregular snow patches leave stone exposed along upper ledges.
  base=base.lerp(Color("e1e8eb"),.28+.64*grain(p.x,p.y,part+11.))
 elif style==0:
  base=base.lerp(Color("687952"),.035+.15*grain(p.x,p.y,part+11.))
 return base

func face_color(p:Vector2,side:int,band:int,half:int)->Color:
 # Discontinuous individual weathered fracture faces, not one black
 # horizontal stripe along the entire run.
 var tone=TONES[band]*(.88+.25*grain(p.x,p.y,float(side*13+band*3+half)))
 var color=COLORS[style]*tone
 var fracture=grain(p.x,p.y,float(side*19+band*5+half+73))
 if fracture>.82:color*=.78+.12*(fracture-.82)/.18
 elif fracture<.18:color=color.lightened(.06)
 if style==3 and band==4:color=color.lerp(Color("d5dfe3"),.17+.41*grain(p.x,p.y,float(side+half+23)))
 return color

# Six-sided broken cap stone, small enough to preserve the readable
# silhouette and stay inside its own occupied cell.
func chip(tile:Vector2i,center:Vector3):
 var p=Vector2(tile)+Vector2(.5,.5)
 var h=.13+.14*grain(p.x,p.y,31.)
 var r=.235+.085*grain(p.x,p.y,35.)
 var turn=grain(p.x,p.y,38.)*TAU
 var side=[]
 var roof=[]
 var at=center+Vector3((grain(p.x,p.y,39.)-.5)*.15,-.09,(grain(p.x,p.y,41.)-.5)*.15)
 h=minf(h,maxf(.06,(1.68-at.y)/1.15))
 for i in 6:
  var angle=turn+i*TAU/6.
  var d=Vector3(cos(angle),0.,sin(angle))*r*(.78+.22*grain(p.x,p.y,float(i+42)))
  side.append(at+d)
  roof.append(at+d*(.43+.33*grain(p.x,p.y,float(i+48)))+Vector3.UP*h*(.58+.40*grain(p.x,p.y,float(i+51))))
 var peak=at+Vector3((grain(p.x,p.y,59.)-.5)*.15,h*1.15,(grain(p.x,p.y,61.)-.5)*.15)
 for i in 6:
  var j=(i+1)%6
  var direction=(side[i]+side[j]-at*2.).normalized()
  var c=cap_color(p,float(i+60))
  tri(side[i],side[j],roof[i],c*.73,direction)
  tri(roof[i],side[j],roof[j],c*.89,direction)
  tri(roof[i],roof[j],peak,c,Vector3.UP,true)

func build(run:Array,paint=0)->ArrayMesh:
 style=clampi(int(paint),0,3)
 cells.clear()
 vertices=PackedVector3Array()
 normals=PackedVector3Array()
 colors=PackedColorArray()
 uvs=PackedVector2Array()
 for pt in run:
  if pt.size()>=2:cells[Vector2i(floori(float(pt[0])),floori(float(pt[1])))]=true
 if cells.is_empty():return null
 var sorted=cells.keys()
 sorted.sort_custom(func(a,b):return a.x<b.x or (a.x==b.x and a.y<b.y))
 for tile in sorted:
  var p=Vector2(tile)+Vector2(.5,.5)
  var center=world(p,height(p.x,p.y)+.05*(grain(p.x,p.y,5.)-.5))
  var rim=[]
  var grid=[]
  for i in 4:
   var a=tile+CORNERS[i]
   var b=tile+CORNERS[(i+1)%4]
   var exposed=not cells.has(tile+DIRS[i])
   var v=corner(tile,a)
   rim.append(world(v,height(v.x,v.y)))
   grid.append(Vector2(a))
   var m=(Vector2(a)+Vector2(b))*.5
   var tip=m-Vector2(DIRS[i])*(.09+.20*grain(m.x,m.y,2.)) if exposed else m
   rim.append(world(tip,height(tip.x,tip.y)))
   grid.append(m)
  # Interlocking cap triangles share exact edge vertices at internal
  # tile boundaries. Generate side triangles only on the outside union.
  for j in 8:
   tri(center,rim[j],rim[(j+1)%8],cap_color(p,float(j)),Vector3.UP,true)
  for i in 4:
   if cells.has(tile+DIRS[i]):continue
   var normal=Vector3(DIRS[i].x,0.,DIRS[i].y)
   for j in 2:
    var a=(i*2+j)%8
    var b=(a+1)%8
    for band in range(Y_LEVELS.size()-1):
     var lo=row_vertex(grid[a],rim[a],band)
     var hi=row_vertex(grid[a],rim[a],band+1)
     var right_lo=row_vertex(grid[b],rim[b],band)
     var right_hi=row_vertex(grid[b],rim[b],band+1)
     var tone=face_color(p,i,band,j)
     tri(lo,right_lo,hi,tone,normal)
     tri(hi,right_lo,right_hi,tone*(.87+.24*grain(p.x,p.y,float(i*17+band*3+j+113))),normal)
  chip(tile,center)
 var arrays=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=vertices
 arrays[Mesh.ARRAY_NORMAL]=normals
 arrays[Mesh.ARRAY_COLOR]=colors
 arrays[Mesh.ARRAY_TEX_UV]=uvs
 var result=ArrayMesh.new()
 result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 return result

func row_vertex(grid:Vector2,top:Vector3,band:int)->Vector3:
 # Share the same deformation at every outside corner, even across
 # adjacent tiles. Each exposed panel has different tilted rock bedding
 # and a staggered toe; never a long repeated straight horizontal band.
 var t=Y_LEVELS[band]
 var swell=sin(t*PI)
 var offset=(grain(grid.x,grid.y,float(103+band*11))-.5)*.15*swell
 var inset=INSETS[band]+(grain(grid.x,grid.y,float(149+band*7))-.5)*.42
 if band==0:inset=.14+.40*grain(grid.x,grid.y,151.)
 if band==Y_LEVELS.size()-1:inset=1.
 var p=grid.lerp(Vector2(top.x,top.z),clampf(inset,0.,1.))
 return world(p,top.y*(t+offset))

# Extract the original artist-painted gravel/rock swatch, crop away atlas
# edges, and retain it as one small mipmapped grayscale detail texture.
# Preserve the rock/climate vertex palette instead of tinting it black.
static func detail_image()->Image:
 var asset=load(PAINT_SOURCE) as Texture2D
 if not asset:return null
 var source=asset.get_image()
 if not source or source.is_empty():return null
 if source.is_compressed() and source.decompress()!=OK:return null
 var size=source.get_size()
 if size.x<256 or size.y<256:return null
 var lo=Vector2i(floori(size.x*.75),floori(size.y*.75))+Vector2i(2,2)
 var image=source.get_region(Rect2i(lo,size-lo-Vector2i(2,2)))
 image.resize(128,128,Image.INTERPOLATE_LANCZOS)
 image.convert(Image.FORMAT_RGB8)
 var bytes=image.get_data()
 var mean=0.
 for i in range(0,bytes.size(),3):mean+=.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2]
 mean/=float(128*128)
 for i in range(0,bytes.size(),3):
  var luma=.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2]
  var value=clampi(roundi(228.+.76*(luma-mean)),125,255)
  for c in 3:bytes[i+c]=value
 image=Image.create_from_data(128,128,false,Image.FORMAT_RGB8,bytes)
 image.generate_mipmaps()
 return image

static func material()->StandardMaterial3D:
 if shared_material:return shared_material
 var mat=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.roughness=.91
 mat.cull_mode=BaseMaterial3D.CULL_DISABLED
 mat.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
 mat.texture_repeat=true
 var detail=detail_image()
 if detail:mat.albedo_texture=ImageTexture.create_from_image(detail)
 shared_material=mat
 return mat

func spawn(parent,run:Array,paint=0)->MeshInstance3D:
 var mesh=build(run,paint)
 if not mesh:return null
 var node=MeshInstance3D.new()
 node.mesh=mesh
 node.material_override=material()
 parent.add_child(node)
 return node
