extends SceneTree
const MapSeed=preload("res://map_seed.gd")

class Field extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func save_profile():pass
 func ensure_seats():pass
 func request_preview():
  ask_preview(int(profile.map),int(profile.size),[0,0],local_map_seed())

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

func _init():run.call_deferred()
func find(g,txt):
 for c in g.ui.get_children():
  if c is Button and c.text==txt:return c
 return null
func run():
 check(MapSeed.parse("0")==0 and MapSeed.parse("2147483646")==2147483646 and MapSeed.normalized("00042")=="42","Seed bounds/normalization")
 for value in ["-1","+3","1.5","1e2","2147483647","12345678901","abc",""]:
  check(MapSeed.parse(value)==-1,"Invalid seed: "+value)
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="setup"
 g.size=Vector2(1024,600)
 g.profile=g.DEFAULTS.duplicate(true)
 var r=g.side_panel()
 g.seed_controls(r)
 check(g.local_seed_control() and g.profile.map_seed=="","Default random seed")
 var initial=g.local_map_seed()
 check(initial>=0 and initial<=MapSeed.MAX_SEED,"Random seed bounds")
 g.request_preview()
 check(g.sent[-1].seed==initial,"Random preview uses same seed as setup")
 g.map_seed_edit.text="0000000042"
 find(g,"Apply").pressed.emit()
 check(g.profile.map_seed=="42" and g.local_map_seed()==42 and g.sent[-1].seed==42,"Apply exact changed seed")
 g.map_seed_edit.text="2147483647"
 check(not g.apply_map_seed() and g.profile.map_seed=="42","Reject out-of-range without replacing valid seed")
 find(g,"New").pressed.emit()
 check(g.profile.map_seed=="" and g.sent[-1].seed==g.local_map_seed(),"New random seed updates preview")
 for c in g.ui.get_children():
  check(c.position.x>=r.position.x and c.position.x+c.size.x<=r.end.x,"Seed control fits narrow panel")
  check(c.position.y>=r.position.y and c.position.y+c.size.y<=g.settings_top(),"Seed control fits preview")
 g.watching=true
 check(g.local_seed_control(),"Watch setup supports seed")
 for mode in [2,3,4]:
  g.watching=false
  g.profile.mode=mode
  check(not g.local_seed_control() and g.local_map_seed()==24129,"Fixed scenario keeps seed")
 g.profile.mode=0
 g.page="lobby"
 check(not g.local_seed_control(),"Multiplayer has no local seed control")
 g.page="setup"
 g.watching=true
 g.profile.map_seed="42"
 g.play(false,false)
 check(g.sent[-1].op=="solo" and g.sent[-1].seed==42 and g.sent[-1].watch,"Actual watch launch sends the selected seed")
 g.page="setup"
 g.watching=false
 g.play(false,false)
 check(g.sent[-1].op=="solo" and g.sent[-1].seed==42 and not g.sent[-1].has("watch"),"Actual solo launch sends the selected seed")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: local map seed bounds, preview packet, random and explicit choices, fixed modes and narrow setup")
 quit(int(failures>0))
