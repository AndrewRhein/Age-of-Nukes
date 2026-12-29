extends RefCounted
## A bounded local record of the already visible own-seat civilian reports.
## No new backend fields, forecasts, enemy discovery, persistence or orders.
const PAGE="journal"
const LIMIT=128
const RECENT_LIMIT=512
const FILTERS=["All reports","Completions","Warnings","Unread"]
const CIVIC=["hq","townCenter","home","flats","office","farm","field","lumber","mine","oil","refinery","market","university","pipe","road","bridge"]
const STUDIES=["tools","agricultureII","agricultureIII","forestryII","forestryIII","miningII","miningIII","extractionII","extractionIII","sitePlanning","prefabrication","buildingCare","roadFreight","oceanManifests"]
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const AMBER=Color("f3b45f")
const GREEN=Color("88e2b9")
const INK=Color("0c1922fa")
const LINE=Color("38515b")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
var g
var desk_ref:WeakRef
var desk:
 get:return desk_ref.get_ref()
var entries:Array=[]
var retained={}
var seen={}
var scope:Array=[]
var latest_tick=-1
var unread=0
var filter=0
var offset=0
var entry:LineEdit
var query=""
var rows_per_page=6
var drawn_size=Vector2.ZERO
var drawn_scope:Array=[]
var revision=0
var drawn_revision=-1
var release=false

func _init(game,owner):g=game;desk_ref=weakref(owner)

func session_scope()->Array:
 return [int(g.session.get("seat",-1)),g.session.get("seed",null),g.session.get("online",false)]

func session_allowed()->bool:
 return g.page=="game" and g.session.has("seat") and int(g.session.get("seat",-1)) in range(12) and not g.watch.on() and not g.session.get("stress",false)

func available()->bool:
 return session_allowed() and not g.state.is_empty() and not g.state.get("dead",false) and int(g.state.get("win",-1))==-1 and not g.showing_menu and not g.chatting and g.results_tab<0 and not (g.deck and g.deck.tree_open)

func clear_history():
 entries.clear();retained.clear();seen.clear();scope=[];latest_tick=-1;unread=0
 offset=0;revision+=1;drawn_revision=-1

func reset():
 closed();clear_history();filter=0;release=false

func opened():
 if scope!=session_scope():clear_history();scope=session_scope()
 filter=0;offset=0;query="";drawn_size=Vector2.ZERO;drawn_scope=[]
 entry=LineEdit.new();entry.name="CityJournalSearch";entry.placeholder_text="Search civilian reports"
 entry.max_length=80;entry.clear_button_enabled=true
 entry.add_theme_font_size_override("font_size",14)
 entry.add_theme_stylebox_override("normal",g.skin(Color("192e3d"),LINE))
 entry.add_theme_stylebox_override("focus",g.skin(Color("192e3d"),GOLD))
 g.lens.add_child(entry)
 entry.text_changed.connect(func(value):query=value;offset=0;revision+=1;desk.regions.clear())
 position_input()
 # Focus remains optional: arrows/Page keys work unless typing in the
 # native search field. No text is ever sent to the match service.

func closed():
 if is_instance_valid(entry):
  entry.release_focus()
  if entry.get_parent():entry.get_parent().remove_child(entry)
  entry.queue_free()
 entry=null;query="";offset=0;drawn_size=Vector2.ZERO;drawn_scope=[];drawn_revision=-1

func bounds()->Rect2:
 var w=minf(870.,g.size.x-32.)
 var h=minf(470.,g.size.y-36.)
 return Rect2((g.size-Vector2(w,h))*.5,Vector2(w,h))

func position_input():
 if not is_instance_valid(entry):return
 var r=bounds()
 entry.position=r.position+Vector2(18,78)
 entry.size=Vector2(maxf(135.,r.size.x-266.),33)

func badge()->int:
 if not available() or scope!=session_scope():return 0
 return unread

static func number(v:Variant)->bool:
 return (v is int or v is float) and is_finite(float(v))

static func event_type(a:Dictionary,types:Dictionary)->String:
 var k=a.get("k","")
 var kind=a.get("kind","")
 if not k is String or not types.has(k):return ""
 if kind=="study" and k in STUDIES:return "study"
 if kind=="built" and k in CIVIC:return "built"
 if kind in ["base","lost"] and k in CIVIC:return "warning"
 if kind=="worker" and k=="worker":return "warning"
 # Team pings, troops, military studies/buildings and strategic reports
 # stay in the ordinary live feed; nothing new is inferred from them.
 return ""

