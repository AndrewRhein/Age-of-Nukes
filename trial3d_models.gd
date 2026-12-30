extends RefCounted
# Original, purely visual low-polygon trial models. No dimensions or weapon
# behavior from real equipment; the painterly material atlas carries details.
const IDS=["olive","ochre","builder","crew"]
const NAMES=["Olive Vanguard","Ochre Rover","Site Worker","Utility Crew"]
const FULL=Rect2(0,0,1,1)
const FACE=Rect2(.04,.025,.92,.95)
const SKIN=Rect2(.06,.59,.11,.16)
const BOOT=Rect2(.025,.45,.49,.49)
const HAT=Rect2(.48,.025,.47,.43)
const PADDING=.018
class Builder:
 var vertices=PackedVector3Array()
 var normals=PackedVector3Array()
 var colors=PackedColorArray()
 var uvs=PackedVector2Array()
 var indices=PackedInt32Array()
 func uv(tile:Vector2i,p:Vector2,area:Rect2)->Vector2:
  var q=area.position+p*area.size
  return (Vector2(tile)+Vector2(PADDING,PADDING)+q*(1.0-2.0*PADDING))/4.0
 func add_vertex(p:Vector3,n:Vector3,t:Vector2,c:float):
  vertices.append(p)
  normals.append(n)
  uvs.append(t)
  colors.append(Color(c,0,0,1))
 func triangle(a:Vector3,b:Vector3,c:Vector3,tile:Vector2i,ta:Vector2,tb:Vector2,tc:Vector2,tag:float=0.0,area:Rect2=FULL):
  var normal=(b-a).cross(c-a).normalized()
  var i=vertices.size()
  add_vertex(a,normal,uv(tile,ta,area),tag)
  add_vertex(b,normal,uv(tile,tb,area),tag)
  add_vertex(c,normal,uv(tile,tc,area),tag)
  # Godot uses clockwise front-face winding. Normals point outward.
  indices.append_array([i,i+2,i+1])
 func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tile:Vector2i,tag:float=0.0,area:Rect2=FULL):
  var normal=(b-a).cross(c-a).normalized()
  var i=vertices.size()
  # Bottom-left (a) to bottom-right (b), top-right (c), top-left (d).
  for corner in [[a,Vector2(0,1)],[b,Vector2(1,1)],[c,Vector2(1,0)],[d,Vector2(0,0)]]:
   add_vertex(corner[0],normal,uv(tile,corner[1],area),tag)
  indices.append_array([i,i+2,i+1,i,i+3,i+2])
 func box(center:Vector3,size:Vector3,side:Vector2i,top:Vector2i,tag:float=0.0,area:Rect2=FULL,front:Vector2i=Vector2i(-1,-1),front_area:Rect2=FULL):
  var p=center-size*.5
  var q=center+size*.5
  var lo0=Vector3(p.x,p.y,p.z);var lo1=Vector3(p.x,p.y,q.z)
  var lo2=Vector3(q.x,p.y,q.z);var lo3=Vector3(q.x,p.y,p.z)
  var hi0=Vector3(p.x,q.y,p.z);var hi1=Vector3(p.x,q.y,q.z)
  var hi2=Vector3(q.x,q.y,q.z);var hi3=Vector3(q.x,q.y,p.z)
  quad(hi0,hi1,hi2,hi3,top,tag,area) # up
  quad(lo0,lo3,lo2,lo1,side,tag,area) # down
  quad(lo1,lo2,hi2,hi1,front if front.x>=0 else side,tag,front_area if front.x>=0 else area) # +Z face
  quad(lo3,lo0,hi0,hi3,side,tag,area)
  quad(lo2,lo3,hi3,hi2,side,tag,area)
  quad(lo0,lo1,hi1,hi0,side,tag,area)
 func bevel(center:Vector3,size:Vector3,b:float,side:Vector2i,top:Vector2i,tag:float=0.0,area:Rect2=FULL):
  var p=center-size*.5
  var q=center+size*.5
  b=minf(b,minf(size.x,size.z)*.45)
  var ring=[Vector2(p.x+b,p.z),Vector2(p.x,p.z+b),Vector2(p.x,q.z-b),Vector2(p.x+b,q.z),Vector2(q.x-b,q.z),Vector2(q.x,q.z-b),Vector2(q.x,p.z+b),Vector2(q.x-b,p.z)]
  for i in 8:
   var a:Vector2=ring[i]
   var d:Vector2=ring[(i+1)%8]
   var bottom_a=Vector3(a.x,p.y,a.y);var bottom_d=Vector3(d.x,p.y,d.y)
   var top_a=Vector3(a.x,q.y,a.y);var top_d=Vector3(d.x,q.y,d.y)
   quad(bottom_a,bottom_d,top_d,top_a,side,tag,area)
   var au=Vector2((a.x-p.x)/size.x,(a.y-p.z)/size.z)
   var du=Vector2((d.x-p.x)/size.x,(d.y-p.z)/size.z)
   triangle(Vector3(center.x,q.y,center.z),top_a,top_d,top,Vector2(.5,.5),au,du,tag,area)
   triangle(Vector3(center.x,p.y,center.z),bottom_d,bottom_a,side,Vector2(.5,.5),du,au,tag,area)
 func mesh()->ArrayMesh:
  var arrays=[]
  arrays.resize(Mesh.ARRAY_MAX)
  arrays[Mesh.ARRAY_VERTEX]=vertices
  arrays[Mesh.ARRAY_NORMAL]=normals
  arrays[Mesh.ARRAY_COLOR]=colors
  arrays[Mesh.ARRAY_TEX_UV]=uvs
  arrays[Mesh.ARRAY_INDEX]=indices
  var result=ArrayMesh.new()
  result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
  return result
 func triangles()->int:return indices.size()/3

