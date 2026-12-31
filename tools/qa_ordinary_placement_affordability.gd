extends SceneTree

# Exercise normal mouse placement against the real isolated CPU bridge, not
# just a mocked preview reply. All orders are peaceful civilian construction.
const Deck=preload("res://command.gd")
const Budget=preload("res://civic_budget.gd")
class Game extends "res://main.gd":
 var writes=[]
 var captions=[]
 var diamonds=[]
 func caption(txt,p,fs=16,c=LIGHT,width=-1):captions.append({"text":str(txt),"p":p,"fs":fs,"width":width})
 func diamond(a,dim,color):diamonds.append([a,dim,color])
 func box(_x,_y,_w,_h,_c):pass
 func draw_neutral_selection():pass
 func draw_squad_ranges():pass
 func show_fx():pass
 func draw_strategic(_has_note=false):pass
 func draw_wonders(_has_note=false):pass
 var wire:Callable
 func send(data):
  writes.append(data.duplicate(true))
  if wire.is_valid():wire.call(data)
 func refresh():pass
 func move_camera():pass
class Art:
 var textures={}
 var mapn=208
 var objs={}
class MeasureDeck extends "res://command.gd":
 var ghosts=[]
 func _init(game):super(game)
 func ghost(s,ok,estimate=false):ghosts.append([s,ok,estimate])
 func symbol(_j,_r,_alpha=1.):pass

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
func quote_site(g,site):
 g.preview_site(site)
 var serial=int(g.preview_pending)
 check(serial>0,"Native placement did not send actual quote")
 var reply=await read(func(p):return int(p.get("request",-1))==serial)
 if reply.is_empty():return false
 g.receive(reply)
 return g.check.get("valid",false) and not g.check.get("uncertain",true) and Vector2(g.check.x,g.check.y).is_equal_approx(site)
func paint_place(g,site,label,expect_green=true):
 g.focus=site;g.mouse=g.screen(site)
 g.captions.clear();g.diamonds.clear();g.deck.ghosts.clear()
 var before=g.writes.size()
 g.paint()
 var status=g.captions.filter(func(c):return c.p.is_equal_approx(Vector2(23,65)))
 var ghost=g.deck.ghosts.filter(func(c):return c[0].is_equal_approx(site))
 var diamond=g.diamonds.filter(func(c):return c[0].is_equal_approx(site))
 check(not status.is_empty() and not ghost.is_empty() and not diamond.is_empty(),"Actual native paint missing caption/ghost "+label)
 if status.is_empty() or ghost.is_empty() or diamond.is_empty():return
 var caption_=status.back()
 check("Place House" in caption_.text and "Shift to repeat" in caption_.text,"Expected ordinary placement caption missing: "+caption_.text)
 check("supplies" not in caption_.text.to_lower() and "Timber" not in caption_.text,"Already indicates affordability: "+caption_.text)
 check(ghost.back()[1]==expect_green and not ghost.back()[2] and diamond.back()[2]==Color("71f890"),"Unexpected geometric ghost validity/tint")
 check(ThemeDB.fallback_font.get_string_size(caption_.text,HORIZONTAL_ALIGNMENT_LEFT,-1,caption_.fs).x<=caption_.width+.1,"Actual caption overflow")
 check(g.writes.size()==before,"Native preview paint emitted command")
 print("Actual native ",g.size," ",label,": stock ",g.state.stock," quote valid ",g.check.valid," caption '",caption_.text,"' footprint ",diamond.back()[2]," ghost valid ",ghost.back()[1])
