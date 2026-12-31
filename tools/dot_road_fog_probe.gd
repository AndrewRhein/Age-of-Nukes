extends SceneTree
const Game=preload("res://main.gd")
const Corridor=preload("res://road_corridor_view.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("ROAD FOG NATIVE QA: "+why)
func _initialize():call_deferred("run")
func run():
 var f=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_ROAD_FOG_FIXTURE")))
 check(f is Dictionary and f.has("preview"),"actual detached World quote fixture")
 if not f:quit(1);return
 var g=Game.new()
 # The real native receive gate accepts only the current check request and
 # geometry. This packet was produced by actual PlacementView.check, not
 # native invented route data; existing TCP gate independently verifies
 # the same bridge quote and actual construction.
 for q in [f.preview,f.control]:
  g.place="road";g.pipe_start=int(q.start);g.checked=Vector2(q.x,q.y)
  g.checked_tick=1;g.preview_pending=int(q.request)
  g.receive(q)
  check(g.check==q and Corridor.matches(g.check,g.checked,g.pipe_start),"accepted actual typed quote")
  var caption=Corridor.caption(g.check)
  check(not "Fog estimate" in caption,"BUG: remembered hidden alternate presents no estimate warning")
  print("Actual quote received by native caption: "+caption+" / "+Corridor.cost(g.check,["Food","Timber","Steel","Oil","Money"]))
 check(f.preview.cost!=f.actual.cost and f.control.cost==f.actual.cost,"actual uncertain alternate changes paid quote; fully seen control exact")
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:
  if is_instance_valid(node):node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
 if not failures:print("Pass: native receives real detached remembered alternate quote with missing fog estimate warning, fully seen control remains exact")
 quit(int(failures>0))
