extends SceneTree
const Needs=preload("res://economy_needs.gd")
const Board=preload("res://worker_board.gd")
const Deck=preload("res://command.gd")
class Game extends "res://main.gd":
 var writes=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data)
 func refresh():pass
 func move_camera():pass
class Ink:
 var labels=[]
 var clipped=[]
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_line(_a,_b,_c,_w=1.):pass
 func draw_texture_rect(_texture,_r,_tile=false,_color=Color.WHITE):pass
 func draw_texture_rect_region(_texture,_r,_src,_color=Color.WHITE):pass
 func draw_string(font,pt,value,align,width,fs,_c):
  labels.append(str(value))
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width+.1:clipped.append([value,width,pt])
 func draw_multiline_string(_font,_pt,value,_align,_width,_fs,_lines,_c):labels.append(str(value))
 func queue_redraw():pass
class Art:
 var textures={}
 var mapn=208
 var base_palette=[]
 func _init():
  var image=Image.create_empty(256,256,false,Image.FORMAT_RGBA8)
  var texture=ImageTexture.create_from_image(image)
  textures={"icons":texture,"flags":texture,"shared":texture}
  for _i in 12:base_palette.append(Color.WHITE)
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func tap(g,action):
 g.desk.draw()
 for r in g.desk.regions:
  if r[1]==action:
   var e=InputEventMouseButton.new()
   e.position=r[0].get_center();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
   g._unhandled_input(e)
   return true
 return false
func keys(g,k):
 var e=InputEventKey.new()
 e.keycode=k;e.pressed=true
 g._unhandled_input(e)
func fit(g):
 g.hud.labels.clear();g.hud.clipped.clear();g.desk.draw()
 check(g.hud.clipped.is_empty(),"clipped dashboard labels: "+str(g.hud.clipped))
 for r in g.desk.regions:check(Rect2(Vector2.ZERO,g.size).encloses(r[0]),"button outside viewport")
