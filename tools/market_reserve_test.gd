extends SceneTree
const Deck=preload("res://command.gd")
class Ink:
 func draw_rect(_r,_c,_fill=true,_width=-1.):pass
 func draw_line(_a,_b,_c,_width=-1.):pass
 func draw_texture_rect_region(_texture,_r,_src,_color=Color.WHITE):pass
 func draw_string(_font,_at,_text,_align,_width,_size,_color):pass
 func draw_multiline_string(_font,_at,_text,_align,_width,_size,_lines,_color):pass
class Art:
 var textures={}
class Watch:
 var enabled=false
 func on():return enabled
class Cue:
 func play(_g,_sound):pass
class Desk:
 var cue=Cue.new()
class Game:
 var hud=Ink.new()
 var vis=Art.new()
 var watch=Watch.new()
 var desk=Desk.new()
 var db={"types":{}}
 var state={"market":{"lot":100,"buy":[100,200,300,400],"sell":[90,180,270,360],"trend":[100,101,102,103],"reserve":[500,0,2000,0]}}
 var mouse=Vector2(-1,-1)
 var sent=[]
 var units={}
 var selected=[25] # The native panel fixture inspects this live own Market.
 func own(u):return u[2]==0
 func send(packet):sent.append(packet)
func _init():
 var g=Game.new()
 var deck=Deck.new(g)
 var u=[]
 u.resize(37);u[0]=25;u[1]="market";u[2]=0;u[7]=200;u[9]=0;u[18]=[]
 g.units[25]=u
 deck.market_panel(u,0,0,350)
 if deck.buttons.size()!=4:printerr("Missing four reserve buttons");quit(1);return
 var event=InputEventMouseButton.new()
 event.button_index=MOUSE_BUTTON_LEFT;event.position=deck.buttons[2][0].get_center()
 deck.press(event)
 if g.sent.size()!=1 or g.sent[0].data.what!="reserve2" or g.sent[0].data.ids!=[25]:printerr("Reserve click failed");quit(2);return
 deck.buttons.clear();u[2]=1
 deck.market_panel(u,0,0,350)
 if deck.buttons:printerr("Rival reserve controls exposed");quit(3);return
 u[2]=0;g.watch.enabled=true
 deck.market_panel(u,0,0,350)
 if deck.buttons:printerr("Spectator reserve controls exposed");quit(4);return
 print("Pass: market reserve controls, exact command, rival and spectator privacy")
 quit()
