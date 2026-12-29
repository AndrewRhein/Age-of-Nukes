extends SceneTree
const FX=preload("res://projectiles.gd")
const Motion=preload("res://surge_animation.gd")
const Prophet=preload("res://prophet_paint.gd")
var failures=0
func check(ok,msg):
 if not ok:
  failures+=1;printerr("Dome Surge: "+msg)
func _initialize():call_deferred("run")
func run():
 var scene=Node3D.new()
 root.add_child(scene)
 var fx=FX.new(scene,null,[StandardMaterial3D.new()],[],{})
 var e={"id":"1:10","caster":1,"x":100.,"y":100.,"start":10,"release":22,"end":57,"radius":14,"dome":5,"wave":8}
 fx.surge.observe([e])
 fx.set_clock(1.1);fx.advance()
 var rig=fx.surge.rigs["1:10"]
 var initial=rig.dome.scale.x
 check(rig.dome.visible and rig.dome.mesh is SphereMesh and not rig.ground.visible,"Actual curved charging dome")
 fx.set_clock(2.1);fx.advance()
 check(rig.dome.scale.x>initial and rig.dome.scale.x>4.,"Smooth large pre-burst swell")
 fx.set_clock(2.35);fx.advance()
 var early=rig.ground.scale.x
 check(not rig.dome.visible and rig.ground.visible and rig.front.visible and rig.front.mesh is TorusMesh,"Actual world-plane and torus wave, not an overlay")
 fx.set_clock(2.95);fx.advance()
 check(rig.ground.scale.x>early and rig.ground.scale.x>15.,"Huge outward wave")
 check(fx.puffs.size()>0 and fx.puffs.size()<=fx.cap_puffs,"Bounded real smoke batch")
 fx.set_clock(6.);fx.advance()
 check(fx.surge.rigs.is_empty(),"Expired visual released")
 check(Motion.frame(10.,32.,9.,20,11)==0,"Stand before confirmed reaction")
 check(Motion.frame(10.,32.,10.,20,11)==20,"Fall starts at existing fall clip")
 check(Motion.frame(10.,32.,20.,20,11)==30,"Hold actual lying pose")
 check(Motion.frame(10.,32.,27.,20,11)<30 and Motion.frame(10.,32.,27.,20,11)>20,"Reverse actual fall frames while recovering")
 check(Motion.frame(10.,32.,32.,20,11)==0,"Alive rifleman stands after recovery")
 scene.free()
 if failures:quit(1);return
 print("Pass: native sphere and toroidal surge, monotonic expansion, bounded mist, exact real rifleman fall/hold/recovery and cleanup")
 quit(0)
