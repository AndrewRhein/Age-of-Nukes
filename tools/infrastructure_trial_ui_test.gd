extends SceneTree
# Native normal local Standard Solo opt-in, real TCP quotes and paid construction.
# Only the versioned player setup rule activates the immutable match rule;
# no QA environment, remote relay, art changes or ordinary token change.
const Deck=preload("res://command.gd")
const Corridor=preload("res://road_corridor_view.gd")
class Game extends "res://main.gd":
 var sent=[]
 var wire:Callable
 var marks=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true));if wire.is_valid():wire.call(packet)
 func refresh():pass
 func move_camera():pass
 func diamond(at,dim,color):marks.append([at,dim,color]);super(at,dim,color)
class Art:
 var textures={}
 var mapn=184
 var objs={}
 func model_for(_k,_civ,_seat=-1):return null
var failures=0
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var bytes=PackedByteArray()
var inbox=[]
var serial=700000
func check(ok,why):
 if not ok:failures+=1;printerr("INFRASTRUCTURE TRIAL: "+why)
func _initialize():run.call_deferred()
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
  var p=JSON.parse_string(line)
  if p is Dictionary:inbox.append(p)
func read(predicate:Callable)->Dictionary:
 var until=Time.get_ticks_msec()+30000
 while Time.get_ticks_msec()<until:
  pump()
  while not inbox.is_empty():
   var p=inbox.pop_front()
   if p.has("error"):check(false,"Actual bridge: "+str(p.error));return {}
   if predicate.call(p):return p
  await process_frame
 check(false,"Actual local bridge response timed out")
 return {}
func request(packet):socket.put_data((JSON.stringify(packet)+"\n").to_utf8_buffer())
func close_bridge():
 if socket:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop();socket=null;pid=-1;bytes=PackedByteArray();inbox=[]
func launch():
 close_bridge()
 if server.listen(0,"127.0.0.1")!=OK:check(false,"TCP listen");return false
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 var token="civilian-road-bridge-trial"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by infrastructure QA')}"
 var old=OS.get_environment("AON_UNIFIED_ROADS_QA")
 OS.unset_environment("AON_UNIFIED_ROADS_QA")
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 if old.is_empty():OS.unset_environment("AON_UNIFIED_ROADS_QA")
 else:OS.set_environment("AON_UNIFIED_ROADS_QA",old)
 var end=Time.get_ticks_msec()+20000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"Actual TCP bridge connection");return false
 return not (await read(func(p):return p.get("token","")==token)).is_empty()
func rows(g,p)->Array:
 var a=p.get("units",[]).duplicate(true)
 if p.has("unitWidth"):check(g.expand_units(a,int(p.unitWidth)),"Actual native row reconstruction")
 return a
func update(g,p):
 g.units={}
 for u in rows(g,p):g.units[int(u[0])]=u
 g.state=p.duplicate(true)
# Wire JSON uses numeric floats on receipt. Validate exact keys, true
# booleans and integral numbers instead of type-sensitive Dictionary equality.
func exact_default_vector(v,opening=false):
 if not v is Dictionary or v.size()!=(4 if opening else 5):return false
 var version=v.get("version")
 if not (version is int or version is float) or float(version)!=1.:return false
 for k in ["heroChoice","finiteFarms","unifiedRoads"]:
  if not v.get(k,false) is bool or not v.get(k,false):return false
 if opening:return true
 var choice=v.get("startingHero")
 return (choice is int or choice is float) and float(choice)==225.
func open(g,count,size_,seed,feature)->Dictionary:
 var players=[];var handicaps=[]
 for i in count:players.append({"civ":i%9,"color":i,"team":0});handicaps.append(400)
 var opts={"op":"solo","mode":0,"name":"Road Trial QA","civ":0,"map":12,"size":size_,"count":count,"seed":seed,"level":0,"resources":3,"handicaps":handicaps,"era":0,"speed":1,"reveal":2,"pop":200,"victory":"conquest","minutes":30,"seats":players}
 if feature=="enabled":opts.localPlaytestRules={"version":1,"unifiedRoads":true}
 elif feature=="combined":
  var expected={"version":1,"heroChoice":true,"finiteFarms":true,"unifiedRoads":true,"startingHero":225}
  var path=OS.get_environment("AON_LOCAL_DEFAULT_PACKET")
  var captured=JSON.parse_string(FileAccess.get_file_as_string(path)) if not path.is_empty() else {"localPlaytestRules":expected}
  check(captured is Dictionary and exact_default_vector(captured.get("localPlaytestRules",{})),"Native default Start vector changed")
  if not captured is Dictionary:return {}
  opts.localPlaytestRules=captured.get("localPlaytestRules",{})
 elif feature=="legacy":opts.unifiedRoads=true
 request(opts)
 var init=await read(func(p):return p.has("init"))
 if init.is_empty():return {}
 g.session=init.duplicate(true);g.vis.mapn=int(init.n);g.set_place("");g.selected=[]
 request({"op":"speed","speed":1,"pause":true})
 var opening=await read(func(p):return p.has("units") and p.get("pause",false))
 if opening.is_empty():return {}
 update(g,opening)
 for u in g.units.values():
  if u[1]=="worker" and u[2]==0:g.selected.append(int(u[0]))
 check(not g.selected.is_empty(),"Actual own worker selection missing")
 return {"init":init,"opening":opening}
