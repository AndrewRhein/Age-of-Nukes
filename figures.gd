extends RefCounted

# Fixed parts share a vertex-colored surface. Independent legs pivot at the hip.
var surface=SurfaceTool.new()

func _init():
 surface.begin(Mesh.PRIMITIVE_TRIANGLES)

func part(color,pos,span,roll=0.,square=false):
 var source
 if square:source=BoxMesh.new()
 else:
  source=SphereMesh.new()
  source.radial_segments=9
  source.rings=5
 var data=source.get_mesh_arrays()
 var rot=Basis(Vector3.BACK,roll)
 var tint=Color(color)
 for i in data[Mesh.ARRAY_INDEX]:
  surface.set_normal(rot*(data[Mesh.ARRAY_NORMAL][i]/span).normalized())
  surface.set_color(tint)
  surface.add_vertex(pos+rot*(data[Mesh.ARRAY_VERTEX][i]*span))

func finish(parent):
 var item=MeshInstance3D.new()
 var mat=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.roughness=.87
 item.mesh=surface.commit()
 item.material_override=mat
 parent.add_child(item)
 return item

func figure(parent,k):
 var body=Node3D.new()
 parent.add_child(body)
 var legs=[]
 var dark="251e1c"
 var horse=k=="horse"
 var cow=k=="cow"
 var sheep=k=="sheep"
 if k=="cave":
  for j in 11:
   var a=PI*j/10.
   part(["53493e","796655","635744"][j%3],Vector3(.08,1.14*sin(a),1.06*cos(a)),Vector3(1.92,.86,.79),a*.3)
  part("211e1d",Vector3(.46,.25,0),Vector3(.64,1.54,1.61))
  part("302920",Vector3(-.35,.46,0),Vector3(1.64,1.75,2.25))
  finish(body)
  return [body,legs]
 else:
  var coat="985435" if horse else "e6decb" if cow else "ece6d6" if sheep else "746d61"
  var h=.62 if horse else .54 if cow else .4 if sheep else .36
  var width=.41 if horse else .55 if cow else .42 if sheep else .25
  part(coat,Vector3(0,h,0),Vector3(1.17,width+.05,width))
  part(coat,Vector3(.45,h+.15,0),Vector3(.35,.72 if horse else .4,width*.74),-.44)
  var face=Vector3(.665,h+(.43 if horse else .19),0)
  part(coat,face,Vector3(.454,.32,width*.67),-.63)
  part("c78679" if cow else "3a3330" if sheep else dark,face+Vector3(.169,-.102,0),Vector3(.201,.139,width*.55))
  part(dark,Vector3(-.62,h-.09,0),Vector3(.12,.49,.09),-.42)
  if horse:part(dark,Vector3(.32,h+.26,0),Vector3(.14,.61,.15),-.47)
  # A sheep is a round fleece with a dark face.
  if sheep:part(coat,Vector3(-.05,h+.12,0),Vector3(.9,.32,width*.9))
  for s in [-1,1]:
   part(dark,face+Vector3(.06,.045,s*width*.293),Vector3(.046,.047,.043))
   part("e6c887" if cow else coat,face+Vector3(-.068,.163,s*width*.26),Vector3(.074,.18,.065),-.23)
   if cow:
    part(dark,Vector3(-.24,h+.021,s*.169),Vector3(.44,.44,.24))
    part(dark,Vector3(.18,h+.126,s*.158),Vector3(.32,.31,.23))
 for s in [-1,1]:
  for x in [-.357,.357]:
   var leg=get_script().new()
   var length=.53 if horse else .42 if cow else .31
   var width=.085
   leg.part(dark,Vector3(0,-length*.49,0),Vector3(width,length,width),0,true)
   leg.part(dark,Vector3(.04,-length+.056,0),Vector3(width*1.68,.108,width*1.11))
   var joint=leg.finish(body)
   joint.position=Vector3(x,length,s*(.081 if k=="wolf" else .13))
   legs.append(joint)
 finish(body)
 return [body,legs]

# Build one continuous, irregular exposed rock outcrop per existing ridge.
# The integer occupied cells are authoritative: all relief ends at their
# outer edge, and the shared boundary samples prevent cracks at tight bends.
const RIDGE_STEPS=7
static var ridge_rock_material:StandardMaterial3D

func ridge_height(point:Vector2,cells:Dictionary,noise:FastNoiseLite):
 var tile=Vector2i(floori(point.x),floori(point.y))
 var distance=2.
 # Distance to the closest non-ridge tile rectangle. The same world point
 # has the same value on both sides of a cell seam, including concave corners.
 for dy in range(-1,2):
  for dx in range(-1,2):
   var q=tile+Vector2i(dx,dy)
   if cells.has(q):continue
   var corner=Vector2(q)
   var delta=Vector2(maxf(maxf(corner.x-point.x,point.x-corner.x-1.),0.),maxf(maxf(corner.y-point.y,point.y-corner.y-1.),0.))
   distance=minf(distance,delta.length())
 var profile=smoothstep(0.,.29,distance)
 var relief=1.02+.36*noise.get_noise_2d(point.x,point.y)+.13*sin(point.x*1.6+point.y*.9)
 # Lower ledges toward the footprint edge; the outcrop meets grass at y=0.
 return maxf(0.,profile*relief+.14*smoothstep(.18,.30,distance)*noise.get_noise_2d(point.x*3.,point.y*3.))

