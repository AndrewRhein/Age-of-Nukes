extends SceneTree
const Deck=preload("res://command.gd")
const Board=preload("res://freight_board.gd")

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

func row(id,seat,kind,job="idle",phase="",home=0,partner=0,pseat=1,load=0,notice="",hp=100):
 var u=[]
 u.resize(37)
 u[0]=id;u[1]=kind;u[2]=seat;u[3]=float(id%100);u[4]=32.;u[7]=hp;u[9]=0
 u[15]=job;u[25]=partner if phase=="out" else home;u[30]=[];u[31]=notice
 if phase:u[34]={"home":home,"partner":{"id":partner,"i":pseat},"phase":phase,"load":load,"value":23}
 return u

func key(g,code,ctrl=false,shift=false):
 var e=InputEventKey.new()
 e.keycode=code;e.pressed=true;e.ctrl_pressed=ctrl;e.shift_pressed=shift
 g._unhandled_input(e)

func point(g,action):
 g.desk.draw()
 for region in g.desk.regions:
  if region[1]==action:return region[0].get_center()
 return Vector2(-1,-1)

func click(g,p):
 if p.x<0:return false
 var e=InputEventMouseButton.new()
 e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 g._unhandled_input(e)
 return true

func indexed_actions(g):
 var route=Vector4i(0,80,90,1)
 var legacy=row(15,0,"trade","trade","back",80,90,1,17)
 legacy[34].erase("partner")
 g.units={40:row(40,0,"trade","trade","out",80,90),7:row(7,0,"trade","trade","home",80,90),
  9:row(9,0,"trade","trade","out",80,90,2),15:legacy,80:row(80,0,"market")}
 var own=g.units.values()
 for i in 300:g.units[100+i]=row(100+i,1,"trade","trade","back",80,90,1,100)
 g.hud_owned_index.seed(g.units,0,own)
 g.motion.push(g.state.tick,g.units)
 key(g,KEY_T,true)
 var select=point(g,["freight_select",route,0])
 check(g.hud_owned_index.valid and g.desk.current_freight()==Board.collect(g.units,0),"Indexed freight summary differs")
 check(Board.matching(g.units,0,Vector4i(0,80,0,-1))==[legacy],"Missing partner was inferred from leg")
 # Reassign a vehicle and add a new loaded one between draw and click.
 var previous=g.units
 var changed={7:row(7,0,"trade","trade","out",80,90,2),3:row(3,0,"trade","trade","back",80,90,1,23,"Route blocked")}
 g.units=g.snapshot_rows(false,changed,[])
 g.hud_owned_index.advance(previous,g.units,changed,[],0,false)
 g.motion.push(g.state.tick+1,g.units)
 var budget=[g.hud_owned_index.pending_work,g.hud_owned_index.pending_packets]
 check(g.workforce_display_rows()!=null,"Expected exact accepted indexed display")
 check(g.desk.current_freight()==Board.collect(g.units,0),"Accepted indexed freight rebuild differs")
 var current_regions=g.desk.regions.duplicate(true)
 g.desk.draw()
 var accepted_regions=g.desk.regions.duplicate(true)
 check(g.desk.current_freight()==Board.collect(g.units,0),"Cached indexed freight differs")
 check(budget==[g.hud_owned_index.pending_work,g.hud_owned_index.pending_packets],"Freight display consumed HUD work budget")
 for u in g.workforce_display_rows():check(is_same(u,g.units[int(u[0])]),"Accepted indexed row lost live identity")
 # Without the accepted packet identity, the same fresh authoritative
 # dictionary uses the original full scan and returns identical regions.
 var accepted=g.units
 g.units=accepted.duplicate()
 g.desk.draw()
 check(g.desk.regions==accepted_regions and g.desk.current_freight()==Board.collect(g.units,0),"Detached freight fallback changed regions")
 g.units=accepted
 g.desk.regions=current_regions
 check(click(g,select) and g.selected==[40,3],"Stale members, partner-seat mixup or reordered selection")
 key(g,KEY_T,true)
 check(click(g,point(g,["freight_locate",route,0])) and g.selected==[3],"Indexed Locate ignored ID order")
 key(g,KEY_T,true)
 var home=point(g,["freight_home",route,0])
 previous=g.units
 g.units=g.snapshot_rows(false,{},[40,3])
 g.hud_owned_index.advance(previous,g.units,{},[40,3],0,false)
 check(click(g,home) and g.desk.page=="freight" and g.selected==[3],"Vanished route focused a still-valid home")
 g.units=g.units.duplicate()
 g.units[23]=row(23,0,"trade","trade","out",80,90)
 check(click(g,home) and g.selected==[80] and not g.hud_owned_index.valid,"Rebased route failed to revalidate home")

