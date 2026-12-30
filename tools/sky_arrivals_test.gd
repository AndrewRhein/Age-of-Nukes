extends SceneTree

# Use the normal rig and batching paths with one mesh per model so this
# test can run headlessly without a national art bake.
class View extends "res://visuals.gd":
 func _init(world):
  scene=world
  roster=[{"civ":0}]
  palette=[Color.BLUE]
  shades=[StandardMaterial3D.new()]
  var paint=ShaderMaterial.new()
  paint.shader=preload("res://armor.gdshader")
  team_mats=[paint]
  meshes=[BoxMesh.new()]
  fx=preload("res://projectiles.gd").new(world,null,team_mats,meshes,{})
  unit_defs={"tank":{"armor":true},"apache":{"air":true,"facility":"heliport"},
   "heavyBomber":{"air":true,"facility":"airport","speed":6.3},"ship":{"sea":true}}
  db={"catalog":{}}
  for k in unit_defs:
   unit_defs[k].size=1
   db.catalog[k]={"kit":true,"keys":["body"],"frames":[[[0,0,0,0]]],"s":1.,"footprint":[2.,1.],"turret":false}
  crowd=preload("res://crowd.gd").new(self)
  scene.add_child(crowd)
 func model_for(k,_civ,_seat=-1):return db.catalog[k]

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func row(id,k):
 var u=[id,k,0,15.,20.,.3,.3,100,100,0,0.,1,false,false,0.,"idle",-100]
 u.resize(37)
 u.append(10.)
 return u

func _init():call_deferred("run")
func run():
 var world=Node3D.new()
 root.add_child(world)
 var vis=View.new(world)
 var u=row(1,"tank")
 vis.fx.clock=1.
 check(not vis.crowd.plot(u,u,u,10.,10.,0.),"Airborne tank snapped to batch")
 var rig=vis.objs[1]
 check(rig.body.position.y>7. and rig.root.position.y==0.,"Tank lift or ground anchor")
 var chute=rig.chute
 check(chute.mesh.get_aabb().size.y>2. and chute.mesh.get_surface_count()==1,"Missing canopy or sling")
 vis.fx.clock=1.9
 vis.crowd.present(u,.016,.9)
 var halfway=rig.body.position.y
 check(halfway>1. and halfway<4. and rig.chute==chute,"Tank did not descend")
 vis.crowd.present(u,0.,5.)
 check(rig.body.position.y==halfway,"Paused drop drifted")
 var ship=row(2,"ship")
 vis.crowd.present(ship,.016,.9)
 check(vis.objs[2].chute.mesh==chute.mesh and is_equal_approx(vis.objs[2].body.position.y,halfway),"Sea motion displaced a drop")
 vis.remove(2)
 check(not vis.objs.has(2),"Fog did not release the rig")
 vis.fx.clock=2.75
 vis.crowd.present(u,.016,1.75)
 check(is_zero_approx(rig.body.position.y),"Touchdown above terrain")
 vis.crowd.present(u,0.,1.75)
 check(vis.fx.puffs.size()==8,"Missing or repeated touchdown dust")
 vis.fx.clock=3.4
 var landed=u.slice(0,37)
 check(vis.crowd.plot(landed,u,landed,33.,34.,2.4),"Landed tank did not rejoin batch")
 check(not rig.has("chute") and chute.is_queued_for_deletion(),"Chute left on tank")
 landed.append(true)
 check(not vis.Arrivals.active(landed),"Construction priority mistaken for arrival")
 var plane=row(3,"heavyBomber")
 for age in [1.,2.2,2.7,4.5]:
  vis.fx.clock=1.+age
  vis.crowd.present(plane,.016,age)
  var b=vis.objs[3].body
  if age<2.:check(b.position.y>4. and b.rotation.z<0.,"No bomber dive")
  elif age<3.:check(is_equal_approx(b.position.y,4.) and is_zero_approx(b.rotation.z),"Release run not level")
  else:check(b.position.y>4. and b.rotation.z>0.,"No bomber climb")
 var heli=row(4,"apache")
 vis.fx.clock=1.
 vis.crowd.present(heli,.016,0.)
 check(vis.objs[4].body.position.y>9. and not vis.objs[4].has("chute"),"Rotorcraft arrival")
 vis.fx.clock=3.
 vis.crowd.present(heli,.016,2.)
 check(absf(vis.objs[4].body.position.y-2.5)<.05,"Helicopter cruise")
 var raid=preload("res://battle_flights.gd").new()
 for lane in [-1,1]:
  for j in [-1,0,1]:
   var due=2.4+.3*j+(.3 if lane==1 else 0.)
   var bay=raid.position({"x":100.,"y":80.},lane,due-.6)
   check(bay.is_equal_approx(Vector3(92.+j*4.,4.,80.+lane*1.55)),"Raid bay misaligned")
 world.free()
 if not failures:print("Pass: bomber passes, bay timing, rotorcraft, parachutes and return to batching")
 quit(int(failures>0))
