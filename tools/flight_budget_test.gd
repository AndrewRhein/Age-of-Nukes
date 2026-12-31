extends SceneTree

# Run alone with stand-ins or from projectile_visibility_test.mjs with
# real projectile meshes, independent of a full desktop art bake.
class TestView extends "res://visuals.gd":
 func _init(world):
  scene=world
  mapn=312
  unit_defs={"bomber":{"facility":"airport","air":true},"heavyBomber":{"facility":"airport","air":true}}
  unit_defs.jet={"facility":"airport","air":true}
  var path=OS.get_environment("AON_FLIGHT_FIXTURE")
  var shots={}
  if path:
   load_meshes(path.path_join("meshes.bin"))
   shots=JSON.parse_string(FileAccess.get_file_as_string(path.path_join("rounds.json")))
  base_mats=[StandardMaterial3D.new(),StandardMaterial3D.new()]
  team_mats=base_mats.duplicate()
  fx=preload("res://projectiles.gd").new(world,null,team_mats,meshes,shots)
  if not path:
   for key in ["shell","bomb","bullet","sam","missile"]:fx.bodies[key]=BoxMesh.new()

var failures=0
func check(ok,reason):
 if not ok:
  failures+=1
  printerr(reason)

func _initialize():call_deferred("run")
func run():
 var game=preload("res://main.gd").new()
 root.add_child(game.world)
 game.vis=TestView.new(game.world)
 if OS.get_environment("AON_FLIGHT_FIXTURE"):
  for key in ["shell","bomb","bullet","sam","missile"]:
   var body=game.vis.fx.bodies.get(key)
   check(body is ArrayMesh and body.get_surface_count()==1 and body.get_aabb().size.x>0.,"Invalid baked "+key)
 game.sound=false
 game.size=Vector2(1024,600)
 game.zoom=1.
 game.focus=Vector2(290,290)
 for stress in [false,true]:
  game.session={"stress":stress}
  check_burst(game,stress)
 check_crossing(game)
 check_airborne(game)
 check_capacity(game)
 check_colors(game.vis)
 for n in [game.camera,game.hud,game.chart,game.dash,game.lens,game.ui,game.civ_files]:
  if n:n.free()
 game.free()
 if not failures:print("Pass: bomb and artillery release, crowded flight, impact, pooled seat colors, camera crossings and airborne effects on Huge")
 quit(1 if failures else 0)

func shot(k,x=290.,z=290.):
 var event={"from":1,"t":10,"k":k,"seat":0,"angle":0.,"x":x,"y":z,"tx":x+4.,"ty":z}
 if k in ["bomber","heavyBomber"]:event.merge({"flight":8,"sky":true,"bomb":true})
 elif k=="arty":event.flight=12
 return event

func step(game,tick):
 game.motion.cursor=tick
 game.vis.fx.set_clock(tick*.1)
 game.dispatch_effects()
 game.vis.fx.advance()

func check_burst(game,stress):
 var fx=game.vis.fx
 var limit=120 if stress else 280
 # Exercise both launch orders relative to the automatic weapons.
 var plane="heavyBomber" if stress else "bomber"
 game.waiting_fx=[shot(plane)]
 step(game,10)
 check(fx.rounds.size()==1,"Missing release")
 if not fx.rounds:return
 var bomb=fx.rounds[0]
 # No aircraft rig is in view. Start at the reported plane, without the
 # generic forward and upward offset of a ground weapon.
 check(bomb.a.is_equal_approx(Vector3(290.,6.,290.)),"Wrong offscreen release: "+str(bomb.a))
 check(bomb.node.visible and bomb.node.position.is_equal_approx(bomb.a),"Bomb release position")
 for i in 100:game.waiting_fx.append(shot("mg"))
 game.waiting_fx.append(shot("arty"))
 step(game,11)
 var shells=fx.rounds.filter(func(r):return r.style=="artillery")
 check(shells.size()==1,"Artillery dropped after burst")
 check(fx.rounds.size()<=limit,"Round budget exceeded")
 for i in 100:game.waiting_fx.append(shot("mg"))
 step(game,14)
 check(fx.rounds.size()<=limit,"Round budget exceeded after repeated burst")
 check(bomb.node and bomb.node.visible and bomb.node.position.y<bomb.a.y and bomb.node.position.y>bomb.b.y,"Bomb lost during burst")
 if shells:
  var shell=shells[0]
  check(shell.node and shell.node.visible and shell.node.position.y>shell.a.y,"Shell lost in flight")
 game.waiting_fx=[{"k":plane,"x":294.,"y":290.,"impact":true,"t":18},{"k":"arty","x":294.,"y":290.,"impact":true,"t":22}]
 step(game,18)
 check(bomb.node==null and fx.pool.has("bomb") and fx.pool.bomb.size()==1,"Bomb body not recycled")
 check(fx.flashes.any(func(f):return f[0].x==294. and is_equal_approx(f[1],1.8)),"Missing bomb impact")
 if shells:check(shells[0].node and shells[0].node.visible,"Shell ended with bomb")
 step(game,22)
 check(fx.rounds.is_empty() and fx.pool.has("shell") and fx.pool.shell.size()==1,"Shell not recycled at impact")
 check(fx.flashes.any(func(f):return f[0].x==294. and is_equal_approx(f[1],2.2)),"Missing shell impact")
 step(game,80)

