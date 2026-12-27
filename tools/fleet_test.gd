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

class Selection extends "res://main.gd":
 func refresh():pass
 func band(u):return [Vector2(u[3],u[4]),0.]
 func flash(_text):pass

class Picker extends "res://main.gd":
 var projections=0
 func band(u):
  projections+=1
  return super.band(u)

class Tiles extends "res://visuals.gd":
 var updates=0
 func _init(parent):
  scene=parent
  roster=[{"civ":0}]
  palette=[Color.WHITE]
  textures={"stub":null}
  unit_defs={"road":{"b":true,"surface":true,"size":1.}}
  var still={"slot":0,"texture":"stub","cols":4,"rows":1,"span":1.,"anchor":.5}
  var moving=still.duplicate()
  moving.anim={"start":1,"fps":4.,"count":2}
  var road={"flat":true,"kit":true,"span":1.,"s":1.,"footprint":[1.,1.],"variants":[still,moving]}
  db={"catalog":{"road":road},"types":unit_defs,"nations":[]}
 func update_kit(rig,u,d,seat,air,time,action):
  updates+=1
  super.update_kit(rig,u,d,seat,air,time,action)

var failures=0
func check(ok,message):
 if not ok:
  printerr(message)
  failures+=1

func row(id,k):
 return [id,k,0,10.,10.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1]

func check_selection():
 var game=Selection.new()
 game.session={"seat":0}
 game.db={"types":{"ship":{},"hq":{"b":true}}}
 for i in range(1,501):
  var u=row(i,"ship")
  u[3]=i
  game.units[i]=u
 game.units[501]=row(501,"ship")
 game.units[501][2]=1
 game.units[502]=row(502,"hq")
 game.units[503]=row(503,"fpv")
 game.select_box(Rect2(200,0,301,20),false)
 game.select_box(Rect2(0,0,400,20),true)
 var expected=range(200,501)+range(1,200)
 check(game.selected==expected,"Shift-drag lost order or included an enemy, HQ or FPV")
 game.deck=game
 game.control_group(KEY_1,true,false)
 game.selected=[1,2,501]
 game.control_group(KEY_1,true,true)
 check(game.groups[KEY_1]==expected,"Group assignment duplicated units or included an enemy")
 game.units.erase(450)
 game.selected=[2,1]
 game.control_group(KEY_1,false,true)
 expected.erase(450)
 expected.erase(1)
 expected.erase(2)
 check(game.selected==[2,1]+expected,"Recall moved existing members or retained a dead unit")
 game.select_box(Rect2(1,0,1,20),false)
 check(game.selected==[1],"Replacement drag kept a stale selection")
 for child in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:child.free()
 game.free()

func check_picking():
 var game=Picker.new()
 game.session={"seat":0}
 game.vis={"crowd":null,"objs":{},"lengths":{"ship":true}}
 game.db={"types":{"ship":{"sea":true},"jet":{"air":true},"fpv":{},"gate":{"b":true}}}
 game.focus=Vector2(230.25,220.75)
 # A ship has already moved in the snapshot, but its displayed hull has
 # not caught up. A second ship behind it must not win an exact tie.
 for id in range(1,101):
  game.units[id]=row(id,"ship")
  var pos=Vector3(230.,0.,220.) if id<=2 else Vector3(210.,0.,230.)
  game.vis.objs[id]={"root":{"position":pos},"body":{"position":Vector3.ZERO}}
 for z in [.45,1.632,6.,32.]:
  game.zoom=z
  var center=game.screen(Vector2(230.,220.))-Vector2(0,1.05*24.49*z*.4)
  var edge=Vector2.RIGHT*maxf(11.,21.*z)
  game.projections=0
  check(game.pick(center+edge*.999)==1,"Missed the visible hull or changed tie order")
  check(game.projections==2,"Projected units in distant screen columns")
  check(game.pick(center-edge*1.001)==-1,"Expanded the hit radius")
 # The batched model may still have its old root until band() asks
 # the renderer to sync it. The movement filter must let it through.
 game.vis.objs[3].place={"a":[0,0,0,210.,230.],"b":[0,0,0,230.,220.]}
 game.projections=0
 game.pick(game.screen(Vector2(230.,220.)))
 check(game.projections==3,"Culled a moving batch using a stale root")
 game.zoom=1.
 game.vis.objs.clear()
 game.units.clear()
 var gate=row(7,"gate")
 gate[14]=1
 game.units[7]=gate
 game.vis.objs[7]={}
 check(game.pick(game.screen(Vector2(12.99,10.)))==7,"Missed a gate end")
 check(game.pick(game.screen(Vector2(13.01,10.)))==-1,"Picked beyond a gate")
 game.units[8]=row(8,"jet")
 game.units[9]=row(9,"fpv")
 for id in [8,9]:game.vis.objs[id]={"root":{"position":Vector3(10.,0.,10.)},"body":{"position":Vector3.UP*2.5}}
 var air=game.screen(Vector2(10.,10.),2.5)-Vector2(0,.86*24.49*.4)
 check(game.pick(air)==8,"Missed an airborne target")
 game.vis.objs.erase(8)
 check(game.pick(air)==-1,"Picked a hidden plane or own FPV")
 game.units[9][2]=1
 check(game.pick(air)==9,"Enemy FPV is not targetable")
 for child in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:child.free()
 game.free()

