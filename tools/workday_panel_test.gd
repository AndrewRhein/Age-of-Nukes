extends SceneTree
const CivicPanel=preload("res://tools/initiatives_panel_test.gd")
const Deck=preload("res://command.gd")

class Ink extends CivicPanel.Ink:
 var clipped=[]
 func draw_string(font,pt,text,align,width,fs,_color):
  texts.append(text)
  if width>0 and font.get_string_size(str(text),align,-1,fs).x>width+.1:clipped.append([text,width,pt])

class Game extends CivicPanel.Town:
 func _init():
  hud=Ink.new()
  for key in ["planes","town"]:vis.textures[key]=vis.textures.shared
  size=Vector2(1024,600)
  session.seat=0
  session.players=[]
  for i in 12:session.players.append({"name":"Seat %d"%i,"civ":i%4})
  state.dead=false
  state.win=-1
  state.hero={"status":"field","focus":1,"hp":300,"max":350,"cd":117,
   "leadership":{"level":1,"xp":0.,"from":0,"next":75,"rate":.5,"stewardship":0,"radius":7,"maxWorkers":6,"active":true},
   "workday":{"remaining":0,"cooldown":0,"active":false,"blocked":"Leadership level 2 required."}}

var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)

func actor(seat=0):
 var u=[]
 u.resize(37)
 u[0]=1;u[1]="president";u[2]=seat;u[7]=300;u[9]=0;u[17]=[];u[18]=[];u[23]=117;u[28]=""
 return u

func draw_buttons(deck,game,u,count=1):
 game.units={1:u};game.selected=[1] if count==1 else [1,2]
 deck.unit=u;deck.group=[u] if count==1 else [u,u]
 deck.producers=[];deck.buttons.clear();deck.shortcuts.clear()
 game.hud.texts.clear();game.hud.clipped.clear()
 deck.actions()
 return deck.buttons.filter(func(b):return b[1]==["do","communityWorkday"])

func click(deck,button):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=button[0].get_center()
 deck.press(e)

func _init():run.call_deferred()
func run():
 var game=Game.new()
 game.ensure_leader_catalog()
 var deck=Deck.new(game)
 deck.top=430
 var u=actor()
 var buttons=draw_buttons(deck,game,u)
 check(buttons.size()==1,"Locked ability must be discoverable.")
 if buttons.size()!=1:quit(1);return
 var button=buttons[0]
 check(button[2][1]=="Leadership level 2 required.","Rank requirement missing")
 check(button[2][2]=="" and deck.shortcuts.get("Q")=="airstrike" and deck.shortcuts.get("W")=="stop" and deck.shortcuts.get("E")=="vision","Existing keyboard shortcuts changed")
 check(Rect2(0,430,290,170).encloses(button[0]),"Button outside 1024x600 command pane")
 check(game.hud.texts.has("Leadership level 2 required."),"Visible locked state missing")
 var attacks=deck.buttons.filter(func(b):return b[1]==["do","attack"])
 check(attacks.size()==1 and deck.shortcuts.get("X")=="attack","Own hero lacks ordinary Attack-move button/hotkey")
 if attacks:
  click(deck,attacks[0]);check(game.attack and game.sent.is_empty(),"Attack button did not enter ordinary field intent")
  game.attack=false
 click(deck,button)
 check(game.sent.is_empty() and deck.local_notice=="Leadership level 2 required.","Locked click sent an order")
 game.state.hero.leadership.level=2
 var day=game.state.hero.workday
 day.blocked=""
 buttons=draw_buttons(deck,game,u)
 check(game.hud.texts.has("Ready • +50% labor for 20s"),"Ready state missing")
 check(game.hud.clipped.is_empty(),"Ready view clips a label")
 game.hud.texts.clear();deck.tooltip(buttons[0][2])
 check(game.hud.texts.has("Community Workday") and game.hud.texts.any(func(s):return "150s cooldown" in s),"Duration/cooldown tooltip missing")
 click(deck,buttons[0]);check(game.sent==[["up","communityWorkday"]],"Valid click did not send exactly one ability order")
 day.remaining=127;day.cooldown=1427;day.active=true;day.blocked="Community Workday is already underway."
 buttons=draw_buttons(deck,game,u)
 check(game.hud.texts.has("Active • 13s left"),"Active countdown missing")
 click(deck,buttons[0]);check(game.sent.size()==1,"Active ability could be stacked")
 day.active=false
 draw_buttons(deck,game,u)
 check(game.hud.texts.has("Paused • 13s left"),"Paused countdown missing")
 day.remaining=0;day.cooldown=640;day.blocked="Ready in 64 seconds."
 buttons=draw_buttons(deck,game,u)
 check(game.hud.texts.has("Recharging • 64s left"),"Cooldown countdown missing")
 click(deck,buttons[0]);check(game.sent.size()==1,"Cooldown click sent an order")
 day.cooldown=0;day.blocked="Stop and stay safe for five seconds."
 buttons=draw_buttons(deck,game,u)
 check(game.hud.texts.has("Stop and stay safe for five seconds."),"Rest requirement missing")
 check(game.hud.clipped.is_empty(),"Rest reason exceeds available width")
 click(deck,buttons[0]);check(game.sent.size()==1,"Rest restriction not enforced")
 check(draw_buttons(deck,game,actor(1)).is_empty(),"Enemy hero has private power")
 check(draw_buttons(deck,game,u,2).is_empty(),"Mixed selection has private power")
 game.state.hero.focus=44
 check(draw_buttons(deck,game,u).is_empty(),"Stale hero locator exposed power")
 game.state.hero.focus=1;game.state.hero.status="aboard"
 check(draw_buttons(deck,game,u).is_empty(),"Aboard hero has field power")
 game.state.hero.status="field";game.watch.enabled=true
 check(draw_buttons(deck,game,u).is_empty(),"Spectator has private power")
 game.watch.enabled=false;game.state.dead=true
 check(draw_buttons(deck,game,u).is_empty(),"Defeated player has power")
 game.state.dead=false;game.state.win=0
 check(draw_buttons(deck,game,u).is_empty(),"Finished match exposes power")
 game.state.win=-1;game.state.hero.erase("workday")
 check(draw_buttons(deck,game,u).is_empty(),"Old snapshot fabricated a power")
 if not failures:print("Pass: 1024x600 twelve-seat hero button, real font bounds, preserved keys, locked/ready/active/paused/recharge status, authorized click and spectator/ownership/stale isolation")
 quit(int(failures>0))
