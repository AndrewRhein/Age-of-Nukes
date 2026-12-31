extends SceneTree
# Native cosmetic render checks; no projectile, targeting or gameplay
# behavior is driven here. With the headless backend this checks the real
# MultiMesh and CanvasItem drawing inputs, not a claimed pixel screenshot.
const Paint=preload("res://impact_paint.gd")
const FX=preload("res://projectiles.gd")
const Blast=preload("res://blast.gd")
const Workday=preload("res://workday_paint.gd")
var failures=0

class CanvasTrace:
 var textures=[]
 var arcs=[]
 var lines=[]
 var circles=[]
 var transforms=[]
 func draw_set_transform(at,angle=0.,stretch=Vector2.ONE):
  transforms.append([at,angle,stretch])
 func draw_texture_rect_region(_texture,rect,tile,tint,_transpose=false,_clip=true):
  textures.append([rect,tile,tint])
 func draw_arc(at,radius,start,finish,points,tint,width,aa):
  arcs.append([at,radius,start,finish,points,tint,width,aa])
 func draw_line(a,b,tint,width,aa):
  lines.append([a,b,tint,width,aa])
 func draw_circle(at,radius,color):
  circles.append([at,radius,color])

class FakeView:
 var throttle=false
 var textures={}
 var visibility:Image
 var objs={}

class MainProbe extends "res://main.gd":
 func band(_u):return [Vector2(120.,86.),24.]
 func on_screen(_p,_pad):return true

class FakeGame:
 var state={}
 var session={}
 var units={}
 var vis=FakeView.new()
 var hud=CanvasTrace.new()
 var db={"types":{}}
 var effects=[]
 var zoom=1.
 var visual_clock=.7
 func on_screen(_tile,_pad):return true
 func band(_u):return [Vector2(120.,86.),24.]

func _initialize():call_deferred("run")
func check(ok,message):
 if ok:return
 failures+=1
 printerr("IMPACT PAINT: "+message)
func cosmetics(q):
 var copy=q.duplicate()
 copy[6]=null # tint and painted atlas cell are the visual choices
 copy[7]=null
 return copy
func make_fx():
 var scene=Node3D.new()
 root.add_child(scene)
 return FX.new(scene,load("res://art/effects.webp"),[],[],{})
func clear_canvas(game):
 game.hud=CanvasTrace.new()

