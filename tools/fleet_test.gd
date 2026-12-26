extends SceneTree

# Run without a model bake. Exercise the real rig and effect code with
# two simple meshes in place of the hull and containers.
class Fleet extends "res://visuals.gd":
 func _init(parent):
  scene=parent
  roster=[{"civ":0}]
  meshes=[BoxMesh.new()]
  team_mats=[ShaderMaterial.new()]
  var hull={"kit":true,"s":1.,"footprint":[5.,1.],"turret":false,
   "frames":[[[0,0,0,0],[0,0,0,0]]],"keys":["body","freight"]}
  unit_defs={"cargo":{"size":1.,"sea":true},"ship":{"size":1.,"sea":true}}
  db={"catalog":{"cargo":hull,"ship":hull},"types":unit_defs,"nations":[]}

class View:
 var outlines
 var objs={}
 var drawn=[]
 func update(u,_dt,_time):
  drawn.append(u)
  objs[int(u[0])]={"model":{"flat":true},"tile":{"anim":{}} if u[1]=="mill" else {}}
 func remove(id):objs.erase(id)

var failures=0
func check(ok,message):
 if not ok:
  printerr(message)
  failures+=1

func row(id,k):
 return [id,k,0,10.,10.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1]

func check_view():
 var game=preload("res://main.gd").new()
 root.add_child(game.camera)
 for n in [game.world,game.ui,game.hud]:game.add_child(n)
 game.vis=View.new()
 game.db={"types":{"road":{"b":true},"mill":{"b":true},"ship":{}}}
 game.units={1:row(1,"road"),2:row(2,"mill"),3:row(3,"ship")}
 game.focus=Vector2(10,10)
 game.draw_units(.016)
 check(game.vis.drawn.size()==3,"Missing first frame")
 game.vis.drawn.clear()
 game.draw_units(.016)
 check(game.vis.drawn==[game.units[2],game.units[3]],"Idle road redrawn or animation skipped")
 game.focus=Vector2(150,150)
 game.move_camera()
 game.draw_units(.016)
 check(game.vis.objs.is_empty() and game.animated_units.is_empty(),"Camera left stale rigs")
 game.focus=Vector2(10,10)
 game.move_camera()
 game.draw_units(.016)
 check(game.vis.objs.size()==3,"Camera did not restore rigs")
 var a=game.units[3]
 var b=a.duplicate()
 b[7]=80
 game.motion.prev={3:a}
 game.motion.following={3:b}
 game.motion.weight=.5
 check(is_same(game.motion.sample(a),b),"Stationary pose copied or damage lost")
 b[16]=42
 check(game.motion.sample(a)[16]==-1 and b[16]==42,"Early shot or mutated snapshot")
 game.camera.free()
 game.free()

func check_ships():
 var vis=Fleet.new(root)
 for id in [1,2]:
  var u=row(id,"cargo" if id==1 else "ship")
  vis.update(u,.016,0.)
  var rig=vis.objs[id]
  check(rig.body.scale.x==(1.5 if id==1 else 1.) and vis.db.catalog.cargo.s==1.,"Hull scale leaked")
  check(not rig.has("shadow"),"Dark waterline shadow")
  for j in range(1,61):
   var before=rig.root.position.x
   u[3]=10.+.8*j/60.
   u[5]=.25 if (j/6)%2 else -.25
   vis.update(u,1./60.,j/60.)
   check(rig.root.position.x>before and rig.root.position.x<=u[3]+.00001,"Reverse or overshoot")
   check(absf(rig.yaw)<.2,"Abrupt heading change")
  check(u[3]-rig.root.position.x<.07,"Too far behind at cruise")
  check(rig.has("wake") and rig.wake.visible and rig.wake.position.x<0. and not rig.has("trail"),"Missing stern foam")
  check(rig.wake.mesh==vis.objs[1].wake.mesh,"Duplicate wake mesh")
  rig.prog=1.
  vis.update(u,.016,1.016)
  check(not rig.wake.visible,"Underwater wake")
  rig.prog=0.
  vis.throttle=true
  vis.update(u,.016,1.032)
  check(not rig.wake.visible,"Distant wake left active")
  vis.throttle=false
  vis.update(u,0.,1.032)
  check(is_equal_approx(rig.root.position.x,u[3]),"Paused short of destination")
  u[3]=42.
  vis.update(u,.016,1.048)
  check(rig.root.position.x==42. and not rig.wake.visible,"Motion trail across replay correction")
  for j in 24:
   u[3]+=.02
   vis.update(u,1./60.,1.05+j/60.)
  check(rig.wake.visible,"Wake did not resume")
  for j in 120:vis.update(u,1./60.,1.45+j/60.)
  check(not rig.wake.visible,"Wake did not settle")
 for rig in vis.objs.values():rig.root.free()

func check_impact():
 var fx=preload("res://projectiles.gd").new(root,null,[StandardMaterial3D.new()],[BoxMesh.new()],{"slbm":{"mesh":0}})
 var at=Vector3(14.,.52,6.)
 var shot=fx.fire(Vector3.ZERO,at,"missileSub",{"flight":1.2})[0]
 fx.set_clock(shot.flight-.01)
 fx.advance()
 check(fx.rounds.size()==1 and not fx.flashes.any(func(f):return f[0].x>12.),"Early detonation")
 fx.set_clock(shot.flight+.01)
 fx.advance()
 var hits=fx.flashes.filter(func(f):return f[0].x==at.x and f[0].z==at.z and f[3]>2.5)
 check(fx.rounds.is_empty() and hits.size()==1 and is_equal_approx(hits[0][1],shot.flight),"Missing or duplicate submarine blast")
 fx.root.free()

func _init():
 call_deferred("run")

func run():
 check_view()
 check_ships()
 check_impact()
 if not failures:print("Pass: camera culling, stationary poses, ship motion, cargo scale, shared wakes and missile impacts")
 quit(1 if failures else 0)
