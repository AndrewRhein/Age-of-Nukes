extends SceneTree
const Deck=preload("res://command.gd")
const Board=preload("res://worker_board.gd")

class Game extends "res://main.gd":
 var writes=[]
 var refreshes=0
 func send(data):writes.append(data)
 func refresh():refreshes+=1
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
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width:clipped.append([value,width,pt])

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func row(id,seat,job,resource=-1,notice="",queue=[],hp=100,k="worker"):
 var u=[]
 u.resize(37)
 u[0]=id;u[1]=k;u[2]=seat;u[3]=float(id%100);u[4]=32.;u[7]=hp
 u[15]=job;u[21]=8 if job=="return" else 0;u[22]=1;u[26]=resource;u[30]=queue;u[31]=notice
 return u

func key(g,code,ctrl=false,shift=false):
 var e=InputEventKey.new()
 e.keycode=code;e.pressed=true;e.ctrl_pressed=ctrl;e.shift_pressed=shift
 g._unhandled_input(e)

func click(g,action,index):
 g.desk.draw()
 for r in g.desk.regions:
  if r[1]==[action,index]:
   var e=InputEventMouseButton.new()
   e.position=r[0].get_center();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
   g._unhandled_input(e)
   return true
 return false

func indexed_selection(g):
 g.units={40:row(40,0,"idle"),7:row(7,0,"idle"),8:row(8,0,"blocked"),9:row(9,0,"build",-1,"Waiting for field supplies")}
 for i in 300:g.units[100+i]=row(100+i,1,"idle")
 g.hud_owned_index.seed(g.units,0,g.units.values().slice(0,4))
 key(g,KEY_B,true)
 g.desk.draw()
 var expected=Board.collect(g.units,0)
 var subset=g.desk.dashboard_owned_rows()
 check(subset!=null and subset.size()==4,"Missing live dashboard subset")
 for i in Board.ALL+1:
  check(g.desk.current_workers()[i]==expected[i] and Board.matching(g.units,0,i,subset)==expected[i],"Indexed group order "+str(i))
 # Between draw and shortcut, lose one worker, remove another, and gain
 # two idle candidates in snapshot order (which differs from ID order).
 var previous=g.units
 var changed={40:row(40,1,"idle"),8:row(8,0,"idle"),3:row(3,0,"idle")}
 g.units=g.snapshot_rows(false,changed,[7])
 g.hud_owned_index.advance(previous,g.units,changed,[7],0,false)
 key(g,KEY_8)
 check(g.selected==[8,3] and g.desk.page=="","Indexed shortcut used stale workers or changed order")
 key(g,KEY_B,true)
 check(click(g,"worker_locate",7) and g.selected==[3],"Indexed locator ignored ID order")
 key(g,KEY_B,true)
 check(click(g,"worker_select",Board.FIELD_SUPPLIES) and g.selected==[9],"Field wait did not stay separate")
 key(g,KEY_B,true)
 # This accepted packet still belongs to the previous viewer's index.
 # Display fallback must preserve the index; input authority must retire it.
 g.motion.push(1,g.units)
 var index=g.hud_owned_index
 var prior_source=index.source
 var prior_owned=index.owned
 var prior_rows=index.owned.values().duplicate()
 var prior_keys=index.owned.keys().duplicate()
 var prior_budget=[index.pending_work,index.pending_packets,index.can_seed]
 check(index.valid and index.owner==0 and is_same(prior_source,g.units) and g.workforce_display_rows()!=null,"Expected live old-seat index before display switch")
 g.session.seat=1
 check(g.workforce_display_rows()==null and g.desk.dashboard_display_rows()==null,"Wrong seat could peek at private rows")
 var exact=Board.collect(g.units,1)
 var displayed=g.desk.current_workers()
 check(displayed==exact and displayed[Board.ALL].size()==301,"Seat switch display did not use authoritative full current-seat groups")
 for i in Board.ALL+1:
  for u in displayed[i]:
   check(int(u[2])==1 and is_same(u,g.units[int(u[0])]),"Seat switch leaked previous private row or lost live reference")
 check(index.valid and index.owner==0 and is_same(index.source,prior_source) and is_same(index.owned,prior_owned) and index.owned.keys()==prior_keys and [index.pending_work,index.pending_packets,index.can_seed]==prior_budget,"Wrong-seat display consumed or invalidated the read-only index")
 for i in prior_keys.size():check(is_same(index.owned[prior_keys[i]],prior_rows[i]),"Display changed old-seat row identity")
 check(g.desk.dashboard_owned_rows()==null and not index.valid,"Seat switch reused private index at original action authority lookup")
 check(click(g,"worker_select",Board.ALL) and g.selected==exact[Board.ALL].map(func(u):return int(u[0])),"Wrong-seat display fallback failed real current-seat selection")
 g.session.seat=0
 key(g,KEY_B,true)
 g.units=g.units.duplicate()
 for id in [8,9,3]:g.units.erase(id)
 g.hud_owned_index.seed(g.units,0,[])
 check(g.desk.dashboard_owned_rows()==[] and g.desk.current_workers()[Board.ALL].is_empty(),"Empty owned subset treated as stale")
 g.units=g.units.duplicate()
 g.units[27]=row(27,0,"idle")
 key(g,KEY_8)
 check(g.selected==[27] and not g.hud_owned_index.valid,"Rebased snapshot used obsolete empty subset")

