extends SceneTree
# Exercise the real renderer and exact authoritative game-order routing.
const FX=preload("res://projectiles.gd")
const Library=preload("res://fantasy_vfx.gd")
const Prophet=preload("res://prophet_paint.gd")
var failures=0

class FakeView:
 var mapn=208
 var visibility:Image
 var fx
 var textures={}
 func _init(vfx):
  fx=vfx
  visibility=Image.create_empty(mapn,mapn,false,Image.FORMAT_L8)
  visibility.fill(Color.WHITE)

class CastHarness extends "res://main.gd":
 var packets=[]
 func _ready():
  test="prophet-visual"
  for child in [world,camera,hud,chart,dash,lens,ui,civ_files]:add_child(child)
 func _process(_dt):pass
 func _exit_tree():pass
 func send(packet):packets.append(packet)

func _initialize():call_deferred("run")
func check(ok,msg):
 if not ok:
  printerr("Fantasy VFX: "+msg)
  failures+=1
func make_fx():
 var world=Node3D.new()
 root.add_child(world)
 return FX.new(world,null,[StandardMaterial3D.new()],[],{})
func tick(fx,t:float):
 fx.set_clock(t)
 fx.advance()
func run():
 check(Library.IDS.size()==16 and Library.NAMES.size()==16 and Library.COLORS.size()==16 and Library.DURATIONS.size()==16,"Catalog alignment")
 check(Library.orders().size()==16,"All sixteen selectable visual IDs")
 var signatures={}
 for i in Library.IDS.size():
  var id=Library.IDS[i]
  var fx=make_fx()
  check(fx.play_fantasy(id,Vector3(98,1.,99),Vector3(104,0.,102),1.),"Missing "+id)
  var frames=[]
  # Sample the real native submitted modes, poses, and time-varying stages.
  for q in [.08,.27,.53,.81]:
   tick(fx,1.+float(Library.DURATIONS[i])*q)
   var out=fx.fantasy.sprites
   if id=="fireball":out=fx.fantasy.original.sprites
   frames.append(str(out.map(func(s):return s.slice(0,3))))
   check(out.size()<=Library.CAPACITY,"Sprite cap "+id)
  check(frames.any(func(s):return s!="[]"),"Invisible spell "+id)
  check(not signatures.has(str(frames)),"Duplicate spell presentation "+id)
  signatures[str(frames)]=true
  tick(fx,12.)
  check(fx.fantasy.active.is_empty() and fx.fantasy.original.patches.is_empty(),"Lifetime "+id)
  if is_instance_valid(fx.fantasy.node):check(fx.fantasy.node.multimesh.visible_instance_count==0,"Expired sprites "+id)
  fx.scene.free()
 var stress=make_fx()
 for i in 160:
  stress.play_fantasy(Library.IDS[i%16],Vector3(98.,1.,99.),Vector3(104.+i%3,0.,102.),1.)
 check(stress.fantasy.active.size()==Library.MAX_CASTS,"Cast cap")
 tick(stress,2.)
 check(stress.fantasy.sprites.size()<=Library.CAPACITY,"Dense simultaneous sprite cap")
 check(stress.puffs.size()<=stress.cap_puffs,"Smoke cap")
 check(not stress.play_fantasy("unknown",Vector3.ZERO,Vector3.ONE,2.),"Unknown ID accepted")
 tick(stress,12.)
 check(stress.fantasy.active.is_empty(),"Dense expiry")
 stress.scene.free()
 # Actual native Game.order path with a snapshot-shaped owned Prophet row.
 var local_fx=make_fx()
 var game=CastHarness.new()
 game.vis=FakeView.new(local_fx)
 game.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 root.add_child(game)
 game.session={"invoker":true,"online":false,"seat":0,"players":[{"civ":0}]}
 game.state={"dead":false,"win":-1,"era":0,"tick":0,"locks":{}}
 var u=[]
 u.resize(38)
 u.fill(0)
 u[0]=9;u[1]="prophet";u[2]=0;u[3]=100.;u[4]=100.;u[7]=100;u[8]=100;u[17]=[];u[18]=[];u[27]=12.;u[28]="stand"
 u[34]={"surge":{"ready":true,"charge":0,"cooldown":0}}
 game.units={9:u}
 game.selected=[9]
 game.deck=preload("res://command.gd").new(game)
 game.deck.group=[u]
 game.deck.unit=u
 check(Prophet.selected(game)==u,"Own snapshot selection")
 for id in Library.IDS:
  game.deck.activate(Library.order_id(id),false)
  check(game.intent==Library.order_id(id),"Actual spellbook click "+id)
  game.order(Vector2(104,102),0)
  check(game.intent=="" and game.packets.size()==1 and game.packets[0].data.what==Library.order_id(id),"Missing authoritative cast command "+id)
  check(local_fx.fantasy.active.is_empty(),"Cast should wait for server confirmation "+id)
  var event={"id":id,"caster":9,"seat":0,"kind":id,"fromX":100.,"fromY":100.,"x":104.,"y":102.,"start":int(local_fx.clock*10.),"end":int(local_fx.clock*10.)+78}
  game.observe_prophet_events([event])
  check(local_fx.fantasy.active.size()==1,"Confirmed native visual missing "+id)
  game.observe_prophet_events([event])
  check(local_fx.fantasy.active.size()==1,"Repeated snapshots duplicated effect "+id)
  game.packets.clear()
  tick(local_fx,local_fx.clock+8.)
  game.observe_prophet_events([])
 game.deck.activate("prophetSurge",false)
 check(game.packets.size()==1 and game.packets[0].data.kind=="up" and game.packets[0].data.what=="prophetSurge","Explicit gameplay surge uses its confirmed command")
 game.packets.clear()
 game.deck.top=game.size.y-game.panel_y
 game.hud.draw.connect(func():
  game.deck.buttons.clear()
  game.deck.actions())
 game.hud.queue_redraw()
 await process_frame
 await process_frame
 for id in Library.IDS.slice(0,8):check(game.deck.buttons.any(func(s):return s[1]==["do",Library.order_id(id)]),"Missing actual page-one button "+id)
 check(game.deck.prophet_page==0,"First page")
 u[34].surge={"ready":false,"charge":0,"cooldown":100,"reason":"Spellbook ready in 10s."}
 game.deck.activate(Library.order_id("fireball"),false)
 check(game.intent=="" and game.packets.is_empty(),"Cooldown blocks cast activation")
 game.deck.activate("prophetPage",false)
 check(game.deck.prophet_page==1,"Second page remains available during recharge")
 game.hud.queue_redraw()
 await process_frame
 await process_frame
 for id in Library.IDS.slice(8,16):check(game.deck.buttons.any(func(s):return s[1]==["do",Library.order_id(id)]),"Missing actual page-two button "+id)

 game.deck.activate("prophetPage",false)
 check(game.deck.prophet_page==0,"Return to first page")
 u[34].surge={"ready":true,"charge":0,"cooldown":0,"reason":""}
 game.deck.activate(Library.order_id("fireball"),false)
 game.order(Vector2(150,150),0)
 check(game.intent=="" and local_fx.fantasy.active.is_empty() and game.packets.size()==1 and game.packets[0].data.x==15000,"Out-of-sight order did not send approach")
 game.packets.clear()
 game.deck.activate(Library.order_id("fireball"),false)
 game.vis.visibility.set_pixel(104,102,Color.BLACK)
 game.order(Vector2(104,102),0)
 check(game.intent!="" and local_fx.fantasy.active.is_empty() and game.packets.is_empty(),"Fog cast accepted")
 game.session.online=true
 check(Prophet.selected(game)==null,"Online selection exposed test spells")
 game.observe_prophet_events([{"id":"online","caster":9,"seat":0,"kind":"fireball","fromX":100.,"fromY":100.,"x":104.,"y":102.,"start":int(local_fx.clock*10.)}])
 check(local_fx.fantasy.active.is_empty(),"Online snapshot exposed test effect")
 local_fx.scene.free()
 game.free()
 if failures:
  quit(1)
  return
 print("Pass: all sixteen distinct fantasy presentations, bounds/expiry, actual Prophet spellbook, authoritative Game.order and deduplicated confirmed VFX, cooldown and fog guards")
 quit(0)
