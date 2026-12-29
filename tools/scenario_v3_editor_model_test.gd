extends SceneTree
const Draft=preload("res://scenario_draft.gd")
const Canvas=preload("res://scenario_canvas.gd")
class PreviewOwner:
 var model=Draft.new()
 var preview_geometry=[1]
 func geometry():return [1]
var fails=0
func check(ok,why):
 if not ok:fails+=1;printerr(why)
func _initialize():call_deferred("run")
func run():
 var d=Draft.new()
 d.load_canonical(Draft.blank(2),184)
 check(d.place_asset(Vector2i(30,30),"worker",0,"unit"),"V2 worker")
 var v2=d.serialized();check(v2.units[0].size()==4,"Frozen V2 row")
 check(d.upgrade(3) and d.serialized().units[0].size()==5 and d.serialized().units[0][4]==null,"Explicit V2 to V3 upgrade preserves civilian object")
 check(d.undo() and d.serialized()==v2,"Undo exact V2")
 check(d.redo() and d.v3(),"Redo V3")
 var generic={"id":"example","layer":"unit","available":true,"requiresGroup":true,"squadSize":5,"spacing":1}
 var stamp=Vector2i(50,50)
 check(d.place_catalog(stamp,generic,0,5),"Atomic group")
 var first=d.serialized()
 check(first.units.size()==6 and first.units.filter(func(r):return r[4]==1).size()==5,"Single scoped group ID")
 check(d.undo() and d.units.size()==1 and d.redo() and d.serialized()==first,"Atomic group undo redo")
 check(d.place_catalog(Vector2i(80,80),generic,1,5),"Independent owner group")
 check(d.serialized().units.filter(func(r):return r[0]==1 and r[4]==1).size()==5,"Group identity scoped by owner")
 var before=d.serialized()
 check(not d.place_catalog(stamp,generic,0,5) and d.serialized()==before,"Overlap rejected atomically")
 check(not d.place_catalog(Vector2i.ZERO,generic,0,5) and d.serialized()==before,"Edge rejected atomically")
 var point=d.group_tiles(stamp,5,1)[0]
 check(not d.erase_catalog(point,"unit",1) and d.serialized()==before,"Wrong-owner erase rejected")
 check(d.erase_catalog(point,"unit",0) and d.units.size()==10,"Erase one authored element")
 check(d.undo() and d.serialized()==before,"Undo owner-scoped erase")
 var raw=JSON.stringify(before);var parsed=Draft.parse_text(raw)
 check(parsed.ok,"V3 raw preflight")
 var other=Draft.new();other.load_canonical(parsed.scenario,184)
 check(other.serialized()==before,"V3 group roundtrip")
 check(Draft.parse_text(JSON.stringify(Draft.blank(1))).ok and Draft.parse_text(JSON.stringify(Draft.blank(2))).ok,"Legacy V1 V2 preflight")
 var owner=PreviewOwner.new()
 var canvas=Canvas.new(owner)
 var rows=[]
 for i in 2000:rows.append([i%12,"example",i%100,i/100,float(i%100)+.5,float(i/100)+.5,i%49+1])
 canvas.actual_units=canvas.index_actual(rows)
 check(canvas.actual_units.size()==2000,"All 2,000 actual preview centers indexed")
 for row in rows:
  var preview_point=Vector2i(row[2],row[3])
  check(canvas.actual_point(preview_point,[row[0],row[1],row[6]],"unit")==Vector2(row[4],row[5]),"Actual authored center not preserved")
 check(canvas.actual_point(Vector2i(0,0),[11,"different"],"unit")==Vector2(.5,.5),"Stale different kind/owner must not use preview")
 canvas.free()
 if not fails:print("Pass: versioned draft, exact V2 upgrade undo, owner-scoped atomic group placements, erased element undo and canonical roundtrip")
 quit(int(fails>0))