func wet(raw,n,x,y):
 for dx in [-1,0]:
  for dy in [-1,0]:
   if raw[(y+dy)*n+x+dx]<128:return true
 return false
func find_crossing(g,init)->Dictionary:
 var raw=Marshalls.base64_to_raw(init.terrain);var n=int(init.n);var mid=n*.5
 check(raw.size()==n*n,"Actual native map terrain bytes")
 for y in range(9,n-9,2):
  if y<n*.22 or y>n*.78 or absf(y-mid)<n*.065:continue
  var first=-1
  for x in range(9,n-9,2):
   if wet(raw,n,x,y):
    if first<0:first=x
    continue
   if first<0:continue
   var l=first;var r=x-2;first=-1
   if r-l<2 or l<25 or r>n-25:continue
   var a=Vector2(l-4,y);var b=Vector2(r+4,y)
   serial+=1
   request({"op":"check","request":serial,"k":"road","start":int(a.x)+int(a.y)*n,"x":b.x,"y":b.y,"turn":0})
   var q=await read(func(p):return int(p.get("request",-1))==serial)
   if q.get("infrastructure",false) and q.get("valid",false) and not q.get("uncertain",true) and q.roadCount>=2 and q.bridgeCount>=2:return {"a":a,"b":b,"quote":q}
 check(false,"No real inland affordable crossing on actual map "+str(n))
 return {}
func event(g,point,pressed,shift=false):
 var e=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed;e.shift_pressed=shift;e.position=g.screen(point);g._unhandled_input(e)
func builds(g):return g.sent.filter(func(s):return s.get("op","")=="command" and s.data.kind=="buildInfrastructure")
func sections(g,p):return rows(g,p).filter(func(u):return u[2]==0 and u[1] in ["road","bridge"])
func receipt(g,before,after,q):
 for r in 5:check(int(before.stock[r])-int(after.stock[r])==int(q.cost[r]),"Exact mixed road/bridge stock receipt "+str(r))