func ridge_vertex(tile:Vector2i,x:int,y:int,cells:Dictionary,noise:FastNoiseLite):
 var point=Vector2(tile)+Vector2(x,y)/float(RIDGE_STEPS)
 var h=ridge_height(point,cells,noise)
 # Small coherent interior irregularity avoids a perfectly tiled ridge, but
 # shared perimeter coordinates and the ground outline remain exact.
 if x>0 and x<RIDGE_STEPS and y>0 and y<RIDGE_STEPS:
  point+=Vector2(noise.get_noise_2d(point.x*4.,point.y*4.),noise.get_noise_2d(point.y*4.+71.,point.x*4.))*.022
 return Vector3(point.x,h,point.y)

func ridge_face(a:Vector3,b:Vector3,c:Vector3,noise:FastNoiseLite):
 var normal=(c-a).cross(b-a).normalized()
 for pt in [a,b,c]:
  var sediment=sin(pt.y*19.+noise.get_noise_2d(pt.x*2.,pt.z*2.)*3.)
  var variation=noise.get_noise_2d(pt.x*1.7,pt.z*1.7)*.5+.5
  var stone=Color("61594e").lerp(Color("b3a58e"),clampf(variation*.75+sediment*.12,0.,1.))
  if normal.y>.55:stone=stone.lerp(Color("9d997c"),.2)
  var moss=Color("554f36").lerp(Color("7c7950"),variation)
  var tint=moss.lerp(stone,smoothstep(.025,.24,pt.y))
  surface.set_color(tint)
  surface.set_normal(normal)
  surface.add_vertex(pt)

# A single small, seamless mineral texture adds fine weathering to the
# vertex-colored strata. Native triplanar mapping avoids stretched vertical
# faces, and the immutable material is shared by every scene ridge.
static func rock_material():
 if ridge_rock_material!=null:return ridge_rock_material
 var grain=FastNoiseLite.new()
 grain.seed=1907;grain.frequency=.075;grain.fractal_octaves=4
 var fine=FastNoiseLite.new()
 fine.seed=821;fine.frequency=.32;fine.fractal_octaves=2
 var broad=grain.get_seamless_image(128,128)
 var detail=fine.get_seamless_image(128,128)
 var stone=Image.create_empty(128,128,false,Image.FORMAT_RGB8)
 for y in 128:
  for x in 128:
   var base=broad.get_pixel(x,y).r
   var small=detail.get_pixel(x,y).r
   var veins=absf(sin(TAU*float(y)/16.+base*2.4))
   var tone=clampf(.57+.30*base+.16*small+.08*veins,.5,1.)
   stone.set_pixel(x,y,Color(tone,tone,tone))
 stone.generate_mipmaps()
 ridge_rock_material=StandardMaterial3D.new()
 ridge_rock_material.vertex_color_use_as_albedo=true
 ridge_rock_material.albedo_texture=ImageTexture.create_from_image(stone)
 ridge_rock_material.roughness=.94
 ridge_rock_material.uv1_triplanar=true
 ridge_rock_material.uv1_scale=Vector3(1.8,1.8,1.8)
 ridge_rock_material.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
 return ridge_rock_material

func ridge(parent,run):
 if run.is_empty():return null
 var cells={}
 for pt in run:cells[Vector2i(floori(pt[0]),floori(pt[1]))]=true
 var noise=FastNoiseLite.new()
 noise.seed=137
 noise.frequency=.7
 noise.fractal_octaves=2
 for tile in cells:
  var vertices=[]
  for y in RIDGE_STEPS+1:
   for x in RIDGE_STEPS+1:vertices.append(ridge_vertex(tile,x,y,cells,noise))
  var stride=RIDGE_STEPS+1
  for y in RIDGE_STEPS:
   for x in RIDGE_STEPS:
    var i=x+y*stride
    var a=vertices[i];var b=vertices[i+1]
    var c=vertices[i+stride];var d=vertices[i+stride+1]
    # Alternating diagonals keep the exposed layers irregular instead of
    # an array of identical wedges. Godot's front winding is clockwise.
    if (x+y+tile.x+tile.y)%2==0:
     ridge_face(a,b,c,noise);ridge_face(b,d,c,noise)
    else:
     ridge_face(a,b,d,noise);ridge_face(a,d,c,noise)
 var item=MeshInstance3D.new()
 item.mesh=surface.commit()
 item.material_override=rock_material()
 parent.add_child(item)
 return item
