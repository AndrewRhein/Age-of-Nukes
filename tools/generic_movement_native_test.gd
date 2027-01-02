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
   var row=db.types[k]
   if row.get("b",false) or row.get("tech",false) or row.get("category","")!="Infantry" or k in ["dog","scout"]:continue
   guide.inspect(k,null)
   var base=guide.spec(k)
   var label="Speed"+(" (per member)" if int(base.get("squad",1))>1 else "")
   assert(guide.detail_fields.stats.text.contains(label+"  ·  "+str(snappedf(float(base.speed),.01))),k+" "+str(civ))
   count+=1
 assert(count==11*db.nations.size())
 print("Pass: actual native Guide speed labels "+str(count))
 guide.queue_free();await process_frame;quit(0)
