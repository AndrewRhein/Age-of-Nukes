extends SceneTree
const Preview=preload("res://wall_preview.gd")
const Diagonal=preload("res://diagonal.gd")

class Recorder extends RefCounted:
 var multi=[]
 var posts=[]
 var caps=[]
 var spans=[]
 func draw_multiline(points,tint,width,aa):multi.append([points,tint,width,aa])
 func draw_line(a,b,tint,width,aa):posts.append([a,b,tint,width,aa])
 func draw_circle(center,radius,tint):caps.append([center,radius,tint])
 func draw_dashed_line(a,b,tint,width,dash):spans.append([a,b,tint,width,dash])

class Sketch extends RefCounted:
 var vis={"mapn":16}
 var hud=Recorder.new()
 var zoom=1.2
 var cells=[]
 func screen(p,h=0.):return Vector2((p.x-p.y)*20.,(p.x+p.y)*10.-h*24.4949)*zoom
 func diamond(p,dim,tint):cells.append([p,dim,tint])

func fail(message:String):
 printerr(message)
 quit(1)

func tile(x,y):return y*16+x
func center(x,y):return Vector2(x+.5,y+.5)
func gate_route(start:Vector2i,axis:Vector2i):
 var route=[]
 for i in 6:
  var at=start+axis*i
  route.append(tile(at.x,at.y))
 return route

func extent(mesh:Mesh,axis:Vector2)->Vector2:
 var low=INF
 var high=-INF
 for v in mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
  var p=Vector2(v.x,v.z).dot(axis)
  low=minf(low,p)
  high=maxf(high,p)
 return Vector2(low,high)

func _init():
 var mixed=[tile(2,2),tile(3,3),tile(4,3),tile(5,3),tile(6,2)]
 var shape=Preview.geometry(mixed,16,false)
 var want=PackedVector2Array([center(2,2),center(3,3),center(3,3),center(4,3),center(4,3),center(5,3),center(5,3),center(6,2)])
 if shape.cells.size()!=5 or shape.segments!=want or not shape.posts.is_empty():
  fail("Mixed diagonal/cardinal route changed its quoted junctions")
  return
 # The existing quote skips already-built sections. Cell index wrap and
 # malformed rows may never join the remaining visible preview cells.
 var gaps=[tile(2,2),tile(3,3),tile(5,5),tile(6,5)]
 var gap_lines=PackedVector2Array([center(2,2),center(3,3),center(5,5),center(6,5)])
 if Preview.geometry(gaps,16,false).segments!=gap_lines or not Preview.geometry([15,16],16,false).segments.is_empty() or not Preview.geometry([tile(2,2),-1,tile(3,3)],16,false).segments.is_empty():
  fail("Preview invented a connection across omitted or invalid cells")
  return
 var quoted={"check":"reinforced","start":tile(2,2),"x":6.5,"y":2.5,"valid":true,"route":mixed}
 var site=center(6,2)
 if Preview.route_for(quoted,"reinforced",site,tile(2,2))!=mixed:
  fail("Current authoritative route was not accepted")
  return
 for mismatch in [Preview.route_for(quoted,"gate",site,tile(2,2)),Preview.route_for(quoted,"reinforced",site+Vector2.ONE,tile(2,2)),Preview.route_for(quoted,"reinforced",site,tile(2,2)+1)]:
  if not mismatch.is_empty():
   fail("Old drag or cursor quote survived the preview guard")
   return
 # Record the actual paint calls, not just the intermediate geometry.
 var sketch=Sketch.new()
 var green=Color("71f890")
 Preview.draw(sketch,"reinforced",mixed,green)
 if sketch.cells.size()!=5 or sketch.hud.multi.size()!=2 or sketch.hud.multi[1][1]!=green or sketch.hud.multi[1][0].size()!=8 or not sketch.hud.spans.is_empty():
  fail("Wall preview did not paint quoted cells, tint and one batched line")
  return
 for axis in [Vector2i(1,1),Vector2i(-1,1),Vector2i(1,0),Vector2i(0,1),Vector2i(-1,-1)]:
  var start=Vector2i(8,8)
  var route=gate_route(start,axis)
  var gate=Preview.geometry(route,16,true)
  if gate.cells.size()!=6 or gate.segments.size()!=10 or gate.posts!=PackedVector2Array([Vector2(start)+Vector2.ONE*.5,Vector2(start+axis*5)+Vector2.ONE*.5]):
   fail("Six-cell gate preview orientation or endpoint posts are incorrect")
   return
  for tint in [green,Color("ff6550"),Color("edc889")]:
   var draw=Sketch.new()
   Preview.draw(draw,"gate",route,tint)
   if draw.cells.size()!=6 or draw.hud.multi[1][1]!=tint or draw.hud.posts.size()!=4 or draw.hud.caps.size()!=4 or draw.hud.spans.size()!=1 or draw.hud.spans[0][2]!=tint:
    fail("Gate preview lost posts, span or quote tint")
    return
   if draw.hud.spans[0][0]!=draw.screen(gate.posts[0],1.35) or draw.hud.spans[0][1]!=draw.screen(gate.posts[1],1.35):
    fail("Raised gate span disagrees with the authoritative endpoints")
    return
 if not Preview.geometry([tile(2,2),tile(3,2),tile(4,2),tile(4,3),tile(4,4),tile(4,5)],16,true).posts.is_empty():
  fail("Malformed bent route should not advertise a straight gate")
  return
 # Inspect the real procedural mesh arms. Opposing diagonal halves meet
 # exactly at the cell midpoint, and both gate axes cover their six cells.
 var diagonal=Diagonal.new()
 for i in 4:
  var axis=[Vector2(1,-1),Vector2(1,1),Vector2(-1,1),Vector2(-1,-1)][i].normalized()
  var reach=extent(diagonal.mesh(1<<(i+4)),axis)
  if not is_equal_approx(reach.y,sqrt(2.)*.5):
   fail("An actual diagonal wall mesh arm misses its neighbor midpoint")
   return
 for frame in [8,9]:
  var axis=Vector2(-1 if frame&1 else 1,1).normalized()
  var gate=extent(diagonal.mesh(frame),axis)
  if not is_equal_approx(gate.x,-3.*sqrt(2.)) or not is_equal_approx(gate.y,3.*sqrt(2.)):
   fail("Actual diagonal gate mesh does not span its six quoted cells")
   return
 print("Pass: authoritative wall drag, mixed corners, gaps, stale quotes, gate orientations/tints and actual diagonal mesh extents")
 quit()
