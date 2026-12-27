extends SceneTree
# Empty places in the unit batches. Batches whose instance rows carry a step of
# the match read an all-zero row as a unit standing at the map's corner, so a
# place nobody holds, new or given back, must point far off the map.
func fail(text)->bool:
 printerr("ERROR: "+text)
 quit(1)
 return true
func _init():
 var Crowd=load("res://crowd.gd")
 var parent=Node3D.new()
 root.add_child(parent)
 var steps=Crowd.Batch.new(parent,BoxMesh.new(),StandardMaterial3D.new(),true,1)
 var plain=Crowd.Batch.new(parent,BoxMesh.new(),StandardMaterial3D.new(),false,1)
 if steps.hide!=Crowd.AWAY and fail("an empty place in a step batch reads as the map's corner"):return
 if plain.hide!=Crowd.NOWHERE and fail("an empty place in a plain batch is not collapsed"):return
 # Read AWAY the way crowd.gdshaderinc does: the start and end of the step.
 var at=Vector2(Crowd.AWAY.basis.x.x,Crowd.AWAY.basis.x.y)
 if (at.length()<10000. or Vector2(Crowd.AWAY.basis.y.x,Crowd.AWAY.basis.y.y)!=at) and fail("hidden units would stand on the map"):return
 for i in 40:steps.take()
 steps.give(5)
 if steps.take()!=5 and fail("a place given back is not reused"):return
 print("Pass: empty places in the unit batches stand far off the map, never in its corner")
 quit(0)