func run():
 check(Paint.for_event("mortar")==Paint.EARTH and Paint.for_event("bomber")==Paint.CINDER and Paint.for_event("missileSub")==Paint.PEARL,"Existing cosmetic event categories no longer select distinct palettes")
 var variants=[Paint.EARTH,Paint.CINDER,Paint.PEARL]
 var common=[]
 var flashes=[]
 for paint in variants:
  var fx=make_fx()
  var at=Vector3(5.,0.,7.)
  fx.boom(at,2.,1.25,paint)
  check(fx.puffs.size()==22 and fx.flashes.size()==2,"Palette changed the existing cosmetic particle budget")
  var kinds={}
  for q in fx.puffs:kinds[int(q[7])]=int(kinds.get(int(q[7]),0))+1
  check(kinds.get(-4)==1 and kinds.get(-3)==1 and kinds.get(-2)==5,"Explosion lost its scorched earth, dust ring or fire")
  var dusty=fx.puffs.filter(func(q):return q[7]==-3)[0][6]
  var smoky=fx.puffs.filter(func(q):return q[7]==-2)[0][6]
  check(Color(dusty,1.)==Color(paint.dust,1.) and Color(smoky,1.)==Color(paint.smoke,1.),"Palette did not reach the dust and smoke")
  var records=fx.puffs.map(cosmetics)
  if common.is_empty():common=records
  else:check(records==common,"Palette changed existing particle position, scale, timing or animation inputs")
  var f=fx.flashes[0]
  check(f[0].is_equal_approx(at+Vector3(0,.35*1.25,0)) and is_equal_approx(f[1],2.) and is_equal_approx(f[2],.13) and is_equal_approx(f[3],2.*1.25),"Flash changed size/position/time")
  check(f[4]==paint.flash and f[5]==paint.shape,"Palette did not reach native glow record")
  flashes.append([f[4],f[5],dusty,smoky])
  fx.set_clock(2.04)
  fx.advance()
  check(fx.glow.multimesh.visible_instance_count==2 and fx.smoke.multimesh.visible_instance_count==22,"Actual MultiMesh did not receive the existing cosmetic effect instances")
  var driver=DisplayServer.get_name()
  if driver!="headless":
   check(int(round(fx.glow.multimesh.get_instance_custom_data(0).r))==paint.shape,"Glow shape did not reach the actual MultiMesh custom data")
  elif paint.shape==4:
   print("Dummy display has no GPU custom-data readback; checked the actual submitted glow record and instance count instead")
  # Burnt ground outlasts the smoke, then clears as well.
  fx.set_clock(15.)
  fx.advance()
  check(fx.puffs.size()==1 and fx.puffs[0][7]==-4,"Only the scorched earth should remain")
  fx.set_clock(40.)
  fx.advance()
  check(fx.puffs.is_empty() and fx.flashes.is_empty() and fx.glow.multimesh.visible_instance_count==0 and fx.smoke.multimesh.visible_instance_count==0,"Cosmetic effects failed to clear after their existing lifetime")
  fx.scene.free()
 check(flashes[0]!=flashes[1] and flashes[1]!=flashes[2] and flashes[0]!=flashes[2],"Three styles are visually identical")
 # The existing confirmed-impact paint entry point uses the same three
 # profiles; this invokes rendering only, never launches an order or round.
 var routed=make_fx()
 for key in ["mortar","bomber","missileSub"]:
  routed.blast(Vector3(5.,0.,7.),key,2.)
  check(routed.flashes[-2][5]==Paint.for_event(key).shape and routed.flashes[-2][4]==Paint.for_event(key).flash,"Existing impact painter did not select its palette")
 routed.scene.free()
 var crowded=make_fx()
 var started=Time.get_ticks_usec()
 for i in 1000:
  crowded.boom(Vector3(float(i%40),0.,float(i/40)),1.,1.,variants[i%3])
 crowded.set_clock(1.04)
 crowded.advance()
 var elapsed=Time.get_ticks_usec()-started
 check(crowded.puffs.size()==crowded.cap_puffs and crowded.smoke.multimesh.visible_instance_count<=crowded.cap_puffs and crowded.glow.multimesh.visible_instance_count==crowded.cap_glow,"Existing smoke/glow rendering caps exceeded")
 crowded.set_clock(40.)
 crowded.advance()
 check(crowded.puffs.is_empty() and crowded.flashes.is_empty() and crowded.smoke.multimesh.visible_instance_count==0 and crowded.glow.multimesh.visible_instance_count==0,"Large cosmetic burst did not expire")
 crowded.scene.free()
 print("Native cosmetic stress: 1000 generic impact effects, capped existing MultiMesh layers, ",elapsed/1000.," ms submission/update on this headless run (not frame rate)")
 check_hud()
 check_workday()
 check_main_hook()
 if failures:quit(1)
 else:
  print("Pass: three distinct impact palettes, invariant cosmetic budgets/timing, actual capped MultiMesh data, default/low-detail HUD inputs and private confirmed Workday pulse")
  quit(0)

func check_hud():
 var game=FakeGame.new()
 game.vis.textures.effects=load("res://art/effects.webp")
 game.db.types["site"]={"b":true,"size":4}
 var point=Vector3(8.,.4,12.)
 var record=[point,point,.15,"blast","site",.17,1.12,15]
 Blast.explosion(game,record,Vector2(100,100),.15)
 var normal=game.hud
 check(not normal.textures.is_empty() and normal.arcs.size()==2 and not normal.lines.is_empty(),"Normal HUD effect missing existing flash/dust/ring/sparks")
 check(normal.transforms.back()[0]==Vector2.ZERO,"HUD transform leaked")
 # Low detail and a large visible effect list retain the core paint and
 # omit the existing expensive animated ring and sparks.
 clear_canvas(game)
 game.vis.throttle=true
 Blast.explosion(game,record,Vector2(100,100),.15)
 check(game.hud.textures==normal.textures and game.hud.arcs.is_empty() and game.hud.lines.is_empty(),"Low detail dropped the core effect or added costly details")
 clear_canvas(game)
 game.vis.throttle=false
 game.effects.resize(86)
 Blast.explosion(game,record,Vector2(100,100),.15)
 check(game.hud.textures==normal.textures and game.hud.arcs.is_empty() and game.hud.lines.is_empty(),"Overloaded HUD did not respect the existing detail budget")
 check(Paint.for_casualty("wreck",{})==Paint.CINDER and Paint.for_casualty("blast",{"air":true})==Paint.PEARL and Paint.for_casualty("blast",{"b":true})==Paint.EARTH,"Casualty palettes not mapped to existing presentation classes")

