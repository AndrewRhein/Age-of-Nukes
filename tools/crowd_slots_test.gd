extends SceneTree
# Empty places in the unit batches. Batches whose instance rows carry a step of
# the match read an all-zero row as a unit standing at the map's corner, so a
# place nobody holds, new or given back, must point far off the map.
func fail(text)->bool:
 printerr("ERROR: "+text)
 quit(1)
 return true
class Field:
 var palette=[Color.BLUE,Color.RED]
 var shadow_plane=QuadMesh.new()
 var quad=QuadMesh.new()
 var deck_version=0
 var decks=[]
 var objs={}
 var unit_defs={"rifle":{},"tank":{"armor":true}}
 func deck_height(_x,_y):return 0.

func check_marks(crowd,seat):
 var id=7+seat
 var k="tank" if seat else "rifle"
 var row=[id,k,seat,5.,5.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-100]
 var rig={"look":id,"model":{}}
 # Select offscreen, pan to the unit twice without changing the selection,
 # then deselect. Full health must not prevent a fresh batch slot.
 crowd.choose([id],0)
 for i in 2:
  var p=crowd.Place.new()
  p.kind=crowd.HULL if seat else crowd.SOLDIER
  p.clips={"idle":0.}
  rig.place=p
  crowd.vis.objs[id]=rig
  if not crowd.plot(row,row,row,0.,1.,0.):return false
  crowd.choose([id],0)
  if p.mark<0 or crowd.marks.used!=1:return false
  if i==0:
   crowd.drop(rig)
   crowd.vis.objs.erase(id)
   continue
  crowd.choose([],0)
  if p.mark>=0:return false
  var hurt=row.duplicate()
  hurt[7]=1
  crowd.plot(hurt,row,hurt,1.,2.,0.)
  if p.mark>=0:return false
  crowd.choose([id],0)
  if p.mark<0:return false
  crowd.choose([],0)
  if p.mark>=0:return false
  crowd.drop(rig)
  crowd.vis.objs.erase(id)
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
 var crowd=Crowd.new(Field.new())
 root.add_child(crowd)
 crowd.sheets.marine=Crowd.Batch.new(crowd,QuadMesh.new(),StandardMaterial3D.new(),true,1)
 for seat in [0,1]:
  if not check_marks(crowd,seat) and fail("selection bar missing or stale after panning for seat "+str(seat)):return
 print("Pass: selected friendly and enemy health bars survive panning, deselection releases them")
 print("Pass: empty places in the unit batches stand far off the map, never in its corner")
 quit(0)
