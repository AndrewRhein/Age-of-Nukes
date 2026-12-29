extends SceneTree
const Shapes=preload("res://scenario_shapes.gd")
const Draft=preload("res://scenario_draft.gd")
var failures=0
func check(v,message):
 if not v:failures+=1;printerr("SHAPE QA: "+message)
func _initialize():call_deferred("run")
func make_model(version,n):
 var m=Draft.new();m.load_canonical(Draft.blank(version),n)
 var mask=PackedByteArray();mask.resize(n*n);mask.fill(1);m.set_masks(mask,mask)
 return m
func points(shape):
 var out={}
 for r in shape.get("spans",[]):
  for x in range(r.y,r.z+1):
   var p=Vector2i(x,r.x)
   check(not out.has(p),"Overlapping spans duplicate tile "+str(p));out[p]=true
 check(out.size()==shape.get("count",0),"Exact requested count differs from set")
 return out
func run():
 var a=Vector2i(3,4);var b=Vector2i(8,7)
 var rect=Shapes.geometry("rectangle",a,b,11,184)
 check(rect.count==24 and rect.bounds==Rect2i(3,4,6,4) and rect==Shapes.geometry("rectangle",b,a,1,184),"Inclusive filled rectangle, reverse drag or width")
 check(Shapes.geometry("outline",a,b,1,184).count==16,"One-tile outline")
 check(Shapes.geometry("outline",Vector2i.ZERO,Vector2i(7,9),3,184).count==72,"Inward thick outline")
 check(Shapes.geometry("outline",a,b,11,184).count==24,"Thick outline covers small rectangle without duplicates")
 check(Shapes.geometry("line",Vector2i.ZERO,Vector2i(0,3),3,184).count==10,"Clipped line width at actual map edge")
 check(Shapes.geometry("rectangle",Vector2i(-1,0),a,1,184).is_empty() and Shapes.geometry("line",a,b,2,184).is_empty(),"Invalid endpoint/width accepted")
 for start in [Vector2i(0,0),Vector2i(2,17),Vector2i(70,80),Vector2i(183,183)]:
  for end in [Vector2i(1,2),Vector2i(11,9),Vector2i(80,67),Vector2i(181,182)]:
   for width in Shapes.WIDTHS:
    var pair=[start,end]
    if start.x>end.x or start.x==end.x and start.y>end.y:pair.reverse()
    var shape=Shapes.geometry("line",start,end,width,184)
    check(shape==Shapes.geometry("line",end,start,width,184),"Reverse straight strip differs")
    var m=make_model(1,184);m.begin_stroke();m.line(pair[0],pair[1],"land",width);check(m.finish_stroke(),"Reference freehand line failed")
    var exact=points(shape)
    check(exact.size()==m.terrain.size() and m.terrain.keys().all(func(p):return exact.has(p)),"Shape raster differs from established Bresenham plus square width")
 for version in [1,2,3,4,5]:
  var m=make_model(version,184);m.resources[Vector2i(5,5)]=["food",10];m.edit_mask[4+4*184]=0
  var original=m.serialized();var rev=m.revision
  check(m.apply_shape("rectangle",Vector2i(2,2),Vector2i(7,7),"water",11),"Terrain shape failed")
  check(m.terrain.size()==34 and m.blocked_points.has(Vector2i(4,4)) and m.blocked_points.has(Vector2i(5,5)) and m.revision==rev+1 and m.past.size()==1,"Existing protected mask/resources or one-stroke history wrong")
  var painted=m.serialized()
  check(m.undo() and m.serialized()==original and m.redo() and m.serialized()==painted,"Exact undo/redo shape V%d"%version)
  check(m.apply_shape("outline",Vector2i(2,2),Vector2i(7,7),"erase-terrain",3) and m.terrain.is_empty() and m.resources.size()==1,"Terrain-only shape erasure removed other layer")
  check(not m.apply_shape("line",a,b,"erase",3) and not m.apply_shape("line",a,b,"food",3),"Broad erase/resource shapes were accepted")
 var m=make_model(1,448);var base=m.serialized();var history=m.past.duplicate(true);var rev=m.revision
 check(not m.apply_shape("rectangle",Vector2i.ZERO,Vector2i(256,255),"land",1) and m.terrain.is_empty() and m.serialized()==base and m.revision==rev and m.past==history and "limit" in m.error,"V1 over-limit shape not atomically rolled back")
 m.edit_mask.clear()
 check(not m.apply_shape("rectangle",a,b,"land",1) and m.revision==rev,"Missing actual mask permits shape")
 if not failures:print("Pass: exact shape geometry and bounded atomic terrain-only edits V1–V5; all widths/edge/reverse, actual mask protection, layer isolation, one undo/redo and V1 over-limit rollback")
 quit(int(failures>0))