func check_crossing(game):
 game.session.stress=false
 game.zoom=3.
 game.focus=Vector2(287.,287.)
 var arc=shot("arty",282.,298.)
 arc.tx=298.
 arc.ty=282.
 check(not game.on_screen(Vector2(arc.x,arc.y),90) and not game.on_screen(Vector2(arc.tx,arc.ty),90),"Crossing fixture must have offscreen ends")
 game.waiting_fx=[arc,shot("arty",20.,20.)]
 step(game,16)
 var live=game.vis.fx.rounds
 check(live.size()==1 and live[0].a.x>280. and live[0].node.visible,"Crossing shell culled or distant shot retained")
 if live.size()==1 and live[0].node:
  var pos=live[0].node.position
  check(Rect2(Vector2.ZERO,game.size).has_point(game.screen(Vector2(pos.x,pos.z),pos.y)),"Arc never entered view")
 step(game,30)

# At high zoom the aircraft can be in view while its ground position
# is below the window. Keep launches, incoming missiles and losses.
func check_airborne(game):
 var plane_height=game.vis.flight_height_for({"air":true,"facility":"airport"})
 var rotor_height=game.vis.flight_height_for({"air":true,"facility":"heliport"})
 check(is_equal_approx(plane_height,game.vis.PLANE_HEIGHT),"Fixed-wing cruise band changed")
 check(is_equal_approx(rotor_height,game.vis.HELICOPTER_HEIGHT),"Helicopter cruise band changed")
 check(plane_height>rotor_height,"Fixed wings must clear helicopter and roof height")
 game.zoom=3.
 game.focus=Vector2(287.,287.)
 game.db={"types":game.vis.unit_defs}
 var pos=Vector2(294.,294.)
 var window=Rect2(Vector2.ZERO,game.size)
 check(not game.on_screen(pos,90) and window.has_point(game.screen(pos,6.)),"Expected only the airborne position in view")
 var incoming=shot("sam",pos.x+2.,pos.y+2.)
 incoming.merge({"toAir":true,"height":4.8,"travel":8})
 incoming.tx=pos.x
 incoming.ty=pos.y
 var outgoing=shot("jet",pos.x,pos.y)
 outgoing.merge({"sky":true,"travel":8})
 var lost={"k":"jet","x":pos.x,"y":pos.y,"sky":true,"height":4.8,"boom":true,"t":10}
 game.waiting_fx=[incoming,outgoing,lost,
  incoming.merged({"x":20.,"y":20.,"tx":21.,"ty":21.},true),
  lost.merged({"x":20.,"y":20.},true)]
 step(game,10)
 var rounds=game.vis.fx.rounds
 check(rounds.size()==2,"Expected two visible air combat rounds, got "+str(rounds.size()))
 if rounds.size()==2:
  check(rounds[0].style=="sam" and is_equal_approx(rounds[0].b.y,6.),"SAM lost its airborne target")
  check(rounds[1].style=="agm" and rounds[1].node and rounds[1].node.visible,"Jet missile missing at launch")
 check(game.effects.size()==1 and is_equal_approx(game.effects[0][1].y,6.),"Airborne explosion missing or distant explosion kept")
 step(game,30)
 game.effects.clear()

# The same effects renderer survives match resets. Seat zero can choose a
# different color, then another seat can reuse its pooled projectile body.
func check_colors(view):
 var fx=view.fx
 var a=Vector3(290,3,290)
 var b=Vector3(294,.14,290)
 for color in [1,0]:
  view.reset()
  view.team_mats[0]=view.base_mats[color]
  view.team_mats[1]=view.base_mats[1-color]
  var first=null
  for seat in 2:
   var bomb=fx.fire(a,b,"bomber",{"seat":seat})[0]
   fx.advance()
   check(bomb.node.material_override==view.team_mats[seat],"Projectile used the wrong seat color")
   if seat==0:first=bomb.node
   else:check(bomb.node==first,"Expected the same pooled body")
   fx.advance(1.)

func check_capacity(game):
 var fx=game.vis.fx
 var a=Vector3(290,3,290)
 var b=Vector3(294,.14,290)
 for i in 280:fx.fire(a,b,"bomber")
 var first=fx.rounds.front()
 var second=fx.rounds[1]
 fx.fire(a,b,"mg")
 check(fx.rounds.size()==280 and is_same(fx.rounds.front(),first) and fx.rounds.back().style=="bomb","Direct fire displaced a full indirect volley")
 fx.fire(a,b,"arty")
 check(fx.rounds.size()==280 and is_same(fx.rounds.front(),second) and fx.rounds.back().style=="artillery","Full indirect volley must still respect the cap")
 fx.advance(2.)
 check(fx.rounds.is_empty(),"Expired volley retained")
