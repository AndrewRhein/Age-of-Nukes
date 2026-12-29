extends SceneTree
const Journal=preload("res://city_journal.gd")
const Deck=preload("res://command.gd")
class Game extends "res://main.gd":
 var writes=[]
 var moved=0
 func _ready():pass
 func _process(_dt):pass
 func send(p):writes.append(p)
 func refresh():pass
 func move_camera():moved+=1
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
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var bytes=PackedByteArray()
var inbox=[]
var g
func _initialize():call_deferred("run")
func check(ok,why):
 if not ok:failures+=1;printerr("CITY JOURNAL QA: "+why)
func pump():
 if socket==null:
  if server.is_connection_available():socket=server.take_connection()
  return
 socket.poll()
 if socket.get_available_bytes()>0:
  var result=socket.get_data(socket.get_available_bytes())
  if result[0]==OK:bytes.append_array(result[1])
 while bytes.find(10)>=0:
  var end=bytes.find(10);var raw=bytes.slice(0,end).get_string_from_utf8();bytes=bytes.slice(end+1)
  var p=JSON.parse_string(raw)
  if p is Dictionary:inbox.append(p)
func feed(p):
 if p.has("tick") and p.has("dispatch"):
  g.desk.receive(p,g.state);g.state=p.duplicate(true)
func read(predicate:Callable,seconds=20.):
 var end=Time.get_ticks_msec()+int(seconds*1000)
 while Time.get_ticks_msec()<end:
  pump()
  while not inbox.is_empty():
   var p=inbox.pop_front()
   if p.has("error"):check(false,"actual bridge: "+str(p.error));return {}
   if p.has("units"):feed(p)
   if predicate.call(p):return p
  await process_frame
 check(false,"actual local TCP reply timed out");return {}
func request(p):
 socket.put_data((JSON.stringify(p)+"\n").to_utf8_buffer())
func key(code,ctrl=false,shift=false):
 var e=InputEventKey.new();e.keycode=code;e.pressed=true;e.ctrl_pressed=ctrl;e.shift_pressed=shift;g._unhandled_input(e)
func point(action):
 g.desk.draw()
 for r in g.desk.regions:
  if r[1]==action:return r[0].get_center()
 return Vector2(-1,-1)
func click(p):
 if p.x<0:check(false,"missing native hit area");return
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=down;g._unhandled_input(e)
func open_needs():
 if g.desk.page!="":key(KEY_ESCAPE)
 key(KEY_B,true);click(point(["page","needs"]))
 check_needs_footer()
 click(point(["page",Journal.PAGE]))
 check(g.desk.page==Journal.PAGE and is_instance_valid(g.desk.journal.entry),"visible Needs entry failed")
func check_needs_footer():
 var old=g.size
 for v in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=v;g.hud.clipped.clear();g.desk.draw()
  var budget=Rect2();var journal=Rect2()
  for r in g.desk.regions:
   if r[1]==["page","budget"]:budget=r[0]
   if r[1]==["page",Journal.PAGE]:journal=r[0]
  check(budget.has_area() and journal.has_area() and not budget.intersects(journal),"Budget/Journal footer missing or overlapping at "+str(v))
  check(g.hud.clipped.is_empty(),"Needs footer text clipped at "+str(v)+": "+str(g.hud.clipped))
 g.size=old
func test_bounds():
 for v in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(v);g.size=v;g.hud.clipped.clear();g.desk.draw()
  check(g.hud.clipped.is_empty(),"clipped report at %s: %s"%[v,g.hud.clipped])
  for r in g.desk.regions:check(Rect2(Vector2.ZERO,v).encloses(r[0]),"hit area outside viewport")
  check(Rect2(Vector2.ZERO,v).encloses(g.desk.journal.entry.get_global_rect()),"native search outside viewport")
 g.size=Vector2(1024,600);root.size=Vector2i(g.size)
func test_packet(tick:int,events:Array,extra:Dictionary={}):
 var p={"tick":tick,"win":-1,"dead":false,"dispatch":events}
 p.merge(extra,true);g.desk.journal.observe(p)
