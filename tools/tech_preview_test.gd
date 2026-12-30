extends SceneTree
# Run after node tools/bake.mjs. Exercise the actual Godot mesh loader, including
# the shared inspector poses for roles that use flat art on the battlefield.
func _init():
 check.call_deferred()

func check():
 var scene=Node3D.new()
 root.add_child(scene)
 var vis=preload("res://visuals.gd").new(scene)
 var guide=preload("res://guide.gd").new()
 root.add_child(guide)
 guide.open(vis.db,0)
 var failed=[]
 var roles={}
 for civ in vis.db.nations.size():
  guide.show_nation(civ)
  var visited={}
  for k in guide.visible_keys:
   if visited.has(k) or vis.db.types[k].get("tech",false):continue
   visited[k]=true
   roles[k]=true
   if not guide.stage.show_role(vis,k,civ,-1):
    failed.append("%s / %s"%[vis.db.nations[civ][0],k])
  await process_frame
 guide.queue_free()
 scene.queue_free()
 await process_frame
 if failed:printerr("Missing technology previews: ",", ".join(failed))
 else:print("Pass: rotating previews for ",roles.size()," roles across ",vis.db.nations.size()," nations")
 quit(1 if failed else 0)