func run():
 var g=Game.new()
 g.hud.free()
 g.hud=Ink.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db={"types":{"worker":{},"rifle":{}}}
 g.session={"seat":0,"watch":false,"online":true,"players":[]}
 g.state={"win":-1,"dead":false}
 for i in 12:g.session.players.append({"name":"Seat %d"%i})
 g.deck=Deck.new(g)
 g.units={40:row(40,0,"gather",0),7:row(7,0,"gather",0),11:row(11,0,"gather",1),12:row(12,0,"gather",2),13:row(13,0,"gather"),14:row(14,0,"return",2),15:row(15,0,"build"),16:row(16,0,"build",-1,"Route blocked"),17:row(17,0,"idle"),18:row(18,0,"board"),19:row(19,0,"idle",-1,"Guard"),20:row(20,0,"blocked"),21:row(21,0,"idle",-1,"",[[8,9]]),99:row(99,1,"gather",0),100:row(100,0,"idle",-1,"",[],0),101:row(101,0,"idle",-1,"",[],100,"rifle")}
 var bins=Board.collect(g.units,0)
 check(bins.map(func(b):return b.size())==[2,1,1,1,1,1,2,1,1,2,0,13],"Misclassified exclusive groups, rival, dead or non-worker included")
 key(g,KEY_B,true)
 check(g.desk.page=="workers","Ctrl+B did not activate dashboard")
 g.desk.draw()
 check(g.hud.clipped.is_empty(),"Text clipped in 1024 × 600: "+str(g.hud.clipped))
 for region in g.desk.regions:
  check(Rect2(Vector2.ZERO,g.size).encloses(region[0]),"Click regions exceed window")
 check(click(g,"worker_select",6) and g.selected==[16,20] and g.desk.page=="","Blocked group selection wrong")
 for id in [7,40,7]:
  key(g,KEY_B,true)
  check(click(g,"worker_locate",0) and g.selected==[id] and g.desk.page=="" and g.focus==Vector2(float(id%100),32.)+g.watch.offset(),"Locate did not cycle stable worker IDs and center camera")
 key(g,KEY_B,true)
 key(g,KEY_7)
 check(g.selected==[16,20] and g.desk.page=="","Number shortcut did not select blocked workers")
 key(g,KEY_B,true)
 key(g,KEY_1,false,true)
 check(g.selected==[40] and g.desk.page=="","Shift+number did not locate next worker")
 key(g,KEY_B,true)
 g.desk.draw()
 var old_click=Vector2.ZERO
 for region in g.desk.regions:
  if region[1]==["worker_select",1]:old_click=region[0].get_center()
 g.units=g.units.duplicate();g.units.erase(11)
 var e=InputEventMouseButton.new();e.position=old_click;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 g._unhandled_input(e)
 check(g.selected==[40] and g.desk.page=="workers","Stale click selected removed worker")
 g.desk.draw()
 check(not g.desk.regions.any(func(r):return r[1]==["worker_select",1]),"Dead row remains actionable")
 key(g,KEY_ESCAPE)
 check(g.desk.page=="","Escape did not close")
 g.deck.buttons=[[Rect2(0,0,22,24),["resource",5],[],true]]
 e.position=Vector2(10,10);e.ctrl_pressed=true
 g._unhandled_input(e)
 check(g.desk.page=="workers","Ctrl-click population did not activate")
 key(g,KEY_ESCAPE)
 # Opposing seat and rebased snapshot do not expose prior worker groups.
 g.session.seat=1
 key(g,KEY_B,true)
 check(g.desk.current_workers()[Board.ALL].size()==1,"Seat change retained previous worker groups")
 key(g,KEY_ESCAPE)
 g.session.watch=true
 key(g,KEY_B,true)
 check(g.desk.page=="","Spectator exposed private dashboard")
 g.session.watch=false;g.state.dead=true
 key(g,KEY_B,true)
 check(g.desk.page=="","Eliminated player opened dashboard")
 g.state.dead=false;g.session.seat=0;g.units={}
 for i in 2000:g.units[i+1]=row(i+1,0,"gather",i%3)
 key(g,KEY_B,true)
 var large=g.desk.current_workers()
 check(large[Board.ALL].size()==2000 and large[0].size()==667 and large[1].size()==667 and large[2].size()==666,"Large workforce totals incorrect")
 g.desk.draw()
 check(g.hud.clipped.is_empty(),"Large counts clipped")
 check(click(g,"worker_select",Board.ALL) and g.selected.size()==2000,"Group selection omitted workers")
 indexed_selection(g)
 check(g.writes.is_empty(),"Dashboard issued network orders")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if not failures:print("Pass: workforce categories, live selection, stable locators, private seat, 12-seat compact layout and 2,000 workers without orders")
 quit(int(failures>0))
func _init():run.call_deferred()
