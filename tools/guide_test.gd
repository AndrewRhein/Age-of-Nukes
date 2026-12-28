extends SceneTree

func _init():
 call_deferred("test")

func test():
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var guide=preload("res://guide.gd").new()
 root.add_child(guide)
 guide.open(db,1)
 await process_frame
 assert(guide.picker.item_count==db.nations.size())
 for c in db.nations.size():
  guide.show_nation(c)
  assert(guide.columns.get_child_count()>5)
 await process_frame
 assert(guide.scroll.get_h_scroll_bar().max_value>guide.scroll.size.x)
 guide.queue_free()
 var stage=Node3D.new()
 root.add_child(stage)
 var vis=preload("res://visuals.gd").new(stage)
 var animals=[]
 for k in ["horse","cow","cave","wolf"]:
  animals.append({"id":animals.size()+1,"k":k,"x":10.,"y":12.,"angle":.56,"move":true})
 vis.wildlife(animals,.033,2.)
 assert(vis.animals.size()==4)
 vis.wildlife([],.033,2.)
 assert(vis.animals.is_empty())
 preload("res://figures.gd").new().ridge(stage,[[1,2],[1,3],[2,3]])
 stage.queue_free()
 await process_frame
 print("Pass: tech tree, nation switching, horizontal scroll, wildlife and cliffs")
 quit()
