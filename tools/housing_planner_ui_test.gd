extends SceneTree
const Deck=preload("res://command.gd")
class Art:
 var textures={}
 var mapn=208
 var objs={}
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
class DrawDeck extends "res://command.gd":
 var measured=[]
 func _init(game):super(game)
 func icon(_k,_r,_civ=-1,_dim=false):pass
 func cost_row(_k,_x,_y,_col):pass
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  if str(s).begins_with("Ctrl-drag:") or str(s).begins_with("Shift: queue"):
   var actual=font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x
   measured.append([s,x,y,w,actual,font.get_ascent(fs),font.get_descent(fs)])
  super(s,x,y,fs,c,w,font,align)
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func click(g,pt,pressed,ctrl=false,shift=false,button=MOUSE_BUTTON_LEFT):
 var e=InputEventMouseButton.new()
 e.position=g.screen(pt);e.pressed=pressed;e.button_index=button;e.ctrl_pressed=ctrl;e.shift_pressed=shift
 g._unhandled_input(e)
func key(g,k,ctrl=false):
 var e=InputEventKey.new();e.keycode=k;e.pressed=true;e.ctrl_pressed=ctrl
 g._unhandled_input(e)
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.zoom=.6;g.focus=Vector2(97,97);g.sound=false;g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"housingPlanner":true,"watch":false,"seat":0,"online":false,"players":[{"civ":0,"name":"Planner"},{"civ":1,"name":"Rival"}]}
 g.state={"dead":false,"win":-1,"tick":10,"stock":[1000,1000,1000,0,0],"finances":{"gain":{}},"pause":true}
 g.units={1:[1,"worker",0,90,90,0,0,100,100,0,0,0,false,false,0,"idle",0,[],[]]}
 g.selected=[1]
 g.deck=DrawDeck.new(g);g.deck.layout()
 return g
