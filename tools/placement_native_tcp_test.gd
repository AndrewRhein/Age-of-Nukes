extends SceneTree

# Exercise normal mouse placement against the real isolated CPU bridge, not
# just a mocked preview reply. All orders are peaceful civilian construction.
const Deck=preload("res://command.gd")
const Budget=preload("res://civic_budget.gd")
class Game extends "res://main.gd":
 var writes=[]
 var wire:Callable
 func send(data):
  writes.append(data.duplicate(true))
  if wire.is_valid():wire.call(data)
 func refresh():pass
 func move_camera():pass
class Art:
 var textures={}
 var mapn=208

var failures=0
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var bytes=PackedByteArray()
var inbox=[]
var probe_serial=100000
func check(ok,why):
 if not ok:
  failures+=1
  printerr("PLACEMENT TCP QA: "+why)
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
  var line=bytes.slice(0,split).get_string_from_utf8()
  bytes=bytes.slice(split+1)
  var packet=JSON.parse_string(line)
  if packet is Dictionary:inbox.append(packet)
func read(predicate:Callable)->Dictionary:
 var until=Time.get_ticks_msec()+20000
 while Time.get_ticks_msec()<until:
  pump()
  while not inbox.is_empty():
   var p=inbox.pop_front()
   if p.has("error"):check(false,"Bridge: "+str(p.error));return {}
   if predicate.call(p):return p
  await process_frame
 check(false,"actual bridge reply timed out")
 return {}
func request(packet):
 socket.put_data((JSON.stringify(packet)+"\n").to_utf8_buffer())
func find_road(g,hq):
 g.set_place("road")
 for radius in [9,12,15,18,21,24,27,30]:
  for i in 16:
   var from=g.snap_pos(hq+Vector2(cos(i*TAU/16),sin(i*TAU/16))*radius)
   for direction in [Vector2(6,0),Vector2(0,6),Vector2(-6,0),Vector2(0,-6)]:
    var to=g.snap_pos(from+direction)
    var anchor=floori(from.x)+g.vis.mapn*floori(from.y)
    probe_serial+=1
    request({"op":"check","request":probe_serial,"k":"road","start":anchor,"x":to.x,"y":to.y,"turn":0})
    var p=await read(func(v):return v.get("check","")=="road" and int(v.get("request",-1))==probe_serial)
    if p.get("valid",false) and not p.get("uncertain",true) and p.get("route",[]).size()>=2:return {"from":from,"to":to,"quote":p}
 check(false,"no genuine affordable visible road route")
 return {}
func key_event(g,code):
 var e=InputEventKey.new();e.pressed=true;e.keycode=code;e.physical_keycode=code;g._unhandled_input(e)
func actual_rows(g,p)->Dictionary:
 var rows=p.get("units",[]).duplicate(true)
 if p.has("unitWidth"):check(g.expand_units(rows,int(p.unitWidth)),"actual unit packet reconstruction")
 var result={}
 for u in rows:result[int(u[0])]=u
 return result
func update_state(g,p):
 g.units=actual_rows(g,p)
 g.state=p.duplicate(true)
func event(g,pos,down,shift=false):
 var e=InputEventMouseButton.new()
 e.position=pos
 e.button_index=MOUSE_BUTTON_LEFT
 e.pressed=down
 e.shift_pressed=shift
 g._unhandled_input(e)
func click_world(g,site,shift=false):
 g.focus=site
 var point=g.screen(site)
 event(g,point,true,shift)
 event(g,point,false,shift)
func homes(g,p)->Array:
 return actual_rows(g,p).values().filter(func(u):return u[1]=="home" and u[2]==0)
func at_home(g,p,site)->bool:
 return p.has("units") and homes(g,p).any(func(u):return Vector2(u[3],u[4]).is_equal_approx(site))
func roads(g,p)->int:
 return actual_rows(g,p).values().filter(func(u):return u[1]=="road" and u[2]==0).size()
func find_home(hq:Vector2)->Dictionary:
 # Find only a genuine legal visible snapped lot, using the ordinary backend.
 for radius in [7,10,13,16,19,22,25,28]:
  for a in 16:
   probe_serial+=1
   request({"op":"check","request":probe_serial,"k":"home","x":hq.x+cos(a*TAU/16)*radius,"y":hq.y+sin(a*TAU/16)*radius})
   var reply=await read(func(p):return p.get("check","")=="home" and int(p.get("request",-1))==probe_serial)
   if reply.get("valid",false) and not reply.get("uncertain",true):return reply
 check(false,"no genuine new civilian lot")
 return {}
