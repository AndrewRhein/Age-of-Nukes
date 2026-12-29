extends SceneTree

const CivicPanel=preload("res://tools/initiatives_panel_test.gd")
func site(owner=0,build=0,kind="",left=0):
 var u=[]
 u.resize(37)
 u[0]=1;u[1]="townCenter";u[2]=owner;u[9]=build;u[17]=["worker","dog"];u[18]=[];u[28]=""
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
 print("Pass: site choices, installation, affordability, cancellation, permanent state and ownership in actual command panel")
 quit()
