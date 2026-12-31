extends SceneTree
const Deck=preload("res://command.gd")
const Card=preload("res://command_card.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Keys=preload("res://hotkeys.gd")
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
class MeasureDeck extends "res://command.gd":
 var lines=[]
 var panels=[]
 var icons=[]
 func _init(game):super(game)
 func icon(k,r,civ=-1,dim=false):
  icons.append([k,r,dim])
  super(k,r,civ,dim)
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  lines.append({"text":str(s),"x":x,"y":y,"width":w,"font":font,"size":fs})
  super(s,x,y,fs,c,w,font,align)
 func box(r,c):
  if c==Color("101c1df9"):panels.append(r)
  super(r,c)
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func row(k,id=1,seat=0):
 var u=[];u.resize(38)
 u[0]=id;u[1]=k;u[2]=seat;u[3]=94.;u[4]=100.;u[7]=100;u[8]=100;u[9]=0;u[14]=0;u[15]="idle";u[17]=[];u[18]=[];u[19]=[];u[21]=0;u[23]=0;u[24]=[];u[27]=13;u[28]="defensive";u[29]=0;u[30]=[];u[31]="";u[32]=-1;u[33]=0;u[36]=0;u[37]=false
 return u
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.sound=false;g.vis=Civic.Art.new();g.panel_y=174
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var players=[]
 for i in 12:players.append({"name":"Nation %d"%i,"civ":i%4})
 g.session={"seat":0,"online":false,"watch":false,"civicReview":true,"players":players,"stress":false,"popLimit":500}
 g.state={"win":-1,"dead":false,"tick":20,"stock":[1000,1000,1000,1000,1000],"era":1,"tech":{},"locks":{},"pending":0,"used":8,"cap":30,"gathering":{"load":17.5,"ticks":[480,480,480]},"finances":{"gain":{}}}
 g.key_bindings=Keys.defaults()
 g.deck=MeasureDeck.new(g)
 return g
func select_(g,u):
 g.units={int(u[0]):u}
 g.selected=[int(u[0])]
 g.deck.unit=u;g.deck.group=[u]
 g.deck.producers=[u] if u[17] and g.own(u) and not u[9] else []
func action(g,k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func text_(g):
 return " ".join(g.deck.lines.map(func(r):return r.text))
func draw_(g):
 g.deck.lines.clear();g.deck.panels.clear();g.deck.icons.clear()
 g.hud.queue_redraw()
 await process_frame;await process_frame
func click(g,b,shift=false):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift
 g.deck.press(e)
func tooltip_check(g,k):
 var b=action(g,k)
 check(not b.is_empty(),"Missing action "+k)
 if b.is_empty():return
 g.mouse=b[0].get_center()
 await draw_(g)
 check(not g.deck.panels.is_empty(),"No hover panel drawn "+k)
 if g.deck.panels.is_empty():return
 var panel=g.deck.panels.back()
 check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Tooltip outside viewport for "+k)
 for l in g.deck.lines:
  if l.x<panel.position.x+15. or l.y<panel.position.y or l.y>panel.end.y:continue
  if l.x>panel.end.x:continue
  check(l.width<=0 or l.font.get_string_size(l.text,HORIZONTAL_ALIGNMENT_LEFT,-1,l.size).x<=l.width+.1,"Clipped tooltip text: "+l.text)
func _init():run.call_deferred()
const FINITE_COPY="One farmer per plot. The assigned worker automatically replants at the current Field cost, or waits if you lack supplies."
const LEGACY_COPY="One farmer per plot. Begins farming automatically; no paid replanting."
func hover_case(g,session,worker,actual,expected,label,unavailable=false):
 g.session=session
 for key in ["stock","era","tech","locks","tick","used","cap"]:
  if actual.has(key):g.state[key]=actual[key]
 g.mouse=Vector2(-1,-1);select_(g,worker);g.deck.page=0
 await draw_(g)
 if unavailable:
  check(action(g,"field").is_empty(),"Non-controller unexpectedly has Field action: "+label)
  check(FINITE_COPY not in text_(g) and LEGACY_COPY not in text_(g),"Non-controller sees Field tooltip: "+label)
  check(g.sent.is_empty(),"Non-controller emitted game command")
  print("Actual native ",g.size," ",label,": Field unavailable as expected")
  return
 await tooltip_check(g,"field")
 var shown=text_(g)
 check((FINITE_COPY if expected else LEGACY_COPY) in shown,"Wrong rule-aware field description: "+label+" / "+shown)
 check((LEGACY_COPY if expected else FINITE_COPY) not in shown,"Opposite rule copy visible: "+label)
 var quote=[]
 var prices=g.deck.prices(g.db.types.field)
 for i in prices.size():
  if prices[i]>0:quote.append("%d %s"%[int(prices[i]),g.db.res[i]])
 check(("Cost: "+" · ".join(quote)) in shown and "Base work: " in shown and "Hold Shift to place several" in shown,"Actual quote/work/gesture lost: "+label)
 print("Actual native ",g.size," ",label," field: ",shown)
 check(g.sent.is_empty(),"Hover sent unintended game command")
func run():
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_FINITE_FARM_NATIVE_FIXTURE")))
 if not fixture is Dictionary:
  printerr("Actual bridge fixture missing");quit(1);return
 var g=make_game()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_;g.mouse=Vector2(-1,-1)
  for mode in ["legacy","finite","default"]:
   await hover_case(g,fixture[mode+"Init"],fixture[mode+"Worker"],fixture[mode+"State"],mode!="legacy","real TCP "+mode)
  # A real immutable scenario's server-authoritative init cannot enable the rule.
  await hover_case(g,fixture.scenarioInit,fixture.scenarioWorker,fixture.scenarioState,false,"real TCP legacy scenario")
  # Additional native validation fixtures mutate the proven real report; no
  # invented claim that these malformed reports came from the actual server.
  var base=fixture.finiteInit.duplicate(true)
  for value in [0,2,true,"1",null]:
   var malformed=base.duplicate(true);malformed.finiteFarmRules=value
   await hover_case(g,malformed,fixture.finiteWorker,fixture.finiteState,false,"invalid finite flag "+str(value))
  for patch in [{"init":false},{"watch":true},{"scenarioHash":"old"},{"stress":true},{"front":true},{"conquest":true},{"deathMatch":true},{"seat":1},{"localPlaytestRules":{"version":2,"finiteFarms":true}},{"localPlaytestRules":{"version":1,"finiteFarms":"true"}}]:
   var malformed=base.duplicate(true);malformed.merge(patch,true)
   await hover_case(g,malformed,fixture.finiteWorker,fixture.finiteState,false,"invalid local report "+str(patch),patch.has("watch") or patch.has("seat"))
  var shared=base.duplicate(true);shared.online=true;shared.erase("localPlaytestRules")
  for report in [{"version":1,"mask":1},{"version":2,"mask":7},{"version":3,"mask":55}]:
   shared.sharedRules=report
   await hover_case(g,shared,fixture.finiteWorker,fixture.finiteState,true,"valid shared report fixture "+str(report))
  for report in [{"version":1,"mask":2},{"version":3,"mask":54},{"version":3,"mask":1},{"version":2,"mask":1.5},{"version":4,"mask":1},{"version":1,"mask":"1"}]:
   shared.sharedRules=report
   await hover_case(g,shared,fixture.finiteWorker,fixture.finiteState,false,"invalid/off shared report fixture "+str(report))
  shared.sharedRules={"version":2,"mask":7};shared.watch=true
  await hover_case(g,shared,fixture.finiteWorker,fixture.finiteState,false,"shared watch fixture",true)
 g.queue_free()
 await process_frame
 if failures:quit(1);return
 print("Pass: actual TCP legacy, enabled/default and authored scenario; native field hover at three resolutions, strict local/shared report validation, actual quote, bounds and no orders")
 quit(0)
