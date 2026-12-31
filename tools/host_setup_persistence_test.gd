extends "res://tools/ready_context_native_test.gd"
# Actual native Standard setup and accepted relay settings, no gameplay.
class ProfileArt:
 var textures={}
 var base_palette=[]
 var objs={}
 var mapn=0
 func _init(db):
  for c in db.colors:base_palette.append(Color(c))
 func save_models(_cfg):pass
 func load_models(_cfg):pass
class ProfileDeck:
 var launches={}
 var tree_open=false
 var scores_open=true
class ActualHost extends "res://main.gd":
 var sent=[]
 var received=[]
 var profile_writes=0
 func _ready():pass
 func _process(_dt):network()
 func initialize(port,name_for_qa):
  for n in [world,camera,hud,lens,ui,dash,chart]:add_child(n)
  size=Vector2(1024,600)
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  vis=ProfileArt.new(db);deck=ProfileDeck.new()
  profile=DEFAULTS.duplicate(true);profile.name=name_for_qa
  if server.listen(0,"127.0.0.1")!=OK:return
  token=Crypto.new().generate_random_bytes(24).hex_encode()
  var node=OS.get_environment("AON_QA_NODE")
  if node.is_empty():node="node"
  var deny="const localFetch=globalThis.fetch; globalThis.fetch=async(_url,options)=>localFetch('http://127.0.0.1:%d/',options)"%port
  var keep=ProjectSettings.globalize_path("user://host-setup-qa-"+token)
  pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token,keep],false)
 func send(packet):
  sent.append(packet.duplicate(true));super.send(packet)
 func receive(packet):
  received.append(packet.duplicate(true));super.receive(packet)
 func save_profile():
  profile_writes+=1
  return super.save_profile()
 func home():page="home";clear()
 func refresh():pass
func setup_real_host(port,label):
 var g=ActualHost.new();root.add_child(g);games.append(g);g.initialize(port,label);await activate(g)
 if not await until(func():return g.ready_net and g.page=="home","actual host TCP handshake"):return null
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.profile.mode=0;g.profile.map=0;g.profile.level=0;g.profile.size=0;g.profile.resources=1;g.profile.reveal=2;g.profile.speed=1
 g.open_lobby()
 if not await until(func():return not g.busy and g.lobby.has("rooms"),"actual host browser"):return null
 return g
func disk_is(map,resources):
 var cfg=ConfigFile.new()
 return cfg.load("user://setup.cfg")==OK and int(cfg.get_value("setup","map",-1))==map and int(cfg.get_value("setup","resources",-1))==resources
func host_new(g):
 await activate(g);await button_click(named(g,"Host a Game"))
 await button_click(g.local_playtest_panel.apply_button)
 return await until(func():return g.in_room() and not g.busy,"actual host new room")
func leave_host(g):
 await activate(g);await button_click(named(g,"Leave"))
 if not await until(func():return not g.in_room() and not g.busy,"actual host Leave"):return false
 g.request("list")
 return await until(func():return not g.busy and g.lobby.get("rooms",[]).is_empty(),"actual absent former room")
func join_current(g,code):
 await activate(g);g.request("poll" if g.in_room() else "list")
 if not await until(func():return not g.in_room() and not g.busy and g.lobby.get("rooms",[]).any(func(r):return r.code==code),"actual guest browser refresh"):return false
 await button_click(named(g,"Join"))
 return await until(func():return g.in_room() and not g.busy and g.lobby.room.code==code,"actual guest joins new room")
func resource_picker(g):
 for n in g.ui.get_children():
  if n is OptionButton and n.item_count==g.PLENTY.size() and n.get_item_text(0)==g.PLENTY[0] and not n.is_queued_for_deletion():return n
 return null
