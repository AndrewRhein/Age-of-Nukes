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

func figure(parent,k,team=Color.WHITE):
 var body=Node3D.new()
 parent.add_child(body)
 var legs=[]
 var suit="17294a"
 var skin="e7a26c"
 var dark="251e1c"
 var hero=k=="president"
 var horse=k=="horse"
 var cow=k=="cow"
 if hero:
  # The oversized head, swept forelock and raised index follow the supplied figurine.
  part(suit,Vector3(0,.61,0),Vector3(.39,.62,.55))
  part("ffffff",Vector3(.185,.77,0),Vector3(.06,.27,.25))
  part("c51c21",Vector3(.22,.65,0),Vector3(.046,.43,.073),0,true)
  part("e73028",Vector3(.23,.85,0),Vector3(.074,.089,.1))
  part(team,Vector3(.196,.78,.165),Vector3(.06,.054,.074),0,true)
  for s in [-1,1]:
   part(suit,Vector3(.03,.65,.278*s),Vector3(.16,.45,.15),.1)
   part(skin,Vector3(.01,1.12,.345*s),Vector3(.12,.19,.1))
  part(skin,Vector3(.045,.425,.28),Vector3(.125,.16,.13))
  part(suit,Vector3(.18,.63,-.29),Vector3(.38,.16,.155),.58)
  part("ffffff",Vector3(.31,.73,-.29),Vector3(.11,.15,.14))
  part(skin,Vector3(.36,.8,-.29),Vector3(.155,.18,.155))
  part(skin,Vector3(.4,.91,-.29),Vector3(.06,.24,.06),.12)
  part(skin,Vector3(.02,1.155,0),Vector3(.64,.68,.72))
  part("cf883f",Vector3(-.085,1.29,0),Vector3(.6,.49,.743))
  part("efb743",Vector3(.077,1.405,0),Vector3(.614,.315,.768),-.1)
  part("ffcf60",Vector3(.245,1.434,.034),Vector3(.31,.202,.65),.32)
  for s in [-1,1]:
   part("f6f1e4",Vector3(.315,1.186,.13*s),Vector3(.045,.057,.114))
   part("27303a",Vector3(.336,1.183,.124*s),Vector3(.035,.047,.046))
   part("a96532",Vector3(.315,1.234,.123*s),Vector3(.054,.042,.164))
  part(skin,Vector3(.34,1.1,0),Vector3(.112,.155,.096))
  part("854138",Vector3(.31,1.007,0),Vector3(.034,.032,.157))
 elif k=="cave":
  for j in 11:
   var a=PI*j/10.
   part(["53493e","796655","635744"][j%3],Vector3(.08,1.14*sin(a),1.06*cos(a)),Vector3(1.92,.86,.79),a*.3)
  part("211e1d",Vector3(.46,.25,0),Vector3(.64,1.54,1.61))
  part("302920",Vector3(-.35,.46,0),Vector3(1.64,1.75,2.25))
  finish(body)
  return [body,legs]
 else:
  var coat="985435" if horse else "e6decb" if cow else "746d61"
  var h=.62 if horse else .54 if cow else .36
  var width=.41 if horse else .55 if cow else .25
  part(coat,Vector3(0,h,0),Vector3(1.17,width+.05,width))
  part(coat,Vector3(.45,h+.15,0),Vector3(.35,.72 if horse else .4,width*.74),-.44)
  var face=Vector3(.665,h+(.43 if horse else .19),0)
  part(coat,face,Vector3(.454,.32,width*.67),-.63)
  part("c78679" if cow else dark,face+Vector3(.169,-.102,0),Vector3(.201,.139,width*.55))
  part(dark,Vector3(-.62,h-.09,0),Vector3(.12,.49,.09),-.42)
  if horse:part(dark,Vector3(.32,h+.26,0),Vector3(.14,.61,.15),-.47)
  for s in [-1,1]:
   part(dark,face+Vector3(.06,.045,s*width*.293),Vector3(.046,.047,.043))
   part("e6c887" if cow else coat,face+Vector3(-.068,.163,s*width*.26),Vector3(.074,.18,.065),-.23)
   if cow:
    part(dark,Vector3(-.24,h+.021,s*.169),Vector3(.44,.44,.24))
    part(dark,Vector3(.18,h+.126,s*.158),Vector3(.32,.31,.23))
 for s in [-1,1]:
  for x in ([0.] if hero else [-.357,.357]):
   var leg=get_script().new()
   var length=.426 if hero else .53 if horse else .42 if cow else .31
   var width=.161 if hero else .085
   leg.part(suit if hero else dark,Vector3(0,-length*.49,0),Vector3(width,length,width),0,true)
   leg.part(dark,Vector3(.04,-length+.056,0),Vector3(width*1.68,.108,width*1.11))
   var joint=leg.finish(body)
   joint.position=Vector3(x,length,s*(.081 if k=="wolf" else .13))
   legs.append(joint)
 finish(body)
 return [body,legs]

# Continuous, chipped vertical faces. Rendered relief never changes tile height.
func ridge(parent,run):
 var rng=RandomNumberGenerator.new()
 rng.seed=int(run[0][0]*137+run[0][1])
 var rock=Color("837364")
 for pt in run:
  var base=Vector3(pt[0],0.,pt[1])
  var h=1.25+.13*sin(pt[0]*.46+pt[1]*.5)
  for i in 6:
   var ang=TAU*i/6.
   var offset=Vector3(cos(ang),0,sin(ang))
   var tall=h+rng.randf_range(-.22,.11)
   var tint=rock.lerp(Color("493e38"),rng.randf()*.63)
   part(tint,base+offset*.29+Vector3.UP*tall*.42,Vector3(.54,tall,.53),rng.randf_range(-.17,.17),true)
   part(tint.lightened(.14),base+offset*.25+Vector3.UP*tall*.91,Vector3(.61,.34,.51))
   part(tint,base+offset*rng.randf_range(.46,.72),Vector3(.41,.49,.38))
 finish(parent)
