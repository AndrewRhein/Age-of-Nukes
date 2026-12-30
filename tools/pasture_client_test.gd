extends SceneTree

# Use the actual native Visuals.wildlife controller with a minimal stage;
# no unrelated full-bake meshes are needed for this neutral art regression.
class Field extends "res://visuals.gd":
 func _init(stage):
  scene=stage
  shadow_plane.size=Vector2.ONE
  shades=[null,null]

var failures=0
func _init():call_deferred("test")
func check(test:bool,message:String):
 if not test:
  failures+=1
  push_error(message)
func visible_art(node:Node)->int:
 var n=1 if node is MeshInstance3D and node.is_visible_in_tree() else 0
 for child in node.get_children():n+=visible_art(child)
 return n
func test():
 var stage=Node3D.new()
 root.add_child(stage)
 var vis=Field.new(stage)
 check(vis.pasture==null,"Empty scenario allocated hoofed animal meshes")
 # Largest real herd count measured across 12-seat Colossal River Valley
 # and Alpine Pass openings; same 15 horses / 15 cows as bridge rows.
 var rows=[]
 for i in 30:
  rows.append({"id":i+1,"k":"horse" if i<15 else "cow","x":32.+i%10*2.,"y":50.+i/10*2.,"angle":.56,"move":true})
 vis.wildlife(rows,.033,1.)
 check(vis.animals.size()==30,"Missing visible animals")
 check(vis.pasture.caches.size()==8,"Unbounded coat meshes")
 var first=vis.animals[1]
 check(is_equal_approx(first[1][0].rotation.y,-.56),"New visible animal initially faces wrong direction")
 var near=visible_art(first[0])-1 # exclude fixed ground shadow
 check(near==11,"Expected body, neck, tail and articulated limbs")
 var all_near=visible_art(stage)
 for v in rows:v.x+=.16
 vis.wildlife(rows,.05,1.1)
 check(vis.animals[1][0]==first[0] and first[0].position.x>32. and first[0].position.x<32.16,"Interpolation or identity lost")
 # Actual quality switch used by the native game's zoom/load throttle.
 vis.throttle=true
 vis.wildlife(rows,.033,1.2)
 var all_far=visible_art(stage)
 check(visible_art(first[0])-1==1 and all_far==30*2,"Far/high-load pass inflated draw calls")
 check(all_near==30*12,"Unexpected full-detail draw count")
 vis.throttle=false
 vis.wildlife(rows,.033,1.3)
 check(visible_art(first[0])-1==near,"Normal zoom did not restore articulated wildlife")
 # A row can disappear due to the bridge's current-sight filter. The
 # renderer must remove it, then re-use its cached coat if it returns.
 var lost=rows.pop_front()
 vis.wildlife(rows,.033,1.4)
 check(not vis.animals.has(1) and first[0].is_queued_for_deletion(),"Unseen animal still visible")
 await process_frame
 rows.push_front(lost)
 vis.wildlife(rows,.033,1.5)
 check(vis.animals.size()==30 and vis.pasture.caches.size()==8,"Repeat visibility leaked geometry")
 check(vis.animals[1][1][2].far.mesh==vis.pasture.model("horse",1).far,"Reappearing animal did not re-use mesh")
 vis.wildlife([],.033,1.6)
 check(vis.animals.is_empty(),"Stale wildlife retained after empty view")
 await process_frame
 check(stage.get_child_count()==0,"Wildlife nodes leaked after visibility change")
 stage.free()
 if not failures:print("Pass: native 30-animal render, actual quality switch ",all_near," -> ",all_far," visible instances including shadows; re-sight/interpolation/cleanup")
 quit(1 if failures else 0)
