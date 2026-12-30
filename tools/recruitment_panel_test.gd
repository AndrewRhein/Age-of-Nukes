extends SceneTree
const District=preload("res://tools/districts_panel_test.gd")

class Cue:
 func play(_g,_k):pass
class Desk:
 var cue=Cue.new()
class Town extends District.ProjectTown:
 var desk=Desk.new()
 var panel_y=174.
 func send(packet):sent.append(packet)

func site(k,owner=0,build=0,target=0):
 var u=[]
 u.resize(37)
 u[0]=1;u[1]=k;u[2]=owner;u[9]=build;u[17]=["worker"];u[18]=[];u[28]=""
 u[34]={"repeat":{"target":target,"workers":8,"queued":1,"status":"Waiting for resources"}}
 return u

func repeat_buttons(deck,game,u,count=1):
 game.units={1:u}
 game.selected=[1] if count==1 else [1,2]
 deck.unit=u
 deck.group=[u] if count==1 else [u,u]
 deck.producers=[u] if not u[9] and u[2]==0 else []
 deck.buttons.clear();deck.shortcuts.clear()
 deck.actions()
 return deck.buttons.filter(func(b):return b[1][0]=="do" and b[1][1]=="repeatWorkers")

func click(deck,b,shift=false):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift
 deck.press(e)

func _init():
 var game=Town.new()
 game.ensure_leader_catalog()
 game.size=Vector2(1024,600)
 var deck=preload("res://command.gd").new(game)
 deck.top=426
 game.session.erase("civicReview")
 if repeat_buttons(deck,game,site("hq",0,0,25)):printerr("Retired repeat automation exposed");quit(20);return
 deck.activate("repeatWorkers",false)
 if game.sent:printerr("Retired repeat order emitted");quit(21);return
 game.session.civicReview=true
 for k in ["hq","townCenter"]:
  var u=site(k)
  var controls=repeat_buttons(deck,game,u)
  if controls.size()!=1:printerr("Missing repeat control "+k);quit(1);return
  var b=controls[0]
  if b[0].end.y>game.size.y:printerr("Repeat control outside narrow command grid");quit(2);return
  if deck.shortcuts.values().has("repeatWorkers"):printerr("Auto purchase unexpectedly has hotkey");quit(3);return
  click(deck,b)
  if game.sent.back().data!= {"kind":"up","what":"repeatWorkers","ids":[1],"x":0,"y":0,"target":10,"queue":false,"attack":false}:printerr("Exact normal click packet");quit(4);return
  for i in 4:
   u[34].repeat.target=[10,25,50,100][i]
   b=repeat_buttons(deck,game,u)[0]
   click(deck,b)
   if game.sent.back().data.target!=[25,50,100,0][i]:printerr("Target cycle");quit(5);return
  u[34].repeat.target=50
  b=repeat_buttons(deck,game,u)[0]
  click(deck,b,true)
  if game.sent.back().data.target!=0:printerr("Shift-click did not stop");quit(6);return
  game.hud.texts.clear()
  deck.tooltip(b[2])
  if not game.hud.texts.any(func(t):return "8 workers + 1 queued" in t and "Waiting for resources" in t):printerr("Target/stock status not visible");quit(7);return
  if not game.hud.texts.any(func(t):return "Shift-click off" in t and "Paid" in t):printerr("Policy cost/off guidance missing");quit(8);return
 if repeat_buttons(deck,game,site("hq",1)) or repeat_buttons(deck,game,site("townCenter",0,20)) or repeat_buttons(deck,game,site("hq"),2):
  printerr("Control exposed for enemy, unfinished facility or group");quit(9);return
 game.watch.enabled=true
 if repeat_buttons(deck,game,site("hq")):printerr("Spectator can enable recruitment");quit(10);return
 game.watch.enabled=false
 var u=site("hq",0,0,25)
 u[18]=[["worker",30,1]]
 u[19]=[]
 repeat_buttons(deck,game,u)
 deck.buttons.clear()
 deck.queue_panel(u,20,100,480)
 if not deck.buttons.any(func(b):return b[1][0]=="cancel" and "turn repeat off" in b[2][2]):printerr("Cancellation warning not visible");quit(11);return
 print("Pass: repeat worker controls, exact commands, target status, cancel/off guidance, ownership and narrow panel")
 quit()
