extends SceneTree
const Draft=preload("res://scenario_draft.gd")
var fails=0
func check(ok,why):
 if not ok:fails+=1;printerr(why)
func _initialize():call_deferred("run")
func run():
 var d=Draft.new()
 d.load_canonical(Draft.blank(3),184)
 var site={"id":"home","layer":"site","available":true}
 check(d.place_catalog(Vector2i(30,30),site,0,1),"V3 site")
 var old=d.serialized()
 check(d.upgrade(4) and d.serialized().sites[0][4]==0 and d.serialized().berths.is_empty(),"V3 upgrade adds zero turn/empty berths")
 check(d.undo() and d.serialized()==old and d.redo(),"Exact V3 format undo/redo")
 var facility={"id":"airport","layer":"site","available":true,"turnAllowed":true}
 var berth={"id":"airlift","layer":"berth","available":true,"facility":"airport","capacity":12}
 var p=Vector2i(50,50)
 check(d.place_catalog(p,facility,0,1,1),"Rotated authored facility")
 check(not d.place_catalog(Vector2i(70,70),site,0,1,1),"Ineligible rotation rejected")
 check(d.serialized().sites.any(func(r):return r[1]=="airport" and r[4]==1),"Exact site rotation field")
 check(not d.place_berth(p,berth,1),"Wrong owner berth rejected")
 check(not d.place_berth(Vector2i(10,10),berth,0),"Missing facility rejected")
 for i in 12:check(d.place_berth(p,berth,0),"Fill actual facility capacity")
 check(d.berth_count()==12 and d.serialized().berths.size()==12 and not d.place_berth(p,berth,0),"Bounded repeated berth rows")
 var full=d.serialized()
 check(not d.erase_catalog(p,"site",0) and not d.erase_berth(p,1) and d.serialized()==full,"Protected owner facility while occupied")
 check(d.erase_berth(p,0) and d.berth_count()==11 and d.undo() and d.serialized()==full,"One berth erase/undo exact")
 d.begin_stroke();d.stamp(p,"erase-site")
 check(not d.finish_stroke() and d.serialized()==full,"Layer erase cannot strand berths")
 d.begin_stroke();d.stamp(p,"erase")
 check(d.finish_stroke() and d.berth_count()==0 and not d.sites.has(p) and d.undo() and d.serialized()==full,"Explicit all layers erases anchor/berths atomically")
 var raw=JSON.stringify(full);var parsed=Draft.parse_text(raw)
 check(parsed.ok,"V4 raw parse")
 var restored=Draft.new();restored.load_canonical(parsed.scenario,184)
 check(restored.serialized()==full,"Exact rotated/berth document roundtrip")
 if not fails:print("Pass: V4 explicit upgrade/undo, rotated site eligibility, exact owned berth capacity and atomic erase/history, canonical document roundtrip")
 quit(int(fails>0))
