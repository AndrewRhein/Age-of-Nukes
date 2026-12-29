extends SceneTree
const Deck=preload("res://command.gd")
const Traffic=preload("res://airfield_traffic.gd")

class Game extends "res://main.gd":
 var writes=[]
 var refreshes=0
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data)
 func refresh():refreshes+=1
 func move_camera():pass
 func center_on(u):focus=Vector2(u[3],u[4])

class Art:
 var textures={}
 var mapn=208
 func model_for(_k,_civ,_owner):return null

class Ink:
 var labels=[]
 var clipped=[]
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_texture_rect_region(_t,_r,_src,_c=Color.WHITE):pass
 func draw_string(font,pt,value,align,width,fs,_c):
  labels.append(str(value))
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width+.1:clipped.append([value,width,pt])

var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)

func site(id,seat,kind="airport",planes=[],limit=12,reserved=0,strip="clear",rally=false,hp=100,build=0):
 var u=[]
 u.resize(38)
 u[0]=id;u[1]=kind;u[2]=seat;u[3]=float(id%100);u[4]=32.
 u[7]=hp;u[9]=build;u[18]=[];u[19]=[50.,50.] if rally else []
 u[34]={"planes":planes,"limit":limit,"reserved":reserved,"strip":strip}
 return u

func plane(phase):
 return ["opaque",phase,0,0,470,100,100]

func key(g,code):
 var e=InputEventKey.new()
 e.keycode=code;e.pressed=true
 g._unhandled_input(e)

func click(g,p,release=true):
 var e=InputEventMouseButton.new()
 e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 g._unhandled_input(e)
 if release:
  e=InputEventMouseButton.new()
  e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=false
  g._unhandled_input(e)

func point(g,action):
 g.desk.draw()
 for region in g.desk.regions:
  if region[1]==action:return region[0].get_center()
 printerr("Missing region "+str(action))
 failures+=1
 return Vector2(-1,-1)

func layout(g):
 g.hud.labels.clear();g.hud.clipped.clear()
 g.desk.draw()
 check(g.hud.clipped.is_empty(),"Clipped traffic text "+str(g.hud.clipped))
 for region in g.desk.regions:
  check(Rect2(Vector2.ZERO,g.size).encloses(region[0]),"Hit area outside "+str(g.size))

