extends SceneTree
const Needs=preload("res://economy_needs.gd")
const Deck=preload("res://command.gd")

class Game extends "res://main.gd":
 var writes=[]
 var refreshes=0
 var saved=ConfigFile.new()
 var save_count=0
 var real_menu=false
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data.duplicate(true))
 func refresh():
  refreshes+=1
  if real_menu:super.refresh()
 func move_camera():pass
 func save_profile():
  save_count+=1
  Needs.write(saved,economy_needs_on)

class Art:
 var textures={}
 var mapn=208
 var base_palette=[]
 func _init():
  var image=Image.create_empty(256,256,false,Image.FORMAT_RGBA8)
  var texture=ImageTexture.create_from_image(image)
  textures={"icons":texture,"flags":texture,"shared":texture}
  for _i in 12:base_palette.append(Color.WHITE)

class Ink:
 var labels=[]
 var clipped=[]
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_line(_a,_b,_c,_w=1.):pass
 func draw_texture_rect(_texture,_r,_tile=false,_color=Color.WHITE):pass
 func draw_texture_rect_region(_texture,_r,_src,_color=Color.WHITE):pass
 func draw_string(font,pt,value,align,width,fs,color):
  labels.append([str(value),color])
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width+.1:clipped.append([value,width,pt])
 func draw_multiline_string(_font,_pt,value,_align,_width,_fs,_lines,_color):labels.append([str(value),Color.WHITE])
 func queue_redraw():pass
 func clear_ink():labels.clear();clipped.clear()

var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)

func row(id,k="worker",seat=0,job="idle",notice="",hp=100,left=0,queue=[],report={}):
 var u=[]
 u.resize(37)
 u[0]=id;u[1]=k;u[2]=seat;u[3]=float(id%100);u[4]=32.;u[7]=hp;u[8]=100;u[9]=left
 u[15]=job;u[17]=[];u[18]=queue;u[21]=0;u[22]=-1;u[26]=-1;u[28]="";u[30]=[];u[31]=notice;u[34]=report;u[36]=0
 return u
func repeat(status,target=10,workers=4,queued=0):
 return {"repeat":{"status":status,"target":target,"workers":workers,"queued":queued}}
func fixture():
 var units={
 1:row(1),2:row(2,"worker",0,"gather"),3:row(3,"worker",0,"build","Route blocked"),
 4:row(4),5:row(5,"worker",1),6:row(6,"worker",0,"idle","",0),
 20:row(20,"hq",0,"idle","",100,0,[["worker",0]],repeat("Off",0)),
 21:row(21,"townCenter",0,"idle","",100,0,[],repeat("Worker exit blocked")),
 22:row(22,"hq",0,"idle","",100,0,[],repeat("Waiting for resources")),
 23:row(23,"hq",0,"idle","",100,0,[],repeat("Population full")),
 24:row(24,"hq",0,"idle","",100,0,[["rifle",0]],repeat("Waiting for queue exit")),
 25:row(25,"hq",0,"idle","",100,0,[],repeat("Waiting for resources",4)),
 26:row(26,"hq",0,"idle","",100,0,[],repeat("Waiting for existing orders")),
 27:row(27,"townCenter",1,"idle","",100,0,[],repeat("Waiting for resources")),
 28:row(28,"townCenter",0,"idle","",0,0,[],repeat("Waiting for resources")),
 29:row(29,"townCenter",0,"idle","",100,0,[],{"repeat":repeat("Waiting for resources").repeat,"district":{"kind":"districtHousing","left":50}}),
 30:row(30,"home",0,"idle","",100,40),
 31:row(31,"flats",1,"idle","",100,40),
 32:row(32,"camp",0,"idle","",100,0,[["rifle",0]],repeat("Worker exit blocked")),
 33:row(33,"hq",0,"idle","",100,40,[],repeat("Worker exit blocked"))
 }
 units[4][30]=[[4,4]]
 return units
func stateful(tick=0):
 return {"tick":tick,"win":-1,"dead":false,"used":8,"pending":2,"cap":10,
 "stock":[5,400,400,400,400],"researchPrices":{"worker":[40]},
 "flow":0,"breaks":[],"finances":{"rate":30,"housing":30},"era":0,"pause":false,"speed":1,
 "god":false,"dispatch":[],"chat":[]}
func key(g,k,ctrl=false):
 var e=InputEventKey.new();e.keycode=k;e.pressed=true;e.ctrl_pressed=ctrl
 g._unhandled_input(e)
func click_at(g,pt,shift=false,ctrl=false):
 var e=InputEventMouseButton.new()
 e.position=pt;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true;e.shift_pressed=shift;e.ctrl_pressed=ctrl
 g._unhandled_input(e)
