extends SceneTree

const CivicPanel=preload("res://tools/initiatives_panel_test.gd")
class ProjectInk extends CivicPanel.Ink:
 var positioned=[]
 func draw_texture_rect(_texture,_r,_tile):pass
 func draw_string(_font,_at,text,_align,_width,_size,_color):
  texts.append(text)
  positioned.append([_at,text])

class ProjectTown extends CivicPanel.Town:
 func _init():
  hud=ProjectInk.new()
  vis.textures.flags=vis.textures.shared
 func unit_name(u):return db.types[u[1]].name

func site(owner=0,build=0,kind="",left=0):
 var u=[]
 u.resize(37)
 u[0]=1;u[1]="townCenter";u[2]=owner;u[7]=100;u[9]=build;u[17]=["worker","dog"];u[18]=[];u[28]=""
 var options={"districtHousing":{"blocked":"","cost":[0,170,60,0,100],"time":300},"districtExchange":{"blocked":"","cost":[0,190,90,0,120],"time":300},"districtCancel":{"blocked":"There is no installation to cancel.","cost":[],"time":0}}
 if kind:
  var why="Already installed." if not left else "Installing (%ds)."%ceili(left*.1)
  options.districtHousing.blocked=why
  options.districtExchange.blocked=why
  if left:options.districtCancel.blocked=""
 u[34]={"district":{"commissionRate":1.3,"kind":kind,"left":left,"total":300 if kind else 0,"capacity":16 if kind=="districtHousing" and not left else 0,"earned":6,"options":options}}
 return u

func buttons(deck,game,u,count=1):
 game.units={1:u}
 game.selected=[1] if count==1 else [1,2]
 deck.unit=u
 deck.group=[u] if count==1 else [u,u]
 deck.producers=[u] if not u[9] and u[2]==0 else []
 deck.buttons.clear();deck.shortcuts.clear()
 deck.actions()
 return deck.buttons.filter(func(b):return b[1][0]=="do" and b[1][1] in deck.DISTRICT_ORDERS)

func click(deck,button):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=button[0].get_center()
 deck.press(e)

func _init():
 var game=CivicPanel.Town.new()
 game.ensure_leader_catalog()
 var deck=preload("res://command.gd").new(game)
 var u=site()
 game.session.erase("civicReview")
 if buttons(deck,game,u):printerr("Retired town wings exposed");quit(20);return
 deck.activate("districtHousing",false)
 if game.sent:printerr("Retired town wing order emitted");quit(21);return
 game.session.civicReview=true
 var wings=buttons(deck,game,u)
 if wings.size()!=2 or wings[0][1][1]!="districtHousing" or wings[1][1][1]!="districtExchange":
  printerr("Town center missing mutually exclusive service choices");quit(1);return
 game.hud.texts.clear()
 deck.tooltip(wings[0][2])
 if not game.hud.texts.any(func(t):return "170 Timber, 60 Steel, 100 Money" in t):
  printerr("Exact building cost is missing from the tooltip");quit(13);return
 game.hud.texts.clear()
 deck.tooltip(wings[1][2])
 if not game.hud.texts.any(func(t):return "1.3" in t and "Money per 10 worker resources" in t):
  printerr("Nation-specific exchange rate missing from tooltip");quit(16);return
 if deck.buttons.filter(func(b):return b[1][0]=="do").size()>15:
  printerr("Town center spilled past command grid");quit(17);return
 click(deck,wings[0])
 if game.sent!=[["up","districtHousing"]]:
  printerr("Housing click not sent");quit(2);return
 u=site(0,0,"districtHousing",150)
 wings=buttons(deck,game,u)
 if wings.size()!=2 or wings[1][1][1]!="districtCancel" or wings[0][2][1]!="Installing (15s).":
  printerr("Installation status or cancel missing");quit(3);return
 game.hud.texts.clear()
 deck.queue_panel(u,20.,100.,540.)
 if not game.hud.texts.any(func(t):return "Residential wing · 15s to open" in t):
  printerr("Installing wing is not visible in the production panel");quit(14);return
 click(deck,wings[0])
 if game.sent.size()!=1:
  printerr("Upgrade already in progress could be ordered again");quit(4);return
 click(deck,wings[1])
 if game.sent.back()!=["up","districtCancel"]:
  printerr("Cancel click not sent");quit(5);return
 u=site()
 u[34].district.options.districtExchange.blocked="Insufficient supplies."
 wings=buttons(deck,game,u)
 if wings[1][2][1]!="Insufficient supplies.":
  printerr("Affordability not visible");quit(6);return
 click(deck,wings[1])
 if game.sent.size()!=2:
  printerr("Unaffordable service emitted an order");quit(7);return
 u=site()
 wings=buttons(deck,game,u)
 click(deck,wings[1])
 if game.sent.back()!=["up","districtExchange"]:
  printerr("Exchange click not sent");quit(8);return
 u=site(0,0,"districtExchange")
 wings=buttons(deck,game,u)
 game.hud.texts.clear()
 deck.queue_panel(u,20.,100.,540.)
 if not game.hud.texts.any(func(t):return "6 Money earned from local deliveries" in t):
  printerr("Accumulated site income missing from panel");quit(15);return
 if wings.size()!=1 or wings[0][2][1]!="Already installed.":
  printerr("Finished service not visible or other upgrade still offered");quit(9);return
 click(deck,wings[0])
 if game.sent.size()!=3:
  printerr("Permanent service could be purchased again");quit(10);return
 if buttons(deck,game,site(1)) or buttons(deck,game,site(0,20)) or buttons(deck,game,site(),2):
  printerr("Service shown for enemy, unfinished, or group");quit(11);return
 game.watch.enabled=true
 if buttons(deck,game,site()):
  printerr("Spectator can purchase service");quit(12);return
 if not check_overview():
  printerr("Deselecting an installing center hides its service project");quit(18);return
 print("Pass: site choices, installation, affordability, cancellation, permanent state, ownership and independent service projects in actual command panel")
 quit()

