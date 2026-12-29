extends SceneTree
const Budget=preload("res://civic_budget.gd")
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
 if not ok:failures+=1;printerr("CIVIC BUDGET QA: "+why)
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
func open_budget(g,via_needs=false):
 if g.desk.page!="":key(g,KEY_ESCAPE)
 key(g,KEY_B,true)
 if via_needs:click(g,point(g,["page","needs"]))
 click(g,point(g,["page",Budget.PAGE]))
 check(g.desk.page==Budget.PAGE,"visible entry did not open from management dashboard")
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
 var token="civic-budget-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by civic budget QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+15000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 var setup={"op":"solo","name":"Budget QA","civ":3,"level":0,"map":0,"size":0,"count":2,"resources":1,"seed":194,"reveal":2,"pop":200,"era":0,"speed":1,"victory":"conquest","minutes":30}
 request(setup);var init=await read(func(p):return p.has("init"))
 if init.is_empty():finish(g);return
 g.session=init.duplicate(true);g.session.seat=0;g.session.watch=false;g.session.stress=false;g.vis.mapn=int(init.get("n",208))
 request({"op":"speed","speed":2,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():finish(g);return
 var start=actual_rows(g,opening)
 var hq=0;var workers=[];var hq_row=[]
 for u in start.values():
  if u[2]==0 and u[1]=="hq":hq=int(u[0]);hq_row=u
  if u[2]==0 and u[1]=="worker":workers.append(int(u[0]))
 if hq==0 or workers.is_empty():check(false,"actual own opening sites unavailable");finish(g);return
 request({"op":"command","data":{"kind":"train","what":"worker","ids":[hq],"x":0,"y":0,"target":0}})
 var trained=await read(func(p):return p.has("units") and p.units.any(func(u):return u[0]==hq and u.size()>18 and u[18] is Array and not u[18].is_empty()))
 if trained.is_empty():finish(g);return
 var spot={};var sequence=0
 for radius in [7,10,13,16]:
  for a in 12:
   sequence+=1;request({"op":"check","request":sequence,"k":"home","x":hq_row[3]+cos(a*PI/6)*radius,"y":hq_row[4]+sin(a*PI/6)*radius})
   var reply=await read(func(p):return p.get("check","")=="home" and p.get("request",-1)==sequence)
   if reply.get("valid",false) and not reply.get("uncertain",true):spot=reply;break
  if not spot.is_empty():break
 if spot.is_empty():check(false,"no real civilian placement");finish(g);return
 request({"op":"command","data":{"kind":"build","what":"home","ids":workers,"x":roundi(spot.x*100),"y":roundi(spot.y*100),"target":0}})
 var actual=await read(func(p):return p.has("units") and p.units.any(func(u):return u.size()>9 and u[1]=="home" and u[2]==0 and u[9]>0))
 if actual.is_empty():finish(g);return
 g.units=actual_rows(g,actual);g.state=actual.duplicate(true);g.state.win=-1;g.state.dead=false
 var source=g.units.duplicate(true);var stock=actual.stock.duplicate(true)
 var worker_price=Budget.normal_price(g.db.types.worker,int(g.session.players[0].civ))
 var home_price=Budget.normal_price(g.db.types.home,int(g.session.players[0].civ))
 for r in 5:
  check(int(opening.stock[r])-int(trained.stock[r])==worker_price[r],"quoted worker cost differs from actual ordinary charge")
  check(int(trained.stock[r])-int(actual.stock[r])==home_price[r],"quoted house cost differs from actual paid plan")
 var initial_selection=g.selected.duplicate()
 open_budget(g)
 check(g.group_strip_rects().is_empty(),"budget modal did not isolate group strip")
 check(g.desk.budget.current().rows.size()==Budget.KINDS.size(),"missing actual supported civilian rows")
 check(g.desk.budget.current().count==0 and g.desk.budget.current().stock==stock,"new plan must not count paid jobs")
 test_bounds(g)
 click(g,point(g,["budget_adjust","worker",1]),true)
 click(g,point(g,["budget_adjust","home",1]))
 click(g,point(g,["budget_adjust","flats",1]))
 var q=g.desk.budget.current()
 var flat_price=Budget.normal_price(g.db.types.flats,int(g.session.players[0].civ))
 check(q.count==7 and q.workers==5 and q.locked==1,"requested quantities/actual earlier-era prerequisite")
 for r in 5:
  check(q.total[r]==5*worker_price[r]+home_price[r]+flat_price[r],"aggregate cost")
  check(q.balance[r]==stock[r]-q.total[r],"live balance double-counted paid jobs")
 key(g,KEY_1,true)
 check(g.groups.is_empty() and g.desk.page==Budget.PAGE,"modal allowed group command")
 key(g,KEY_DOWN);key(g,KEY_RIGHT,false,true)
 check(g.desk.budget.counts.get("office")==5,"keyboard row selection and shift quantity")
 var prior=g.desk.budget.counts.duplicate()
 key(g,KEY_ESCAPE);open_budget(g,true)
 check(g.desk.budget.counts==prior,"close/reopen changed advisory plan")
 test_bounds(g)
 # A real next snapshot supplies live stock; verify no orders were sent or
 # retained in game state. Controlled shortage and God UI below.
 request({"op":"speed","speed":2,"pause":true})
 var unchanged=await read(func(p):return p.has("units") and p.get("pause",false))
 check(not unchanged.is_empty() and unchanged.stock==stock and g.writes.is_empty(),"planner sent or spent actual bridge order")
 g.state=g.state.duplicate(true);g.state.stock=[0,0,0,0,0]
 check(g.desk.budget.current().balance[0]<0 and g.desk.budget.current().balance[1]<0,"live shortage not reflected")
 test_bounds(g)
 g.state.god=true
 check(g.desk.budget.current().balance.is_empty() and g.desk.budget.current().stock.is_empty(),"God-mode synthetic stock shown as spendable")
 test_bounds(g)
 g.state=actual.duplicate(true)
 var old=point(g,["budget_adjust","worker",1]);g.size=Vector2(1600,900);click(g,old)
 check(g.desk.budget.counts==prior,"stale pre-resize click changed plan")
 g.size=Vector2(1024,600);old=point(g,["budget_adjust","worker",1]);g.session.seat=1;click(g,old)
 check(g.desk.page=="" and g.desk.budget.counts.is_empty(),"stale other-seat click retained private plan")
 g.session.seat=0;open_budget(g)
 click(g,point(g,["budget_adjust","worker",1]))
 g.desk.receive({"tick":actual.tick,"correction":{"stable":actual.tick}},actual)
 check(g.desk.page=="" and g.desk.budget.counts.is_empty(),"replay correction did not clear draft")
 g.session.watch=true;g.desk.toggle(Budget.PAGE);check(g.desk.page=="","Watch opened private budget")
 g.session.watch=false;g.state.dead=true;g.desk.toggle(Budget.PAGE);check(g.desk.page=="","eliminated opened private budget")
 g.state.dead=false;open_budget(g)
 for i in 25:click(g,point(g,["budget_adjust","worker",1]),true)
 check(g.desk.budget.counts.worker==99,"quantity exceeded bounded count")
 click(g,point(g,["budget_clear"]));check(g.desk.budget.counts.is_empty(),"explicit clear did not remove plan")
 # All nine nation atlas price rows are checked; unknown prices never
 # become misleading zero-cost items, and no foreign worker site grants offer.
 for civ in g.db.types.worker.prices.size():
  var m=Budget.quote(g.db.types,civ,actual,{"worker":2,"home":3},source,0)
  var wp=Budget.normal_price(g.db.types.worker,civ);var hp=Budget.normal_price(g.db.types.home,civ)
  for r in 5:check(m.total[r]==2*wp[r]+3*hp[r],"nation plan quote")
 var corrupt=g.db.types.duplicate(true);corrupt.worker.prices[int(g.session.players[0].civ)]=[]
 var m=Budget.quote(corrupt,int(g.session.players[0].civ),actual,{"worker":2},source,0)
 check(m.unquoted==2 and m.balance.is_empty(),"unknown quote was counted as free")
 m=Budget.quote(g.db.types,int(g.session.players[0].civ),actual,{"worker":2},source,1)
 # Bridge publishes only own producer offers in row 17; enemy HQ not quoted as own.
 check(m.locked==2,"foreign site granted worker offer")
 check(g.writes.is_empty() and g.selected==initial_selection and actual.stock==stock,"budget mutated selection or issued a game command")
 finish(g)
func finish(g):
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if failures==0:print("Pass: actual paid worker/house quotes, advisory civilian budget quantities, live stock and prerequisite separation, nine nation quotes, no packets, stale/Watch/death/replay isolation, three native viewports")
 quit(1 if failures else 0)
