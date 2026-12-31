extends "res://tools/scenario_native_tcp_qa.gd"
# Actual native lobby controls and two separately authenticated production
# bridges, using the existing loopback HTTP relay. No public service.
class LobbyArt:
 var textures={}
 var base_palette=[]
 var roster=[]
 var presidents=[]
 var mapn=0
 var outlines=null
 var objs={}
 var visibility:Image
 var forest=Forest.new()
 var resets=0
 func _init(db):
  for color in db.colors:base_palette.append(Color(color))
  presidents=db.catalog.president.skins
 func reset():resets+=1;objs.clear()
 func battlefield(packet,_surface,_atmosphere):
  mapn=int(packet.n);roster=packet.players
  visibility=Image.create(mapn,mapn,false,Image.FORMAT_R8);visibility.fill(Color.WHITE)
 func set_fog(raw,_shade):
  var bytes=Marshalls.base64_to_raw(raw)
  if bytes.size()==mapn*mapn:visibility=Image.create_from_data(mapn,mapn,false,Image.FORMAT_R8,bytes)
 func show_fog(sight,_light,_veil):visibility=sight
 func update_wells(_deposits,_god):pass
 func remove(id):objs.erase(id)
 func retire(_f):pass
 func plant(_n):pass
var games=[]
var relay_pid=0
var port_path=""
func named(g,caption):
 for child in g.ui.get_children():
  if child is Button and child.text==caption:return child
 return null
func activate(g,viewport=Vector2(1024,600)):
 root.size=Vector2i(viewport);root.content_scale_size=Vector2i(viewport)
 for client in games:
  client.visible=client==g
  for canvas in [client.hud,client.lens,client.chart,client.dash,client.ui]:canvas.visible=client==g
 g.size=viewport
 if g.page=="lobby":g.lobby_ui()
 await process_frame;await process_frame
func setup_client(port,label):
 var g=Game.new();root.add_child(g);games.append(g);g.initialize(port,label);g.vis=LobbyArt.new(g.db)
 await activate(g)
 if not await until(func():return g.ready_net and g.page=="home","native bridge handshake "+label):return null
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.profile.mode=0;g.profile.map=14;g.profile.level=0;g.profile.size=0;g.profile.reveal=2;g.profile.speed=1;g.profile.resources=3
 g.open_lobby()
 if not await until(func():return not g.busy and g.lobby.has("rooms"),"actual native room listing "+label):return null
 return g
func bounds(panel,viewport):
 check(Rect2(Vector2.ZERO,viewport).encloses(panel.panel.get_global_rect()),"Shared modal clipped at "+str(viewport)+" / "+str(panel.panel.get_global_rect()))
 for n in panel.checks.values()+panel.match_checks.values()+[panel.enable_button,panel.reset_button,panel.cancel_button,panel.apply_button]:
  if n.visible:check(panel.panel.get_global_rect().encloses(n.get_global_rect()),"Shared panel control clipped at "+str(viewport))
