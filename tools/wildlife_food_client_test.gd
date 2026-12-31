extends SceneTree

# Exercise the real animal sheets and the real renderer.
class Field extends "res://main.gd":
 var sent
 func send(data):sent=data.duplicate(true)
 func refresh():pass
 func pick(_p):return -1

var failures=0
func check(ok,reason):
 if not ok:
  printerr(reason)
  failures+=1

func row(id,k,n,dead=false):
 return {"id":id,"k":k,"x":float(n),"y":100.5,"angle":.53,"hp":0 if dead else 95,"max":95,
  "move":not dead,"food":45. if dead else 0.}

func right(p):
 var e=InputEventMouseButton.new()
 e.button_index=MOUSE_BUTTON_RIGHT
 e.pressed=true
 e.position=p
 return e

func run():
 var scene=Node3D.new()
 root.add_child(scene)
 var vis=preload("res://visuals.gd").new(scene)
 var clips=func(k):return vis.db.catalog[k].clips
 var kinds={1:"wolf",2:"cow",3:"horse"}
 var living=[row(1,"wolf",99),row(2,"cow",101),row(3,"horse",103)]
 # Three seconds of real movement must play a gait, not a frozen or lying body.
 var seen={1:{},2:{},3:{}}
 for i in 90:
  for v in living:v.x+=.02 if v.k!="wolf" else .09
  vis.wildlife(living,.033,1.+i*.033)
  if i>20:
   for id in kinds:seen[id][vis.animals[id].pose]=true
 for id in kinds:
  var c=clips.call(kinds[id])
  check(seen[id].size()==8,"Moving animal did not play a full gait "+str(seen[id].keys()))
  check(seen[id].keys().all(func(p):return p>=c.run and p<c.bite if id==1 else p>=c.walk and p<c.run),"Wrong gait for the speed")
 var still=living.duplicate(true)
 for v in still:v.move=false
 var idle={}
 for i in 60:
  vis.wildlife(still,.2,5.+i*.2)
  idle[vis.animals[2].pose]=true
 check(idle.has(0) and idle.size()==1+int(clips.call("cow").grazeFrames),"Standing cow did not alternate rest and grazing")
 var fallen=living.duplicate(true)
 for v in fallen:
  v.hp=0;v.food=45.;v.move=false
 vis.wildlife(fallen,.016,20.)
 for id in kinds:
  var a=vis.animals[id]
  check(a.pose==int(clips.call(kinds[id]).rest),"Dead animal is not lying down")
  check(a.node.position.y==0.,"Carcass left the ground")
 var frames=kinds.keys().map(func(id):return vis.animals[id].frame)
 vis.wildlife(fallen,.016,21.)
 for id in kinds:check(vis.animals[id].frame==frames[id-1],"Carcass kept moving")
 # Rewind before a kill, then lose sight and see the carcass again.
 vis.wildlife(living,.016,1.)
 for id in kinds:check(vis.animals[id].pose!=int(clips.call(kinds[id]).rest),"Rewind did not restore living pose")
 vis.wildlife([],.016,4.)
 check(vis.animals.is_empty(),"Hidden animals or carcasses stayed visible")
 vis.wildlife([fallen[1]],.016,5.)
 check(vis.animals[2].pose==int(clips.call("cow").rest),"Newly sighted carcass is not lying down")
 # Real game mouse routing, even when the wildlife ID collides with a unit.
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart]:g.add_child(child)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 root.add_child(g.hud)
 g.vis=vis
 g.state={"win":-1,"dead":false,"breaks":[],"wild":[fallen[1]],"tech":{}}
 g.session={"seat":0,"players":[{"civ":3,"name":"Blue"}]}
 g.sound=false
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.deck=preload("res://command.gd").new(g)
 g.size=Vector2(1024,600)
 g.focus=Vector2(fallen[1].x,100.5)
 g.zoom=1.
 g.page="game"
 var worker=[2,"worker",0,fallen[1].x-2.,99.,0.,0.,52,52,0,0.,0,false,false,0,"idle",-1]
 worker.resize(37)
 g.units={2:worker}
 g.selected=[2]
 var point=g.screen(Vector2(fallen[1].x,100.5),.13)
 check(g.wildlife_at(point).get("food",0)==45.,"Carcass hit area lost its food reserve")
 g._unhandled_input(right(point))
 check(g.sent and g.sent.op=="command" and g.sent.data.what=="harvestWild" and g.sent.data.ids==[2] and g.sent.data.target==2 and not g.sent.data.queue,"Real right-click failed to issue separate food collection identity")
 # Once the corpse disappears after collection or fog, no harvest can be sent.
 g.state.wild=[]
 g.sent=null
 check(g.wildlife_at(point).is_empty(),"Hidden corpse remained targetable")
 g._unhandled_input(right(point))
 check(g.sent and g.sent.data.what!="harvestWild","Food order issued for missing row")
 vis.wildlife([],.016,6.)
 check(vis.animals.is_empty(),"Depleted corpse mesh retained")
 g.hud.free()
 g.free()
 scene.free()
 if not failures:print("Pass: baked animal gaits, grazing, grounded/frozen carcasses, same-row/rewind/re-sight, native villager right-click, disjoint wildlife ID and missing-row rejection")
 quit(int(failures>0))

func _init():run.call_deferred()
