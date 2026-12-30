extends SceneTree
const UI=preload("res://powerbook_ui.gd")
const Deck=preload("res://command.gd")
const Keys=preload("res://hotkeys.gd")

class Canvas extends Node2D:
 var desk
 var draws=0
 func _draw():
  if desk:
   draws+=1
   desk.draw()

class Game extends "res://main.gd":
 var writes=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data.duplicate(true))
 func refresh():pass
 func move_camera():pass

class Art:
 var textures={}
 var mapn=208

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func read_button(g,action):
 for item in g.desk.regions:
  if item[1]==action:return item[0]
 return Rect2()
func mouse(g,pos,pressed=true,button=MOUSE_BUTTON_LEFT):
 var e=InputEventMouseButton.new();e.position=pos;e.button_index=button;e.pressed=pressed
 g._unhandled_input(e)
func click(g,action):
 var r=read_button(g,action)
 if not r.has_area():return false
 mouse(g,r.get_center());mouse(g,r.get_center(),false)
 return true
func press(g,code):
 var e=InputEventKey.new();e.keycode=code;e.pressed=true;g._unhandled_input(e)
func redraw(g):
 var before=g.hud.draws
 g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.hud.draws>before,"Actual CanvasItem did not draw")

func power(cost,need,unlocked,remaining,active,unlock,cast):
 return {"cost":cost,"need":need,"unlocked":unlocked,"remaining":remaining,"active":active,"unlockBlocked":unlock,"castBlocked":cast}
func fixture():
 return {"points":1,"earned":1,"max":5,"raw":105.,"next":250.,"progress":.033,"powers":{
  "harvest":power(1,null,false,0,0,"","Unlock this power first."),
  "mason":power(2,"harvest",false,0,0,"Unlock Harvest Blessing first.","Unlock this power first."),
  "renewal":power(2,"harvest",false,0,0,"Unlock Harvest Blessing first.","Unlock this power first.")}}
func dimensions(g):
 var frame=UI.layout(g);var w=frame.size.x-36.
 check(Rect2(Vector2.ZERO,g.size).encloses(frame),"Modal outside viewport")
 var font=g.desk.FACE
 for key in UI.KEYS:
  check(font.get_string_size(UI.NAMES[key],HORIZONTAL_ALIGNMENT_LEFT,-1,15).x<w-215,"Power name clipped")
  check(font.get_string_size(UI.EFFECTS[key],HORIZONTAL_ALIGNMENT_LEFT,-1,12).x<w-70,"Effect clipped")
  check(font.get_string_size(UI.TIMES[key]+"  ·  Requires Harvest Blessing",HORIZONTAL_ALIGNMENT_LEFT,-1,12).x<w-70,"Prerequisite clipped")
 for item in g.desk.regions:check(frame.encloses(item[0]),"Modal hit target outside frame")
 for i in g.desk.regions.size():
  for j in range(i):check(not g.desk.regions[i][0].intersects(g.desk.regions[j][0]),"Modal hit targets overlap")

