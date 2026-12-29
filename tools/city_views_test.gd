extends SceneTree
const Views=preload("res://city_views.gd")
const Deck=preload("res://command.gd")
const Keys=preload("res://hotkeys.gd")

class Art:
 var textures={}
 var objs={}
 var mapn=448
 func remove(id):objs.erase(id)

class Ink:
 var labels=[]
 var clipped=[]
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_line(_a,_b,_c,_width=1.):pass
 func draw_string(font,pt,text,align,width,fs,_color):
  labels.append(str(text))
  if width>0 and font.get_string_size(str(text),align,-1,fs).x>width+.1:clipped.append([text,width,pt])
 func queue_redraw():pass
 func clear_ink():labels.clear();clipped.clear()

class Game extends "res://main.gd":
 var sent=[]
 var moves=0
 var saves=0
 var preference=ConfigFile.new()
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func save_profile():
  saves+=1
  Views.write(preference,city_views_open)
 func refresh():pass
 func move_camera():moves+=1
 func camera_target(u):return Vector2(u[3],u[4])

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1

func row(id,seat=0):
 var u=[]
 u.resize(37)
 u[0]=id;u[1]="worker";u[2]=seat;u[3]=float(id%100);u[4]=32.;u[7]=100;u[9]=0;u[17]=[];u[18]=[];u[36]=0
 return u

func press(g,code,ctrl=false,alt=false,shift=false,meta=false,physical=0,echo=false):
 var e=InputEventKey.new()
 e.keycode=code;e.physical_keycode=physical;e.pressed=true;e.ctrl_pressed=ctrl;e.alt_pressed=alt;e.shift_pressed=shift;e.meta_pressed=meta;e.echo=echo
 g._unhandled_input(e)

func mouse(g,pt,button=MOUSE_BUTTON_LEFT,ctrl=false,alt=false):
 var e=InputEventMouseButton.new()
 e.position=pt;e.button_index=button;e.pressed=true;e.ctrl_pressed=ctrl;e.alt_pressed=alt
 g._unhandled_input(e)

func draw(g,hover=Vector2(-1,-1)):
 g.mouse=hover
 g.hud.clear_ink()
 g.deck.buttons.clear();g.deck.hover=[]
 g.deck.top=g.size.y-g.panel_y
 g.deck.draw_group_strip()
 g.deck.draw_city_view_strip()
 if g.deck.hover:g.deck.tooltip(g.deck.hover[2])

func area(g,action,slot=-1):
 for item in g.city_view_strip_rects():
  if item[1]==action and item[2]==slot:return item[0]
 return Rect2()

func click(g,action,slot=-1,button=MOUSE_BUTTON_LEFT,ctrl=false,alt=false):
 var r=area(g,action,slot)
 check(r.has_area(),"Missing city view button "+action+" "+str(slot))
 if r.has_area():mouse(g,r.get_center(),button,ctrl,alt)

func assert_layout(g):
 var frame=Rect2(Vector2.ZERO,g.size)
 var all=[]
 for item in g.group_strip_rects():all.append(item[0])
 for item in g.city_view_strip_rects():all.append(item[0])
 for i in all.size():
  var r=all[i]
  check(frame.encloses(r) and r.end.x<=298 and r.end.y<g.size.y-g.panel_y,"Strip extends beyond action column at "+str(g.size))
  for j in i:check(not r.intersects(all[j]),"Group/camera controls overlap")
 draw(g)
 check(g.hud.clipped.is_empty(),"Strip text clipped: "+str(g.hud.clipped))
 # Real fonts, button bounds and every camera hover tooltip.
 for item in g.city_view_strip_rects():
  draw(g,item[0].get_center())
  check(g.hud.clipped.is_empty(),"City tooltip clipped: "+str(g.hud.clipped))