func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_FIELD_SUPPLY_FIXTURE")
 var evidence=JSON.parse_string(FileAccess.get_file_as_string(path if path else "res://field-wait-status.json"))
 check(evidence is Dictionary,"actual field fixture evidence missing")
 if not evidence is Dictionary:quit(1);return
 var farmer=evidence.farmer
 check(farmer[15]=="blocked" and farmer[31]=="Waiting for field supplies","actual field row not waiting")
 var g=Game.new()
 g.hud.free();g.hud=Ink.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=evidence.init;g.session.players=evidence.init.players
 g.state=evidence.packet;g.deck=Deck.new(g)
 g.units={int(farmer[0]):farmer,int(evidence.rival[0]):evidence.rival}
 var id=int(farmer[0])
 var route=evidence.route
 check(route is Array and route[15]=="blocked" and route[31]=="Route blocked" and int(route[2])==0,"actual independent disconnected route row missing")
 var other=farmer.duplicate(true);other[0]=id+100001;other[2]=1
 var exhausted=farmer.duplicate(true);exhausted[0]=id+100002;exhausted[7]=0
 var repeat=farmer.duplicate(true);repeat[0]=id+100003;repeat[1]="hq";repeat[9]=0;repeat[18]=[];repeat[34]={"repeat":{"status":"Waiting for resources","target":10,"workers":4,"queued":0}}
 for o in [route,other,exhausted,repeat]:g.units[int(o[0])]=o
 var board=Board.collect(g.units,0);var needs=Needs.collect(g.units,0)
 check(Board.category(farmer)==Board.FIELD_SUPPLIES and board[Board.FIELD_SUPPLIES].size()==1 and board[6].size()==1 and board[Board.ALL].size()==2,"exclusive field wait / real route categories")
 check(needs.blocked==1 and needs.field_supplies==1 and needs.supplies==1,"separate field/route/recruitment needs "+str(needs))
 check(Needs.collect(g.units,1).field_supplies==1 and Needs.collect(g.units,1).blocked==0,"private seat boundary")
 g.session["civicReview"]=true
 var original_stock=g.state.stock.duplicate()
 g.state["researchPrices"]={"worker":[9999]}
 g.state.tick=100;g.desk.refresh_needs()
 check(g.desk.needs.current.field_supplies==1 and g.desk.needs.current.supplies==1,"field wait not derived from worker quote")
 g.state.tick=112;g.desk.refresh_needs()
 check(g.desk.needs.first_seen.has("field_supplies") and g.desk.needs_badge()>=2,"field and route settled independently")
 for sz in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  g.size=sz
  g.desk.page="workers";fit(g)
  check(g.hud.labels.any(func(x):return x=="Field supplies wait") and g.hud.labels.any(func(x):return "7  Blocked route" in x),"distinct click-only field group and original route hotkey")
  g.desk.page="needs";fit(g)
  check(g.hud.labels.any(func(x):return "1 farmer waiting for field supplies" in x) and g.hud.labels.any(func(x):return "1 worker needs a route" in x),"separate native warning labels")
  check(g.hud.labels.any(func(x):return "Repeat worker supplies" in x),"repeat worker supplies row lost")
 g.size=Vector2(1024,600);g.desk.page="workers"
 check(tap(g,["worker_select",Board.FIELD_SUPPLIES]) and g.selected==[id],"field group click did not select true own farmer")
 g.desk.page="workers";keys(g,KEY_7)
 check(g.selected==[int(route[0])],"original key7 route selection changed")
 g.desk.page="needs";g.desk.refresh_needs()
 check(tap(g,["need","field_supplies"]) and g.selected==[id],"actual Needs locator not selecting farmer")
 g.desk.page="needs";g.desk.refresh_needs();g.desk.draw()
 var stale=Vector2.ZERO
 for r in g.desk.regions:
  if r[1]==["need","field_supplies"]:stale=r[0].get_center()
 check(stale!=Vector2.ZERO,"field locator region missing")
 var after=evidence.afterStop
 check(after[0]==id and after[15]=="idle" and after[31]=="","actual Stop row missing")
 g.units[id]=after
 var click=InputEventMouseButton.new();click.position=stale;click.button_index=MOUSE_BUTTON_LEFT;click.pressed=true
 g._unhandled_input(click)
 check(g.desk.page=="needs" and g.desk.needs.current.field_supplies==0 and g.selected==[id],"stale field button issued selection after actual Stop")
 check(not g.desk.needs.first_seen.has("field_supplies"),"resolved field wait retained badge")
 g.units[id]=farmer
 g.state.tick=114;g.state["correction"]={};g.desk.refresh_needs()
 check(g.desk.needs_badge()==0,"replay correction retained warning")
 g.state.erase("correction");g.session.seat=1;g.desk.refresh_needs()
 check(g.desk.needs.current.field_supplies==1 and g.desk.needs.current.blocked==0 and g.desk.needs_badge()==0,"new seat carried old warnings")
 g.session.watch=true;g.desk.draw()
 check(g.desk.page=="" and g.desk.needs_badge()==0 and g.desk.regions.is_empty(),"observer saw private field warning")
 g.session.watch=false;g.session.seat=0;g.session.erase("finiteFarmRules")
 g.units[id]=after;g.hud.labels.clear();g.desk.page="workers";g.desk.worker_source=null;g.desk.draw()
 check(not g.hud.labels.any(func(x):return x=="Field supplies wait"),"legacy Workforce added finite row")
 g.hud.labels.clear();g.desk.page="needs";g.desk.refresh_needs();g.desk.draw()
 check(not g.hud.labels.any(func(x):return x=="Field replant supplies"),"legacy Needs added finite row")
 check(g.state.stock==original_stock and g.writes.is_empty(),"read-only dashboard changed stock or issued commands")
 print("Pass: actual field wait distinct from true blocked route and repeat supplies; 1–0 preserved, independent alert and native locator, actual Stop stale guard, own/foreign/dead/Watch/replay, finite-only layout at 3 sizes, no orders")
 g.hud=null
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 quit(1 if failures else 0)
