extends SceneTree
const Deck=preload("res://command.gd")
const Objectives=preload("res://scenario_objectives_ui.gd")

class Game extends "res://main.gd":
 var writes=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):writes.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass

class Art:
 var textures={}
 var mapn=208

class Ink:
 var labels=[]
 var clipped=[]
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_string(font,pt,value,align,width,fs,_c):
  labels.append(str(value))
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width+.1:clipped.append([value,width,pt])

var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)

func report(seat:int,count=2,messages=2):
 var objectives=[]
 for i in count:
  objectives.append({"id":"task%d"%i,"title":("Seat %d private task %d "%[seat+1,i])+("W".repeat(48) if i==0 else ""),"description":"A local authored civilian objective. "+("W".repeat(132) if i==0 else "Other text."),"completedAt":100+i if i%2==0 else null})
 var notices=[]
 for i in messages:
  notices.append({"title":"Seat %d message %d"%[seat+1,i],"text":"Message from scenario. "+("W".repeat(125) if i==0 else "Details."),"tick":200+i})
 return {"win":-1,"dead":false,"tick":2000,"producers":1,"scenarioObjectiveSeat":seat,"scenarioObjectives":{"format":Objectives.FORMAT,"version":2,"objectives":objectives,"messages":notices,"authoredGrants":[50+seat,70,0,100,3],"outcome":{"winner":-2,"tick":500}}}

func key(g,code,ctrl=false,shift=false,alt=false):
 var e=InputEventKey.new()
 e.keycode=code;e.pressed=true;e.ctrl_pressed=ctrl;e.shift_pressed=shift;e.alt_pressed=alt
 g._unhandled_input(e)

func point(g,action):
 g.desk.draw()
 for region in g.desk.regions:
  if region[1]==action:return region[0].get_center()
 check(false,"Missing action "+str(action))
 return Vector2(-1,-1)

func click(g,p):
 var e=InputEventMouseButton.new()
 e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 g._unhandled_input(e)
 e=InputEventMouseButton.new()
 e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=false
 g._unhandled_input(e)

func paint(g):
 g.hud.labels.clear();g.hud.clipped.clear()
 g.desk.draw()
 check(g.hud.clipped.is_empty(),"Clipped objective text "+str(g.hud.clipped))
 for region in g.desk.regions:check(Rect2(Vector2.ZERO,g.size).encloses(region[0]),"Hit region outside "+str(g.size))
func contains(g,text):
 return g.hud.labels.any(func(v):return text in v)
func indicator(g):
 return g.desk.regions.any(func(r):return r[1]==["page",Objectives.PAGE])

