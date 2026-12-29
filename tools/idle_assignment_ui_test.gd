extends SceneTree
const Assign=preload("res://idle_assignment.gd")
const Deck=preload("res://command.gd")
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
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var bytes=PackedByteArray()
var inbox=[]
func check(ok,why):
 if not ok:failures+=1;printerr("IDLE ASSIGNMENT QA: "+why)
func _initialize():call_deferred("run")
func pump():
 if socket==null:
  if server.is_connection_available():socket=server.take_connection()
  return
 socket.poll()
 if socket.get_available_bytes()>0:
  var r=socket.get_data(socket.get_available_bytes())
  if r[0]==OK:bytes.append_array(r[1])
 while bytes.find(10)>=0:
  var split=bytes.find(10)
  var line=bytes.slice(0,split).get_string_from_utf8();bytes=bytes.slice(split+1)
  var packet=JSON.parse_string(line)
  if packet is Dictionary:inbox.append(packet)
func read(predicate:Callable)->Dictionary:
 var until=Time.get_ticks_msec()+15000
 while Time.get_ticks_msec()<until:
  pump()
  while not inbox.is_empty():
   var p=inbox.pop_front()
   if p.has("error"):check(false,"Bridge: "+str(p.error));return {}
   if predicate.call(p):return p
  await process_frame
 check(false,"actual bridge reply timed out");return {}
func request(packet):
 socket.put_data((JSON.stringify(packet)+"\n").to_utf8_buffer())
func actual_rows(g,p)->Dictionary:
 var rows=p.get("units",[]).duplicate(true)
 if p.has("unitWidth"):check(g.expand_units(rows,int(p.unitWidth)),"actual unit packet reconstruction")
 var result={}
 for u in rows:result[int(u[0])]=u
 return result
func key(g,code,ctrl=false,shift=false):
 var e=InputEventKey.new();e.keycode=code;e.pressed=true;e.ctrl_pressed=ctrl;e.shift_pressed=shift;g._unhandled_input(e)
func point(g,action):
 g.desk.draw()
 for region in g.desk.regions:
  if region[1]==action:return region[0].get_center()
 return Vector2(-1,-1)
func click(g,p,shift=false):
 if p.x<0:check(false,"missing native hit region");return
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=down;e.shift_pressed=shift;g._unhandled_input(e)
func open_assignment(g):
 if g.desk.page!="":key(g,KEY_ESCAPE)
 key(g,KEY_B,true)
 # Assignment entry belongs to Workforce.
 click(g,point(g,["page",Assign.PAGE]))
 check(g.desk.page==Assign.PAGE,"visible entry did not open from Workforce dashboard")
func test_bounds(g):
 for v in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=v;g.hud.clipped.clear();g.desk.draw()
  check(g.hud.clipped.is_empty(),"clipped HUD at %s: %s"%[v,g.hud.clipped])
  for region in g.desk.regions:check(Rect2(Vector2.ZERO,v).encloses(region[0]),"action outside viewport")
 g.size=Vector2(1024,600)