func _init():run.call_deferred()
func run():
 var g=Game.new();g.hud.free();g.hud=Canvas.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.hud.desk=g.desk;g.page="game";g.sound=false;g.vis=Art.new();g.db={"types":{}}
 g.deck=Deck.new(g);g.key_bindings=Keys.defaults();g.focus=Vector2(80,80)
 g.session={"seat":0,"watch":false,"online":false,"players":[{"name":"Commander","civ":0},{"name":"Rival","civ":0}]}
 g.state={"win":-1,"dead":false,"tick":100,"producers":2,"powerbook":fixture(),"dispatch":[]}
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size;await redraw(g)
  var strip=read_button(g,["page","powerbook"])
  check(strip==UI.strip_rect(g),"Visible Powerbook field shortcut missing")
  check(not strip.intersects(Rect2(g.size.x-299,40,287,31)),"Powerbook overlaps objective")
  check(click(g,["page","powerbook"]),"Powerbook shortcut not clickable")
  await redraw(g);check(g.desk.page=="powerbook","Shortcut did not open modal")
  dimensions(g)
  check(not read_button(g,["powerbook","mason","unlock"]).has_area(),"Locked prerequisite offered actionable click")
  # A stale drawn unlock button is revalidated against fresh authoritative state.
  var stale=read_button(g,["powerbook","harvest","unlock"]);var n=g.writes.size()
  g.state.powerbook.powers.harvest.unlockBlocked="Need 1 Influence point."
  mouse(g,stale.get_center());mouse(g,stale.get_center(),false)
  check(g.writes.size()==n,"Stale Powerbook action sent")
  g.state.powerbook=fixture();await redraw(g)
  check(click(g,["powerbook","harvest","unlock"]),"Available unlock missing")
  check(g.writes.size()==n+1 and g.writes[-1].data.what=="unlock:harvest" and g.writes[-1].data.ids.is_empty(),"Wrong unlock command")
  g.state.powerbook.powers.harvest=power(1,null,true,0,0,"Already unlocked.","")
  g.state.powerbook.points=0;await redraw(g)
  check(click(g,["powerbook","harvest","cast"]),"Ready cast missing")
  check(g.desk.page=="" and g.writes[-1].data.what=="cast:harvest","Cast did not close book for field effect")
  # A click alone never manufactures the effect. Only actual authority packet.
  check(not g.state.powerbook.has("event"),"Optimistic effect before server confirmation")
  g.state.powerbook.event={"key":"harvest","tick":100,"markers":[[80.,80.]]}
  g.state.powerbook.powers.harvest=power(1,null,true,900,300,"Already unlocked.","Ready in 90s.")
  await redraw(g)
  # Cooldown rendered as disabled action even though actual active ring persists.
  check(click(g,["page","powerbook"]),"Powerbook absent after cast")
  await redraw(g);check(not read_button(g,["powerbook","harvest","cast"]).has_area(),"Cooldown offers repeated cast")
  n=g.writes.size();press(g,KEY_ESCAPE);check(g.desk.page=="" and g.writes.size()==n,"Esc did not close without commands")
  g.state.powerbook=fixture()
 # God overlay casts even an active ability without spending permanent
 # points, and a stale God-only button cannot send after God mode ends.
 g.state.powerbook=fixture()
 g.state.powerbook.unlimited=true
 g.state.powerbook.points=0
 for key in UI.KEYS:
  g.state.powerbook.powers[key].unlocked=true
  g.state.powerbook.powers[key].unlockBlocked="Temporarily unlocked in God mode."
  g.state.powerbook.powers[key].castBlocked=""
 g.state.powerbook.powers.harvest.active=250
 await redraw(g)
 check(click(g,["page","powerbook"]),"God mode Powerbook unavailable")
 await redraw(g)
 check(click(g,["powerbook","harvest","cast"]),"Active God power cannot refresh instantly")
 check(g.writes[-1].data.what=="cast:harvest","Wrong God cast command")
 await redraw(g);click(g,["page","powerbook"]);await redraw(g)
 var stale_god=read_button(g,["powerbook","mason","cast"])
 g.state.powerbook=fixture()
 var before_exit=g.writes.size()
 mouse(g,stale_god.get_center());mouse(g,stale_god.get_center(),false)
 check(g.writes.size()==before_exit,"Stale temporary God power remained actionable")
 press(g,KEY_ESCAPE)
 # Unsupported snapshot removes an open page; stale regions can't authorize.
 g.size=Vector2(1024,600);await redraw(g);click(g,["page","powerbook"]);await redraw(g)
 var previous=g.state.duplicate(true);g.state.erase("powerbook");g.desk.receive(g.state,previous)
 check(g.desk.page=="" and not UI.available(g),"Unsupported mode left Powerbook open")
 await redraw(g);check(not read_button(g,["page","powerbook"]).has_area(),"Unsupported mode advertises Powerbook")
 g.state.powerbook=fixture();g.session.watch=true;check(not UI.available(g),"Observer can access owner Powerbook")
 g.session.watch=false;g.state.dead=true;check(not UI.available(g),"Eliminated seat offered Powerbook")
 g.state.dead=false
 g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: native Powerbook strip, three viewports, branch locks, authoritative stale action guard, unlock/cast, confirmed effect, cooldown, Escape, unsupported and Watch isolation");quit(0)