func run():
 var g=Game.new()
 g.hud.free();g.hud=Ink.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db={"types":{}}
 g.session={"seat":0,"watch":false,"online":false,"players":[],"victory":"conquest","scenarioHash":"fixture"}
 for i in 12:g.session.players.append({"name":"Player %d"%[i+1]})
 g.state=report(0,16,64)
 g.deck=Deck.new(g)
 paint(g)
 check(indicator(g) and contains(g,"Objectives 8/16"),"Visible compact current-seat indicator missing")
 var rect=g.desk.scenario_ui.indicator_rect()
 check(not rect.intersects(g.deck.score_area()) and not rect.intersects(g.desk.alert_area()),"Indicator overlaps existing HUD")
 # Actual native key and indicator paths open the same read-only panel.
 key(g,KEY_O,true,true)
 check(g.desk.page==Objectives.PAGE,"Ctrl+Shift+O did not open")
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size;paint(g)
  check(contains(g,"Seat 1 private task") and contains(g,"8 / 16 complete"),"Actual own status/text missing")
 g.size=Vector2(1024,600);paint(g)
 check(g.desk.scenario_ui.page_count>1 and contains(g,"Completed at 0:10"),"Objective pagination/completion time missing")
 click(g,point(g,["scenario_scroll",1]))
 check(g.desk.scenario_ui.offset==1,"Next page action failed")
 key(g,KEY_LEFT)
 check(g.desk.scenario_ui.offset==0,"Page keyboard failed")
 key(g,KEY_2)
 paint(g)
 check(contains(g,"Seat 1 message 63") and not contains(g,"private task"),"Newest messages or tab separation wrong")
 while g.desk.scenario_ui.offset<g.desk.scenario_ui.page_count-1:key(g,KEY_PAGEDOWN)
 paint(g)
 check(contains(g,"Seat 1 message 0"),"Oldest message unreachable")
 click(g,point(g,["scenario_tab",2]))
 paint(g)
 check(contains(g,"Food: 50") and contains(g,"Timber: 70") and contains(g,"not earned income") and contains(g,"Draw · declared at 0:50"),"Authored grants/outcome mislabeled")
 key(g,KEY_ESCAPE)
 check(g.desk.page=="","Escape did not close")
 var armed_click=point(g,["page",Objectives.PAGE])
 g.place="home"
 click(g,armed_click)
 check(g.desk.page==Objectives.PAGE and g.place=="","Actual indicator click failed to consume armed placement")
 key(g,KEY_O,true,true)
 check(g.desk.page=="","Shortcut did not close")
 # F1 Match tab entry and release cannot trigger a field order.
 key(g,KEY_F1);g.desk.manual_select(3)
 click(g,point(g,["page",Objectives.PAGE]))
 check(g.desk.page==Objectives.PAGE,"F1 Match scenario entry missing")
 key(g,KEY_ESCAPE)
 check(g.writes.is_empty(),"Objective report issued commands")
 # Watch follow updates the UI seat before the asynchronous snapshot. The
 # old report remains in state but cannot be tagged as the new player's.
 g.session.watch=true
 click(g,point(g,["page",Objectives.PAGE]))
 paint(g)
 check(contains(g,"Following player 1") and contains(g,"Seat 1 private task"),"Followed seat overview missing")
 var stale_click=point(g,["scenario_tab",1])
 g.watch.follow(1)
 click(g,stale_click)
 paint(g)
 check(g.desk.page=="" and not indicator(g) and not contains(g,"Seat 1 private task"),"Stale prior-seat objective leaked after follow")
 key(g,KEY_O,true,true)
 check(g.desk.page=="","Stale report opened by key")
 g.state=report(1)
 paint(g)
 check(indicator(g),"New matching scoped report unavailable")
 click(g,point(g,["page",Objectives.PAGE]))
 paint(g)
 check(contains(g,"Following player 2") and contains(g,"Seat 2 private task") and not contains(g,"Seat 1 private task"),"New report had prior-seat text")
 # Reconciliation invalidates old panel/controls, then actual new snapshot
 # can report changed completion counters with no retained old history.
 var corrected=report(1)
 corrected.scenarioObjectives.objectives[0].completedAt=null
 corrected.correction={"stable":1900}
 g.desk.receive(corrected,g.state)
 g.state=corrected
 check(g.desk.page=="" and g.desk.regions.is_empty(),"Correction did not close stale report")
 paint(g);check(contains(g,"Objectives 0/2"),"Corrected objective status stale")
 g.watch.cinematic=true
 paint(g)
 check(not indicator(g),"Clean Watch displayed scenario HUD")
 key(g,KEY_O,true,true);check(g.desk.page=="","Clean Watch opened hidden report")
 g.watch.cinematic=false
 g.state.erase("scenarioObjectiveSeat")
 paint(g);check(not indicator(g),"Report without scope exposed")
 g.state=report(0)
 paint(g);check(not indicator(g),"Mismatched scoped report exposed")
 g.state=report(1)
 g.state.scenarioObjectives.objectives[0].completedAt=9999
 paint(g);check(not indicator(g),"Malformed future completion exposed")
 g.state=report(1)
 g.state.win=0
 paint(g)
 check(indicator(g) and not g.desk.scenario_ui.indicator_rect().intersects(g.result_rect()),"Finished report missing or overlaps result banner")
 click(g,point(g,["page",Objectives.PAGE]))
 check(g.desk.page==Objectives.PAGE,"Finished scenario report inaccessible")
 key(g,KEY_TAB)
 check(g.desk.page==Objectives.PAGE and g.results_tab<0,"Finished modal allowed conflicting result shortcut")
 key(g,KEY_ESCAPE)
 g.session.erase("scenarioHash");g.state=report(1)
 paint(g);check(not indicator(g),"Ordinary session retained stale scenario HUD")
 g.state.erase("scenarioObjectives")
 paint(g);check(not indicator(g),"Normal state gained scenario HUD")
 check(g.writes==[{"op":"follow","seat":1}],"Only the explicit spectator follow may send; objective UI issued orders")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
 if not failures:print("Pass: scoped scenario objective HUD, actual key/F1/click, compact 12-seat pagination, authored grants/outcome, async follow/replay stale privacy, clean/ended/ordinary modes, no orders")
 quit(int(failures>0))

func _init():run.call_deferred()