func select_native(picker,target):
 if not is_instance_valid(picker) or picker.disabled:check(false,"Actual setting control missing");return false
 picker.select(target);picker.item_selected.emit(target)
 return true
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var data_root=OS.get_environment("XDG_DATA_HOME");var profile_path=ProjectSettings.globalize_path("user://setup.cfg")
 if not data_root.begins_with("/tmp/check-") or not profile_path.begins_with(data_root+"/") or FileAccess.file_exists(profile_path):check(false,"isolated hosted profile fixture required");quit(1);return
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://host-setup-persistence-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/host_setup_persistence_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_real_host(port,"Host persistence QA")
 var guest=await setup_client(port,"Guest persistence QA")
 if not host or not guest:await clean_up();quit(1);return
 host.profile.map=0;host.profile.resources=1;host.profile.size=0
 if not await prepare_room(host,guest,0):await clean_up();quit(1);return
 check(int(host.lobby.room.options.map)==0 and int(host.lobby.room.options.resources)==1,"accepted baseline settings")
 # The native host changes a setting when the actual relay is unavailable.
 await activate(host);marker(".offline",host.profile.name)
 var writes=host.profile_writes
 check(select_native(map_picker(host),14),"actual map picker")
 if not await until(func():return not host.busy and host.status=="Lobby unavailable","actual rejected host change"):await clean_up();quit(1);return
 check(int(host.table.map)==0 and int(host.lobby.room.options.map)==0 and int(host.profile.map)==0 and host.profile_writes==writes and disk_is(0,1),"rejected proposal did not overwrite actual saved profile")
 DirAccess.remove_absolute(port_path+".offline");host.request("poll")
 check(await until(func():return not host.busy and host.status=="" and int(host.lobby.room.options.map)==0,"actual reconnect confirms old map") and int(host.profile.map)==0 and host.profile_writes==writes and disk_is(0,1),"reconnect preserves exact accepted saved profile")
 if not await leave_host(host) or not await host_new(host):await clean_up();quit(1);return
 check(int(host.lobby.room.options.map)==0 and int(host.lobby.room.options.resources)==1,"next actual host room retains accepted settings")
 print("HOST SETUP SAVED rejected map14 never overwrites accepted map0 in actual file or rehost")
 var code=str(host.lobby.room.code)
 if not await join_current(guest,code):await clean_up();quit(1);return
 # Shared settings are editable by both actual authenticated room members.
 var guest_profile=guest.profile.duplicate(true);writes=host.profile_writes
 await activate(guest)
 check(select_native(map_picker(guest),14),"actual guest map picker")
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.map)==14,"guest accepted map14"):await clean_up();quit(1);return
 await activate(guest);check(select_native(resource_picker(guest),3),"actual guest resource picker")
 if not await until(func():return not guest.busy and int(guest.lobby.room.options.resources)==3,"guest accepted resources3"):await clean_up();quit(1);return
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and int(host.lobby.room.options.map)==14 and int(host.lobby.room.options.resources)==3,"host receives exact accepted shared map/resources"):await clean_up();quit(1);return
 check(int(host.table.map)==14 and int(host.table.resources)==3 and int(host.profile.map)==14 and int(host.profile.resources)==3 and disk_is(14,3) and host.profile_writes==writes+1,"combined actual accepted shared map/resources remembered once")
 check(guest.profile==guest_profile,"guest local profile remains unchanged")
 writes=host.profile_writes;host.request("poll")
 check(await until(func():return not host.busy,"identical accepted poll") and host.profile_writes==writes and disk_is(14,3),"duplicate accepted reply causes no extra disk write")
 if not await leave_host(host) or not await host_new(host):await clean_up();quit(1);return
 check(int(host.lobby.room.options.map)==14 and int(host.lobby.room.options.resources)==3,"next actual host room preserves last accepted shared map/resources")
 print("HOST SETUP SAVED actual guest map14/resources3 accepted host file/rehost, guest profile unchanged, duplicate no write")
 # Existing own acknowledged host change remains the positive control.
 await activate(host);check(select_native(resource_picker(host),2),"actual host resources2 picker")
 if not await until(func():return not host.busy and int(host.lobby.room.options.resources)==2,"host accepted resources2"):await clean_up();quit(1);return
 check(int(host.profile.resources)==2 and disk_is(14,2),"existing own accepted change saved")
 if not await leave_host(host) or not await host_new(host):await clean_up();quit(1);return
 check(int(host.lobby.room.options.resources)==2,"accepted own host choice retained on next actual create")
 print("HOST SETUP SAVED accepted own host resources2 preserved")
 # Topology and local-only preferences are never copied from the shared room.
 var local_seats=host.profile.seats.duplicate(true)
 host.profile.seatResources={"3":175};host.profile.seatWorkers={"3":20};host.profile.secondaryDeadline=30
 var locals=[host.profile.seatResources.duplicate(true),host.profile.seatWorkers.duplicate(true),host.profile.secondaryDeadline]
 writes=host.profile_writes
 await activate(host);await button_click(named(host,"Fill all 12"))
 if not await until(func():return not host.busy and rows_count(host)==12,"actual twelve-seat topology accepted"):await clean_up();quit(1);return
 await activate(host);await button_click(named(host,"2 teams"))
 if not await until(func():return not host.busy and int(host.lobby.room.options.seats[0].team)==1,"actual team topology accepted"):await clean_up();quit(1);return
 check(host.profile.seats==local_seats and host.profile.seatResources==locals[0] and host.profile.seatWorkers==locals[1] and host.profile.secondaryDeadline==locals[2] and host.profile_writes==writes,"seats/team/local advanced preferences not copied or written")
 # An old accepted room reply held after the relay read cannot alter a
 # later accepted room or remembered preferences after explicit Leave.
 var old_code=str(host.lobby.room.code)
 await activate(host);marker(".hold_setup",host.profile.name);host.request("poll")
 if not await until(func():return host.busy and FileAccess.file_exists(port_path+".held_setup"),"actual old accepted poll held"):await clean_up();quit(1);return
 await button_click(named(host,"Leave"))
 if not await until(func():return not host.in_room() and not host.busy,"explicit Leave before old accepted reply"):marker(".release_setup");await clean_up();quit(1);return
 host.profile.mode=2
 if not await host_new(host):marker(".release_setup");await clean_up();quit(1);return
 var new_code=str(host.lobby.room.code)
 check(new_code!=old_code and int(host.lobby.room.options.mode)==1 and int(host.profile.mode)==2,"initial forced room mode does not overwrite local preference")
 writes=host.profile_writes
 marker(".release_setup");await create_timer(.3).timeout
 host.request("poll")
 check(await until(func():return host.in_room() and not host.busy and host.lobby.room.code==new_code,"actual new membership remains after old callback") and int(host.profile.mode)==2 and host.profile_writes==writes and disk_is(14,2),"stale response and duplicate create normalization do not persist")
 print("Pass: HOST SETUP SAVED rejected/accepted actual profile file, duplicate/stale guards, local and seat/team exclusions, forced initial mode preserved")
 await clean_up()
 quit(int(failures>0))
func rows_count(g):
 return g.rows().size()