static func tile(x:int,y:int)->Vector2i:return Vector2i(x,y)
static func vehicle(role:int,near:bool)->Dictionary:
 var b=Builder.new()
 var top=tile(0,role);var side=tile(1,role);var tracks=tile(2,role);var shell=tile(3,role)
 var broad=role==0
 var track_x=1.03 if broad else .86
 var track_size=Vector3(.57,.5,3.6 if broad else 3.25)
 for s in [-1,1]:
  var c=Vector3(s*track_x,.29,0)
  if near:b.bevel(c,track_size,.12,tracks,tracks)
  else:b.box(c,track_size,tracks,tracks)
 var hull_size=Vector3(2.12 if broad else 1.8,.59 if broad else .48,3.28 if broad else 2.95)
 var hull_center=Vector3(0,.57,0)
 if near:b.bevel(hull_center,hull_size,.24 if broad else .34,side,top)
 else:b.box(hull_center,hull_size,side,top)
 # Distinct fantasy-styled silhouette, not a model of a real mechanism.
 var cabin=Vector3(0,.98 if broad else .91,-.20 if broad else .12)
 var cabin_size=Vector3(1.38 if broad else 1.03,.43 if broad else .55,1.42 if broad else 1.06)
 if near:b.bevel(cabin,cabin_size,.27 if broad else .19,side,shell)
 else:b.box(cabin,cabin_size,side,shell)
 var ornament=Vector3(0,cabin.y,.96 if broad else 1.12)
 b.box(ornament,Vector3(.20 if broad else .15,.20 if broad else .16,.91 if broad else .78),shell,top)
 if near:
  b.box(cabin+Vector3(-.24,cabin_size.y*.5+.045,-.19),Vector3(.40,.09,.38),side,top)
 return {"mesh":b.mesh(),"triangles":b.triangles()}

static func person(role:int,near:bool)->Dictionary:
 var b=Builder.new();var row=role
 var vest=tile(0,row);var pants=tile(1,row);var face=tile(2,row);var gear=tile(3,row)
 var builder=role==2
 var shoulder=.43 if builder else .39
 var torso=Vector3(shoulder,.48,.25)
 if near:b.bevel(Vector3(0,1.03,0),torso,.055,vest,vest)
 else:b.box(Vector3(0,1.03,0),torso,vest,vest)
 b.box(Vector3(0,.79,0),Vector3(.35,.18,.23),pants,pants)
 # Legs and arms use per-vertex limb tags for one cheap instanced shader
 # animation. Boots use the same leg tag, never a node/skeleton per model.
 for s in [-1,1]:
  var leg_tag=.2 if s<0 else .4
  var arm_tag=.6 if s<0 else .8
  b.box(Vector3(s*.106,.45,0),Vector3(.157,.61 if near else .72,.19),pants,pants,leg_tag)
  if near:b.box(Vector3(s*.106,.105,.047),Vector3(.171,.19,.28),gear,gear,leg_tag,BOOT)
  b.box(Vector3(s*(shoulder*.5+.052),1.00,.015),Vector3(.13,.49,.15),vest,vest,arm_tag)
 # Only front receives the baked face; cheek skin swatch on other sides.
 b.box(Vector3(0,1.43,0),Vector3(.275,.30,.26),face,face,0.0,SKIN,face,FACE)
 if near:b.bevel(Vector3(0,1.588 if builder else 1.581,.008),Vector3(.35,.12,.34),.06,gear,gear,0.0,HAT)
 else:b.box(Vector3(0,1.58,.008),Vector3(.34,.11,.32),gear,gear,0.0,HAT)
 if builder and near:b.box(Vector3(0,1.48,.135),Vector3(.31,.052,.12),gear,gear,0.0,HAT)
 if not builder and near:b.box(Vector3(0,1.03,-.17),Vector3(.29,.33,.11),pants,pants)
 return {"mesh":b.mesh(),"triangles":b.triangles()}

static func make_models()->Array:
 var result=[]
 for role in 4:
  var near=vehicle(role,true) if role<2 else person(role,true)
  var far=vehicle(role,false) if role<2 else person(role,false)
  result.append({"id":IDS[role],"name":NAMES[role],"near":near.mesh,"far":far.mesh,"near_triangles":near.triangles,"far_triangles":far.triangles})
 return result
