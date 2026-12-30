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
func original():
 return {"points":1,"earned":1,"max":5,"raw":105.,"next":250.,"progress":.033,"powers":{
  "harvest":power(1,null,false,0,0,"","Unlock this power first."),
  "mason":power(2,"harvest",false,0,0,"Unlock Harvest Blessing first.","Unlock this power first."),
  "renewal":power(2,"harvest",false,0,0,"Unlock Harvest Blessing first.","Unlock this power first.")}}

func fixture():
 var data=original()
 data.expanded=true;data.readOnly=false;data.seat=0;data.max=10
 data.points=5;data.earned=7;data.raw=1850;data.next=2300
 data.powers.harvest=power(1,null,true,0,0,"Already unlocked.","")
 data.powers.mason=power(2,"harvest",true,0,0,"Already unlocked.","")
 data.powers.renewal=power(2,"harvest",false,0,0,"","Unlock this power first.")
 data.powers.workshop=power(3,"mason",false,0,0,"","Unlock this power first.")
 data.powers.wayfarer=power(2,"renewal",false,0,0,"Unlock Ward of Renewal first.","Unlock this power first.")
 return data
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
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size);g.size=size;await redraw(g)
  check(click(g,["page","powerbook"]),"Expanded Powerbook shortcut missing")
  await redraw(g)
  var frame=UI.layout(g)
  check(Rect2(Vector2.ZERO,size).encloses(frame),"Expanded modal outside viewport")
  var cw=(frame.size.x-36.-16.)*.5
  for key in UI.EXPANDED_KEYS:
   check(g.desk.FACE.get_string_size("T3  •  "+UI.NAMES[key],HORIZONTAL_ALIGNMENT_LEFT,-1,14).x<cw-115.,"Name text clips "+key)
   for line in UI.DETAIL_LINES[key]:check(g.desk.FACE.get_string_size(line,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x<cw-20.,"Effect text clips "+key)
  for item in g.desk.regions:check(frame.encloses(item[0]),"Action outside expanded modal")
  for i in g.desk.regions.size():
   for j in range(i):check(not g.desk.regions[i][0].intersects(g.desk.regions[j][0]),"Expanded actions overlap")
  check(not read_button(g,["powerbook","wayfarer","unlock"]).has_area(),"Missing prerequisite not enforced")
  var n=g.writes.size()
  check(click(g,["powerbook","workshop","unlock"]),"Workshop unlock missing")
  check(g.writes.size()==n+1 and g.writes[-1].data.what=="unlock:workshop","Wrong Workshop unlock")
  g.state.powerbook.powers.workshop=power(3,"mason",true,0,0,"Already unlocked.","")
  await redraw(g)
  check(click(g,["powerbook","workshop","cast"]),"Workshop cast missing")
  check(g.writes[-1].data.what=="cast:workshop" and g.desk.page=="","Cast did not close book")
  check(not g.state.powerbook.has("event"),"Cast fabricated an optimistic effect")
  for key in ["workshop","wayfarer"]:
   g.state.powerbook.event={"key":key,"tick":100,"markers":[[80.,80.]]}
   await redraw(g)
  g.state.powerbook=fixture()
 g.state.powerbook=fixture()
 g.state.powerbook.unlimited=true
 g.state.powerbook.points=0
 for key in UI.EXPANDED_KEYS:
  g.state.powerbook.powers[key].unlocked=true
  g.state.powerbook.powers[key].unlockBlocked="Temporarily unlocked in God mode."
  g.state.powerbook.powers[key].castBlocked=""
 g.state.powerbook.powers.workshop.active=190
 await redraw(g);check(click(g,["page","powerbook"]),"God expansion unavailable")
 await redraw(g);check(click(g,["powerbook","workshop","cast"]),"Active God workshop cannot recast")
 check(g.writes[-1].data.what=="cast:workshop","Wrong expanded God cast")
 g.state.powerbook=fixture()
 g.session.watch=true;g.state.powerbook.readOnly=true
 g.size=Vector2(1024,600);await redraw(g)
 check(click(g,["page","powerbook"]),"Read-only AI shortcut missing")
 await redraw(g)
 check(g.desk.page=="powerbook","AI book missing")
 var n=g.writes.size()
 for key in UI.EXPANDED_KEYS:
  for action in ["unlock","cast"]:check(not read_button(g,["powerbook",key,action]).has_area(),"Watch offered mutation")
 g.desk.powerbook_action("harvest","cast")
 check(g.writes.size()==n,"Watch sent mutation")
 g.session.seat=1;await redraw(g)
 check(g.desk.page=="" and not UI.available(g),"Stale selected-seat report survived")
 g.state.powerbook.seat=1;await redraw(g)
 check(UI.available(g),"Selected seat's report missing")
 g.watch.cinematic=true;await redraw(g)
 check(not UI.available(g),"Cinematic Watch retained button")
 g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: native two-size tier-three branch cards, costs, prerequisites, confirmed button actions, read-only selected-seat Watch and cinematic hide");quit(0)