static func event_title(a:Dictionary,types:Dictionary)->String:
 var name=str(types.get(a.k,{}).get("name",a.k))
 match a.kind:
  "built":return name+" complete"
  "study":return name+" researched"
  "worker":return "Workers reported in danger"
  "lost":return "Pipeline severed" if a.k=="pipe" else name+" lost"
  "base":return name+" reported in danger"
 return ""

func observe(packet:Dictionary):
 # This hook runs before main assigns the incoming state; validate the
 # actual new packet's session/end status, not the previous snapshot.
 if not session_allowed() or packet.get("dead",false) or int(packet.get("win",-1))!=-1 or packet.get("report",[]):
  clear_history();return
 var next_scope=session_scope()
 var raw_tick=packet.get("tick",-1)
 if not number(raw_tick) or raw_tick!=floor(raw_tick) or raw_tick<0:return
 var tick=int(raw_tick)
 if scope!=next_scope or packet.has("correction") or latest_tick>tick:
  clear_history();scope=next_scope
 latest_tick=tick
 for old in seen.keys():
  if tick-int(seen[old])>=100:seen.erase(old)
 var incoming=packet.get("dispatch",[])
 if not incoming is Array or incoming.is_empty() or not g.db is Dictionary:return
 var types=g.db.get("types",{})
 var edge=int(g.vis.mapn) if g.vis else 0
 if edge<=0:return
 var changed=false
 for raw in incoming:
  if not raw is Dictionary:continue
  var category=event_type(raw,types)
  if category.is_empty():continue
  var t=raw.get("t",-1)
  var x=raw.get("x",-1);var y=raw.get("y",-1)
  if not number(t) or t!=floor(t) or t<0 or t>tick or tick-t>=100 or not number(x) or not number(y) or x<0 or y<0 or x>=edge or y>=edge:continue
  var key=JSON.stringify([raw.kind,raw.k,int(t),float(x),float(y)])
  if retained.has(key) or seen.has(key):continue
  seen[key]=int(t)
  var record={"id":key,"category":category,"kind":raw.kind,"title":event_title(raw,types),"t":int(t),"x":float(x),"y":float(y),"read":false}
  entries.append(record);retained[key]=record;unread+=1;changed=true
 # The engine sends up to eight events per snapshot; also bound dedupe
 # metadata independently under an unusually dense local report stream.
 if seen.size()>RECENT_LIMIT:
  var seen_keys=seen.keys();seen_keys.sort_custom(func(a,b):return seen[a]<seen[b] or seen[a]==seen[b] and a<b)
  for i in seen_keys.size()-RECENT_LIMIT:seen.erase(seen_keys[i])
 if changed:
  entries.sort_custom(func(a,b):return a.t>b.t or a.t==b.t and a.id>b.id)
  while entries.size()>LIMIT:
   var removed=entries.pop_back();retained.erase(removed.id);unread-=int(not removed.read)
  revision+=1
  if desk.page==PAGE:desk.regions.clear()

func set_filter(which:int):
 if which<0 or which>=FILTERS.size():return
 filter=which;offset=0;revision+=1;desk.regions.clear()

func matching()->Array:
 if scope!=session_scope():return []
 var words=query.to_lower().strip_edges().split(" ",false)
 var result=[]
 for a in entries:
  if filter==1 and a.category=="warning" or filter==2 and a.category!="warning" or filter==3 and a.read:continue
  var hay=(a.title+" "+a.category+" "+str(a.kind)).to_lower()
  if not Array(words).all(func(word):return word in hay):continue
  result.append(a)
 return result

func scroll(direction:int):
 if not available() or desk.page!=PAGE:return
 var n=matching().size()
 offset=clampi(offset+direction*rows_per_page,0,maxi(0,ceili(float(n)/rows_per_page)-1)*rows_per_page)
 revision+=1;desk.regions.clear()

func mark_read(id:String):
 if not available() or desk.page!=PAGE or scope!=session_scope():return
 var record=retained.get(id,{})
 if record.is_empty() or record.read:return
 record.read=true;unread=maxi(0,unread-1);revision+=1;desk.regions.clear()

func mark_all():
 if not available() or desk.page!=PAGE or scope!=session_scope():return
 for record in entries:record.read=true
 unread=0;revision+=1;desk.regions.clear()

func locate(id:String):
 if not available() or desk.page!=PAGE or scope!=session_scope():return
 var record=retained.get(id,{})
 if record.is_empty() or not matching().any(func(x):return x.id==id):return
 var pos=Vector2(record.x,record.y)
 if pos.x<0 or pos.y<0 or pos.x>=g.vis.mapn or pos.y>=g.vis.mapn:return
 mark_read(id)
 desk.toggle(PAGE);release=true
 # Historical coordinate from an already received report, not a live
 # object target. No selection change or command packet.
 g.focus=pos;g.move_camera()