func place_civic(kind:String,hq:Array,workers:Array,sequence:int):
 var spot={}
 for radius in [9,12,16,20,24]:
  for angle in 12:
   sequence+=1
   request({"op":"check","request":sequence,"k":kind,"x":hq[3]+cos(angle*PI/6)*radius,"y":hq[4]+sin(angle*PI/6)*radius})
   var reply=await read(func(p):return p.get("check","")==kind and p.get("request",-1)==sequence)
   if reply.get("valid",false) and not reply.get("uncertain",true):spot=reply;break
  if not spot.is_empty():break
 if spot.is_empty():check(false,"no real placement for "+kind);return {}
 request({"op":"command","data":{"kind":"build","what":kind,"ids":workers,"x":roundi(spot.x*100),"y":roundi(spot.y*100),"target":0}})
 var place=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>9 and u[1]==kind and u[2]==0 and u[9]>0))
 if place.is_empty():return {}
 var row=place.units.filter(func(u):return u.size()>9 and u[1]==kind and u[2]==0 and u[9]>0)[0]
 return {"id":int(row[0]),"sequence":sequence}
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 g=Game.new();g.hud.free();g.hud=Ink.new();g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Deck.new(g)
 g.add_child(g.lens);root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 if server.listen(0,"127.0.0.1")!=OK:check(false,"local listen");finish();return
 var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 # The release gate bakes the actual current engine roster. Sparse source
 # checkouts may lack the new paid research metadata in the tracked atlas;
 # use the exact actual engine definitions in this test fixture only.
 var roster_out=[]
 var roster_path=ProjectSettings.globalize_path("res://engine/roster.mjs")
 var js="const {types}=await import(process.argv[1]); console.log(JSON.stringify(Object.fromEntries(Object.entries(types).filter(([k,v])=>v.municipal||v.freightResearch))))"
 var roster_code=OS.execute(node,["--input-type=module","-e",js,roster_path],roster_out,true)
 var studies=JSON.parse_string("".join(roster_out)) if roster_code==0 else null
 var approved=["sitePlanning","prefabrication","buildingCare","roadFreight","oceanManifests"]
 check(studies is Dictionary and studies.size()==5,"actual civilian studies source catalog not found")
 if not studies is Dictionary:finish();return
 for k in approved:
  check(studies.has(k) and (studies[k].get("municipal",false) or studies[k].get("freightResearch",false)),"unexpected non-civilian study "+k)
  if studies.has(k):
   if not g.db.types.has(k):g.db.types[k]=studies[k]
   check(Journal.event_type({"kind":"study","k":k},g.db.types)=="study","actual new civilian study not classified: "+k)
 check(Journal.event_type({"kind":"study","k":"guns"},g.db.types)=="","unrelated research classified as civilian")
 var token="city-journal-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by City Journal QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+15000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"local bridge connection");finish();return
 await read(func(p):return p.get("token","")==token)
 request({"op":"solo","name":"Journal QA","civ":3,"level":0,"map":0,"size":0,"count":2,"resources":3,"seed":194,"reveal":2,"pop":200,"era":1,"speed":2,"victory":"conquest","minutes":30})
 var init=await read(func(p):return p.has("init"))
 if init.is_empty():finish();return
 g.session=init.duplicate(true);g.session.seat=0;g.session.watch=false;g.session.stress=false;g.vis.mapn=int(init.get("n",208))
 request({"op":"speed","speed":2,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():finish();return
 var hq=[];var workers=[];var farm=[]
 for u in opening.units:
  if u[2]==0 and u[1]=="hq":hq=u
  if u[2]==0 and u[1]=="worker":workers.append(int(u[0]))
  if u[2]==0 and u[1]=="farm":farm=u
 if hq.is_empty() or farm.is_empty() or workers.is_empty():check(false,"actual civilian opening missing");finish();return
 request({"op":"command","data":{"kind":"train","what":"agricultureII","ids":[int(farm[0])],"x":0,"y":0,"target":0}})
 var queue=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>18 and u[0]==farm[0] and u[18] is Array and not u[18].is_empty() and u[18][0][0]=="agricultureII"))
 if queue.is_empty():finish();return
 var spot={};var sequence=0
 for radius in [7,10,13,16]:
  for a in 12:
   sequence+=1;request({"op":"check","request":sequence,"k":"home","x":hq[3]+cos(a*PI/6)*radius,"y":hq[4]+sin(a*PI/6)*radius})
   var reply=await read(func(p):return p.get("check","")=="home" and p.get("request",-1)==sequence)
   if reply.get("valid",false) and not reply.get("uncertain",true):spot=reply;break
  if not spot.is_empty():break
 if spot.is_empty():check(false,"no real placement tile");finish();return
 request({"op":"command","data":{"kind":"build","what":"home","ids":workers,"x":roundi(spot.x*100),"y":roundi(spot.y*100),"target":0}})
 var plan=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>9 and u[1]=="home" and u[2]==0 and u[9]>0))
 if plan.is_empty():finish();return
 request({"op":"speed","speed":2,"pause":false})
 var journal=g.desk.journal
 var both=await read(func(p):return journal.entries.any(func(a):return a.title=="House complete") and journal.entries.any(func(a):return a.title=="Crop rotation researched"),65.)
 if both.is_empty():finish();return
 var real=journal.entries.filter(func(a):return a.title in ["House complete","Crop rotation researched"])
 check(real.size()==2 and journal.unread>=2,"actual building + civilian study report deduplicated and retained")
 var house=real.filter(func(a):return a.title=="House complete")[0]
 var study=real.filter(func(a):return a.title=="Crop rotation researched")[0]
 var expiry=maxi(house.t,study.t)+101
 var expired=await read(func(p):return p.has("units") and p.tick>=expiry,25.)
 if expired.is_empty():finish();return
 check(not expired.dispatch.any(func(a):return a.k in ["home","agricultureII"] and a.t in [house.t,study.t]),"real dispatch did not expire")
 check(journal.retained.has(house.id) and journal.retained.has(study.id),"observed history did not survive actual live expiry")
 request({"op":"speed","speed":2,"pause":true})
 await read(func(p):return p.has("units") and p.get("pause",false))
 # Real new economy studies, using existing paid civilian tasks. Do not
 # synthesize their completion dispatches or change the actual engine.
 var campus=await place_civic("university",hq,workers,sequence)
 if campus.is_empty():finish();return
 request({"op":"speed","speed":2,"pause":false})
 var campus_done=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>9 and u[0]==campus.id and u[9]==0),55.)
 if campus_done.is_empty():finish();return
 request({"op":"command","data":{"kind":"train","what":"sitePlanning","ids":[campus.id],"x":0,"y":0,"target":0}})
 var campus_queue=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>18 and u[0]==campus.id and u[18] is Array and not u[18].is_empty() and u[18][0][0]=="sitePlanning"))
 if campus_queue.is_empty():finish();return
 request({"op":"speed","speed":2,"pause":true})
 await read(func(p):return p.has("units") and p.get("pause",false))
 var market=await place_civic("market",hq,workers,campus.sequence)
 if market.is_empty():finish();return
 request({"op":"speed","speed":2,"pause":false})
 var market_done=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>9 and u[0]==market.id and u[9]==0),55.)
 if market_done.is_empty():finish();return
 request({"op":"command","data":{"kind":"train","what":"roadFreight","ids":[market.id],"x":0,"y":0,"target":0}})
 var market_queue=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>18 and u[0]==market.id and u[18] is Array and not u[18].is_empty() and u[18][0][0]=="roadFreight"))
 if market_queue.is_empty():finish();return
 var new_both=await read(func(p):return journal.entries.any(func(a):return a.title=="Site Planning researched") and journal.entries.any(func(a):return a.title=="Road Freight Standards researched"),45.)
 if new_both.is_empty():finish();return
 check(journal.entries.filter(func(a):return a.title in ["Site Planning researched","Road Freight Standards researched"]).size()==2,"actual paid new study reports omitted or duplicated")
 request({"op":"speed","speed":2,"pause":true})
 await read(func(p):return p.has("units") and p.get("pause",false))
 var capture=OS.get_environment("AON_JOURNAL_CAPTURE_JSON")
 if not capture.is_empty():
  var file=FileAccess.open(capture,FileAccess.WRITE)
  if file:file.store_string(JSON.stringify({"source":"Actual local TCP received civilian reports after real live dispatch expiry","tick":g.state.tick,"reports":real}));file.close()
 g.selected=[int(hq[0])]
 # The newly remappable Needs shortcut opens that panel from the field,
 # but cannot steal keyboard ownership inside Budget or Journal.
 g.key_bindings.needs=[KEY_F12,0]
 key(KEY_F12)
 check(g.desk.page=="needs","new Needs binding did not open combined footer")
 check_needs_footer()
 click(point(["page","budget"]))
 check(g.desk.page=="budget" and not is_instance_valid(journal.entry),"Civic Budget footer did not independently open")
 key(KEY_F12);check(g.desk.page=="budget","remapped Needs stole Civic Budget modal keys")
 key(KEY_ESCAPE)
 open_needs();test_bounds()
 key(KEY_F12);key(KEY_F2)
 check(g.desk.page==Journal.PAGE and not g.deck.tree_open and not is_instance_valid(g.deck.research_browser),"new Needs/F2 stole Journal modal ownership")
 key(KEY_1,true);check(g.groups.is_empty() and g.desk.page==Journal.PAGE,"journal leaked group hotkey")
 var native=journal.entry
 native.grab_focus();await process_frame
 for ch in "house":
  var event=InputEventKey.new();event.keycode=ch.to_upper().unicode_at(0);event.unicode=ch.unicode_at(0);event.pressed=true;root.push_input(event,true);await process_frame
 check(native.text=="house" and journal.matching().size()==1 and journal.matching()[0].id==house.id,"actual native search typing/filter")
 native.text="";native.text_changed.emit("")
 click(point(["journal_filter",1]))
 check(journal.matching().size()>=2,"completion filter")
 click(point(["journal_read",study.id]))
 check(journal.retained[study.id].read,"explicit read status")
 click(point(["journal_filter",3]))
 check(not journal.matching().any(func(a):return a.id==study.id),"read entry shown as unread")
 var old=point(["journal_locate",house.id]);var prior_focus=g.focus;var prior_selection=g.selected.duplicate()
 g.size=Vector2(1600,900);click(old)
 check(g.focus==prior_focus and g.selected==prior_selection and g.desk.page==Journal.PAGE,"stale pre-resize location used")
 g.size=Vector2(1024,600)
 click(point(["journal_locate",house.id]))
 check(g.focus==Vector2(house.x,house.y) and g.selected==prior_selection and g.desk.page=="" and g.moved>0,"historical actual location focus changed selection or failed")
 check(journal.retained[house.id].read and g.writes.is_empty(),"locate sent game packet or did not mark read")
 # Actual F1 manual entry.
 key(KEY_F1);click(point(["page",Journal.PAGE]))
 check(g.desk.page==Journal.PAGE,"F1 Controls journal link unavailable")
 click(point(["journal_all_read"]));check(journal.unread==0,"mark all read still retains unread badge")
 journal.entry.grab_focus();await process_frame
 var exit_key=InputEventKey.new();exit_key.keycode=KEY_ESCAPE;exit_key.pressed=true
 root.push_input(exit_key,true);await process_frame
 check(not is_instance_valid(journal.entry) and g.desk.page=="","focused search Escape did not close journal")
 # Controlled presentation-only warning and unrelated records, without
 # creating attack/weapon events in the engine or issuing attack orders.
 var tick=int(g.state.tick)+1
 var caution={"kind":"worker","k":"worker","t":tick,"x":hq[3],"y":hq[4],"from":-1}
 var foreign_kind={"kind":"army","k":"camp","t":tick,"x":hq[3],"y":hq[4],"from":-1}
 test_packet(tick,[caution,foreign_kind,caution])
 check(journal.entries.filter(func(a):return a.category=="warning").size()==1 and journal.unread==1,"warning type filtering/deduplication")
 open_needs();click(point(["journal_filter",2]))
 check(journal.matching().size()==1 and journal.matching()[0].title=="Workers reported in danger","civilian warning filter")
 old=point(["journal_locate",journal.matching()[0].id])
 test_packet(tick+1,[{"kind":"built","k":"home","t":tick+1,"x":20.,"y":20.,"from":-1}]);click(old)
 check(g.focus==Vector2(house.x,house.y) and g.desk.page==Journal.PAGE,"stale revision after new report was actionable")
 old=point(["journal_locate",journal.matching()[0].id]);g.session.seat=1;click(old)
 check(g.focus==Vector2(house.x,house.y) and g.selected==prior_selection,"stale seat location leaked")
 g.desk.draw();check(journal.entries.is_empty(),"old seat journal survived scope change")
 g.session.seat=0;key(KEY_ESCAPE)
 # Bounded session-only history with controlled real shape, no simulation.
 for i in 160:
  var t=tick+i+1;test_packet(t,[{"kind":"built","k":"home","t":t,"x":10.+(i%100),"y":15.,"from":-1}])
 check(journal.entries.size()==Journal.LIMIT and journal.retained.size()==Journal.LIMIT and journal.seen.size()<=Journal.RECENT_LIMIT and journal.unread==Journal.LIMIT,"bounded history and unread counts")
 var last=journal.entries[0]
 test_packet(tick+160,[{"kind":"built","k":"home","t":tick+160,"x":last.x,"y":last.y,"from":-1}])
 check(journal.entries.size()==Journal.LIMIT and journal.unread==Journal.LIMIT,"duplicate report flooded bounded journal")
 open_needs();test_bounds()
 click(point(["journal_scroll",1]));check(journal.offset>0,"history pagination")
 # Feed a correction using actual native desk hook, then scope clear.
 g.desk.receive({"tick":tick,"win":-1,"dead":false,"dispatch":[],"correction":{"stable":tick}},g.state)
 check(journal.entries.is_empty() and journal.seen.is_empty() and g.desk.page=="" and not is_instance_valid(journal.entry),"correction did not clear history/search")
 g.session.watch=true;test_packet(tick+1,[caution]);g.desk.toggle(Journal.PAGE)
 check(journal.entries.is_empty() and g.desk.page=="","observer access to private journal")
 g.session.watch=false;test_packet(tick+1,[caution]);g.desk.receive({"tick":tick+2,"dead":true,"win":-1,"dispatch":[]},g.state)
 check(journal.entries.is_empty() and journal.unread==0 and g.writes.is_empty(),"elimination did not clear history or UI sent packets")
 finish()
func finish():
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 if g:
  g.desk.journal.closed()
  for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
  g.free()
 await process_frame
 if failures==0:print("Pass: actual local civilian build and existing/new economy study reports through native City Journal, real live expiry, both Needs footer tools, deduped/search/read/history, camera-only locate, bounded/stale/privacy and three viewports")
 quit(1 if failures else 0)
