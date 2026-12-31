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
func setup_actual(g,fixture,state,key):
 g.session=fixture.init;g.state=state
 var unit=state.units.filter(func(u):return int(u[0])==int(fixture[key]))[0]
 select_(g,unit)
 g.deck.production=state.units.filter(func(u):return int(u[2])==0 and not u[18].is_empty())
 g.deck.own=state.units.filter(func(u):return int(u[2])==0)
 g.mouse=Vector2(-1,-1)
 return unit
func run():
 var f=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_RESEARCH_TOOLTIP_FIXTURE")))
 if not f is Dictionary:
  printerr("Actual Standard TCP fixture missing");quit(1);return
 var g=make_game()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  if g.deck.unit and g.deck.unit[1]=="hq":g.deck.queue_panel(g.deck.unit,310,g.deck.top+2,500)
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_
  g.sent.clear()
  setup_actual(g,f,f.before,"hq");await draw_(g)
  await tooltip_check(g,"ind")
  var before=text_(g)
  check("Ready to request queue order." in before and "Cost:" in before and "Short:" not in before,"Unpaid research availability control incorrect")
  print("Actual native ",size_," available: ",before)
  setup_actual(g,f,f.queued,"hq");await draw_(g)
  await tooltip_check(g,"ind")
  var already=text_(g)
  check("Research queued. No further payment required." in already and "Cancel from the production queue to refund the original payment." in already,"Paid-state status and original refund guidance missing")
  check("Cost:" not in already and "Short:" not in already and "queue one research order" not in already and "Ready to request queue order." not in already,"Paid research still shown as a new purchase")
  check("Unlock aircraft, industry, specialists and second-tier research." in already,"Research effect description lost")
  print("Actual native ",size_," paid and queued: ",already)
  click(g,action(g,"ind"))
  check(g.sent.is_empty(),"Already-paid research emitted extra native order")
  var cancel=[]
  for b in g.deck.buttons:
   if b[1]==["cancel",int(f.hq),int(f.receipt[2])]:cancel=b
  check(not cancel.is_empty(),"Exact queued research cancellation button missing")
  if not cancel.is_empty():
   g.mouse=cancel[0].get_center();await draw_(g)
   var queue_tooltip=text_(g)
   check("refund its paid cost" in queue_tooltip,"Paid queue cancellation description missing")
   print("Actual native ",size_," queued cancellation: ",queue_tooltip)
   click(g,cancel)
   check(g.sent.size()==1 and g.sent[-1].data.kind=="cancel" and int(g.sent[-1].data.target)==int(f.receipt[2]) and g.sent[-1].data.ids==[int(f.hq)],"Cancellation not bound to exact actual queue receipt")
  g.sent.clear()
  setup_actual(g,f,f.blocked,"farm");await draw_(g)
  await tooltip_check(g,"agricultureII")
  var locked=text_(g)
  check("Advance to " in locked and "headquarters" in locked and "Ready to request queue order." not in locked and "Cost:" in locked and "queue one research order" in locked,"Actual era prerequisite/quote control absent")
  print("Actual native ",size_," locked prerequisite: ",locked)
  click(g,action(g,"agricultureII"))
  check(g.sent.is_empty(),"Locked era prerequisite emitted native order")
  setup_actual(g,f,f.canceled,"hq");await draw_(g)
  await tooltip_check(g,"ind")
  var after=text_(g)
  check("Ready to request queue order." in after and "Short:" not in after and "Already researching" not in after,"Refunded queue failed to reopen valid research")
  click(g,action(g,"ind"))
  check(g.sent.size()==1 and g.sent[-1].data.kind=="train" and g.sent[-1].data.what=="ind","Refunded valid card did not emit one research request")
  print("Actual native ",size_," after exact refund: ",after)
  g.sent.clear()
  setup_actual(g,f,f.complete,"hq");await draw_(g)
  check(action(g,"ind").is_empty() and not action(g,"avi").is_empty(),"Completed research card survived or successor disappeared")
  await tooltip_check(g,"avi")
  var next=text_(g)
  check("Cost:" in next and "Research queued. No further payment required." not in next and "queue one research order" in next,"Completed research successor quote/gesture changed")
  check(g.sent.is_empty(),"Completed state hover emitted orders")
 g.hud.draw.disconnect(draw);g.queue_free()
 await process_frame
 if failures:quit(1);return
 print("Pass: paid queued research status replaces misleading new purchase at 3 native sizes; preserved available/prerequisite quotes, no duplicate/locked packet; exact cancel receipt and regained availability")
 quit(0)