func run():
 var g=Game.new();g.hud.free();g.hud=Ink.new();g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Deck.new(g)
 if server.listen(0,"127.0.0.1")!=OK:check(false,"local TCP listen");finish(g);return
 var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 var token="idle-assignment-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by idle assignment QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+15000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 var setup={"op":"solo","name":"Idle assignment QA","civ":3,"level":0,"map":0,"size":0,"count":2,"resources":1,"seed":194,"reveal":2,"pop":200,"era":0,"speed":1,"victory":"conquest","minutes":30}
 request(setup);var init=await read(func(p):return p.has("init"))
 if init.is_empty():finish(g);return
 g.session=init.duplicate(true);g.session.seat=0;g.session.watch=false;g.session.stress=false;g.vis.mapn=int(init.get("n",208))
 request({"op":"speed","speed":2,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():finish(g);return
 g.units=actual_rows(g,opening);g.state=opening.duplicate(true);g.state.win=-1;g.state.dead=false
 var stock=opening.stock.duplicate(true)
 check(init.get("idleAssignment",false),"actual local bridge did not advertise the optional capability")
 var before=g.units.duplicate(true);var selected=g.selected.duplicate()
 var real_ids=[]
 for row in before.values():
  if Assign.eligible(row,0):real_ids.append(int(row[0]))
 real_ids.sort()
 check(real_ids.size()>=5,"opening has no idle field workers")
 open_assignment(g);test_bounds(g)
 check(g.group_strip_rects().is_empty(),"assignment modal did not isolate group shortcuts")
 key(g,KEY_1,true);key(g,KEY_ENTER)
 check(g.writes.is_empty() and g.groups.is_empty() and g.desk.page==Assign.PAGE,"opening/key navigation issued order")
 click(g,point(g,["idle_res",1]));click(g,point(g,["idle_amount",0]))
 check(g.desk.idle_assignment.resource==1 and g.desk.idle_assignment.amount==0 and g.writes.is_empty(),"resource/cap selection sent order")
 var old=point(g,["idle_confirm"]);g.size=Vector2(1600,900);click(g,old)
 check(g.writes.is_empty() and g.desk.page==Assign.PAGE,"stale resize confirmation issued order")
 g.size=Vector2(1024,600);old=point(g,["idle_confirm"]);g.session.seat=1;click(g,old)
 check(g.desk.page=="" and g.writes.is_empty(),"stale other-seat confirmation issued order")
 g.session.seat=0;open_assignment(g)
 g.desk.receive({"tick":opening.tick,"correction":{"stable":opening.tick}},opening)
 check(g.desk.page=="" and g.writes.is_empty(),"correction did not invalidate pending choice")
 g.session.watch=true;g.desk.toggle(Assign.PAGE);check(g.desk.page=="","Watch opened assignment")
 g.session.watch=false;g.session.online=true;g.desk.toggle(Assign.PAGE);check(g.desk.page=="","Online opened assignment")
 g.session.online=false;g.session.scenarioHash="scope";g.desk.toggle(Assign.PAGE);check(g.desk.page=="","Scenario opened assignment");g.session.erase("scenarioHash")
 g.state.dead=true;g.desk.toggle(Assign.PAGE);check(g.desk.page=="","Defeated opened assignment");g.state.dead=false
 # Fresh rows at confirmation, not the already drawn snapshot. The first
 # worker is now busy in a controlled native test view; only actual current
 # idle IDs may be sent. Reset the view before forwarding to the real bridge.
 open_assignment(g);click(g,point(g,["idle_res",1]));var confirm=point(g,["idle_confirm"])
 g.units=g.units.duplicate(true);g.units[real_ids[0]][15]="build"
 click(g,confirm)
 check(g.writes.size()==1,"explicit Assign emitted no command or multiple commands")
 if g.writes.size()!=1:finish(g);return
 var order=g.writes[0]
 check(order.op=="command" and order.data.kind=="assignIdle" and order.data.what=="timber" and order.data.target==5,"wrong explicit resource/count packet")
 check(order.data.ids==real_ids.slice(1,6),"stale busy worker included in assignment")
 check(g.selected==selected and g.desk.page=="","confirmation unexpectedly modified selection or failed to close")
 g.units=before
 request(order)
 var changed=await read(func(p):return p.has("units") and str(p.get("note","")).contains("idle workers assigned to timber"))
 if changed.is_empty():finish(g);return
 g.desk.receive(changed,opening)
 check(g.deck.local_notice==changed.note,"actual result was not displayed in paused HUD")
 g.units=actual_rows(g,changed);g.state=changed
 check(changed.stock==stock,"assignment spent or credited stock before real labor")
 for id in order.data.ids:
  check(g.units[id][15]=="gather" and g.units[id][26]==1,"actual local bridge worker not assigned timber")
 check(g.units[real_ids[0]][15]=="idle","unrequested worker got assigned")
 check(g.writes.size()==1,"confirmation was sent more than once")
 # Actual independent Watch session and command injection: capability absent,
 # no orders or fake stock; real bridge ignores a watcher command.
 var watch_setup=setup.duplicate(true);watch_setup.watch=true
 request(watch_setup);var watch_init=await read(func(p):return p.has("init"))
 if watch_init.is_empty():finish(g);return
 check(watch_init.get("watch",false) and not watch_init.get("idleAssignment",false),"actual Watch bridge advertised private assignment")
 request({"op":"speed","speed":2,"pause":true})
 var watched=await read(func(p):return p.has("units") and p.get("pause",false))
 if watched.is_empty():finish(g);return
 var watched_rows=actual_rows(g,watched);var watch_ids=[]
 for row in watched_rows.values():
  if Assign.eligible(row,0):watch_ids.append(int(row[0]))
 if not watch_ids.is_empty():
  var attempt=order.duplicate(true);attempt.data.ids=watch_ids
  request(attempt)
  request({"op":"speed","speed":2,"pause":true})
  var after=await read(func(p):return p.has("units") and p.get("pause",false))
  check(not after.is_empty() and after.stock==watched.stock and actual_rows(g,after)==watched_rows,"Watch bridge accepted injected assignment")
 finish(g)
func finish(g):
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if failures==0:print("Pass: actual local TCP one-shot idle civilian assignment and Watch rejection, explicit native confirmation, resource/cap selection, no premature orders/cost, current IDs, stale seat/resize/correction, three viewports")
 quit(1 if failures else 0)
