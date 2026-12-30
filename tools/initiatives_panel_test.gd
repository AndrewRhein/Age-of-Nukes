extends SceneTree

# Exercise the real command panel's buttons and click handlers without
# requiring a baked battlefield or sending orders to a remote lobby.
class Ink:
 var texts=[]
 func draw_rect(_r,_c,_fill=true,_width=-1.):pass
 func draw_line(_a,_b,_c,_width=-1.):pass
 func draw_texture_rect_region(_texture,_r,_src,_color=Color.WHITE):pass
 func draw_string(_font,_at,text,_align,_width,_size,_color):texts.append(text)
 func draw_multiline_string(_font,_at,text,_align,_width,_size,_lines,_color):texts.append(text)
 func draw_circle(_at,_radius,_color):pass
 func draw_colored_polygon(_poly,_color):pass

# The freshly baked atlas has seat-aware leader portraits. This fixture
# deliberately supplies the same interface even with the older checked-in
# atlas, and an actual harmless texture to exercise the portrait path.
class Art:
 var textures={}
 func _init():
  var image=Image.create_empty(256,256,false,Image.FORMAT_RGBA8)
  var texture=ImageTexture.create_from_image(image)
  textures={"shared":texture,"icons":texture}
 func seat_hero(_seat=-1):return {"name":"Fixture leader","kit":true,"portrait":0,"shared":"shared"}
 func model_for(k,_civ,_seat=-1):return seat_hero() if k=="president" else null

class Watch:
 var enabled=false
 func on():return enabled

class Town:
 var hud=Ink.new()
 var vis=Art.new()
 var watch=Watch.new()
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var selected=[1]
 var units={}
 var state={"civic":{"credits":3,"cap":8,"rate":2,"powers":{"civicRelief":{"blocked":""},"civicSettlers":{"blocked":""},"civicRenewal":{"blocked":"No damaged completed civilian services."}}},
 "era":0,"stock":[999,999,999,999,999],"used":6,"pending":0,"cap":20,"locks":{},"tech":{}}
 var session={"popLimit":500,"stress":false,"civicReview":true}
 var size=Vector2(1280,720)
 var mouse=Vector2(-1,-1)
 var survey=0
 var place=""
 var attack=false
 var choosing_rally=false
 var intent=""
 var show_vision=false
 var sent=[]
 func ensure_leader_catalog():
  if not db.has("catalog"):db.catalog={}
  if not db.catalog.has("president"):db.catalog.president=vis.seat_hero()
  if not db.types.has("president"):
   var leader=db.types.worker.duplicate(true)
   leader.k="president"
   leader.name="Fixture leader"
   db.types.president=leader
  if not db.types.hq.train.has("president"):db.types.hq.train.append("president")
 func own(u):return u[2]==0
 func friendly(_seat):return false
 func give(kind,what):sent.append([kind,what])
 func set_place(_k):pass
 func carries_command_tank(_u):return false

func site(k,owner=0,build=0):
 var u=[]
 u.resize(37)
 u[0]=1;u[1]=k;u[2]=owner;u[9]=build;u[17]=["worker"];u[18]=[];u[28]=""
 return u

func buttons(deck,game,u,count=1):
 u[17]=game.db.types[u[1]].train.duplicate()
 if u[1]=="hq":u[17].append("ind")
 game.units={1:u}
 game.selected=[1] if count==1 else [1,2]
 deck.unit=u
 deck.group=[u] if count==1 else [u,u]
 deck.producers=[u] if not u[9] and u[2]==0 else []
 deck.buttons.clear()
 deck.shortcuts.clear()
 deck.actions()
 return deck.buttons.filter(func(b):return b[1][0]=="do" and b[1][1] in deck.CIVIC_POWERS)

func click(deck,button):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=button[0].get_center()
 deck.press(e)

func _init():
 var game=Town.new()
 var deck=preload("res://command.gd").new(game)
 var hq=site("hq")
 game.session.erase("civicReview")
 if buttons(deck,game,hq):printerr("Retired civic controls exposed without review");quit(20);return
 deck.activate("civicRelief",false)
 if game.sent:printerr("Retired civic order emitted");quit(21);return
 game.session.civicReview=true
 var powers=buttons(deck,game,hq)
 if powers.size()!=3:
  printerr("Missing HQ civic buttons on checked-in atlas");quit(8);return
 game.ensure_leader_catalog()
 powers=buttons(deck,game,hq)
 if powers.size()!=3:
  printerr("Missing HQ civic buttons");quit(1);return
 if deck.buttons.filter(func(b):return b[1][0]=="do").size()>15:
  printerr("HQ spilled past command grid");quit(9);return
 click(deck,powers[0])
 if game.sent!=[["up","civicRelief"]]:
  printerr("Relief click not sent");quit(2);return
 game.state.civic.powers.civicSettlers.blocked="Ready in 15 seconds."
 powers=buttons(deck,game,site("townCenter"))
 if powers.size()!=3 or powers[1][2][1]!="Ready in 15 seconds.":
  printerr("Town center cooldown not shown");quit(3);return
 click(deck,powers[1])
 if game.sent.size()!=1:
  printerr("A disabled power emitted an order");quit(4);return
 game.state.civic.powers.civicSettlers.blocked=""
 powers=buttons(deck,game,site("townCenter"))
 click(deck,powers[1])
 if game.sent.back()!=["up","civicSettlers"]:
  printerr("Worker invite click not sent");quit(5);return
 powers=buttons(deck,game,site("hq"))
 if powers[2][2][1]!="No damaged completed civilian services.":
  printerr("Renewal availability not shown");quit(10);return
 click(deck,powers[2])
 if game.sent.size()!=2:
  printerr("Unavailable renewal emitted an order");quit(11);return
 game.state.civic.powers.civicRenewal.blocked=""
 powers=buttons(deck,game,site("hq"))
 click(deck,powers[2])
 if game.sent.back()!=["up","civicRenewal"]:
  printerr("Renewal click not sent");quit(12);return
 if buttons(deck,game,site("hq",1)) or buttons(deck,game,site("hq",0,5)) or buttons(deck,game,site("hq"),2):
  printerr("Civic buttons shown for enemy, unfinished or group");quit(6);return
 game.watch.enabled=true
 if buttons(deck,game,hq):
  printerr("Spectator can cast civic abilities");quit(7);return
 print("Pass: civic buttons, cooldown tooltips, valid click orders, enemy and spectator restrictions")
 quit()
