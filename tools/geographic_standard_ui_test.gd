extends SceneTree
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")
const Ground=preload("res://terrain.gd")
class Field extends "res://main.gd":
 var sent=[]
 var wire:Callable
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func send(packet):
  sent.append(packet.duplicate(true))
  if wire.is_valid() and packet.get("op","") in ["preview","solo"]:wire.call(packet)
class Art:
 var base_palette=Array()
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)
var failures=0
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var bytes=PackedByteArray()
var inbox=[]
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
 var until=Time.get_ticks_msec()+30000
 while Time.get_ticks_msec()<until:
  pump()
  while not inbox.is_empty():
   var p=inbox.pop_front()
   if p.has("error"):check(false,"Bridge: "+str(p.error));return {}
   if predicate.call(p):return p
  await process_frame
 check(false,"Actual local bridge reply timed out")
 return {}
func request(packet):
 socket.put_data((JSON.stringify(packet)+"\n").to_utf8_buffer())
func finish(g):
 if socket:socket.disconnect_from_host()
 if pid>=0:OS.kill(pid)
 server.stop()
 g.queue_free()
 await process_frame
 if not failures:print("Pass: Geographic ordinary native TCP setup, 8-seat previews and Standard/Watch launches")
 quit(int(failures>0))
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,txt):
 for c in g.ui.get_children():
  if c is Button and c.text==txt:return c
 return null
func click(g,txt):
 var b=find(g,txt)
 check(b!=null,"Missing button: "+txt)
 if b!=null:b.pressed.emit()
func _init():run.call_deferred()

func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.page="setup"
 if server.listen(0,"127.0.0.1")!=OK:check(false,"TCP listen");finish(g);return
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 var token="geographic-standard-native-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by local map QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+20000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"TCP bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 g.wire=request
 var atlas=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var maps=atlas.maps
 check(maps.size()==18 and maps.slice(15)==["Florida & Caribbean","West Asia & Middle East","Ancient Gaul & Armorica"],"Actual ordinary geographic list order")
 g.db={"maps":maps,"nations":[["A"],["B"],["C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile=g.DEFAULTS.duplicate(true)

 g.profile.count=8
 g.profile.map_seed="731"
 g.profile.mode=0
 g.profile.level=1
 g.profile.size=0
 g.setup_ui()
 var sample={}
 for map_id in [15,16,17]:
  var picker
  for c in g.ui.get_children():
   if c is OptionButton and c.item_count==maps.size() and c.get_item_text(map_id)==maps[map_id]:picker=c;break
  check(picker!=null,"Geographic map absent from ordinary map dropdown")
  if not picker:finish(g);return
  picker.select(map_id);picker.item_selected.emit(map_id)
  check(g.profile.map==map_id and g.profile.size==5 and g.sent.back().op=="preview" and g.sent.back().map==map_id and g.sent.back().size==5 and g.sent.back().count==8,"Ordinary selection, 8-seat fixed Colossal preview")
  var sizes
  for c in g.ui.get_children():
   if c is OptionButton and c.item_count==g.SIZES.size() and c.get_item_text(g.SIZES.size()-1)=="Colossal":sizes=c;break
  check(sizes!=null and sizes.disabled and sizes.selected==5,"Fixed size shown truthfully")
  sample=await read(func(p):return p.has("preview") and p.map==map_id and p.seed==731)
  if sample.is_empty():finish(g);return
  check(sample.n==448 and sample.size==5 and sample.bases.size()==8,"Actual ordinary native 448 tile preview")
  g.receive(sample)
  check(g.preview_tex.get_image().get_width()==448,"Actual engine terrain displayed")
 var options=g.room_options({"map":17,"size":0,"mode":0,"level":1,"resources":1,"era":0,"pop":2,"victory":0,"minutes":1,"reveal":0,"speed":0,"cheats":false,"seats":g.profile.seats.slice(0,8)})
 check(options.map==17 and options.size==5 and options.seats.size()==8,"Ordinary online options normalize fixed geography and preserve selected seats")
 var restored=Share.decode(Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(restored.ok and restored.settings.map==17 and restored.settings.size==5,"Ordinary setup code retains geographic map and size")
 g.start_setup()
 check(g.sent.back().op=="solo" and g.sent.back().map==17 and g.sent.back().size==5 and g.sent.back().mode==0,"Normal start command selects geographic map")
 var init=await read(func(p):return p.has("init"))
 check(init.get("map",-1)==17 and init.get("n",-1)==448 and init.get("terrain",null)==sample.preview and not init.has("scenarioHash"),"Standard solo actual terrain matches preview, no scenario room")
 g.watching=true;g.setup_ui();g.start_setup()
 var watch=await read(func(p):return p.has("init") and p.get("watch",false))
 check(watch.get("map",-1)==17 and watch.get("terrain",null)==sample.preview and not watch.has("scenarioHash"),"Ordinary Watch launch uses exact same terrain")
 finish(g)