func draw_preview(g,q,site,anchor):
 var cb=func():g.marks.clear();Corridor.draw(g,q,site,anchor,Color("71f890"),true)
 g.hud.draw.connect(cb);g.hud.queue_redraw();await process_frame;await process_frame
 g.hud.draw.disconnect(cb)
 check(g.marks.size()==q.roadCount+2*q.bridgeCount,"Actual CanvasItem preview did not draw each section and distinct bridge inner outlines")
 var expected={}
 for j in q.segments:expected[int(j[0])]=j[1]
 var base={};var bridge={}
 for mark in g.marks:
  var at=mark[0];var id=int(at.x)+g.vis.mapn*int(at.y)
  if mark[1]==Vector2.ONE*2.:base[id]=true
  elif mark[1].is_equal_approx(Vector2.ONE*1.62) and mark[2]==Corridor.BRIDGE:bridge[id]=true
 check(base.size()==expected.size() and bridge.size()==q.bridgeCount,"Exact authoritative footprint and bridge count")
 for j in expected:check(base.has(j) and bridge.has(j)==(expected[j]=="bridge"),"Wrong water/land footprint tint")
 check(Corridor.route(q,site,anchor+1).is_empty() and Corridor.bridges(q,site+Vector2.ONE,anchor).is_empty(),"Stale path from different anchor/tile rendered")
 var cost=Corridor.cost(q,g.db.res)
 check("Money" in cost and str(int(q.cost[4])) in cost and str(int(q.cost[1])) in cost and str(int(q.cost[2])) in cost,"Mixed preview did not show all prices")
 check(ThemeDB.fallback_font.get_string_size(cost,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x<g.size.x-54.,"Mixed quote would clip at actual viewport")
 print("Actual native typed route draw and caption: ",Corridor.caption(q)," / ",cost," at ",g.size)
func run():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.sound=false;g.vis=Art.new();g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Deck.new(g);g.wire=request
 if not await launch():finish(g);return
 var denied=await open(g,2,0,194,"legacy")
 if denied.is_empty():finish(g);return
 check(not denied.init.has("unifiedRoads") and not g.unified_roads(),"Normal bridge accepted a retired unversioned prototype flag")
 check(g.deck.construction_slots(3,false).has("bridge"),"Old ordinary bridge option changed")
 g.set_place("bridge");check(g.place=="bridge","Legacy separate bridge remapped")
 var defaults=await open(g,2,0,194,"default")
 if defaults.is_empty():finish(g);return
 check(not defaults.init.has("unifiedRoads"),"Ordinary default silently activated Road corridor")
 var known_route=[]
 for entry in [[2,0,194,Vector2(1024,600),"enabled"],[4,2,731,Vector2(1600,900),"enabled"],[12,5,246,Vector2(1920,1080),"enabled"],[2,0,194,Vector2(1024,600),"combined"]]:
  g.size=entry[3];g.zoom=.75
  var o=await open(g,int(entry[0]),int(entry[1]),int(entry[2]),entry[4])
  if o.is_empty():finish(g);return
  check(o.init.get("unifiedRoads",false) and g.unified_roads(),"Actual normal player local rule capability missing")
  if entry[4]=="combined":
   check(exact_default_vector(o.init.get("localPlaytestRules",{}),true) and int(o.init.players[0].heroModel)==225 and not o.init.has("civilianPlanner") and not o.init.has("governmentCenters"),"Combined native default launch did not retain only three exact flags and chosen identity")
   check(rows(g,o.opening).any(func(u):return u[1]=="field" and u[2]==0 and u.size()>34 and u[34] is Dictionary and u[34].get("field",{}).get("capacity",0)>0),"Combined launch lacks actual finite field")
  # A malformed/stale or foreign client session cannot revive a local rule.
  var actual_session=g.session.duplicate(true)
  var rejected=[{"init":false},{"localPlaytestRules":{}},{"localPlaytestRules":{"version":2,"unifiedRoads":true}},{"localPlaytestRules":{"version":"1","unifiedRoads":true}},{"localPlaytestRules":{"version":1,"unifiedRoads":"true"}},{"unifiedRoads":"true"},{"seat":1},{"online":true},{"watch":true},{"scenarioHash":"old"},{"stress":true},{"front":true},{"conquest":true},{"deathMatch":true}]
  for wrong in rejected:
   g.session=actual_session.merged(wrong,true);check(not g.unified_roads(),"Native capability escaped local init scope: "+str(wrong))
  g.session=actual_session
  var slots=g.deck.construction_slots(3,false)
  check(slots.has("road") and not slots.has("bridge"),"Two separate ordinary build options remained")
  check(g.deck.prices(g.db.types.road)==g.db.types.road.cost,"Per-plate Road ordinary fixed cost differs")
  check(g.desk.open_finder(),"Actual construction finder did not open")
  if g.desk.page=="build":
   g.desk.finder_entry.text="bridge"
   var matches=g.desk.finder_matches()
   check(matches.any(func(m):return m.kind=="road") and not matches.any(func(m):return m.kind=="bridge"),"Bridge search did not resolve to unified Road")
   g.desk.toggle("build")
  g.set_place("bridge");check(g.place=="road","Old direct bridge placement not remapped to Road")
  var route=await find_crossing(g,o.init)
  if route.is_empty():finish(g);return
  var from=route.a;var to=route.b;var q=route.quote
  if int(entry[0])==2:known_route=[from,to]
  var before=sections(g,o.opening).size();var stock_before=o.opening.stock.duplicate();var commands=builds(g).size()
  # Actual mouse anchor + pending quote, then ordinary Stop cancellation.
  g.set_place("road");g.focus=from;event(g,from,true,true);check(g.pipe_start>0,"Road drag anchor missing")
  g.preview_site(to);var pending=g.preview_pending
  var button=Rect2(12,g.size.y-g.panel_y+24,50,40)
  g.deck.buttons=[[button,["do","stop"],"",true]]
  var stop=InputEventMouseButton.new();stop.button_index=MOUSE_BUTTON_LEFT;stop.pressed=true;stop.position=button.get_center();g._unhandled_input(stop)
  var late=await read(func(p):return int(p.get("request",-1))==pending)
  if late.is_empty():finish(g);return
  g.receive(late);g.focus=to;event(g,to,false,true)
  request({"op":"speed","speed":1,"pause":true})
  var canceled=await read(func(p):return p.has("units") and p.get("pause",false))
  if canceled.is_empty():finish(g);return
  check(builds(g).size()==commands and sections(g,canceled).size()==before and canceled.stock==stock_before,"Canceled mixed drag paid stale sections")
  update(g,canceled)
  # New deliberate native drag, actual quote, typed CanvasItem draw and
  # actual paid Shift route. No synthetic authoritative quote.
  g.set_place("road");g.focus=from;event(g,from,true,true);g.preview_site(to)
  var fresh=g.preview_pending;var anchor=g.pipe_start
  var p=await read(func(v):return int(v.get("request",-1))==fresh)
  if p.is_empty():finish(g);return
  g.receive(p)
  check(g.check==p and p.segments==q.segments and p.cost==q.cost,"Fresh actual typed quote did not match ordinary dry/water planner")
  await draw_preview(g,p,to,anchor)
  g.focus=to;event(g,to,false,true)
  check(builds(g).size()==commands+1 and builds(g).back().data.queue and builds(g).back().data.what=="road" and g.place=="road","Intentional Shift did not send explicit new corridor command")
  var paid=await read(func(v):return v.has("units") and sections(g,v).size()==before+p.segments.size())
  if paid.is_empty():finish(g);return
  receipt(g,canceled,paid,p)
  var actual={}
  for u in sections(g,paid):actual[int(u[3])+int(u[4])*int(o.init.n)]=u[1]
  for segment in p.segments:check(actual.get(int(segment[0]),"")==segment[1],"Actual placed section kind diverges from preview")
  check(sections(g,paid).filter(func(u):return u[1]=="bridge").size()==p.bridgeCount,"Actual bridge count diverged")
  update(g,paid)
  check(g.deck.construction_slots(3,false).filter(func(k):return k in ["road","bridge"])==["road"],"Construction finder shared ordering not unified")
  var evidence=OS.get_environment("AON_INFRA_EVIDENCE")
  if not evidence.is_empty() and int(entry[0])==12:
   var file=FileAccess.open(evidence,FileAccess.WRITE)
   if file:file.store_string(JSON.stringify({"n":o.init.n,"map":o.init.map,"seed":o.init.seed,"terrain":o.init.terrain,"quote":p,"from":[from.x,from.y],"to":[to.x,to.y],"beforeStock":canceled.stock,"afterStock":paid.stock,"viewport":[g.size.x,g.size.y]}));file.close()
  print("Actual ",entry[0]," seats, ",o.init.n," tiles: ",p.roadCount," roads + ",p.bridgeCount," bridges, exact quote ",p.cost,", stale Stop debit zero")
 # Reopen the same actual map without the opt-in. A prior enabled match
 # cannot silently carry the rule forward; the known-valid mixed route's
 # explicit new command is rejected by the ordinary bridge with zero debit.
 var again=await open(g,2,0,194,"default")
 if again.is_empty():finish(g);return
 check(not again.init.has("unifiedRoads") and not g.unified_roads(),"Next default match inherited previous rule")
 if known_route:
  var start:Vector2=known_route[0];var end:Vector2=known_route[1]
  request({"op":"command","data":{"kind":"buildInfrastructure","what":"road","ids":g.selected,"target":int(start.x)+int(start.y)*int(again.init.n),"x":roundi(end.x*100),"y":roundi(end.y*100),"queue":false}})
  request({"op":"speed","speed":1,"pause":true})
  var refused=await read(func(p):return p.has("units") and p.get("pause",false))
  check(not refused.is_empty() and refused.stock==again.opening.stock and sections(g,refused).size()==sections(g,again.opening).size(),"Default next match accepted the known mixed command or charged resources")
 finish(g)
func finish(g):
 close_bridge();g.queue_free();await process_frame
 if not failures:print("Pass: disabled ordinary default/legacy flag, individual and three-rule default Road opens without QA environment, 2/4/12 actual typed TCP quote/paid bridge parity, exact CanvasItem preview and Stop/Shift cancellation")
 quit(int(failures>0))