func _init():run.call_deferred()
func run():
 var cfg=ConfigFile.new()
 check(not Views.read(cfg),"Legacy preferences default to group strip")
 cfg.set_value("options","city_views_open","true");check(not Views.read(cfg),"Malformed preference accepted")
 Views.write(cfg,true);check(Views.read(cfg),"View preference did not roundtrip")
 var model=Views.new()
 check(not model.save(-1,Vector2.ZERO,448.) and not model.save(4,Vector2.ZERO,448.) and not model.save(0,Vector2(INF,0),448.) and not model.save(0,Vector2.ZERO,0.),"Invalid slot/location saved")
 check(model.save(0,Vector2(-8,500),448.) and model.recall(0,448.)==Vector2(0,448),"Map-edge location not bounded")
 check(model.recall(0,184.)==Vector2(0,184),"Recall didn't recheck map extent")
 model.reset();check(model.recall(0,448.)==null,"New match did not reset location model")

 var g=Game.new()
 g.hud.free();g.hud=Ink.new();g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db={"types":{"worker":{"category":"Civil","name":"Worker","names":["Worker"],"b":false}}}
 g.session={"seat":0,"watch":false,"online":true,"stress":false,"players":[]}
 g.state={"win":-1,"dead":false,"breaks":[]}
 for i in 12:g.session.players.append({"name":"Seat %d"%i,"civ":0})
 g.deck=Deck.new(g);g.deck.faction=0
 for i in 3:g.units[i+1]=row(i+1)
 g.units[10]=row(10,1)
 g.selected=[1]
 press(g,KEY_1,true)
 check(g.groups[KEY_1]==[1],"Ctrl+1 group assignment changed")
 assert_layout(g)
 check(g.group_strip_rects().size()==11 and area(g,"toggle").has_area() and g.hud.labels.has("Views"),"Views isn't explicitly visible beside default groups")
 var default_zoom=g.zoom
 # The old Alt/Ctrl+Alt keys used to fall through to group recall/store.
 # These must only operate on the local saved camera locations.
 g.focus=Vector2(81.5,101.25);g.selected=[2]
 press(g,KEY_1,true,true)
 check(g.city_views.positions[0]==g.focus and g.groups[KEY_1]==[1] and g.selected==[2],"Ctrl+Alt+1 modified a group/selection")
 g.focus=Vector2(15,20);g.selected=[3];g.place="home"
 var before=g.moves
 press(g,KEY_1,false,true)
 check(g.focus==Vector2(81.5,101.25) and g.moves==before+1 and g.selected==[3] and g.place=="home" and g.zoom==default_zoom,"Alt+1 did not restore only camera focus")
 g.place=""
 g.focus=Vector2(22,23)
 press(g,KEY_KP_2,true,true)
 check(g.city_views.positions[1]==Vector2(22,23),"Numpad save failed")
 g.focus=Vector2(33,34)
 press(g,0,true,true,false,false,KEY_3)
 check(g.city_views.positions[2]==Vector2(33,34),"Physical digit fallback when logical key is absent failed")
 g.focus=Vector2(44,45)
 press(g,KEY_KP_2,false,true);check(g.focus==Vector2(22,23),"Numpad recall failed")
 press(g,0,false,true,false,false,KEY_3);check(g.focus==Vector2(33,34),"Physical-only digit recall failed")
 g.selected=[3]
 press(g,KEY_V,false,true,false,false,KEY_1)
 check(g.selected==[1] and g.focus==Vector2(33,34),"Legacy nonnumeric logical/physical-position group fallback was stolen")
 g.focus=Vector2(50,51);g.selected=[3];before=g.moves
 press(g,KEY_1,false,true,true)
 press(g,KEY_1,true,true,false,true)
 check(g.focus==Vector2(50,51) and g.selected==[3] and g.groups[KEY_1]==[1] and g.moves==before,"Unsupported alternate chord fell through to group/camera")
 press(g,KEY_4,false,true);check(g.selected==[3] and g.focus==Vector2(50,51),"Empty view recalled a control group or changed camera")
 press(g,KEY_1);check(g.selected==[1],"Ordinary group recall was stolen")
 g.selected=[2];press(g,KEY_2,true);check(g.groups[KEY_2]==[2],"Ordinary Ctrl group save stolen")
 # Clicking the explicit switch has no network effects or selection change,
 # and does not erase the previous group-strip visibility preference.
 draw(g);click(g,"toggle")
 check(g.city_views_open and g.group_strip_open and g.group_strip_rects().is_empty() and Views.read(g.preference),"Visible Views toggle didn't persist independently")
 check(g.city_view_strip_rects().size()==9,"Four camera pairs plus Groups return required")
 # A click on the previous group layout before the next rendered frame
 # must not accidentally recall a city view that now occupies that point.
 g.focus=Vector2(76,77);before=g.moves
 mouse(g,Vector2(16,g.size.y-g.panel_y-22))
 check(g.focus==Vector2(76,77) and g.moves==before,"Stale pre-switch group click triggered the new view")
 assert_layout(g)
 g.focus=Vector2(55,56);click(g,"save",3)
 check(g.city_views.positions[3]==Vector2(55,56),"Visible plus did not save current location")
 g.focus=Vector2(87,88);click(g,"recall",3)
 check(g.focus==Vector2(55,56),"Visible number didn't recall")
 g.focus=Vector2(66,67);click(g,"recall",3,MOUSE_BUTTON_LEFT,true)
 check(g.city_views.positions[3]==Vector2(66,67),"Ctrl-click view should replace position")
 click(g,"recall",3,MOUSE_BUTTON_RIGHT,false,true)
 check(g.city_views.positions.has(3),"Alt ping gesture cleared city view")
 click(g,"recall",3,MOUSE_BUTTON_RIGHT)
 check(not g.city_views.positions.has(3) and g.selected==[2],"Right-click clear changed selection or didn't erase view")
 # Repeated recalls and window changes never introduce HUD offset drift.
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size
  assert_layout(g)
  for _i in 3:click(g,"recall",0)
  check(g.focus==Vector2(81.5,101.25) and g.zoom==default_zoom,"Resize/repeated recall drifted camera")
 # Keyboard groups are still usable while visual group slots are hidden.
 press(g,KEY_1);check(g.selected==[1],"Camera strip disabled normal groups")
 draw(g);click(g,"toggle")
 check(not g.city_views_open and not Views.read(g.preference) and g.group_strip_open and g.group_strip_rects().size()==11,"Groups return lost original open setting")
 g.selected=[3];before=g.moves
 mouse(g,Vector2(16,g.size.y-g.panel_y-22))
 check(g.selected==[3] and g.moves==before,"Stale previous View click recalled a group before repaint")
 draw(g)
 var collapse=g.group_strip_rects().filter(func(r):return r[1]==-1)[0][0]
 mouse(g,collapse.get_center())
 check(not g.group_strip_open and g.group_strip_rects().size()==1 and area(g,"toggle").has_area(),"Collapse no longer reveals distinct Views access")
 draw(g);click(g,"toggle");draw(g);click(g,"toggle")
 check(not g.city_views_open and not g.group_strip_open,"Views roundtrip expanded collapsed groups")
 draw(g);mouse(g,g.group_strip_rects()[0][0].get_center())
 check(g.group_strip_open,"Existing expand failed")
 # Unit destruction and actual replay correction cannot invalidate a
 # world coordinate bookmark or reattach it to a reused ID.
 g.units[500]=row(500)
 g.selected=[500]
 g.reconcile_replay({"restored":[],"stable":499})
 check(not g.units.has(500) and g.city_views.positions[0]==Vector2(81.5,101.25),"Replay changed a match-local location")
 g.focus=Vector2(100,100);press(g,KEY_1,false,true)
 check(g.focus==Vector2(81.5,101.25),"Replay location unreachable")
 # Actual active input gating. No city view or control group mutation
 # while modal, menu, chat, benchmark, defeated, or pointer drag.
 var saved=g.city_views.positions.duplicate()
 for mode in ["workers","needs","help","build"]:
  g.desk.page=mode;g.focus=Vector2(15,15)
  press(g,KEY_1,true,true);press(g,KEY_1,false,true)
  check(g.focus==Vector2(15,15) and g.city_views.positions==saved and g.city_view_strip_rects().is_empty(),"Modal leaked city input: "+mode)
 g.desk.page=""
 for flag in ["chatting","showing_menu","dragging","minimoving","pan"]:
  g.set(flag,true);g.focus=Vector2(15,15)
  press(g,KEY_1,true,true);press(g,KEY_1,false,true)
  check(g.focus==Vector2(15,15) and g.city_views.positions==saved,"City view acted while "+flag)
  g.set(flag,false)
 g.deck.tree_open=true;g.focus=Vector2(15,15)
 press(g,KEY_1,false,true);check(g.focus==Vector2(15,15) and g.city_view_strip_rects().is_empty(),"Tree leaked city view input")
 g.deck.tree_open=false
 g.session.stress=true;press(g,KEY_1,true,true);check(g.city_views.positions==saved and g.city_view_strip_rects().is_empty(),"Benchmark exposed city views")
 g.session.stress=false;g.state.dead=true;press(g,KEY_1,false,true);check(g.focus==Vector2(15,15) and g.city_view_strip_rects().is_empty(),"Defeated player recalled view")
 g.state.dead=false;g.state.win=0;press(g,KEY_1,true,true);check(g.city_views.positions==saved and g.city_view_strip_rects().is_empty(),"Finished game accepted new view")
 g.state.win=-1
 # The observer's previous Ctrl+number/Alt+number behavior is a
 # separate feature; active player views remain untouched.
 g.session.watch=true;g.focus=Vector2(115,125)
 press(g,KEY_1,true,false)
 check(g.watch.views.has(0) and g.city_views.positions==saved and g.city_view_strip_rects().is_empty(),"Observer view collided with active bookmarks")
 g.focus=Vector2(12,13);press(g,KEY_1,false,true)
 check(g.focus.is_equal_approx(Vector2(115,125)) and g.city_views.positions==saved,"Observer recall changed")
 g.session.watch=false
 # Keep full troop-group counts visible despite shared compact geometry.
 g.units.clear();g.groups.clear();g.group_squads.clear()
 for i in 2000:g.units[i+100]=row(i+100)
 for seat in range(1,12):
  for j in 20:g.units[10000+seat*20+j]=row(10000+seat*20+j,seat)
 g.selected=range(100,2100);press(g,KEY_1,true)
 g.size=Vector2(1024,600);assert_layout(g)
 check(g.hud.labels.has("2000"),"Large group count lost/truncated in compact strip")
 # This same reset is invoked on real fresh match init and return home;
 # presentation preference persists separately.
 draw(g);click(g,"toggle");draw(g)
 g.city_views.reset()
 check(g.city_views.positions.is_empty() and g.city_views_open and Views.read(g.preference),"Match reset lost preference or retained views")
 check(g.sent.is_empty(),"Camera bookmarks issued network orders")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if not failures:print("Pass: active player city views, visible compact switch, fixed focus/zoom, 12 seats and 2k groups, preference, native Alt/keypad/clicks, replay and modal/spectator isolation; no orders")
 quit(int(failures>0))
