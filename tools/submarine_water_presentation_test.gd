extends SceneTree
# Presentation-only regression: use the actual existing submarine model rigs,
# never an altered mesh or a fabricated simulation event.
var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)
func _init():
 call_deferred("run")
func row(id,k,x,z,submerged):
 var u=[id,k,0,x,z,0.,0.,1,1,0,0.,0,false,false,0,"",-50,[],[],[],0]
 u.resize(35)
 u[34]={"submerged":submerged}
 return u
func depth_check(rig,expected):
 check(is_equal_approx(rig.prog,expected),"Depth cue did not match visible row")
 check(is_equal_approx(rig.body.position.y,0.),"Hull dropped below opaque water plane")
 var highest=-INF
 for part in rig.parts:
  check(is_equal_approx(float(part.material_override.get_shader_parameter("depth_mix")),expected),"Mesh part lost depth cue")
  var bounds=part.get_aabb()
  for x in [bounds.position.x,bounds.end.x]:
   for y in [bounds.position.y,bounds.end.y]:
    for z in [bounds.position.z,bounds.end.z]:
     highest=maxf(highest,part.to_global(Vector3(x,y,z)).y)
 check(highest>-.025,"Existing visible hull fully hidden by the field plane")
func run():
 var world=Node3D.new()
 root.add_child(world)
 var vis=preload("res://visuals.gd").new(world)
 var terrain=PackedByteArray()
 terrain.resize(208*208)
 terrain.fill(220)
 for z in range(25,105):
  for x in range(20,100):
   terrain[z*208+x]=120 if x<45 else 95 if x<70 else 40
 vis.battlefield({"players":[{"civ":1}],"stress":false,"terrain":Marshalls.raw_to_base64(terrain),"nodes":[]})
 var id=1
 for kind in ["sub","missileSub"]:
  for x in [20.5,50.5,80.5]:
   check(vis.water_at(x,40.5),"Fixture is not water")
   var u=row(id,kind,x,40.5,false)
   vis.update(u,.016,1.,true)
   var rig=vis.objs[id]
   depth_check(rig,0.)
   u[34].submerged=true
   vis.update(u,.1,1.1)
   check(rig.prog>0. and rig.prog<1.,"Gradual depth cue did not animate")
   depth_check(rig,rig.prog)
   vis.update(u,.5,1.6)
   depth_check(rig,1.)
   check(rig.root.position.is_equal_approx(Vector3(x,0.,40.5)),"Waterline anchor or XY changed")
   u[34].submerged=false
   vis.update(u,0.,1.6,true)
   depth_check(rig,0.)
   u[34].submerged=true
   vis.update(u,0.,1.6,true)
   depth_check(rig,1.)
   vis.remove(id)
   check(not vis.objs.has(id),"Removed visible row retained hull")
   id+=1
 if failures==0:print("Pass: actual submarine rig waterline, dive cue, shallow/deep water, instant replay and removal")
 quit(0 if failures==0 else 1)