func click(g,action):
 g.desk.draw()
 for r in g.desk.regions:
  if r[1]==action:
   click_at(g,r[0].get_center())
   return true
 return false
func show_needs(g):
 g.desk.page=""
 g.deck.buttons=[[Rect2(0,0,22,24),["resource",5],[],true]]
 click_at(g,Vector2(10,10),true)
 check(g.desk.page=="needs","Actual Shift-click Population did not open needs")
func assert_fit(g):
 g.hud.clear_ink();g.desk.draw()
 check(g.hud.clipped.is_empty(),"Modal label clipped: "+str(g.hud.clipped))
 for r in g.desk.regions:check(Rect2(Vector2.ZERO,g.size).encloses(r[0]),"Modal button outside window")
func find_button(g,text):
 for c in g.ui.get_children():
  if c is Button and c.text==text:return c
 return null

func check_targets():
 # Higher-priority rows can arrive after lower-priority rows. Only the
 # winning group survives, in packet order, using the live objects.
 var rows={7:row(7,"worker",0,"gather"),6:row(6),4:row(4,"home",0,"idle","",100,20),
  3:row(3),2:row(2,"flats",0,"idle","",100,12),1:row(1,"home",1,"idle","",100,40)}
 var targets=Needs.for_action(rows,0,"capacity")
 check(targets.counts==Needs.collect(rows,0) and targets.rows==[rows[4],rows[2]],"Housing must replace earlier worker candidates")
 rows[4][9]=0;rows[2][7]=0
 targets=Needs.for_action(rows,0,"capacity")
 check(targets.rows==[rows[6],rows[3]],"Live idle fallback after completion and loss")
 rows[6][30]=[[12,12]];rows[3][31]="Waiting for field supplies"
 targets=Needs.for_action(rows,0,"capacity")
 check(targets.rows==[rows[7],rows[6],rows[3]] and is_same(targets.rows[0],rows[7]),"Fallback must include all live own workers")
 check(Needs.for_action(rows,0,"field_supplies").rows==[rows[3]],"Field wait lost or counted as idle")
 rows[3][2]=1;rows[7][7]=0;rows[6][2]=NAN
 rows[8]=[];rows[9]=null
 targets=Needs.for_action(rows,0,"capacity")
 check(targets.rows.is_empty() and targets.counts==Needs.summary(),"Stale or malformed target retained")

