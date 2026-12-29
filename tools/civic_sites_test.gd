extends SceneTree
const Sites=preload("res://civic_sites.gd")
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
 if not ok:failures+=1;printerr("CIVIC SITES QA: "+why)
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
func click(g,p):
 if p.x<0:check(false,"missing native hit region");return
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=down;g._unhandled_input(e)
func open_sites(g,via_needs=false):
 if g.desk.page!="":key(g,KEY_ESCAPE)
 key(g,KEY_B,true)
 if via_needs:click(g,point(g,["page","needs"]))
 click(g,point(g,["page",Sites.PAGE]))
 check(g.desk.page==Sites.PAGE,"visible entry did not open from management dashboard")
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
 var token="civic-sites-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by civic site QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+15000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 var setup={"op":"solo","name":"Civic QA","civ":3,"level":0,"map":0,"size":0,"count":2,"resources":1,"seed":194,"reveal":2,"pop":200,"era":0,"speed":1,"victory":"conquest","minutes":30}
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
 var summary=Sites.collect(g.units,0,g.db.types)
 var capture=OS.get_environment("AON_CIVIC_CAPTURE_JSON")
 if not capture.is_empty():
  var out=FileAccess.open(capture,FileAccess.WRITE)
  if out:out.store_string(JSON.stringify({"source":"Actual paused local TCP opening and paid civilian orders","tick":actual.tick,"summary":summary.total,"groups":summary.groups,"field_rows":g.units.values(),"stock":stock}));out.close()
 check(summary.total.unfinished>=1 and summary.total.jobs>=1,"actual paid unfinished plan and worker queue counted")
 check(g.units.values().any(func(u):return u[2]==1 and u[1]=="hq"),"fixture should include actual foreign HQ")
 check(summary.by_kind.hq.rows.size()==1 and summary.by_kind.hq.rows[0][0]==hq,"enemy site visible but not counted")
 var homes=summary.by_kind.home.rows
 var unfinished=homes.filter(func(u):return u[9]>0)
 var home_id=int(unfinished[0][0])
 open_sites(g)
 check(g.group_strip_rects().is_empty(),"site register did not isolate group strip")
 key(g,KEY_1,true);check(g.groups.is_empty() and g.desk.page==Sites.PAGE,"private modal allowed group hotkey")
 test_bounds(g)
 click(g,point(g,["civic_filter",1]))
 check(g.desk.civic.current().by_kind.home.rows.size()==unfinished.size(),"actual unfinished filter")
 click(g,point(g,["civic_inspect","home",0,1]))
 check(g.desk.civic.kind=="home","actual type detail not open");test_bounds(g)
 var one=point(g,["civic_one","home",0,1,home_id])
 click(g,one)
 check(g.selected==[home_id] and g.desk.page=="","actual own plan Locate failed")
 open_sites(g,true);click(g,point(g,["civic_filter",2]))
 check(g.desk.civic.current().by_kind.hq.rows.size()==1,"actual queue filter")
 click(g,point(g,["civic_select","hq",0,2]))
 check(g.selected==[hq] and g.desk.page=="","select matching own queue sites")
 # Stable ID cycling, stale actions, correction and owner privacy using
 # real packet rows with controlled local presentation substitutions.
 open_sites(g)
 click(g,point(g,["civic_locate","home",0,0]))
 var first=int(g.selected[0])
 open_sites(g)
 click(g,point(g,["civic_locate","home",0,0]))
 var second=int(g.selected[0])
 if homes.size()>1:check(first!=second,"Locate did not cycle across own actual buildings")
 open_sites(g)
 click(g,point(g,["civic_filter",1]));click(g,point(g,["civic_inspect","home",0,1]))
 one=point(g,["civic_one","home",0,1,home_id])
 var before=g.selected.duplicate()
 g.units=g.units.duplicate(true);g.units[home_id][2]=1
 click(g,one)
 check(g.selected==before and g.desk.page==Sites.PAGE,"stale transferred site selected")
 g.units=source.duplicate(true)
 key(g,KEY_BACKSPACE);click(g,point(g,["civic_filter",0]))
 var old=point(g,["civic_select","hq",0,0]);g.size=Vector2(1600,900);click(g,old)
 check(g.selected==before and g.desk.page==Sites.PAGE,"stale pre-resize click selected")
 g.size=Vector2(1024,600);old=point(g,["civic_select","hq",0,0]);g.session.seat=1;click(g,old)
 check(g.selected==before and g.desk.page==Sites.PAGE,"stale other-seat click selected")
 g.session.seat=0;g.desk.receive({"tick":actual.tick,"correction":{"stable":actual.tick}},actual)
 check(g.desk.page=="" and g.desk.regions.is_empty() and g.desk.civic.cycle.is_empty(),"replay correction failed to invalidate")
 g.session.watch=true;g.desk.toggle(Sites.PAGE);check(g.desk.page=="","Watch opened private register")
 g.session.watch=false;g.state.dead=true;g.desk.toggle(Sites.PAGE);check(g.desk.page=="","eliminated opened private register")
 g.state.dead=false
 # A real newer private Sanctuary row nests Archive progress under the
 # completed Charter. It is another service install, never a second job or
 # a hidden rival lookup. Explicit legacy/completed cases stay ready.
 var archive=source[hq].duplicate(true);archive[0]=60001;archive[1]="university";archive[9]=0;archive[18]=[];archive[31]=""
 archive[34]={"sanctuary":{"active":true,"left":0,"archive":{"installed":true,"active":false,"left":80,"total":250}}}
 var info=Sites.collect({60001:archive},0,g.db.types,2)
 check(info.total.installs==1 and info.total.jobs==0 and info.groups.size()==1,"Nested Archive installation not counted as one real service")
 check(g.desk.civic.site_status(archive)=="Sanctuary Archive · 8s work","Archive work status omitted")
 archive[34].sanctuary.archive.left=0
 check(Sites.collect({60001:archive},0,g.db.types,2).groups.is_empty(),"Completed Archive counted as installing")
 archive[34].sanctuary.erase("archive")
 check(Sites.collect({60001:archive},0,g.db.types,2).groups.is_empty(),"Legacy completed Charter misclassified")
 # Use actual own housing row to test large 12-seat client-side count and
 # stable pagination, including zero HP, non-civic and queue-waiting cases.
 g.units={}
 var sample=source[home_id].duplicate(true);sample[9]=0
 for i in 2000:
  var row=sample.duplicate(true);row[0]=10000+i;row[2]=0;g.units[10000+i]=row
 for i in range(1,12):
  var row=sample.duplicate(true);row[0]=20000+i;row[2]=i;g.units[20000+i]=row
 var queue=source[hq].duplicate(true);queue[18][0][1]=0;g.units[hq]=queue
 var dead=sample.duplicate(true);dead[0]=60000;dead[7]=0;g.units[60000]=dead
 open_sites(g)
 check(g.desk.civic.current().total.count==2001 and g.desk.civic.current().total.waiting==1,"large own-only count/actual queue wait")
 click(g,point(g,["civic_filter",3]))
 check(g.desk.civic.current().groups.size()==1 and g.desk.civic.current().by_kind.hq.waiting==1,"waiting filter")
 click(g,point(g,["civic_filter",0]));click(g,point(g,["civic_inspect","home",0,0]))
 click(g,point(g,["civic_scroll",1]));check(g.desk.civic.offset>0,"detail pagination")
 test_bounds(g)
 key(g,KEY_ESCAPE)
 check(g.writes.is_empty() and source[home_id][2]==0 and actual.stock==stock,"UI sent a game order or mutated real packet")
 finish(g)
func finish(g):
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 if failures==0:print("Pass: actual own civilian build/queue packet, Civic Sites filters/detail, read-only select/locate, stale seat/site/replay, 2,000-site pagination and three native viewports")
 quit(1 if failures else 0)