func check_workday():
 var game=FakeGame.new()
 game.session={"seat":0,"watch":false}
 game.state={"win":-1,"dead":false,"hero":{"status":"field","focus":11,"workday":{"active":true,"remaining":38}}}
 game.units={11:[11,"president",0,4.5,5.5,0,0,100,100,0]}
 game.vis.visibility=Image.create(16,16,false,Image.FORMAT_RGB8)
 game.vis.visibility.fill(Color.WHITE)
 game.vis.objs[11]=true
 check(Workday.active_id(game.state,game.session,game.units,game.vis.visibility)==11,"Confirmed own visible active Workday missing")
 var before=game.state.duplicate(true)
 Workday.draw(game)
 check(game.hud.textures.size()>=9 and game.hud.textures.size()<=11 and game.hud.arcs.is_empty() and game.hud.circles.is_empty() and game.hud.transforms.back()[0]==Vector2.ZERO,"Default Workday textured aura missing or transform leaked")
 check(game.state==before,"Workday art mutated authoritative state")
 clear_canvas(game)
 game.vis.throttle=true
 Workday.draw(game)
 check(game.hud.textures.size()==5 and game.hud.arcs.is_empty() and game.hud.circles.is_empty(),"Low-detail Workday texture budget incorrect")
 # No other seat, absent sight, an aboard/ended/paused/unconfirmed
 # active state or an observer can render this private ability cue.
 game.session.watch=true
 reject(game,"spectator")
 game.session.watch=false
 game.units[11][2]=1
 reject(game,"different owner")
 game.units[11][2]=0
 game.vis.visibility.set_pixel(4,5,Color.BLACK)
 reject(game,"fog")
 game.vis.visibility.set_pixel(4,5,Color.WHITE)
 game.state.hero.status="aboard"
 reject(game,"aboard")
 game.state.hero.status="field"
 game.state.hero.workday.active=false
 reject(game,"unconfirmed/paused")
 game.state.hero.workday.active=true
 game.state.hero.workday.remaining=0
 reject(game,"expired")
 game.state.hero.workday.remaining=38
 game.units[11][7]=0
 reject(game,"lost hero")
 game.units[11][7]=100
 game.state.win=0
 reject(game,"match ended")
 game.state.win=-1
 game.state.dead=true
 reject(game,"eliminated owner")
 game.state.dead=false
 game.vis.objs.clear()
 clear_canvas(game)
 Workday.draw(game)
 check(game.hud.textures.is_empty() and game.hud.arcs.is_empty() and game.hud.circles.is_empty(),"Offscreen/no visible hero rig emitted a cue")

func reject(game,reason):
 clear_canvas(game)
 check(Workday.active_id(game.state,game.session,game.units,game.vis.visibility)==0,reason+" allowed Workday id")
 Workday.draw(game)
 check(game.hud.textures.is_empty() and game.hud.arcs.is_empty() and game.hud.circles.is_empty(),reason+" drew private Workday")

func check_main_hook():
 # Exercise the actual main.gd show_fx integration, without a running
 # match or any event/command simulation. The scene owns no private cue
 # when its current page or observer state excludes it.
 var scene=MainProbe.new()
 var original_hud=scene.hud
 scene.hud=CanvasTrace.new()
 scene.vis=FakeView.new()
 scene.state={"win":-1,"dead":false,"hero":{"status":"field","focus":11,"workday":{"active":true,"remaining":38}}}
 scene.session={"seat":0,"watch":false}
 scene.units={11:[11,"president",0,4.5,5.5,0,0,100,100,0]}
 scene.vis.visibility=Image.create(16,16,false,Image.FORMAT_RGB8)
 scene.vis.visibility.fill(Color.WHITE)
 scene.vis.objs[11]=true
 scene.page="game"
 scene.show_fx()
 check(scene.hud.textures.size()>=9 and scene.hud.textures.size()<=11 and scene.hud.arcs.is_empty(),"Main field did not paint the confirmed local Workday")
 scene.hud=CanvasTrace.new()
 scene.session.watch=true
 scene.show_fx()
 check(scene.hud.textures.is_empty() and scene.hud.arcs.is_empty(),"Actual observer field drew the private Workday")
 scene.hud=CanvasTrace.new()
 scene.session.watch=false
 scene.page="inspect"
 scene.show_fx()
 check(scene.hud.textures.is_empty() and scene.hud.arcs.is_empty(),"Model study drew a stale Workday cue")
 for node in [scene.world,scene.camera,original_hud,scene.chart,scene.dash,scene.lens,scene.ui]:node.free()
 scene.free()
