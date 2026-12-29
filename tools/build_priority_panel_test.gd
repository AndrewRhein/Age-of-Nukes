extends SceneTree
const Recruitment=preload("res://tools/recruitment_panel_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Deck=preload("res://command.gd")

class Ink extends Civic.Ink:
 var clipped=[]
 func draw_string(font,pt,text,align,width,fs,_color):
  texts.append(text)
  if width>0 and font.get_string_size(str(text),align,-1,fs).x>width+.1:clipped.append([text,width,pt])

class Game extends Recruitment.Town:
 func _init():
  hud=Ink.new()
  size=Vector2(1024,600)
  session.seat=0
  session.players=[]
  for i in 12:session.players.append({"name":"Seat %d"%i,"civ":i%4})
  state.dead=false
  state.win=-1
  for key in ["planes","town"]:vis.textures[key]=vis.textures.shared

var failures=0
func check(ok,message):
 if not ok:failures+=1;printerr(message)

func site(k="home",seat=0,left=120,priority=false):
 var u=[]
 u.resize(38)
 u[0]=1;u[1]=k;u[2]=seat;u[7]=200;u[8]=1950;u[9]=left;u[17]=[];u[18]=[];u[28]="";u[37]=priority
 return u

func draw_buttons(deck,game,u,count=1):
 game.units={1:u};game.selected=[1] if count==1 else [1,2]
 deck.unit=u;deck.group=[u] if count==1 else [u,u]
 deck.producers=[];deck.buttons.clear();deck.shortcuts.clear()
 game.hud.texts.clear();game.hud.clipped.clear()
 deck.actions()
 return deck.buttons.filter(func(b):return b[1]==["do","buildPriority"])

func click(deck,button):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=button[0].get_center()
 deck.press(e)

func _init():run.call_deferred()
func run():
 var game=Game.new()
 game.ensure_leader_catalog()
 var deck=Deck.new(game)
 deck.top=426
 var u=site()
 var buttons=draw_buttons(deck,game,u)
 check(buttons.size()==1,"Missing priority control")
 if buttons.size()!=1:quit(1);return
 var button=buttons[0]
 check(Rect2(0,426,290,174).encloses(button[0]),"Button outside command pane")
 check(button[2][1]=="" and button[2][2]=="" and not deck.shortcuts.values().has("buildPriority"),"Priority control unexpectedly has key")
 check(game.hud.texts.any(func(s):return s.begins_with("Priority: Off") and "% built" in s),"Explicit Off and progress missing")
 check(game.hud.texts.has("PRIO OFF"),"Off badge missing")
 check(game.hud.clipped.is_empty(),"Off label clipped: "+str(game.hud.clipped))
 click(deck,button)
 check(game.sent.size()==1 and game.sent[0].data=={"kind":"up","what":"buildPriority","ids":[1],"x":0,"y":0,"target":1,"queue":false,"attack":false},"Incorrect enable packet")
 u[37]=true
 button=draw_buttons(deck,game,u)[0]
 check(game.hud.texts.any(func(s):return s.begins_with("Priority: On")) and game.hud.texts.has("PRIO ON"),"On state missing")
 check(game.hud.clipped.is_empty(),"On label clipped: "+str(game.hud.clipped))
 game.hud.texts.clear()
 deck.tooltip(button[2])
 check(game.hud.texts.has("Construction priority") and game.hud.texts.any(func(s):return "Queues and harvesting come first" in s),"Tooltip lacks worker authorization constraint")
 click(deck,button)
 check(game.sent.size()==2 and game.sent.back().data.target==0,"Incorrect disable packet")
 # Selection can change between the painted HUD frame and a click.
 game.selected=[2]
 game.units[2]=site("home");game.units[2][0]=2
 click(deck,button);check(game.sent.size()==2,"Changed selection accepted stale click")
 game.selected=[1]
 # A stale button cannot act on a removed, complete, foreign or defeated site.
 game.units={}
 click(deck,button);check(game.sent.size()==2,"Removed site accepted stale click")
 game.units={1:site("home",0,0)}
 click(deck,button);check(game.sent.size()==2,"Completed site accepted stale click")
 game.units={1:site("home",1)}
 click(deck,button);check(game.sent.size()==2,"Foreign site accepted stale click")
 check(draw_buttons(deck,game,site("home",1)).is_empty(),"Enemy controls visible")
 check(draw_buttons(deck,game,site("home",0,0)).is_empty(),"Completed controls visible")
 check(draw_buttons(deck,game,u,2).is_empty(),"Group controls visible")
 var old=site();old.resize(37)
 check(draw_buttons(deck,game,old).is_empty(),"Legacy row fabricated control")
 game.watch.enabled=true
 check(draw_buttons(deck,game,u).is_empty(),"Spectator controls visible")
 game.watch.enabled=false
 game.state.dead=true
 check(draw_buttons(deck,game,u).is_empty(),"Defeated controls visible")
 game.state.dead=false;game.state.win=0
 check(draw_buttons(deck,game,u).is_empty(),"Finished controls visible")
 game.state.win=-1
 if not failures:print("Pass: 1024x600 twelve-seat civilian priority, real font fit, progress and On/Off state, exact click packets, no hotkey or stale/foreign/spectator/dead controls")
 quit(int(failures>0))