func run():
 var g=make_game()
 var start=Vector2(92,92);var end=Vector2(101,101)
 for k in ["home","flats"]:
  g.set_place(k);g.sent.clear();g.last_build=[]
  var pitch=int(g.db.types[k].size)+1
  var finish=start+Vector2.ONE*pitch
  click(g,start,true,true)
  check(g.sent.is_empty() and g.pipe_start==1+92+208*92,"Ctrl press purchased site or lost anchor")
  var lots=g.housing_centers(finish)
  check(lots.size()==4 and lots[0]==start and lots[3]==finish,"Grid spacing incorrect")
  g.preview_site(finish)
  var preview=g.sent.back()
  check(preview.op=="check" and preview.start==g.pipe_start,"Preview anchor missing")
  g.receive({"check":k,"request":preview.request,"start":0,"x":finish.x,"y":finish.y,"valid":true})
  check(g.check.is_empty() and not g.preview_pending and g.checked_tick<0,"Stale geometry did not consume and clear its one outstanding request")
  # The bridge has exactly one reply per serial. A second reply with the
  # consumed serial must remain obsolete, even with the correct geometry.
  var quote_cost=g.deck.prices(g.db.types[k]).map(func(v):return int(v)*lots.size())
  var spots=lots.map(func(pt):return {"x":pt.x,"y":pt.y,"valid":true})
  var duplicate={"check":k,"request":preview.request,"start":g.pipe_start,"x":finish.x,"y":finish.y,"valid":true,"reason":"","spots":spots,"count":lots.size(),"cost":quote_cost,"uncertain":true}
  g.receive(duplicate)
  check(g.check.is_empty() and not g.preview_pending,"Consumed serial accepted a duplicate quote")
  g.preview_site(finish)
  var fresh=g.sent.back()
  check(fresh.op=="check" and fresh.request!=preview.request and int(g.preview_pending)==int(fresh.request) and fresh.start==preview.start,"Fresh housing preview did not issue a new outstanding serial")
  g.receive(duplicate)
  check(g.check.is_empty() and int(g.preview_pending)==int(fresh.request),"Late duplicate replaced the new outstanding quote")
  var quote=duplicate.duplicate(true)
  quote.request=fresh.request
  g.receive(quote)
  var quoted=not g.check.is_empty() and g.check.get("request",0)==fresh.request and not g.preview_pending and g.check.get("valid",false) and g.check.get("spots",[]).size()==4 and g.check.get("cost",[]).size()>1 and g.check.get("cost",[])==quote_cost
  check(quoted,"Fresh housing quote or actual nonempty cost missing")
  check(quoted and g.housing_caption(g.check).begins_with("Fog estimate · 4 sites"),"Fog quote not visible")
  click(g,finish,false,false,true)
  var cmd=g.sent.back().data
  check(cmd.kind=="buildPlot" and cmd.what==k and cmd.target==fresh.start and cmd.queue and cmd.x==roundi(finish.x*100),"Release failed to issue queued housing block after Ctrl released")
  check(g.pipe_start==0 and g.place==k,"Shift repeat did not preserve placement")
  g.last_build=[];g.sent.clear()
  click(g,start,true,false,false)
  check(g.sent.size()==1 and g.sent[0].data.kind=="build" and not g.sent[0].data.queue,"Ordinary click changed")
  click(g,start,false)
  check(g.sent.size()==1 and g.place=="","Ordinary release duplicated charge")
 # Narrow real CanvasItem blueprint draws and actual glyph measurements.
 g.set_place("home")
 g.hud.draw.connect(func():g.deck.layout();g.deck.blueprint())
 g.hud.queue_redraw();await process_frame;await process_frame
 check(g.deck.measured.size()>=2,"Actual blueprint hint was not drawn")
 for line in g.deck.measured:
  check(line[4]<=line[3] and line[2]+line[6]<g.size.y,"Housing help clipped at 1024x600: "+str(line))
 g.hud.draw.disconnect(g.hud.draw.get_connections().back().callable)
 # Oversized drags never send a command; cancellation and manual opening
 # discard the gesture instead of allowing a release through the modal.
 g.sent.clear();g.focus=Vector2(92,92);g.zoom=.25;g.set_place("home")
 click(g,start,true,true);check(g.housing_centers(Vector2(125,125)).is_empty(),"Overflow generated excess ghosts")
 click(g,Vector2(125,125),false);check(g.sent.is_empty(),"Overflow purchased a partial block")
 for cancel in ["right","escape","help","chat"]:
  g.set_place("home");g.sent.clear();click(g,start,true,true)
  match cancel:
   "right":click(g,start,true,false,false,MOUSE_BUTTON_RIGHT)
   "escape":key(g,KEY_ESCAPE)
   "help":key(g,KEY_F1)
   "chat":key(g,KEY_ENTER)
  click(g,start,false)
  check(g.sent.is_empty() and g.pipe_start==0,"Canceled gesture sent order: "+cancel)
  if g.desk.page=="help":key(g,KEY_F1)
  if g.chatting:g.close_chat()
 # Mode/capability gate: online and unsupported old local sessions preserve
 # original Ctrl click, all other building kinds remain single/line orders.
 for online in [true,false]:
  g.session.online=online;g.session.housingPlanner=online;g.set_place("home");g.sent.clear();g.last_build=[]
  click(g,start,true,true);check(g.sent.size()==1 and g.sent[0].data.kind=="build","Unsupported mode changed Ctrl-click")
  click(g,start,false)
 g.session.online=false;g.session.housingPlanner=true
 g.set_place("farm");g.sent.clear();click(g,start,true,true);check(g.sent.size()==1 and g.sent[0].data.kind=="build","Nonhousing building changed")
 g.session.watch=true;g.set_place("home");check(g.place=="" and not g.housing_planner("home"),"Watcher can build")
 g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: real narrow blueprint hints, Ctrl-drag geometry, preview and release, ordinary clicks/Shift, modal cancellation, overflow, online/Watch gates");quit()
func _init():run.call_deferred()