func _init():run.call_deferred()
func run():
 check_targets()
 var units=fixture()
 var counts=Needs.collect(units,0)
 check(counts=={"workers":4,"idle":1,"blocked":1,"housing":2,"exit":2,"supplies":2,"population":1,"field_supplies":0},"Actual category facts not deduplicated: "+str(counts))
 var empty=Needs.summary()
 var rival=Needs.collect(units,1)
 check(rival.workers==1 and rival.idle==1 and rival.housing==1 and rival.supplies==1 and rival.exit==0,"Seat isolation failed")
 var tracker=Needs.new()
 var s=stateful()
 for t in [0,0,1,11]:
  s.tick=t;tracker.update(counts,s,0,500,[40])
  check(tracker.badge==0,"Transient condition raised alert")
 s.tick=12;tracker.update(counts,s,0,500,[40])
 check(tracker.badge==5 and tracker.current.full and not tracker.current.match_cap and tracker.current.missing==["35 Food"],"Persistent alert/actual quote incorrect")
 # Same snapshot callbacks don't enqueue additional alerts or increment count.
 tracker.update(counts,s,0,500,[40]);check(tracker.badge==5,"Same tick duplicated alerts")
 s.stock[0]=40;s.tick=13;tracker.update(counts,s,0,500,[40])
 check(tracker.badge==4 and tracker.current.supplies==0,"A stale resource report lingered after current stock was sufficient")
 s.stock[0]=0;s.tick=14;tracker.update(counts,s,0,500,[40])
 check(tracker.badge==4,"Reappearing resource alert flickered")
 s.tick=26;tracker.update(counts,s,0,500,[40]);check(tracker.badge==5,"New persistent shortage missing")
 s.used=5;s.pending=0;s.tick=27;tracker.update(counts,s,0,500,[40])
 check(tracker.badge==4 and not tracker.current.full and tracker.current.population==0,"Stale population warning survived free slots")
 tracker.update(rival,s,1,500,[40]);check(tracker.badge==0 and tracker.seat==1,"Seat switch retained previous alerts")
 s.tick=2;tracker.update(counts,s,0,500,[40],true);check(tracker.badge==0,"Replay correction retained prior alerts")
 var malformed=row(100,"townCenter",0,"idle","",100,0,[],{"district":null,"repeat":null})
 check(Needs.mask(malformed)==0 and Needs.mask([])==0 and Needs.mask(row(101,"hq",0,"idle","",100,0,[["worker",null]]))==0,"Legacy/malformed row manufactured a warning")
 var only=Needs.describe(counts,stateful(),10,[])
 check(only.match_cap and only.missing.is_empty() and only.supplies==2,"Reported shortage and actual match cap unavailable without price")
 check(Needs.describe(empty,stateful(),500,[999]).supplies==0,"Low stock without actual demand manufactured shortage")
 var cfg=ConfigFile.new()
 check(Needs.read(cfg),"Legacy preference should enable badge")
 cfg.set_value("options","economy_needs","false");check(Needs.read(cfg),"Malformed preference should default safely")
 Needs.write(cfg,false);check(not Needs.read(cfg),"Explicit local preference did not roundtrip")

 var g=Game.new()
 var old_hud=g.hud;old_hud.free()
 # Main is in the tree so the actual Options and in-match menu can create
 # real Controls; the drawing fixture measures real repository fonts.
 var canvas=Node2D.new()
 g.hud=canvas
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,canvas]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.hud=Ink.new();g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"seat":0,"watch":false,"online":true,"civicReview":true,"stress":false,"popLimit":500,"players":[]}
 for i in 12:g.session.players.append({"name":"Seat %d"%i,"civ":i%4})
 g.state=stateful();g.deck=Deck.new(g);g.units=units
 g.deck.update_data()
 check(g.desk.needs.current.idle==1 and g.desk.needs_badge()==0,"Real deck snapshot pass did not feed summary")
 g.state.tick=12;g.deck.update_data();check(g.desk.needs_badge()==5,"Real deck didn't sustain badge")
 # Preserve the existing red population readout independently of the
 # new local badge, and keep all population click variants.
 g.hud.clear_ink();g.deck.top_strip()
 var population=g.deck.buttons.filter(func(b):return b[1]==["resource",5])[0]
 check("Shift-click: economy needs (5)" in population[2][2],"Population badge tooltip missing")
 var pop_before=g.hud.labels.filter(func(l):return l[0]=="8 / 10")
 check(pop_before.size()==1 and pop_before[0][1]==g.deck.OUT,"Existing full-population warning disappeared")
 click_at(g,population[0].get_center(),true)
 check(g.desk.page=="needs","Actual rendered Population control didn't open Needs")
 assert_fit(g)
 check(g.hud.labels.any(func(l):return "2 repeat sites" in l[0])==false and g.hud.labels.any(func(l):return "1 repeat site waiting" in l[0]),"Capacity warning did not dedupe repeat waiting status")
 check(g.hud.labels.any(func(l):return "35 Food" in l[0]),"Actual price shortage not visible")
 for id in [29,30,29]:
  check(click(g,["need","capacity"]) and g.selected==[id],"Housing locator did not cycle own sites")
  show_needs(g)
 # After the panel opens, both housing jobs finish. The next click
 # must take the idle fallback, then a busy worker when idle work ends.
 units[29][34].district.left=0;units[30][9]=0
 check(click(g,["need","capacity"]) and g.selected==[1],"Capacity lost live idle fallback")
 show_needs(g)
 units[1][15]="gather"
 check(click(g,["need","capacity"]) and g.selected==[2],"Capacity lost live busy fallback or cursor order")
 units[1][15]="idle";units[29][34].district.left=50;units[30][9]=40
 show_needs(g)
 check(click(g,["need","idle"]) and g.selected==[1],"Idle selector did not select own live idle worker")
 show_needs(g)
 check(click(g,["need","blocked"]) and g.selected==[3],"Blocked worker locator incorrect")
 for id in [20,21,20]:
  show_needs(g);check(click(g,["need","exit"]) and g.selected==[id],"Civilian exit locator skipped/crossed site")
 for id in [22,29,22]:
  show_needs(g);check(click(g,["need","supplies"]) and g.selected==[id],"Supplies locator skipped/crossed site")
 show_needs(g);g.desk.draw()
 var stale=Vector2.ZERO
 for r in g.desk.regions:
  if r[1]==["need","supplies"]:stale=r[0].get_center()
 g.state.stock[0]=100
 click_at(g,stale)
 check(g.selected==[22] and g.desk.page=="needs","A stale supplies warning selected a now-funded site")
 g.desk.draw()
 check(not g.desk.regions.any(func(r):return r[1]==["need","supplies"]),"Resolved shortage remained actionable")
 # The match cap never suggests adding housing.
 g.session.popLimit=10;g.deck.update_data();g.desk.draw()
 check(g.hud.labels.any(func(l):return "match cap" in l[0]),"Actual match cap wasn't distinguished")
 check(click(g,["need","capacity"]) and g.desk.page=="workers","Match cap didn't open workforce instead of choosing housing")
 check(click(g,["page","needs"]) and g.desk.page=="needs","Workforce Needs tab missing")
 key(g,KEY_ESCAPE);check(g.desk.page=="","Escape did not close")
 key(g,KEY_B,true);check(g.desk.page=="workers","Existing workforce hotkey changed");key(g,KEY_ESCAPE)

 # Actual menu and preference toggle do not alter core pop feedback.
 g.set_economy_needs(false)
 check(not g.economy_needs_on and not Needs.read(g.saved) and not g.economy_needs_collecting() and g.desk.needs_badge()==0,"Off preference did not stop passive collection")
 g.hud.clear_ink();g.deck.buttons.clear();g.deck.top_strip()
 check(g.hud.labels.filter(func(l):return l[0]=="8 / 10")==pop_before,"Off preference hid the original population warning")
 g.state.pause=true
 show_needs(g);assert_fit(g);check(g.economy_needs_collecting() and g.desk.needs_badge()==0 and g.desk.needs.current.idle==1,"Manual needs view unavailable while alerts Off and paused")
 g.state.pause=false
 key(g,KEY_ESCAPE)
 g.real_menu=true;g.showing_menu=true;g.ui_tag="";g.refresh()
 var menu_toggle=find_button(g,"Economy alerts   Off")
 check(menu_toggle!=null,"Actual in-match preference button missing")
 if menu_toggle:menu_toggle.pressed.emit()
 check(g.economy_needs_on and Needs.read(g.saved) and find_button(g,"Economy alerts   On")!=null,"Actual menu preference did not persist/refresh")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"In-match menu outside 1024x600")
 g.showing_menu=false;g.real_menu=false
 g.options_ui()
 var option=false
 for c in g.ui.get_children():
  if c is Label and c.text=="Economy alerts":option=true
  check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)) and c.position.y>=g.size.y*.5-256 and c.position.y+c.size.y<=g.size.y*.5+256,"Options overflow at 1024x600 or outside original panel frame")
 check(option,"Home Options lacks local alerts choice")
 g.page="game";g.clear();g.session.popLimit=500

 # Stale removed, changed team and spectator clicks never select/issue.
 g.state.stock[0]=0;show_needs(g);g.desk.draw()
 stale=Vector2.ZERO
 for r in g.desk.regions:
  if r[1]==["need","blocked"]:stale=r[0].get_center()
 g.units=g.units.duplicate();g.units.erase(3)
 var selected_before=g.selected.duplicate()
 click_at(g,stale)
 check(g.selected==selected_before and g.desk.page=="needs","Stale removed worker accepted click")
 g.session.seat=1;g.desk.draw()
 check(g.desk.needs.current.idle==1 and g.desk.needs.seat==1 and g.desk.needs_badge()==0,"New seat saw prior warning data")
 g.session.watch=true;g.desk.draw()
 check(g.desk.page=="" and g.desk.needs_badge()==0 and g.desk.regions.is_empty(),"Observer retained private modal/indicator")
 g.session.watch=false;g.state.dead=true
 g.desk.toggle("needs");check(g.desk.page=="","Eliminated player opened needs")
 g.state.dead=false;g.state.win=0;g.desk.toggle("needs");check(g.desk.page=="","Finished player opened needs")
 g.state.win=-1;g.session.seat=0;g.session.stress=true;g.desk.toggle("needs");check(g.desk.page=="","Benchmark opened private needs")
 g.session.stress=false;g.units={}
 for i in 2000:
  var u=row(i+100,"worker",0,"idle" if i%4==0 else "blocked" if i%4==1 else "gather")
  g.units[u[0]]=u
 for i in 2000:
  var u=row(i+5000,"worker",1)
  g.units[u[0]]=u
 g.state=stateful(50);g.state.used=2000;g.state.pending=0;g.state.cap=2000;g.session.popLimit=2000
 g.deck.update_data();g.state.tick=62;g.deck.update_data()
 check(g.desk.needs.current.workers==2000 and g.desk.needs.current.idle==500 and g.desk.needs.current.blocked==500 and g.desk.needs_badge()==3,"Large mixed-seat snapshot counts wrong")
 show_needs(g);assert_fit(g)
 check(click(g,["need","idle"]) and g.selected.size()==500,"Large selection incorrect")
 check(g.writes.is_empty(),"Economy needs sent a game order")
 g.queue_free();await process_frame
 if not failures:print("Pass: persistent deduped economic alerts, exact demand/cap, actual compact needs tab, settings and safe own-seat clicks, 4,000 rows/12 seats and no orders")
 quit(int(failures>0))