func run():
 var g=Game.new()
 g.page="game";g.sound=false;g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.deck=MeasureDeck.new(g);g.wire=request
 if server.listen(0,"127.0.0.1")!=OK:check(false,"local TCP listen");finish(g);return
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 var token="ordinary-house-affordability-native-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by civilian placement QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+20000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 request({"op":"solo","name":"House affordability QA","civ":3,"level":0,"map":0,"size":0,"count":2,"resources":0,"seed":194,"reveal":2,"pop":200,"era":0,"speed":1,"victory":"conquest","minutes":30})
 var init=await read(func(p):return p.has("init"))
 if init.is_empty():finish(g);return
 g.session=init.duplicate(true);g.vis.mapn=int(init.get("n",208));g.deck.faction=int(g.session.players[0].civ)
 request({"op":"speed","speed":2,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():finish(g);return
 update_state(g,opening)
 var hq=Vector2.ZERO
 var workers=[]
 for u in g.units.values():
  if u[2]==0 and u[1]=="hq":hq=Vector2(u[3],u[4])
  if u[2]==0 and u[1]=="worker":workers.append(int(u[0]))
 if hq==Vector2.ZERO or workers.size()<2:check(false,"actual own opening units unavailable");finish(g);return
 g.selected=workers.slice(0,2)
 var cost=Budget.normal_price(g.db.types.home,int(g.session.players[0].civ))
 var count=floori(opening.stock[1]/cost[1])
 check(count>0 and count<10,"Unexpected low-resource opening")
 g.deck.activate("home",false)
 check(g.place=="home","Ordinary live construction card not selected")
 var last=opening
 var first=await find_home(hq)
 if first.is_empty():finish(g);return
 var site=Vector2(first.x,first.y)
 if not await quote_site(g,site):finish(g);return
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=viewport;paint_place(g,site,"affordable actual quote")
 g.size=Vector2(1600,900)
 for j in count:
  if j>0:
   var next=await find_home(hq)
   if next.is_empty():finish(g);return
   site=Vector2(next.x,next.y)
   if not await quote_site(g,site):finish(g);return
  var previous=builds(g).size()
  click_world(g,site,true)
  check(builds(g).size()==previous+1 and builds(g).back().data.queue and builds(g).back().data.ids==g.selected,"Actual native Shift multi-builder packet changed")
  var placed=await read(func(p):return at_home(g,p,site))
  if placed.is_empty():finish(g);return
  check(homes(g,placed).size()==homes(g,last).size()+1,"House plan count changed")
  var paid=homes(g,placed).filter(func(u):return Vector2(u[3],u[4]).is_equal_approx(site))
  check(paid.size()==1 and paid[0][9]>0,"Actual paid house should be unfinished while paused")
  for r in cost.size():check(int(last.stock[r])-int(placed.stock[r])==cost[r],"Exact ordinary receipt changed")
  update_state(g,placed);last=placed
  check(g.place=="home","Actual Shift repeat not preserved")
 check(last.stock[1]<cost[1],"Paid repeated houses did not deplete stock")
 var next=await find_home(hq)
 if next.is_empty():finish(g);return
 site=Vector2(next.x,next.y)
 if not await quote_site(g,site):finish(g);return
 check("Need" in g.deck.blocked("home"),"Actual construction card affordability already wrong")
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=viewport;paint_place(g,site,"unaffordable actual quote BEFORE rejection")
 var old_count=homes(g,last).size();var old_stock=last.stock.duplicate()
 var n=builds(g).size()
 click_world(g,site,true)
 check(builds(g).size()==n+1 and builds(g).back().data.queue and builds(g).back().data.ids==g.selected,"Existing rejected native command not sent")
 var denied=await read(func(p):return p.has("units") and p.get("note","")=="Insufficient supplies")
 if denied.is_empty():finish(g);return
 check(homes(g,denied).size()==old_count and denied.stock==old_stock,"Denied house unexpectedly paid or created")
 update_state(g,denied)
 check(g.place=="home","Actual repeat placement ended after rejection")
 if not await quote_site(g,site):finish(g);return
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=viewport;paint_place(g,site,"unaffordable actual quote AFTER reported rejection")
 print("Actual TCP paid ",count," Shift-queued unfinished Houses; selected builders ",g.selected.size(),"; opening ",opening.stock," cost ",cost," remaining ",last.stock," denied next purchase, no debit or extra plan.")
 finish(g)
func finish(g):
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if failures==0:print("Pass: real ordinary low-stock TCP Shift placement and actual native paint confusion at 3 sizes, exact paid plans and rejected purchase with unchanged stock/sites")
 quit(1 if failures else 0)