func builds(g)->Array:
 return g.writes.filter(func(p):return p.get("op","")=="command" and p.get("data",{}).get("kind","")=="build")
func preview(g,site:Vector2)->bool:
 # Hold the real first response while 200 pointer changes happen. The native
 # preview coordinator should send one request only and discard the obsolete
 # reply, even when the newest position is a different real valid lot.
 g.set_place("home")
 var before=g.writes.size()
 var old=site+Vector2(2,0)
 g.preview_site(old)
 var old_request=int(g.preview_pending)
 var started=Time.get_ticks_usec()
 for i in 200:g.preview_site(old+Vector2(i%7+1,floori(float(i)/7.)%7+1))
 g.preview_site(site)
 var local_us=Time.get_ticks_usec()-started
 check(g.writes.size()==before+1,"200 cursor movements produced redundant TCP queries")
 print("Placement coordinator: 200 cursor samples, one outstanding request at ",g.size,", ",local_us," us local CPU/wall observation (not FPS)")
 var stale=await read(func(p):return int(p.get("request",-1))==old_request)
 if stale.is_empty():return false
 g.receive(stale)
 check(g.check.is_empty() and not g.preview_pending,"obsolete real check response applied")
 g.preview_site(site)
 var current=int(g.preview_pending)
 var reply=await read(func(p):return int(p.get("request",-1))==current)
 if reply.is_empty():return false
 g.receive(reply)
 check(g.check.get("valid",false) and Vector2(g.check.x,g.check.y).is_equal_approx(site),"newest actual site response missing")
 check(g.writes.size()==before+2,"cursor refresh was not exactly one newer TCP query")
 return true
func receipt(before:Array,after:Array,cost:Array,context:String):
 for r in 5:
  check(int(before[r])-int(after[r])==cost[r],context+" changed paid receipt "+str(r))