func check_overview():
 var game=ProjectTown.new()
 game.session.players=[{"name":"Commander"}]
 game.session.online=false
 game.state.merge({"tick":10,"speed":1,"pause":false,"flow":0,"breaks":[],"finances":{"housing":0,"rate":0}})
 game.selected=[]
 var deck=preload("res://command.gd").new(game)
 deck.x0=10;deck.x1=930;deck.top=100
 var u=site(0,0,"districtHousing",150)
 game.units={1:u}
 deck.update_data()
 deck.buttons.clear()
 deck.overview()
 var has_wing=func(b):return b[1]==["jump",1] and "Residential wing" in b[2][2] and "50%" in b[2][2]
 if not deck.buttons.any(has_wing) or deck.production_total()!=1:return false
 if not read_top_count(deck,game,1,false):return false
 # Waiting worker and second queued worker are independent from the wing.
 u[18]=[["worker",0,1],["worker",60,2]]
 var rival=site(1,0,"districtExchange",150)
 rival[0]=3
 game.units[3]=rival
 deck.update_data()
 deck.buttons.clear()
 deck.overview()
 var cards=deck.buttons.filter(func(b):return b[1]==["jump",1])
 if cards.size()!=2 or not cards.any(has_wing) or "Exit blocked" not in cards[0][2][2]:return false
 if deck.production_total()!=3 or not read_top_count(deck,game,3,true):return false
 u[34].district.left=0
 deck.update_data()
 deck.buttons.clear()
 deck.overview()
 if deck.buttons.filter(func(b):return b[1]==["jump",1]).size()!=1 or deck.production_total()!=2:return false
 u[34].district.left=120
 u[18]=[]
 deck.update_data()
 if deck.production_total()!=1:return false
 u[34].district={"kind":"","left":0,"total":0}
 deck.update_data()
 deck.buttons.clear()
 deck.overview()
 return deck.production_total()==0 and not deck.buttons.any(func(b):return b[1][0]=="jump") and read_top_count(deck,game,0,false)

func read_top_count(deck,game,total,waiting):
 deck.buttons.clear()
 game.hud.positioned.clear()
 deck.top_strip()
 var button=deck.buttons.filter(func(b):return b[1]==["do","production"])
 if button.size()!=1:return false
 var r=button[0][0]
 return game.hud.positioned.any(func(t):return r.has_point(t[0]) and t[1]==str(total)) and ("waiting" in button[0][2][1])==waiting
