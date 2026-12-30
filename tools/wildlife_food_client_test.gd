extends SceneTree

# Exercise the existing animal mesh controller, not replacement art.
class View extends "res://visuals.gd":
 func _init(parent):
  scene=parent
  shades=[StandardMaterial3D.new(),StandardMaterial3D.new()]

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

func bottom(body):
 var lower=INF
 for m in body.find_children("*","MeshInstance3D",true,false):
  if m.mesh:lower=minf(lower,(m.global_transform*m.get_aabb()).position.y)
 return lower

func right(p):
 var e=InputEventMouseButton.new()
 e.button_index=MOUSE_BUTTON_RIGHT
 e.pressed=true
 e.position=p
 return e

func run():
 var scene=Node3D.new()
 root.add_child(scene)
 var vis=View.new(scene)
 var living=[row(1,"wolf",99),row(2,"cow",101),row(3,"horse",103)]
 vis.wildlife(living,.016,1.)
 for id in [1,2,3]:
  var actor=vis.animals[id][1][0]
  check(not actor.has_meta("carcass_pose") and absf(actor.rotation.x)<.001,"Living animal was tipped")
 var fallen=[row(1,"wolf",99,true),row(2,"cow",101,true),row(3,"horse",103,true)]
 vis.wildlife(fallen,.016,2.)
 for id in [1,2,3]:
  var actor=vis.animals[id][1][0]
  check(actor.has_meta("carcass_pose") and is_equal_approx(actor.rotation.x,PI*.5),"Dead model didn't use the existing fallen pose")
  check(absf(bottom(actor)-.025)<.001,"Existing body floats or clips below ground: "+str(bottom(actor)))
  check(not vis.animals[id][1][1].any(func(n):return absf(n.rotation.z)>.001),"Fallen animal retained a running gait")
 # Same visible rows on consecutive ticks do not accumulate pose offsets.
 var heights=[vis.animals[1][1][0].position.y,vis.animals[2][1][0].position.y,vis.animals[3][1][0].position.y]
 vis.wildlife(fallen,.016,3.)
 for id in [1,2,3]:check(is_equal_approx(vis.animals[id][1][0].position.y,heights[id-1]),"Repeated corpse row changed ground alignment")
 # Rewind before a kill, then lose sight and see the carcass again.
 vis.wildlife(living,.016,1.)
 for id in [1,2,3]:
  var actor=vis.animals[id][1][0]
  check(not actor.has_meta("carcass_pose") and absf(actor.rotation.x)<.001 and absf(actor.position.y)<.001,"Rewind did not restore living pose")
 vis.wildlife([],.016,4.)
 check(vis.animals.is_empty(),"Hidden animals or carcasses stayed visible")
 vis.wildlife([fallen[1]],.016,5.)
 check(absf(bottom(vis.animals[2][1][0])-.025)<.001,"Newly sighted corpse not grounded")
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
 g.focus=Vector2(101,100.5)
 g.zoom=1.
 g.page="game"
 var worker=[2,"worker",0,99.,99.,0.,0.,52,52,0,0.,0,false,false,0,"idle",-1]
 worker.resize(37)
 g.units={2:worker}
 g.selected=[2]
 var point=g.screen(Vector2(101,100.5),.13)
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
 if not failures:print("Pass: actual existing animal models, grounded/frozen carcasses, same-row/rewind/re-sight, native villager right-click, disjoint wildlife ID and missing-row rejection")
 quit(int(failures>0))

func _init():run.call_deferred()