func check_tiles():
 var vis=Tiles.new(root)
 var u=row(10,"road")
 for tick in 6:vis.update(u,.016,tick*.016)
 check(vis.updates==1,"Static road redrawn between snapshots")
 u=u.duplicate()
 vis.update(u,.016,.1)
 check(vis.updates==2,"New snapshot skipped")
 u[14]=1
 vis.update(u,.016,.25,true)
 var frame=vis.objs[10].frame
 vis.update(u,.016,.5)
 check(vis.updates==4 and frame!=vis.objs[10].frame,"Animated variant frozen")
 u=u.duplicate()
 u[14]=0
 vis.update(u,.016,.6)
 check(vis.objs[10].frame==0,"Replay did not restore the road")
 vis.remove(10)
 vis.update(u,.016,.7)
 check(vis.updates==6,"Camera return skipped a rebuilt rig")
 vis.objs[10].root.free()

func check_ships():
 var vis=Fleet.new(root)
 for id in [1,2]:
  var u=row(id,"cargo" if id==1 else "ship")
  vis.update(u,.016,0.)
  var rig=vis.objs[id]
  check(is_equal_approx(rig.body.scale.x,vis.CARGO_SCALE if id==1 else 1.) and vis.db.catalog.cargo.s==1.,"Hull scale leaked")
  check(not rig.has("shadow"),"Dark waterline shadow")
  for j in range(1,61):
   var before=rig.root.position.x
   u[3]=10.+.8*j/60.
   u[5]=.25 if (j/6)%2 else -.25
   if id==2 and j==6:u[16]=1
   vis.update(u,1./60.,j/60.)
   check(rig.root.position.x>before and rig.root.position.x<=u[3]+.00001,"Reverse or overshoot")
   check(absf(rig.yaw)<.2,"Abrupt heading change")
  if id==2:check(rig.last==1 and rig.fire<1.,"Ship lost its firing frame while turning")
  check(u[3]-rig.root.position.x<.07,"Too far behind at cruise")
  check(rig.has("trail") and rig.trail.visible and rig.trail.position.x<0. and rig.trail is MeshInstance3D and rig.trail.emitting,"Missing stern foam")
  check(rig.trail.mesh==vis.objs[1].trail.mesh,"Duplicate wake mesh")
  rig.prog=1.
  vis.update(u,.016,1.016)
  check(not rig.trail.visible,"Underwater wake")
  rig.prog=0.
  vis.throttle=true
  vis.update(u,.016,1.032)
  check(not rig.trail.visible and not rig.trail.emitting,"Distant wake left active")
  vis.throttle=false
  vis.update(u,0.,1.032)
  check(is_equal_approx(rig.root.position.x,u[3]),"Paused short of destination")
  u[3]=42.
  vis.update(u,.016,1.048)
  check(rig.root.position.x==42. and not rig.trail.visible,"Motion trail across replay correction")
  for j in 24:
   u[3]+=.02
   vis.update(u,1./60.,1.05+j/60.)
  check(rig.trail.visible,"Wake did not resume")
  for j in 120:vis.update(u,1./60.,1.45+j/60.)
  check(not rig.trail.visible,"Wake did not settle")
 for rig in vis.objs.values():rig.root.free()

func _init():
 call_deferred("run")

func run():
 check_selection()
 check_picking()
 check_tiles()
 check_ships()
 if not failures:print("Pass: pointer hits, ordered selections, static and animated tiles, ship motion, cargo scale and shared wakes")
 quit(1 if failures else 0)
