extends SceneTree
const Guide=preload("res://guide.gd")
func _init():run.call_deferred()
func run():
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var guide=Guide.new();root.add_child(guide);guide.open(db,0)
 var count=0
 for civ in db.nations.size():
  guide.show_nation(civ);await process_frame
  for k in db.types:
   if not db.types[k].get("b",false):continue
   guide.inspect(k,null)
   var d=guide.spec(k)
   var stats=guide.detail_fields.stats.text
   assert(stats.contains("Health  ·  "+str(snappedf(float(d.hp),.01))),k+" "+str(civ)+" "+stats)
   count+=1
 assert(count==41*db.nations.size())
 print("Pass: actual native tech-tree detail health label verified for "+str(count)+" built-in nation/site combinations")
 guide.queue_free();await process_frame;quit(0)