# Reproduce cancelled gestures against a real affordable route. Native focus
# notifications are dispatched through the actual game node; the F1 and chat
# events use its ordinary input handler. Hold the actual old TCP quote while
# a fresh one is requested, then deliver both in the original wire order.
func cancel_road(g,last,hq,mode,viewport)->Dictionary:
 g.size=viewport
 var route=await find_road(g,hq)
 if route.is_empty():return {}
 var before_roads=roads(g,last)
 var before_homes=homes(g,last).size()
 var before_builds=builds(g).size()
 var before_stock=last.stock.duplicate()
 var before_stops=g.writes.filter(func(p):return p.get("op","")=="command" and p.data.kind=="stop").size()
 var before_selected=g.selected.duplicate()
 g.focus=route.from;event(g,g.screen(route.from),true,true)
 check(g.pipe_start!=0,mode+" actual road anchor missing")
 g.preview_site(route.to)
 var old_id=int(g.preview_pending)
 check(old_id>0,mode+" actual quote missing")
 if mode in ["window focus","application focus"]:
  var out=Node.NOTIFICATION_WM_WINDOW_FOCUS_OUT if mode=="window focus" else Node.NOTIFICATION_APPLICATION_FOCUS_OUT
  var gained=Node.NOTIFICATION_WM_WINDOW_FOCUS_IN if mode=="window focus" else Node.NOTIFICATION_APPLICATION_FOCUS_IN
  g.notification(out)
  check(g.field_placement_suspended and g.pipe_start==0 and not g.preview_pending,mode+" retained gesture/quote")
  var writes=g.writes.size()
  g.preview_site(route.to)
  # No preview or paid order should be sent while the window is inactive.
  event(g,g.screen(route.from),true,true)
  event(g,g.screen(route.from),false,true)
  check(g.writes.size()==writes,mode+" accepted unfocused input")
  g.notification(gained)
  check(not g.field_placement_suspended,mode+" failed to resume input")
 elif mode=="F1 help":
  key_event(g,KEY_F1);check(g.desk.page=="help",mode+" did not open actual help")
  var modal_writes=g.writes.size()
  g.preview_site(route.to)
  check(g.writes.size()==modal_writes and not g.preview_pending and g.check.is_empty(),mode+" requested a new preview behind the modal")
  g.focus=route.to;event(g,g.screen(route.to),false,true)
  key_event(g,KEY_F1);check(g.desk.page=="",mode+" failed to close")
 else:
  key_event(g,KEY_ENTER);check(g.chatting,mode+" did not open actual chat")
  var modal_writes=g.writes.size()
  g.preview_site(route.to)
  check(g.writes.size()==modal_writes and not g.preview_pending and g.check.is_empty(),mode+" requested a new preview behind the modal")
  g.focus=route.to;event(g,g.screen(route.to),false,true)
  g.close_chat();check(not g.chatting,mode+" failed to close")
 check(g.pipe_start==0 and not g.preview_pending and g.check.is_empty() and g.place=="road",mode+" modal/focus cancellation lost placement mode or kept stale quote")
 check(g.selected==before_selected,mode+" changed worker selection")
 # The old response is in flight. The same tile immediately gets a new
 # quote without a 500ms timeout, now with the ordinary no-drag anchor.
 var writes=g.writes.size()
 var began=Time.get_ticks_usec()
 g.preview_site(route.to)
 var local_us=Time.get_ticks_usec()-began
 var current_id=int(g.preview_pending)
 check(g.writes.size()==writes+1 and current_id>old_id and g.writes.back().start==0,mode+" newest quote did not send immediately")
 var late=await read(func(p):return int(p.get("request",-1))==old_id)
 if late.is_empty():return {}
 g.receive(late)
 check(g.check.is_empty() and int(g.preview_pending)==current_id,mode+" stale response changed newest request")
 var newest=await read(func(p):return int(p.get("request",-1))==current_id)
 if newest.is_empty():return {}
 g.receive(newest)
 var elapsed=(Time.get_ticks_usec()-began)/1000.
 check(g.check==newest and not g.preview_pending,mode+" fresh actual quote rejected")
 # A delayed release after return may not buy the discarded route.
 g.focus=route.to;event(g,g.screen(route.to),false,true)
 check(builds(g).size()==before_builds,mode+" stale release sent a build")
 check(g.writes.filter(func(p):return p.get("op","")=="command" and p.data.kind=="stop").size()==before_stops,mode+" canceled already-paid work with a Stop packet")
 request({"op":"speed","speed":2,"pause":true})
 var canceled=await read(func(p):return p.has("units") and p.get("pause",false))
 if canceled.is_empty():return {}
 check(roads(g,canceled)==before_roads and homes(g,canceled).size()==before_homes and canceled.stock==before_stock,mode+" stale gesture changed actual receipts/sites")
 update_state(g,canceled)
 # A deliberate new Shift drag on the same legal route must still buy
 # each quoted section once with the exact ordinary civilian receipt.
 g.focus=route.from;event(g,g.screen(route.from),true,true)
 g.focus=route.to;event(g,g.screen(route.to),false,true)
 check(builds(g).size()==before_builds+1 and builds(g).back().data.queue,mode+" intentional Shift drag not preserved")
 check(g.place=="road" and g.pipe_start==0,mode+" Shift repeat lost placement mode")
 var count=route.quote.route.size()
 var bought=await read(func(p):return p.has("units") and roads(g,p)==before_roads+count)
 if bought.is_empty():return {}
 for r in 5:
  var expected=int(route.quote.cost[r]) if r<route.quote.cost.size() else 0
  check(int(canceled.stock[r])-int(bought.stock[r])==expected,mode+" intentional road receipt mismatch "+str(r))
 check(homes(g,bought).size()==before_homes,mode+" previously paid homes disappeared")
 print("Actual ",mode," at ",viewport,": stale release 0 commands/0 debit, fresh local ",local_us," us, real TCP quote ",elapsed," ms, deliberate Shift purchased ",count," roads for ",route.quote.cost)
 update_state(g,bought)
 return bought
