extends SceneTree
const Reserve=preload("res://tools/market_reserve_test.gd")
const Deck=preload("res://command.gd")

class Ink extends Reserve.Ink:
 var labels=[]
 var clipped=[]
 func draw_string(font,at,text,_align,width,fs,_color):
  labels.append([str(text),at,fs,width])
  if width>0 and font.get_string_size(str(text),HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>width+.1:clipped.append(text)
 func draw_multiline_string(_font,at,text,_align,width,fs,_lines,_color):
  labels.append([str(text),at,fs,width])

class Game extends Reserve.Game:
 var size=Vector2(1024,600)
 var panel_y=170.
 var session={"seat":0,"players":[]}
 func _init():
  hud=Ink.new()
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  for i in 12:session.players.append({"name":"Seat %d"%i,"civ":i%4})
  state.market.restock=[0,1000,0,5000]
  state.market.cashFloor=1000
  state.market.reserve=[500,0,2000,0]
  state.stock=[600,400,2000,3000,1100]
  state.dead=false
  state.win=-1

var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)

func click(deck,button):
 var event=InputEventMouseButton.new()
 event.pressed=true;event.button_index=MOUSE_BUTTON_LEFT
 event.position=button[0].get_center()
 deck.press(event)

func has_text(g,s):return g.hud.labels.any(func(row):return row[0]==s)
func draw_market(deck,g,u):
 deck.buttons.clear()
 g.hud.labels.clear()
 g.hud.clipped.clear()
 deck.layout()
 deck.single(u) # Real compact branch, not an artificially wide panel.
 return deck.buttons.filter(func(b):return b[1][0] in ["reserve","restock","marketFloor"])

func _init():run.call_deferred()
func run():
 var g=Game.new()
 var deck=Deck.new(g)
 var u=[]
 u.resize(37);u[0]=25;u[1]="market";u[2]=0;u[7]=4900;u[8]=5500;u[9]=0;u[18]=[]
 g.units[25]=u
 var buttons=draw_market(deck,g,u)
 check(buttons.size()==9,"Expected eight policy buttons and separate Money floor")
 if buttons.size()!=9:quit(1);return
 check(has_text(g,"Auto sell") and has_text(g,"Auto buy") and has_text(g,"Keep 1000 Money"),"Policy labels or floor missing")
 check(has_text(g,"Food") and has_text(g,"Timber") and has_text(g,"Steel") and has_text(g,"Oil"),"Market labels clipped or missing")
 check(has_text(g,"500") and has_text(g,"1000") and has_text(g,"2000") and has_text(g,"5000"),"Stock target labels not displayed")
 check(g.hud.clipped.is_empty(),"Actual font bounds clipped in compact panel")
 var panel=Rect2(deck.x0,deck.top,deck.x1-deck.x0,g.panel_y)
 for i in buttons.size():
  check(panel.encloses(buttons[i][0]),"Policy control outside compact panel: "+str(buttons[i][1]))
  for j in range(i+1,buttons.size()):
   check(not buttons[i][0].intersects(buttons[j][0]),"Overlapping policy buttons")
 var sell=buttons.filter(func(b):return b[1]==["reserve",25,2])[0]
 var buy=buttons.filter(func(b):return b[1]==["restock",25,1])[0]
 var floor=buttons.filter(func(b):return b[1]==["marketFloor",25])[0]
 check("Money floor" in buy[2][1],"Buy tooltip omits insufficient cash status")
 check("Replaces auto sell" in buy[2][2] and "Replaces auto buy" in sell[2][2],"Mutually exclusive policy explanation missing")
 check("Manual trades" in floor[2][2],"Cash-floor scope missing")
 click(deck,sell);click(deck,buy);click(deck,floor)
 check(g.sent.map(func(p):return p.data.what)==["reserve2","restock1","marketFloor"],"Incorrect policy click commands")
 check(g.sent.all(func(p):return p.data.ids==[25] and p.data.kind=="up" and not p.data.queue),"Policy order targets wrong market or batch")
 # A stale click after a seat changes or a match finishes cannot send.
 u[2]=1;click(deck,buy);u[2]=0
 u[9]=1;click(deck,buy);u[9]=0
 u[7]=0;click(deck,buy);u[7]=4900
 g.watch.enabled=true;click(deck,buy);g.watch.enabled=false
 g.state.dead=true;click(deck,buy);g.state.dead=false
 g.state.win=0;click(deck,buy);g.state.win=-1
 g.units.erase(25);click(deck,buy);g.units[25]=u
 check(g.sent.size()==3,"Stale/rival/spectator/defeated/unfinished/dead control sent an order")
 g.state.market.cashFloor=0;g.state.stock[4]=5000;g.state.stock[1]=1000
 buttons=draw_market(deck,g,u)
 check(has_text(g,"Keep 0 Money"),"Zero cash floor invisible")
 buy=buttons.filter(func(b):return b[1]==["restock",25,1])[0]
 check("Target met" in buy[2][1],"Met-target status missing")
 g.state.god=true
 buttons=draw_market(deck,g,u)
 buy=buttons.filter(func(b):return b[1]==["restock",25,1])[0]
 check("Paused" in buy[2][1],"God-mode pause status missing")
 # Verify all expanded maximum labels and real font bounds in compact HUD.
 g.state.god=false
 g.state.market.cashFloor=20000
 g.state.market.restock=[0,15000,0,20000]
 g.state.market.reserve=[10000,0,20000,0]
 buttons=draw_market(deck,g,u)
 check(has_text(g,"10000") and has_text(g,"15000") and has_text(g,"20000") and has_text(g,"Keep 20000 Money"),"Expanded policy settings not displayed")
 check(g.hud.clipped.is_empty(),"Expanded policy labels clipped in compact panel")
 check(buttons.size()==9,"Expanded policy settings changed button layout")
 # Price-only view never displays private controls, even if a stale
 # snapshot retains the policies from the previous seat.
 deck.buttons.clear();u[2]=1
 deck.market_panel(u,317,430,350)
 check(deck.buttons.is_empty(),"Rival controls exposed")
 deck.buttons.clear();u[2]=0;g.watch.enabled=true
 deck.market_panel(u,317,430,350)
 check(deck.buttons.is_empty(),"Spectator controls exposed")
 g.watch.enabled=false
 # Legacy snapshot remains compatible with the original 4 sell controls.
 g.state.market.erase("restock");g.state.market.erase("cashFloor");deck.buttons.clear()
 deck.market_panel(u,317,430,350)
 check(deck.buttons.size()==4 and deck.buttons.all(func(b):return b[1][0]=="reserve"),"Older market packet incompatible")
 if not failures:print("Pass: 1024x600 twelve-seat compact market card, real fonts and nine controls, exact buy/sell/floor orders, status hints, stale and private scope, old reserve layout")
 quit(int(failures>0))