func run():
 var g=Game.new()
 g.hud.free()
 g.hud=Ink.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db={"types":{"trade":{},"cargo":{},"market":{},"port":{},"worker":{}}}
 g.session={"seat":0,"watch":false,"online":true,"players":[]}
 g.state={"win":-1,"dead":false,"tick":17}
 for i in 12:g.session.players.append({"name":"Seat %d"%i})
 g.deck=Deck.new(g)
 var route=Vector4i(0,80,90,1)
 var shipping=Vector4i(1,100,110,2)
 g.units={7:row(7,0,"trade","trade","home",80,90),40:row(40,0,"trade","trade","out",80,90),41:row(41,0,"trade","trade","back",80,90,1,23),42:row(42,0,"trade","trade","recall",80,90,1),43:row(43,0,"trade","trade","back",80,90,1,23,"Route blocked"),44:row(44,0,"trade"),45:row(45,0,"cargo","move"),46:row(46,0,"cargo","trade","back",100,110,2,60),47:row(47,1,"trade","trade","back",80,90,0,9999),48:row(48,0,"trade","idle","",0,0,0,0,"",0),49:row(49,0,"worker"),80:row(80,0,"market"),90:row(90,1,"market"),100:row(100,0,"port")}
 var data=Board.collect(g.units,0)
 check(data.counts==[6,2] and data.statuses==[1,1,2,1,1,1,1] and data.load==106,"Wrong exclusive freight counts")
 check(data.routes.size()==4 and data.routes[1].key==route and data.routes[1].units.size()==5,"Current leg did not map to stable group")
 check(data.routes[3].key==shipping,"Hidden historical partner not grouped")
 key(g,KEY_T,true)
 check(g.desk.page=="freight","Ctrl+T did not open")
 check(g.group_strip_rects().is_empty(),"Freight dashboard overlaps control group strip")
 key(g,KEY_1,true)
 check(g.desk.page=="freight" and g.groups.is_empty(),"Dashboard allowed control group hotkey")
 g.desk.draw()
 check(g.hud.clipped.is_empty(),"1024×600 text clipped: "+str(g.hud.clipped))
 for region in g.desk.regions:check(Rect2(Vector2.ZERO,g.size).encloses(region[0]),"Hit area outside viewport")
 check(click(g,point(g,["freight_select",route,0])) and g.selected==[7,40,41,42,43] and not g.desk.page,"Group select wrong")
 check(not g.group_strip_rects().is_empty(),"Closing freight dashboard did not restore group strip")
 for id in [7,40,41,42,43,7]:
  key(g,KEY_T,true)
  check(click(g,point(g,["freight_locate",route,0])) and g.selected==[id] and g.focus==Vector2(float(id%100),32.)+g.watch.offset(),"Locate did not cycle")
 key(g,KEY_T,true)
 check(click(g,point(g,["freight_home",route,0])) and g.selected==[80],"Home not selected")
 key(g,KEY_T,true)
 var old=point(g,["freight_select",shipping,0])
 g.units=g.units.duplicate();g.units[46]=row(46,0,"cargo","trade","out",100,120,3)
 click(g,old)
 check(g.selected==[80] and g.desk.page=="freight","Stale route selected a reassigned unit")
 g.desk.draw()
 check(not g.desk.regions.any(func(r):return r[1]==["freight_select",shipping,0]),"Removed route still actionable")
 old=point(g,["freight_home",route,0])
 g.units=g.units.duplicate();g.units[80]=row(80,1,"market")
 click(g,old)
 check(g.selected==[80] and g.desk.page=="freight","Stale home not rejected")
 old=point(g,["freight_select",route,0])
 g.session.seat=1
 click(g,old)
 check(g.desk.page=="freight" and g.selected==[80],"Stale seat button acted")
 check(g.desk.current_freight().counts==[1,0],"Cross-seat cache leak")
 key(g,KEY_ESCAPE)
 g.session.watch=true
 key(g,KEY_T,true)
 check(not g.desk.page,"Watcher opened private dashboard")
 g.session.watch=false;g.state.dead=true
 key(g,KEY_T,true)
 check(not g.desk.page,"Eliminated player opened private dashboard")
 g.state.dead=false;g.session.seat=0
 key(g,KEY_T,true)
 old=point(g,["freight_select",route,0])
 g.desk.receive({"tick":17,"correction":{"stable":12}},g.state)
 check(not g.desk.page and not g.desk.regions and not g.desk.freight_cursor,"Replay did not invalidate IDs and controls")
 # A large fixture includes 2,000 own units and other seats. Route pagination
 # keeps actions attached to stable keys when a new route sorts ahead.
 g.units={}
 for i in 2000:
  var home=100010+(i%17)
  g.units[i+1]=row(i+1,0,"trade","trade",["home","out","back","recall"][i%4],home,home+100,11,123456 if i%4==2 else 0,"Route blocked" if i%5==0 else "")
 for i in 11:g.units[3000+i]=row(3000+i,i+1,"trade","trade","back",4000,5000,0,44444)
 key(g,KEY_T,true)
 var large=g.desk.current_freight()
 check(large.counts==[2000,0] and large.routes.size()==17 and large.load==500*123456,"Large totals / owner filter")
 g.desk.draw()
 check(g.hud.clipped.is_empty(),"Large counts clipped: "+str(g.hud.clipped))
 check(click(g,point(g,["freight_scroll",1])) and g.desk.freight_offset==7,"Next page failed")
 key(g,KEY_RIGHT)
 check(g.desk.freight_offset==14,"Page key failed")
 var last=large.routes[16]
 check(click(g,point(g,["freight_select",last.key,0])) and g.selected.size()==last.units.size(),"Last route group selection")
 key(g,KEY_T,true)
 key(g,KEY_B,true)
 check(g.desk.page=="workers","Workforce shortcut conflict")
 key(g,KEY_ESCAPE)
 indexed_actions(g)
 check(g.writes.is_empty(),"Local dashboard issued network orders")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if not failures:print("Pass: own freight route groups, truthful cargo and legs, stale actions, replay invalidation, 12-seat 1024 × 600 layout and 2,000 vehicles without orders")
 quit(int(failures>0))
func _init():run.call_deferred()