func clean_up():
 for g in games:
  if is_instance_valid(g):g.queue_free()
 await process_frame;await process_frame
 if relay_pid>0:OS.kill(relay_pid)
 if not port_path.is_empty():DirAccess.remove_absolute(port_path)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 port_path=ProjectSettings.globalize_path("user://shared-rules-relay-"+str(Time.get_ticks_usec())+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"loopback relay port"):await clean_up();quit(1);return
 var port=int(FileAccess.get_file_as_string(port_path))
 var host=await setup_client(port,"Host QA")
 var guest=await setup_client(port,"Guest QA")
 if not host or not guest:await clean_up();quit(1);return
 # The default Host confirmation is a real all-zero room, not just a
 # mocked packet. Leave it before the enabled-room regression below.
 await activate(host)
 await button_click(named(host,"Host a Game"))
 var legacy=host.local_playtest_panel
 check(is_instance_valid(legacy) and legacy.checks.size()==4 and legacy.checks.values().all(func(n):return not n.button_pressed),"Actual default rules unchecked before host")
 if not is_instance_valid(legacy):await clean_up();quit(1);return
 check(legacy.match_checks.size()==2 and legacy.match_checks.values().all(func(n):return not n.button_pressed),"Default host preserves magic and wildlife")
 await button_click(legacy.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual default room creation"):await clean_up();quit(1);return
 var legacy_creates=host.sent.filter(func(p):return p.get("op","")=="room" and p.get("action","")=="create")
 check(legacy_creates.size()==1 and not legacy_creates[0].args.has("sharedRules") and not host.lobby.room.options.has("sharedRules") and not host.lobby.room.has("sharedRulesVersion"),"Actual default confirmation creates exactly one ordinary room without a shared marker")
 await button_click(named(host,"Leave"))
 if not await until(func():return not host.in_room() and not host.busy,"actual leave default room"):await clean_up();quit(1);return
 if not host.lobby.get("rooms",[]).is_empty():
  host.request("list")
  await until(func():return not host.busy and host.lobby.get("rooms",[]).is_empty(),"default room removed")
 var profile=host.profile.duplicate(true)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  await activate(host,viewport)
  var before=host.sent.size();await button_click(named(host,"Host a Game"))
  var panel=host.local_playtest_panel
  check(is_instance_valid(panel) and panel.shared_mode==1,"Actual Host button opens shared rule selector")
  if not is_instance_valid(panel):continue
  bounds(panel,viewport);check(panel.checks.size()==4 and panel.checks.has("heroChoice"),"Four shared opening/civilian choices")
  check(panel.checks.values().all(func(n):return not n.button_pressed),"New host begins with legacy shared rules off")
  await button_click(panel.enable_button);check(panel.checks.values().all(func(n):return n.button_pressed) and panel.match_checks.values().all(func(n):return not n.button_pressed),"Enable all four does not disable magic/wildlife")
  await button_click(panel.cancel_button)
  check(not is_instance_valid(host.local_playtest_panel) and host.profile==profile and host.sent.size()==before,"Cancel sent a create request or changed profile")
 await activate(host)
 await button_click(named(host,"Host a Game"));var panel=host.local_playtest_panel
 await button_click(panel.enable_button);await button_click(panel.checks.heroChoice);await button_click(panel.match_checks.disableMagic);await button_click(panel.match_checks.disableWildlife);await button_click(panel.apply_button)
 if not await until(func():return host.in_room() and not host.busy,"actual shared room creation"):await clean_up();quit(1);return
 check(int(host.lobby.room.options.sharedRules)==55 and int(host.lobby.room.options.mode)==0,"Authoritative host shared vector")
 var create=host.sent.filter(func(p):return p.get("op","")=="room" and p.get("action","")=="create" and p.args.has("sharedRules"))
 check(create.size()==1 and int(create[0].args.sharedRules)==55,"One exact host packet")
 await activate(guest)
 guest.request("list")
 if not await until(func():return not guest.busy and guest.lobby.rooms.size()==1,"actual guest sees room"):await clean_up();quit(1);return
 await button_click(named(guest,"Join"))
 if not await until(func():return guest.in_room() and not guest.busy,"actual guest joined shared room"):await clean_up();quit(1);return
 check(int(guest.lobby.room.options.sharedRules)==55 and guest.lobby.room.code==host.lobby.room.code,"Guest sees identical immutable vector")
 for g in [host,guest]:
  for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
   await activate(g,viewport);var before=g.sent.size()
   await button_click(named(g,"Rules 5/6"));panel=g.local_playtest_panel
   check(is_instance_valid(panel) and panel.shared_mode==2,"Actual joined rules are inspectable")
   if not is_instance_valid(panel):continue
   bounds(panel,viewport);check(panel.match_checks.values().all(func(n):return n.disabled and n.button_pressed),"Read-only match options confirmed by both clients");check(panel.checks.values().all(func(n):return n.disabled) and not panel.checks.heroChoice.button_pressed and panel.checks.values().filter(func(n):return n.button_pressed).size()==3,"Guest and host cannot alter confirmed rules")
   check(not panel.apply_button.visible and not panel.enable_button.visible and not panel.reset_button.visible,"Read-only panel exposes no apply action")
   await button_click(panel.cancel_button);check(g.sent.size()==before,"Reading confirmed rules sent no order")
 await activate(guest);await button_click(named(guest,"Ready Up"))
 if not await until(func():return not guest.busy and guest.lobby.room.players[1].ready,"native guest ready"):await clean_up();quit(1);return
 await activate(host);host.request("poll")
 if not await until(func():return not host.busy and host.room_ready(),"host sees readiness"):await clean_up();quit(1);return
 await button_click(named(host,"Start Game"))
 await until(func():return host.received.any(func(p):return p.get("starting",false)),"actual host opening agreement")
 guest.request("poll")
 await until(func():return guest.received.any(func(p):return p.get("starting",false)),"actual guest opening agreement")
 check(host.page=="lobby" and guest.page=="lobby" and host.status.contains("confirming shared rules") and guest.status.contains("confirming shared rules"),"No premature gameplay or misleading status")
 if not await until(func():return host.page=="game" and guest.page=="game","actual agreed shared native start",40.):await clean_up();quit(1);return
 check(host.session.get("sharedRules",{})==guest.session.get("sharedRules",{}) and int(host.session.sharedRules.mask)==55 and int(host.session.sharedRules.version)==3,"Confirmed shared init identical")
 var confirmed=host.session.get("matchOptions",{})
 check(confirmed==guest.session.get("matchOptions",{}) and confirmed.size()==3 and float(confirmed.get("version",0))==1. and confirmed.get("disableMagic")==true and confirmed.get("disableWildlife")==true,"Confirmed match opt-outs are identical")
 if not await until(func():return host.state.has("wild") and guest.state.has("wild"),"actual opt-out snapshots"):await clean_up();quit(1);return
 check(not host.state.has("battleBook") and not guest.state.has("battleBook") and host.state.wild.is_empty() and guest.state.wild.is_empty() and host.state.has("hero") and guest.state.has("hero"),"Both actual peers suppress non-hero magic/wildlife but retain hero")
 check(host.session.terrain==guest.session.terrain and int(host.session.map)==14,"Both native clients received real Willow terrain")
 check(host.unified_roads() and guest.unified_roads() and not host.hero_choice_active() and not guest.hero_choice_active(),"Confirmed shared road mode for both humans, hero remains local")
 var valid=guest.session.duplicate(true)
 for malformed in [{"version":3,"mask":7},{"version":1,"mask":8},{"version":2,"mask":2.5},{"version":2,"mask":"7"}]:
  guest.session.sharedRules=malformed;check(not guest.unified_roads(),"Malformed shared native session fails closed")
 guest.session=valid.duplicate(true);guest.session.online=1;check(not guest.unified_roads(),"Nonboolean online marker fails closed")
 guest.session=valid
 await clean_up()
 if not failures:print("Pass: actual native host and guest, three viewport sizes, actual zero-marker default host/cancel, confirmed read-only rules, real loopback creation/join/ready/agreement, same Willow gameplay init")
 quit(int(failures>0))
