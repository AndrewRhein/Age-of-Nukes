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
 if not failures:print("Pass: Willow Marsh native TCP setup, real previews and starts, stable presets/share, solo/watch launch")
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
 var token="willow-marsh-native-qa"
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled by local map QA')}"
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token],false)
 var end=Time.get_ticks_msec()+20000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"TCP bridge connection");finish(g);return
 await read(func(p):return p.get("token","")==token)
 g.wire=request
 var atlas=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var maps=atlas.maps
 check(maps.size()==18 and maps[13]=="Alpine Pass" and maps[14]=="Willow Marsh","Real generated map list order")
 g.db={"maps":maps,"nations":[["A"],["B"],["C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.count=12
 g.profile.map_seed="731"
 g.profile.size=5
 g.profile.victory=g.PROSPERITY;g.profile.minutes=4;g.profile.secondaryDeadline=30;g.profile.gatherPace=150;g.profile.depositAbundance=200;g.profile.seatEras={"0":0,"11":3}
 g.profile.seatWorkers={"0":3,"11":20};g.profile.seatResources={"0":25,"11":400};g.profile.aiTargets={"0":50,"11":500}
 g.setup_ui()
 var picker
 for c in g.ui.get_children():
  if c is OptionButton and c.item_count==maps.size() and c.get_item_text(14)=="Willow Marsh":picker=c;break
 check(picker!=null,"Willow Marsh absent from setup map dropdown")
 if not picker:finish(g);return
 picker.select(14)
 picker.item_selected.emit(14)
 check(g.profile.map==14 and g.sent.back().op=="preview" and g.sent.back().map==14 and g.sent.back().seed==731 and g.sent.back().count==12,"Actual selection sends seeded 12-seat Willow Marsh preview")
 var about=g.ui.get_children().filter(func(c):return c is Label and "central meadow" in c.text)
 check(about.size()==1,"Map's description is correct")
 if about.size()==1:
  var t=about[0]
  check(t.get_theme_font("font").get_string_size(t.text,HORIZONTAL_ALIGNMENT_LEFT,-1,t.get_theme_font_size("font_size")).x<=t.size.x,"Map description clips at 1024×600")
 # Actual local bridge sends the 448-tile seeded preview. Use main.gd's
 # receive handler and inspect native ImageTexture pixels against wire bytes.
 var sample=await read(func(p):return p.has("preview") and p.map==14 and p.seed==731)
 if sample.is_empty():finish(g);return
 check(sample.n==448 and sample.bases.size()==12 and sample.get("cliffs",[]).is_empty(),"Actual Colossal preview, 12 starts, no cliffs")
 var unchanged=sample.duplicate(true)
 g.receive(sample)
 var image=g.preview_tex.get_image()
 var raw=Marshalls.base64_to_raw(sample.preview)
 var paint=Ground.style(sample)
 check(paint[0]==0 and image.get_width()==448 and image.get_height()==448,"Willow defaults to green actual terrain")
 var colors=[Color("0b2f49"),Color("15506a"),paint[2],paint[1]]
 var seen={}
 for y in range(0,int(sample.n),5):
  for x in range(0,int(sample.n),5):
   var t=raw[y*int(sample.n)+x]
   var k=0 if t<=75 else 1 if t<128 else 2 if t<=150 else 3
   seen[k]=true
   check(image.get_pixel(x,y).is_equal_approx(colors[k]),"Wire terrain class rendered incorrectly")
 check(seen.size()==4 and sample==unchanged and g.preview_bases==sample.bases,"All four material classes and starts, source packet unchanged")
 var evidence=OS.get_environment("AON_WILLOW_PREVIEW")
 if not evidence.is_empty():
  var export=image.duplicate()
  export.resize(896,896,Image.INTERPOLATE_NEAREST)
  check(export.save_png(evidence)==OK,"Native rendered preview evidence exported")
 g.terrain_surface="snow";g.show_preview(sample)
 check(Ground.style(sample,"snow")[0]==3 and g.preview_tex.get_image().get_pixel(224,224).is_equal_approx(Ground.style(sample,"snow")[1]),"Local surface override does not change map bytes")
 g.terrain_surface="auto";g.show_preview(sample)
 check(g.seat_count()==12,"Twelve local seats")
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=viewport;g.setup_ui()
  for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Map setup control outside "+str(viewport))
 var settings=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(settings.map_name=="Willow Marsh" and settings.map_seed=="731" and settings.seatWorkers==g.profile.seatWorkers and settings.seatResources==g.profile.seatResources and settings.aiTargets==g.profile.aiTargets and settings.gatherPace==150 and settings.depositAbundance==200 and settings.secondaryDeadline==30 and settings.seatEras==g.profile.seatEras,"Preset stable map identity and seed")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.map==14 and decoded.settings.map_seed=="731" and decoded.settings.victory==g.PROSPERITY and decoded.settings.minutes==4 and decoded.settings.seatWorkers==g.profile.seatWorkers and decoded.settings.seatResources==g.profile.seatResources and decoded.settings.aiTargets==g.profile.aiTargets and decoded.settings.gatherPace==150 and decoded.settings.depositAbundance==200 and decoded.settings.secondaryDeadline==30 and decoded.settings.seatEras==g.profile.seatEras,"Share setup map and seed")
 # A moved map index still loads by the stable name.
 var moved=maps.duplicate()
 moved.remove_at(14);moved.push_front("Willow Marsh")
 var reordered=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),moved)
 check(reordered.ok and reordered.settings.map==0,"Shared Willow Marsh resolves after reorder")
 # Actual share UI restores this selection, not just the stored value.
 g.profile.map=0;g.profile.map_seed="0";g.profile.seatWorkers={};g.profile.seatResources={};g.profile.aiTargets={};g.profile.gatherPace=100;g.profile.depositAbundance=100;g.profile.secondaryDeadline=0;g.profile.seatEras={};g.setup_ui()
 click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code")
 check("Willow Marsh" in g.share_notice and "Seed 731" in g.share_notice and "80,000" in g.share_notice and "30m deadline" in g.share_notice and "150%" in g.share_notice and "200%" in g.share_notice and "2 era overrides" in g.share_notice,"Actual validation names Willow Marsh and its seed")
 click(g,"Apply setup")
 check(g.profile.map==14 and g.profile.map_seed=="731" and g.sent.back().map==14 and g.sent.back().seed==731,"Applied code refreshes actual preview")
 g.start_setup()
 check(g.sent.back().op=="solo" and g.sent.back().map==14 and g.sent.back().seed==731 and g.sent.back().victory=="prosperity" and g.sent.back().minutes==90 and g.sent.back().seatWorkers[0]==3 and g.sent.back().seatWorkers[11]==20 and g.sent.back().handicaps[0]==25 and g.sent.back().handicaps[11]==400 and g.sent.back().aiTargets[0]==0 and g.sent.back().aiTargets[11]==500 and g.sent.back().gatherPace==150 and g.sent.back().depositAbundance==200 and g.sent.back().secondaryDeadline==30 and g.sent.back().seatEras[0]==0 and g.sent.back().seatEras[11]==3,"Actual local launch uses the new map and all custom policies")
 var init=await read(func(p):return p.has("init"))
 check(init.get("map",-1)==14 and init.get("seed",-1)==731 and init.get("n",-1)==448 and init.get("terrain",null)==sample.preview,"Actual solo launch uses the same native preview terrain bytes")
 g.watching=true;g.setup_ui();g.start_setup()
 check(g.sent.back().watch and g.sent.back().map==14 and g.sent.back().seed==731 and g.sent.back().seatWorkers[0]==3 and g.sent.back().seatWorkers[11]==20 and g.sent.back().aiTargets[0]==50 and g.sent.back().aiTargets[11]==500 and g.sent.back().gatherPace==150 and g.sent.back().depositAbundance==200 and g.sent.back().secondaryDeadline==30 and g.sent.back().seatEras[0]==0 and g.sent.back().seatEras[11]==3,"Actual watch launch uses all settings")
 var watch=await read(func(p):return p.has("init") and p.get("watch",false))
 check(watch.get("map",-1)==14 and watch.get("seed",-1)==731 and watch.get("terrain",null)==sample.preview,"Actual watch launch terrain identity")
 finish(g)