func run():
 var g=Game.new()
 g.hud.free();g.hud=Ink.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db={"types":{},"queueLimit":15}
 g.vis.textures.icons=ImageTexture.create_from_image(Image.create_empty(64,64,false,Image.FORMAT_RGBA8))
 g.session={"seat":0,"watch":false,"online":true,"players":[],"stress":false}
 g.state={"win":-1,"dead":false,"tick":17}
 for i in 12:g.session.players.append({"name":"Seat %d"%i})
 g.deck=Deck.new(g)
 var phases=[]
 for phase in Traffic.PHASES.slice(0,8):phases.append(plane(phase))
 phases.append(plane("unknown"))
 var legacy=site(50,0);legacy[34]={}
 var incomplete=site(51,0,"airport",[],12,0,"clear",false,100,10)
 g.units={20:site(20,0,"airport",phases,12,2,"landing",true),10:site(10,0,"carrier",[plane("ready")],3),30:site(30,0,"runway",[],1,1),50:legacy,51:incomplete,52:site(52,0,"airport",[],12,0,"clear",false,0),53:site(53,1),54:site(54,0,"worker")}
 var result=Traffic.collect(g.units,0)
 check(result.rows.size()==3 and result.rows[0].id==10,"Own valid facility count / deterministic order")
 check(result.counts==[2,1,1,1,1,1,1,1,1] and result.totals=={"assigned":10,"reserved":3,"limit":16,"free":3,"arrivals":3},"Incorrect reported occupancy or phases")
 check(result.rows[1].rally and Traffic.strip_label(result.rows[1].strip)=="Landing","Actual rally/runway labels")
 check(Traffic.filtered(result.rows,1).size()==2 and Traffic.filtered(result.rows,2).size()==1 and Traffic.filtered(result.rows,3).size()==2,"Incorrect filters")
 # The existing bottom roster retains its hover and ready-slot controls,
 # but the visible Traffic action routes solely to the private directory.
 g.selected=[20]
 var y=g.size.y-g.panel_y
 g.deck.queue_panel(g.units[20],20,y,219)
 var entry=Vector2(-1,-1)
 for item in g.deck.buttons:
  if item[1]==["airTraffic",20]:
   entry=item[0].get_center()
   check(item[2][0]=="flight","Existing roster hover removed")
 check(g.deck.buttons.any(func(item):return item[1]==["dispatch",20,470]),"Existing ready-slot UI removed")
 check(entry.x>0 and g.hud.labels.any(func(s):return "Traffic" in s),"Visible Traffic entry missing")
 var selected_before=g.selected.duplicate()
 g.selected=[30]
 g.desk.open_traffic(20)
 check(g.desk.page=="","Stale selected airport card opened the directory")
 g.selected=selected_before.duplicate()
 check(g.desk.traffic_source==null,"Closed dashboard populated cache")
 # The real command card's input path; no deployment action is clicked.
 var e=InputEventMouseButton.new()
 e.position=entry;e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT
 g.deck.press(e)
 check(g.desk.page=="airports","Roster button didn't open traffic")
 check(g.selected==selected_before,"Opening altered selection")
 layout(g)
 check(g.desk.current_traffic().totals.assigned==10,"Wrong modal aggregate")
 check(is_same(g.desk.traffic_source,g.units),"Current snapshot not cached")
 click(g,point(g,["traffic_filter",2]))
 check(g.desk.traffic_filter==2 and g.desk.current_traffic().rows.size()==3,"Filter altered overall counts")
 check(g.desk.traffic_rows.size()==1,"Arrival filter missing")
 var stale=point(g,["traffic_locate",20,0])
 g.units=g.units.duplicate();g.units[20]=site(20,0)
 click(g,stale)
 check(g.desk.page=="airports" and g.selected==selected_before,"Stale filter Locate acted")
 click(g,point(g,["traffic_filter",0]))
 stale=point(g,["traffic_locate",10,0])
 g.units=g.units.duplicate();g.units[10]=site(10,1,"carrier")
 click(g,stale)
 check(g.desk.page=="airports" and g.selected==selected_before,"Stale foreign Locate acted")
 click(g,point(g,["traffic_locate",30,0]))
 check(g.desk.page=="" and g.selected==[30] and g.focus==Vector2(30.,32.),"Locate did not focus own current facility")
 check(g.desk.traffic_source==null,"Closed directory retained source")
 key(g,KEY_F1);g.desk.manual_select(2)
 click(g,point(g,["page","airports"]))
 check(g.desk.page=="airports","F1 Production entry didn't open directory")
 stale=point(g,["traffic_locate",30,0])
 g.session.seat=1
 click(g,stale)
 check(g.desk.page=="airports" and g.selected==[30],"Stale cross-seat button acted")
 check(g.desk.current_traffic().rows.size()==2,"Cross-seat cache leak")
 g.session.seat=0;g.desk.receive({"tick":17,"correction":{"stable":12}},g.state)
 check(g.desk.page=="" and g.desk.traffic_source==null and g.desk.regions.is_empty(),"Correction did not invalidate directory")
 g.session.watch=true;g.desk.open_traffic()
 check(g.desk.page=="","Watcher opened private directory")
 g.session.watch=false;g.state.dead=true;g.desk.open_traffic()
 check(g.desk.page=="","Eliminated seat opened directory")
 g.state.dead=false;g.state.win=0;g.desk.open_traffic()
 check(g.desk.page=="","Finished match opened directory")
 g.state.win=-1;g.session.stress=true;g.desk.open_traffic()
 check(g.desk.page=="","Benchmark opened directory")
 g.session.stress=false
 g.units={}
 for i in 2000:g.units[i+1]=site(i+1,0,"worker")
 for i in 13:g.units[3010-i]=site(3010-i,0,"airport",[],12)
 for i in range(1,12):g.units[4000+i]=site(4000+i,i,"airport",[],12)
 g.desk.open_traffic()
 for resolution in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=resolution;layout(g)
  check(g.desk.current_traffic().rows.size()==13 and g.desk.current_traffic().totals.free==156,"Large fixture leaked or dropped facilities")
 click(g,point(g,["traffic_scroll",1]))
 check(g.desk.traffic_offset==6,"Next page wrong")
 key(g,KEY_RIGHT)
 check(g.desk.traffic_offset==12,"Keyboard paging wrong")
 click(g,point(g,["traffic_locate",3010,0]))
 check(g.selected==[3010] and g.desk.page=="","Final page wrong selection")
 check(g.writes.is_empty(),"Read-only directory issued commands")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if not failures:print("Pass: private airfield traffic phase and berth totals, visible roster/manual entry, filters, stale ownership, replay/observer guards, actual responsive 12-seat UI and 2,000 rows without orders")
 quit(int(failures>0))

func _init():run.call_deferred()