func run():
 var g=Game.new()
 g.page="game"
 g.sound=false
 g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.deck=Deck.new(g)
 g.wire=request
 if server.listen(0,"127.0.0.1")!=OK:check(false,"local TCP listen");finish(g);return
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 var token="civilian-placement-native-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by civilian placement QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+20000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 request({"op":"solo","name":"Placement QA","civ":3,"level":0,"map":0,"size":5,"count":2,"resources":1,"seed":194,"reveal":2,"pop":200,"era":0,"speed":1,"victory":"conquest","minutes":30})
 var init=await read(func(p):return p.has("init"))
 if init.is_empty():finish(g);return
 g.session=init.duplicate(true)
 g.session.seat=0
 g.session.watch=false
 g.session.stress=false
 g.vis.mapn=int(init.get("n",208))
 check(g.vis.mapn==448,"expected actual 448-tile large map, received "+str(g.vis.mapn))
 request({"op":"speed","speed":2,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():finish(g);return
 update_state(g,opening)
 var hq=Vector2.ZERO
 var workers=[]
 for u in g.units.values():
  if u[2]==0 and u[1]=="hq":hq=Vector2(u[3],u[4])
  if u[2]==0 and u[1]=="worker":workers.append(int(u[0]))
 if hq==Vector2.ZERO or workers.is_empty():check(false,"actual own opening units unavailable");finish(g);return
 g.selected=workers
 var cost=Budget.normal_price(g.db.types.home,int(g.session.players[0].civ))
 var last=opening
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=viewport
  var first=await find_home(hq)
  if first.is_empty():finish(g);return
  var site=Vector2(first.x,first.y)
  if not await preview(g,site):finish(g);return
  var old_count=homes(g,last).size()
  var n=builds(g).size()
  click_world(g,site,true)
  click_world(g,site,true)
  check(builds(g).size()==n+1 and builds(g).back().data.queue,"duplicate Shift click sent more than one paid build")
  var placed=await read(func(p):return at_home(g,p,site))
  if placed.is_empty():finish(g);return
  check(homes(g,placed).size()==old_count+1,"actual duplicate foundation")
  receipt(last.stock,placed.stock,cost,"first paid house "+str(viewport))
  update_state(g,placed)
  var next=await find_home(hq)
  if next.is_empty():finish(g);return
  var second=Vector2(next.x,next.y)
  check(second!=site,"already purchased lot reused")
  click_world(g,second,true)
  check(builds(g).size()==n+2 and builds(g).back().data.queue,"distinct queued build suppressed")
  var queued=await read(func(p):return at_home(g,p,second))
  if queued.is_empty():finish(g);return
  check(homes(g,queued).size()==old_count+2,"actual distinct second foundation absent")
  receipt(placed.stock,queued.stock,cost,"second paid house "+str(viewport))
  update_state(g,queued)
  var prior_roads=roads(g,queued)
  # Stop is a real command-panel action. Leave a real preview in flight,
  # cancel the road drag through the same hit-routing function, then
  # deliver its delayed response and release the old mouse gesture.
  g.set_place("road")
  var anchor=second+Vector2(5,5)
  g.focus=anchor
  event(g,g.screen(anchor),true,true)
  check(g.pipe_start!=0,"native road drag did not capture anchor")
  g.preview_site(g.snap_pos(anchor+Vector2(6,0)))
  var road_request=int(g.preview_pending)
  var button=Rect2(12,viewport.y-g.panel_y+24,50,40)
  g.deck.buttons=[[button,["do","stop"],"",true]]
  event(g,button.get_center(),true)
  check(g.place=="" and g.pipe_start==0 and not g.preview_pending,"real Stop panel action did not cancel preview and drag")
  check(g.writes.back().get("data",{}).get("kind","")=="stop","actual Stop command not sent")
  var late=await read(func(p):return int(p.get("request",-1))==road_request)
  if late.is_empty():finish(g);return
  g.receive(late)
  event(g,g.screen(anchor+Vector2(6,0)),false,true)
  check(g.check.is_empty() and builds(g).size()==n+2,"obsolete road gesture built after Stop or restored a stale quote")
  request({"op":"speed","speed":2,"pause":true})
  last=await read(func(p):return p.has("units") and p.get("pause",false))
  if last.is_empty():finish(g);return
  check(roads(g,last)==prior_roads,"actual stale route bought a road after Stop")
  for r in 5:check(int(last.stock[r])>=int(queued.stock[r]),"actual Stop/replay release caused an additional purchase")
  update_state(g,last)
 for entry in [["window focus",Vector2(1024,600)],["application focus",Vector2(1600,900)],["F1 help",Vector2(1920,1080)],["chat",Vector2(1920,1080)]]:
  last=await cancel_road(g,last,hq,entry[0],entry[1])
  if last.is_empty():finish(g);return
 finish(g)
func finish(g):
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if failures==0:print("Pass: actual 448-tile native placement over local TCP, 200 cursor moves coalesced, exact newest/stale replies, paid duplicate/queued homes, Stop/focus/help/chat delayed release and exact fresh Shift road receipts at three viewports")
 quit(1 if failures else 0)