func key(e:InputEventKey)->bool:
 if not available():desk.toggle(PAGE);return true
 if e.keycode==KEY_ESCAPE:desk.toggle(PAGE);return true
 if e.keycode in [KEY_PAGEUP,KEY_PAGEDOWN]:scroll(-1 if e.keycode==KEY_PAGEUP else 1)
 if e.keycode==KEY_F and e.ctrl_pressed and is_instance_valid(entry):entry.grab_focus()
 return true

func mouse(e:InputEventMouseButton)->bool:
 if release and e.button_index==MOUSE_BUTTON_LEFT:
  release=false
  if not e.pressed:return true
 if desk.page!=PAGE:return false
 if not available():desk.toggle(PAGE);return true
 if not e.pressed:return true
 if drawn_size!=g.size or drawn_scope!=session_scope() or drawn_revision!=revision:return true
 if e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  scroll(-1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else 1);return true
 if e.button_index!=MOUSE_BUTTON_LEFT:return true
 release=true
 for region in desk.regions:
  if not region[0].has_point(e.position):continue
  var action=region[1]
  match action[0]:
   "page":desk.toggle(action[1])
   "journal_all_read":mark_all()
   "journal_filter":set_filter(int(action[1]))
   "journal_scroll":scroll(int(action[1]))
   "journal_read":mark_read(str(action[1]))
   "journal_locate":locate(str(action[1]))
  break
 return true

func game_time(t:int)->String:
 var seconds=t/10
 return "%02d:%02d"%[seconds/60,seconds%60]

func panel():
 if not available():desk.toggle(PAGE);return
 if scope!=session_scope():clear_history();scope=session_scope()
 drawn_size=g.size;drawn_scope=session_scope();drawn_revision=revision
 position_input()
 var r=bounds();var x=r.position.x+18;var y=r.position.y;var w=r.size.x-36.;var h=r.size.y
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(r.position.x,y,r.size.x,h,INK);g.hud.draw_rect(r,LINE,false,1.)
 g.box(r.position.x,y,r.size.x,2,GOLD)
 desk.label("City Journal",x,y+36,w-250,GOLD,27,TITLE)
 desk.button(Rect2(x+w-239,y+12,112,28),"Needs",["page","needs"])
 desk.button(Rect2(x+w-120,y+12,120,28),"Close Esc",["page",PAGE])
 desk.label("%d observed reports · %d unread · current session only (not a complete match log)"%[entries.size(),unread],x,y+65,w,TEXT,14)
 desk.button(Rect2(x+w-213,y+78,213,33),"Mark all read",["journal_all_read"],false,13)
 var fw=(w-15.)/4.
 for i in FILTERS.size():desk.button(Rect2(x+i*(fw+5.),y+120,fw,28),FILTERS[i],["journal_filter",i],i==filter,13)
 var list=matching()
 rows_per_page=maxi(1,mini(8,floori((h-213.)/36.)))
 offset=clampi(offset,0,maxi(0,ceili(float(list.size())/rows_per_page)-1)*rows_per_page)
 if list.is_empty():desk.label("No matching observed civilian reports.",x+7,y+180,w-14,DIM,15)
 for i in range(offset,mini(offset+rows_per_page,list.size())):
  var record=list[i]
  var yy=y+160+(i-offset)*36.
  var color=AMBER if record.category=="warning" else GREEN
  g.box(x,yy,w,32,Color("172c37") if i%2==0 else Color("10222c"))
  g.box(x,yy,3,32,color)
  desk.label(game_time(record.t),x+9,yy+21,83,DIM,13)
  desk.label("NEW" if not record.read else "Read",x+94,yy+21,52,GOLD if not record.read else DIM,12)
  desk.label(record.title,x+151,yy+21,w-357,color,14)
  if not record.read:desk.button(Rect2(x+w-191,yy+3,94,26),"Mark read",["journal_read",record.id],false,12)
  desk.button(Rect2(x+w-89,yy+3,81,26),"Locate",["journal_locate",record.id])
 var fy=y+h-42
 if offset>0:desk.button(Rect2(x,fy,82,27),"‹ Prev",["journal_scroll",-1])
 if offset+rows_per_page<list.size():desk.button(Rect2(x+88,fy,82,27),"Next ›",["journal_scroll",1])
 desk.label("%d–%d / %d"%[offset+1 if list.size() else 0,mini(offset+rows_per_page,list.size()),list.size()],x+177,fy+19,110,DIM,12)
 desk.label("Historical location only · read status does not mute live alerts",x+291,fy+19,w-291,DIM,12)
