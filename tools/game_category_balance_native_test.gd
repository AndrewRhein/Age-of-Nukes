extends SceneTree
const Guide=preload("res://guide.gd")
func _init():run.call_deferred()
func run():
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var guide=Guide.new();root.add_child(guide);guide.open(db,0)
 var keys=["lightTank","tank","heavyTank","superTank","flamer","flameTank","rifle","mortar","medic","engineer","special","worker","dog","scout"]
 for civ in db.nations.size():
  guide.show_nation(civ);await process_frame
  for k in keys:
   guide.inspect(k,null)
   var d=guide.spec(k)
   var speed=snappedf(float(d.speed),.01)
   var stats=guide.detail_fields.stats.text
   assert(stats.contains("Speed") and stats.contains(str(speed)),k+" "+str(civ)+" "+stats)
   var desc=guide.detail_fields.desc.text
   if k in ["lightTank","tank","heavyTank","superTank"]:
    assert(desc.contains("+35% game damage against structures; reduced crowd splash"),k+" "+desc)
   if k in ["flamer","flameTank"]:
    assert(desc.contains("Triple game damage against structures"),k+" "+desc)
 print("Pass: actual native tech-tree detail labels for every selected category and all builtin nations use atlas game speeds and revised game-only role descriptions")
 guide.queue_free();await process_frame;quit(0)
