extends Node3D
const DestinationEmblems=preload("res://destination_emblems.gd")
const LeaderProfiles=preload("res://leader_profiles.gd")
const Visuals=preload("res://visuals.gd")
const Crowd=preload("res://crowd.gd")
const Diagonal=preload("res://diagonal.gd")
const RoadCorridorView=preload("res://road_corridor_view.gd")
const Blast=preload("res://blast.gd")
const WorkdayPaint=preload("res://workday_paint.gd")
var unit_effect_paint=preload("res://unit_effect_paint.gd").new()
const InvokerPaint=preload("res://invoker_paint.gd")
const ProphetPaint=preload("res://prophet_paint.gd")
const FantasyVFX=preload("res://fantasy_vfx.gd")
const GOLD=Color("edc889")
const INK=Color("0c1b27f7")
const LIGHT=Color("e4edea")
const FADE=Color("a2b7bf")
var world=Node3D.new()
var camera=Camera3D.new()
var battle_book=preload("res://battle_book.gd").new()
var battle_flights=preload("res://battle_flights.gd").new()
var hud=Control.new()
var squad_floor:Node2D
# The match panel's own canvases, over the field's: see draw_panel in command.gd.
var chart=Control.new()
var dash=Control.new()
var lens=Control.new()
# The map and the panel are some 240 little drawings. They are drawn into a
# picture of their own when they change, ten times a second at most, and the
# frames in between show that picture.
var glass:SubViewport
var pane:TextureRect
var dash_age=1.
var chart_age=1.
var chart_dirty=true
var chart_mode=-1
var dash_view=[]
var ui=Control.new()
var scenario_editor:Control
var scenario_playtest_editor:Control
var scenario_playtest_hash=""
var scenario_serial=0
var vis
var db
var size=Vector2(1280,720)
var server=TCPServer.new()
var peer
var token
var pid=-1
var ready_net=false
# An online match this installation can rejoin, as the engine reports it.
var resume_code=""
# Set when the engine stopped mid-match: start it again and rejoin.
var auto_rejoin=false
var rejoining=false
var rejoin_since=0
var inbox=PackedByteArray()
var intake=preload("res://intake.gd").new()
var deck_due=false
var deck_frame=-1
var started=Time.get_ticks_msec()
var page="loading"
var status=""
var teams_checked=false
# The last one is Modern Day with the standard technology tree researched.
const ERAS=["1970s","2000s","Modern Day","Post Modern Day"]
const DEFAULTS={"name":"Commander","civ":1,"map":0,"count":4,"level":1,"mode":0,"size":2,"resources":1,"era":0,"pop":11,"victory":0,"minutes":1,"secondaryDeadline":0,"reveal":0,"speed":0,"god":false,"map_seed":"","seatResources":{},"aiTargets":{},"aiEconomy":{},"seatWorkers":{},"seatEras":{},"gatherPace":100,"depositAbundance":100,"expandedPowerbook":false,"seats":[]}
var profile=DEFAULTS.duplicate(true)
const Ground=preload("res://terrain.gd")
const Atmosphere=preload("res://atmosphere.gd")
const Hotkeys=preload("res://hotkeys.gd")
const EconomyNeeds=preload("res://economy_needs.gd")
const CityViews=preload("res://city_views.gd")
const MatchPresets=preload("res://match_presets.gd")
const SetupShare=preload("res://setup_share.gd")
const SeatWorkers=preload("res://seat_workers.gd")
const DepositAbundance=preload("res://deposit_abundance.gd")
const GatherPace=preload("res://gather_pace.gd")
const SeatResources=preload("res://seat_resources.gd")
const SeatEras=preload("res://seat_eras.gd")
const SeatAiTargets=preload("res://seat_ai_targets.gd")
const SeatAiEconomy=preload("res://seat_ai_economy.gd")
var match_presets=MatchPresets.slots([])
var presets_notice=""
var terrain_surface="auto"
var terrain_edges="smooth"
var terrain_edge_option:OptionButton
var terrain_edge_status:Label
var field_atmosphere="daylight"
var key_bindings=Hotkeys.defaults()
var hotkey_draft={}
var hotkey_capture=""
var hotkey_tab=0
var hotkey_feedback:Label
var hotkey_save_error=""
const HealthDisplay=preload("res://health_display.gd")
const WildlifeInfo=preload("res://wildlife_info.gd")
const ScoreDisplay=preload("res://score_display.gd")
var high_contrast_health=false
var player_scores_visible=true # Local HUD preference, never a match rule.
var scenario_cue_banners=true # Local presentation only.
var scenario_cue_links=true # Explicit clicks only, never automatic camera motion.
var session={}
var last_wonder=null
var objective_names={}
var state={}
var units={}
# Local, derived HUD membership; never used for orders, visibility or simulation.
const HudOwnedRows=preload("res://hud_owned_rows.gd")
var hud_owned_index=HudOwnedRows.new()
const ViewportRows=preload("res://viewport_rows.gd")
var viewport_index=ViewportRows.new()
var units_in_view=[]
# Those in view that need a pose every frame.
var others=[]
var others_next=[]
var steps=[]
var step_at=0
var step_share=300
var rendered_decks=-1
var view_dirty=true
var nodes={}
var resource_grid
# Derived minimap resource geometry only; no game/fog state is changed.
var supply_geometry_revision=0
var supply_source_revision=0
var survey=0:
 set(value):
  if survey and not value and state:send({"op":"inspect","id":0})
  survey=value
var last_seen={}
var scouted_buildings={}
var focus=Vector2.ZERO
const FIELD_ZOOM=1.632
var zoom=FIELD_ZOOM
var selected=[]
# Separate local neutral identity; never an ordinary command or survey ID.
var neutral_selection={}
var groups={}
var group_squads={}
var group_strip_open=true # Local HUD preference; hotkeys always stay available.
var city_views_open=false # Presentation only; the locations are match-local.
var city_views_pending_draw=false
var city_views=CityViews.new()
var economy_needs_on=true # Private, optional passive population-cell indicator.
var mouse=Vector2.ZERO
var hover=-1
var dragging=false
var pan=false
var minimoving=false
var epilogue=0.
# The report controls are rebuilt on resize and tab changes. Keep the
# comparison until the report closes, independent of the game snapshot.
var timeline_pin=-1
var timeline_highlight=-1
var results_tab=-1:
 set(value):
  results_tab=value
  if value<0:
   timeline_pin=-1
   timeline_highlight=-1
const Results=preload("res://results.gd")
var drag_from=Vector2.ZERO
var origin
var pipe_start=0
var place=""
var attack=false
var order_marks=[]
var order_serial=0
var check={}
var checked=Vector2(-1,-1)
var checked_tick=-1
var preview_serial=0
var preview_pending=0
var preview_deadline=0
var last_build=[]
var repeat_until=0
var effects=[]
var timer=0.
var ui_tag=""
var showing_menu=false
var lobby={}
# The settings of the room this player is in, in the setup screen's own terms
# and with everything they just changed, and the settings that change was made
# from. Everyone in a room can change them (share_table).
var table={}
var table_base={}
# The request now on its way.
var asked=""
# Host was pressed and the room is on its way.
var opening=false
var busy=false
# Lobby requests made while one is on its way wait for its answer, so one
# press of Enter or a button is never lost.
var pending=[]
# The lobby is rebuilt once an open list closes, never under the player's hand.
var lobby_stale=false
var poll=0.
var test=""
# --civ=4 plays a test as that nation.
var test_civ=-1
var test_stage=0
var test_wait=0
var crowd_seen={}
var elapsed=0.
var test_doors=0.
var visual_clock=0.
var surge_packet_active=false
var prophet_seen={}
var president_walk=false
var inspect_keys=["tank","apc","arty","humvee","apache","jet","ship","worker","rifle","rocket","hq","home","flats","office","market","farm","mill","airport","port","lab"]
var inspect_idx=0
# Whose version the unit study shows. The United States uses the shared models.
var study_civ=1
var study_job=0
var spin=0.
var inspect_firing=0
var demo_windup=0.
var sampled=-1
var sound=true
var desk=preload("res://field_desk.gd").new(self)
var panel_y=176
var deck
var watch=preload("res://watch.gd").new(self)
# The setup screen is arranging a match of computer players only.
var watching=false
var library
var model_table
var motion=preload("res://motion.gd").new()
var waiting_fx=[]
var choosing_rally=false
var intent=""
# "unit": each unit moves in its own stored formation (see engine reform).
var formation="unit"
var show_vision=true
var msg=""
var match_msg=""
var chatting=false
var update_scene=true

func _ready():
 get_window().min_size=Vector2i(1024,600)
 adjust_view()
 get_window().size_changed.connect(adjust_view)
 add_child(world)
 add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=700
 var layer=CanvasLayer.new()
 add_child(layer)
 squad_floor=Node2D.new()
 layer.add_child(squad_floor)
 squad_floor.draw.connect(draw_squad_floor)
 layer.add_child(hud)
 glass=SubViewport.new()
 pane=TextureRect.new()
 glass.transparent_bg=true
 glass.disable_3d=true
 glass.gui_disable_input=true
 glass.render_target_update_mode=SubViewport.UPDATE_DISABLED
 add_child(glass)
 glass.add_child(chart)
 glass.add_child(dash)
 pane.texture=glass.get_texture()
 pane.mouse_filter=Control.MOUSE_FILTER_IGNORE
 pane.material=CanvasItemMaterial.new()
 pane.material.blend_mode=CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
 layer.add_child(pane)
 layer.add_child(lens)
 layer.add_child(ui)
 for c in [hud,chart,dash,lens,ui]:
  c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
  c.mouse_filter=Control.MOUSE_FILTER_IGNORE
 hud.draw.connect(paint)
 chart.draw.connect(func():on_canvas(chart,deck.draw_chart))
 dash.draw.connect(func():on_canvas(dash,deck.draw_panel))
 lens.draw.connect(func():on_canvas(lens,draw_lens))
 size=get_viewport().get_visible_rect().size
 vis=Visuals.new(world)
 vis.configure_models()
 db=vis.db
 for k in db.catalog:
  var model=db.catalog[k]
  if model.get("kit",false) and not model.get("flat",false) and not model.get("neutral",false) and not k in inspect_keys:
   inspect_keys.append(k)
 deck=preload("res://command.gd").new(self)
 library=preload("res://library.gd").new()
 add_child(library)
 get_viewport().size_changed.connect(resize)
 for a in OS.get_cmdline_user_args():
  if a.begins_with("--test="):test=a.trim_prefix("--test=")
  if a.begins_with("--civ="):test_civ=int(a.trim_prefix("--civ="))
 if test=="":
  load_profile()
  load_match_presets()
 set_health_contrast(high_contrast_health)
 ensure_seats()
 launch_engine()
 hud.queue_redraw()
 add_child(civ_files)
 civ_files.fresh.connect(new_civs)
 if test=="" and DisplayServer.get_name()!="headless":civ_files.fetch()

# Civs that were added since the last start. They join at the main menu, where
# starting over costs nothing.
@onready var civ_files=preload("res://civs.gd").new()
var civ_note
var civs_waiting=false
func new_civs():
 civs_waiting=true
 if page=="home":home()

# Start the local match engine. It keeps the online identity and any match in
# progress in the user folder, so a restart can rejoin.
func launch_engine():
 if server.listen(0,"127.0.0.1")!=OK:
  status="Local match service unavailable."
  return
 token=Crypto.new().generate_random_bytes(24).hex_encode()
 var folder=OS.get_executable_path().get_base_dir().path_join("engine")
 if OS.has_feature("editor"):folder=ProjectSettings.globalize_path("res://engine")
 var app=folder.path_join("node.exe") if OS.get_name()=="Windows" else "node"
 if OS.has_feature("editor") and not FileAccess.file_exists(app):app="node"
 var keep=OS.get_user_data_dir().path_join("online") if test=="" else ""
 pid=OS.create_process(app,[folder.path_join("bridge.mjs"),str(server.get_local_port()),token,keep],false)
 if pid<0:status="Could not launch the local engine. Extract the whole folder first."

func _exit_tree():
 flush_frames()
 intake.close()
 if peer:peer.disconnect_from_host()
 if pid>0 and OS.is_process_running(pid):OS.kill(pid)
 server.stop()

func send(data):
 # Someone watching has no side to give orders to.
 if data.get("op","")=="command" and watch.on():return
 if ready_net:peer.put_data((JSON.stringify(data)+"\n").to_utf8_buffer())

func network():
 if not peer and server.is_connection_available():
  peer=server.take_connection()
  peer.set_no_delay(true)
 if not peer:return
 peer.poll()
 if peer.get_status()!=StreamPeerTCP.STATUS_CONNECTED:
  if ready_net:
   ready_net=false
   page="loading"
   clear()
   peer=null
   inbox.clear()
   # An online match goes on without us: start the engine again and rejoin.
   if session.get("online",false) and int(state.get("win",-1))==-1 and test=="":
    auto_rejoin=true
    rejoin_since=Time.get_ticks_msec()
    status="Reconnecting to your match…"
    launch_engine()
   else:
    status="Local match engine stopped. Restart Age of Nukes."
   hud.queue_redraw()
  peer=null
  return
 var available=peer.get_available_bytes()
 if available:
  var bytes=peer.get_data(available)
  if bytes[0]!=OK:return
  inbox.append_array(bytes[1])
  var pos=0
  while true:
   var i=inbox.find(10,pos)
   if i<0:break
   intake.give(inbox.slice(pos,i))
   pos=i+1
  if pos:inbox=inbox.slice(pos)
 # Read on another thread, applied here in the order they came.
 for packet in intake.take():
  if not peer:return
  if not ready_net:
   if not packet is Dictionary or packet.get("token","")!=token:
    peer.disconnect_from_host()
    inbox.clear()
    peer=null
    return
   ready_net=true
   server.stop()
   # From now on a snapshot only carries the units that changed.
   send({"op":"changes"})
   send({"op":"reuse-fog"})
   if auto_rejoin:continue
   home()
   # The launcher promotes a staged build only after both processes are ready.
   for arg in OS.get_cmdline_user_args():
    if arg.begins_with("--ready="):
     var nonce=arg.trim_prefix("--ready=")
     if nonce.length()==32 and nonce.is_valid_hex_number(false):
      var marker=FileAccess.open(OS.get_executable_path().get_base_dir().path_join("ready-"+nonce),FileAccess.WRITE)
      if marker:
       marker.store_string("ok")
       marker.close()
   if test=="lobby":open_lobby()
   if test=="setup":setup_ui()
   if test=="room":qa_room()
   if test in ["seats","teams"]:
    # Twelve seats in six teams of two on the setup screen, then a match.
    profile.mode=0;profile.map=3;profile.size=3;profile.count=12
    for s in MAX_SEATS:profile.seats[s].team=int(s/2)+1
    setup_ui()
    if test=="teams":start_setup()
   if test=="launch":
    # Start from the setup screen with non-default seats and options.
    setup_ui()
    profile.map=5;profile.size=1;profile.count=3;profile.pop=2;profile.god=true;profile.reveal=2;profile.era=1;profile.resources=2
    set_color(6,1)
    set_civ(0,2)
    start_setup()
   if test=="watchsetup":watch_ui()
   if test=="perf":
    # A long match of computer players, then ten seconds of measurements.
    profile.mode=int(OS.get_environment("IT_MODE")) if OS.get_environment("IT_MODE") else 1
    profile.map=0;profile.size=3;profile.count=int(OS.get_environment("IT_SEATS")) if OS.get_environment("IT_SEATS") else 6
    profile.level=1;profile.resources=2;profile.pop=4;profile.god=true
    if OS.get_environment("IT_STRESS"):play(false,true)
    else:
     watch_ui()
     start_setup()
   if test=="watch":
    # Computer players only, set up on the screen the menu opens.
    var seats=int(OS.get_environment("IT_SEATS")) if OS.get_environment("IT_SEATS") else 4
    profile.mode=int(OS.get_environment("IT_MODE")) if OS.get_environment("IT_MODE") else 1
    profile.map=0;profile.size=2;profile.count=seats;profile.level=0;profile.resources=2;profile.god=true
    watch_ui()
    start_setup()
   if test=="options":options_ui()
   if test=="models":menu_mode="models";home()
   if test in ["desert","oasis","dunes"]:
    profile.map=["desert","oasis","dunes"].find(test)+3
    play(false,false)
   if test in ["city","solo","stress","renderbench","foreign","controls","panel","wide","roster","conquest","tree","branches","front","runway","dive","mines","mines","orders","strategy","commands","lineup","crowd","groups","board","market","roads"]:
    if test=="strategy":profile.civ=1
    if test=="market" or test=="roads":profile.god=true
    if test=="foreign":profile.civ=2
    if test_civ>=0:profile.civ=test_civ
    play(test in ["strategy","city","panel","wide","runway","dive","commands","crowd","groups","board","market","roads"],test in ["stress","renderbench","orders"],test in ["conquest","tree"],test=="front")
   if test=="inspect":inspect()
  elif packet is Dictionary:receive(packet)

# The last item of a short row refers to a full row in this packet.
# Restore independent arrays before handing the snapshot to motion or UI.
func expand_units(rows,width):
 # Full rows may carry a private optional extension. References may only
 # point backwards to a full common-width template of the same kind/seat.
 # Validate the entire packet before changing any shared array.
 if not rows is Array or width<4:return false
 for i in rows.size():
  var row=rows[i]
  if not row is Array or row.size()<4:return false
  if row.size()>=width:continue
  var index=row.back()
  if not (index is int or index is float) or not is_finite(index) or index!=floor(index) or index<0 or index>=i:return false
  var source=rows[int(index)]
  if not source is Array or source.size()!=width or source[1]!=row[1] or source[2]!=row[2]:return false
 for row in rows:
  if row.size()<width:
   var source=rows[int(row.pop_back())]
   row.append_array(source.slice(row.size(),width,1,true))
 return true

# Authoritative match events are repeated until their visual expires. Draw once
# at the original match timestamp; retry a temporarily full VFX pool.
func observe_prophet_events(events):
 var present={}
 for e in events:
  var key=str(e.id)
  present[key]=true
  if prophet_seen.has(key):continue
  if not session.get("invoker",false) or session.get("online",false) or session.get("watch",false):continue
  if int(e.seat)!=int(session.get("seat",-1)):continue
  if vis.fx.play_fantasy(str(e.kind),Vector3(e.fromX,1.1,e.fromY),Vector3(e.x,0.,e.y),float(e.start)*.1):
   prophet_seen[key]=true
   if vis.has_method("prophet_cast"):vis.prophet_cast(Vector3(e.fromX,0.,e.fromY))
 for key in prophet_seen.keys():
  if not present.has(key):prophet_seen.erase(key)

func receive(p):
 frame_packets+=1
 if p.get("sharedHeroDraft",false):
  if not shared_hero_pending or p.get("roomCode","")!=shared_hero_pending_scope.get("roomCode","") or int(p.get("seat",-1))!=int(shared_hero_pending_scope.get("seat",-1)):return
  shared_hero_pending=false;shared_hero_pending_scope={}
  if not in_room():return
  if p.get("ok",false) and p.get("roomCode","")==str(lobby.room.code) and int(p.get("seat",-1))==int(lobby.seat):
   var raw=p.get("heroModel",-2)
   if (raw is int or raw is float) and float(raw)==float(int(raw)) and (int(raw)==-1 or not hero_choice_model(int(raw)).is_empty()):shared_hero_draft={"roomCode":str(lobby.room.code),"seat":int(lobby.seat),"heroModel":int(raw)}
  elif not p.get("ok",false):status=str(p.get("error","Opening identity was not accepted."))
  refresh_lobby();return
 if p.has("scenario_result"):
  if is_instance_valid(scenario_editor):scenario_editor.receive(p)
  return
 if p.has("unitWidth") and not expand_units(p.get("units",[]),int(p.unitWidth)):
  push_warning("Ignoring malformed compact snapshot")
  return
 if p.has("error") and rejoining:
  # The match could not be rejoined. Back to the menu, saying why.
  rejoining=false
  resume_code=str(p.resume.code) if p.has("resume") else ""
  home()
  status=p.error
  hud.queue_redraw()
  return
 if p.has("catchup"):
  # Replaying the match so far before showing it.
  status="Rejoining your match   ·   catching up %d%%"%int(p.catchup)
  rejoin_since=Time.get_ticks_msec()
  hud.queue_redraw()
  return
 if p.has("starting"):
  shared_hero_starting=true;close_hero_choice()
  # Everyone's nation and name are on their way before the first tick.
  status="Starting the match   ·   confirming shared rules with every player" if p.has("sharedRules") else "Starting the match   ·   gathering every nation"
  if page=="lobby":refresh_lobby()
  hud.queue_redraw()
  return
 if p.has("resume"):
  resume_code=str(p.resume.code)
  if auto_rejoin:rejoin()
  elif page=="home":home()
  return
 if p.get("roomMembershipLost",false):
  # A definitive rejection is scoped to the current displayed membership.
  # Ordinary transport failure keeps the previous accepted setup instead.
  if not in_room() or str(lobby.room.code)!=str(p.get("roomCode","")) or int(lobby.seat)!=int(p.get("seat",-1)):return
  lobby={};pending=[];opening=false;busy=false;reset_shared_hero();status=p.error;lobby_ui()
  request("list")
  return
 if p.get("sharedRoomError",false):
  lobby={};pending=[];opening=false;busy=false;reset_shared_hero();status=p.error;page="lobby";lobby_ui();return
 if p.has("error"):
  busy=false
  status=p.error
  opening=false
  # A change that did not get through is not shown as if it had.
  # Nor does a match start without it.
  if asked=="set":pending=pending.filter(func(q):return not q[0] in ["set","start"])
  if in_room() and not pending.any(func(q):return q[0]=="set"):read_table()
  if page=="lobby":refresh_lobby()
  hud.queue_redraw()
  send_pending()
 elif p.has("lobby"):
  busy=false
  if page!="lobby":return
  if opening and p.lobby.has("room"):
   # Everyone gathers here from now on.
   opening=false
   preview_key=""
  var previous_lobby=lobby
  var old=JSON.stringify(previous_lobby)
  lobby=p.lobby
  remember_accepted_host_table(previous_lobby)
  if not in_room() or shared_hero_draft.get("roomCode",str(lobby.room.code))!=str(lobby.room.code) or int(shared_hero_draft.get("seat",int(lobby.seat)))!=int(lobby.seat) or shared_hero_pending and (shared_hero_pending_scope.get("roomCode","")!=str(lobby.room.code) or int(shared_hero_pending_scope.get("seat",-1))!=int(lobby.seat)):reset_shared_hero()
  # While a change of this player's own waits its turn, it stays on screen.
  if in_room() and not pending.any(func(q):return q[0]=="set"):read_table()
  if old!=JSON.stringify(lobby) or not status.is_empty() or p.has("readyInvalidated") or p.has("membershipNotice"):
   status=str(p.get("readyInvalidated",p.get("membershipNotice","")))
   if in_room() and p.has("readyInvalidated"):shared_ready_notice={"roomCode":str(lobby.room.code),"seat":int(lobby.seat),"text":status}
   refresh_lobby()
  send_pending()
 elif p.has("squadPreview"):
  if squad_drag and squad_drag.request and squad_drag.request==int(p.squadPreview):
   squad_drag.request=0
   clear_facing_preview()
   if facing_allowed() and facing_tokens()==squad_drag.tokens:
    var center=Vector2.ZERO
    var count=0
    for squad in p.get("squads",[]):
     var hull=squad_destination_hull(squad)
     if hull.size()>2:squad_drag.hulls.append(hull)
     for slot in squad:
      center+=Vector2(slot[0],slot[1])
      count+=1
    for slot in p.get("slots",[]):
     var pt=Vector2(slot[0],slot[1])
     squad_drag.points.append(pt)
     center+=pt
     count+=1
    if count>0:
     squad_drag.center=center/float(count)
     if squad_drag.hulls.size()==1:squad_drag.hull=squad_drag.hulls[0]
     squad_drag.angle=squad_drag.sent
     squad_drag.preview_columns=squad_drag.sent_columns
     squad_drag.entities=p.get("entities",[])
     squad_drag.emblems=DestinationEmblems.prepare(squad_drag.entities)
 elif p.has("mark"):
  for mark in order_marks:
   if mark.serial==int(p.mark):
    if mark.get("tracks_preview",false) and not mark.get("awaiting_preview",false):break
    for slot in p.get("slots",[]):mark.points.append(Vector2(slot[0],slot[1]))
    for squad in p.get("squads",[]):
     var hull=squad_destination_hull(squad)
     if hull.size()>2:
      if not mark.has("squads"):mark.squads=[]
      mark.squads.append(hull)
    mark.entities=p.get("entities",[])
    mark.emblems=DestinationEmblems.prepare(mark.entities)
    mark.emblem_cache={}
    if mark.get("awaiting_preview",false):
     mark.awaiting_preview=false
     mark.preview_empty=mark.points.is_empty() and mark.squads.is_empty() and mark.emblems.is_empty()
     # A matching detailed preview gets the full existing fade, even when
     # the local bridge was busy. An empty result remains only a pointer.
     mark.age=.05
     hud.queue_redraw()
    break
 elif p.has("check"):
  if not preview_pending or p.get("request",0)!=preview_pending:return
  # A reply consumes its one outstanding request even if its geometry
  # became obsolete. Never keep a stale quote until the timeout.
  preview_pending=0
  if checked_tick<0:return
  if p.check==place and p.get("start",0)==pipe_start and Vector2(p.x,p.y)==checked:
   check=p
  else:
   checked_tick=-1
   check={}
 elif p.has("preview"):
  if page=="setup" and p.has("seed") and int(p.seed)!=local_map_seed():return
  if page=="setup" or in_room():show_preview(p)
 elif p.has("init"):
  clear_neutral_selection()
  close_hero_choice()
  surge_packet_active=false
  prophet_seen.clear()
  park_scenario_playtest(p)
  session=p
  shared_hero_notice="";shared_hero_notice_until=0
  var outcome=p.get("heroOpeningOutcome",{})
  if outcome is Dictionary and outcome.has("assigned") and outcome.has("reason") and (outcome.assigned is int or outcome.assigned is float) and float(outcome.assigned)==float(int(outcome.assigned)):
   var model=hero_choice_model(int(outcome.assigned))
   if not model.is_empty():
    shared_hero_notice="Starting hero: "+str(model.name)+( " · duplicate request resolved by seat order" if outcome.reason=="duplicate" else " · seeded draw" if outcome.reason=="random" else " · your choice confirmed")
    shared_hero_notice_until=Time.get_ticks_msec()+10000
  render_benchmark.reset()
  benchmark_last_frame_usec=0
  desk.reset()
  rejoining=false
  deck.reset()
  chart_dirty=true
  chart_age=1.
  watch.reset()
  last_wonder=null
  objective_names.clear()
  formation="unit"
  intent=""
  battle_book.cancel()
  battle_flights.reset()
  motion.reset(p.online)
  waiting_fx.clear()
  order_marks.clear()
  squad_drag={}
  choosing_rally=false
  if is_instance_valid(library):library.release_pictures_for_game()
  page="game"
  clear()
  state={}
  visible_squads=null
  hud_owned_index.invalidate()
  viewport_index.invalidate()
  units={}
  units_in_view.clear()
  others=[]
  steps=[]
  step_at=0
  last_seen.clear()
  scouted_buildings.clear()
  survey=0
  selected.clear()
  groups.clear()
  group_squads.clear()
  city_views.reset()
  city_views_pending_draw=false
  last_group_key=-1
  last_group_at=-1000
  effects.clear()
  set_place("")
  if not p.online or not chatting:
   chatting=false
   match_msg=""
  showing_menu=false
  results_tab=-1
  if is_instance_valid(guide):guide.queue_free()
  if vis.has_method("set_surface_edges"):vis.set_surface_edges(terrain_edges)
  vis.battlefield(p,terrain_surface,field_atmosphere)
  if squad_floor:
   squad_floor.material=ShaderMaterial.new()
   squad_floor.material.shader=preload("res://squad_floor.gdshader")
   squad_floor.material.set_shader_parameter("units",vis.outlines.mask.get_texture())
  for ridge in p.get("cliffs",[]):preload("res://figures.gd").new().ridge(world,ridge)
  index_resources(p.nodes)
  focus=Vector2(p.center[0],p.center[1])+Vector2(1.8,1.8)
  zoom=FIELD_ZOOM
  move_camera()
  ui_tag=""
  sampled=-1
  elapsed=0.
  update_scene=true
 elif p.has("tick") and page=="game":
  if is_instance_valid(hero_choice_modal) and hero_choice_modal.replacement and (p.get("dead",false) or p.get("win",-1)!=-1):close_hero_choice()
  update_hero_choice(p)
  if session.get("watch",false):
   p.dead=false
   watch.record(p.fx,p.tick)
   # Several steps can share a snapshot at high speed. Trail far enough
   # behind to move evenly between them.
   motion.buffer=maxf(1.22,p.speed*.5*1.3)
  if p.has("correction"):reconcile_replay(p.correction)
  desk.receive(p,state)
  var ending_god=state.get("god",false) and not p.god
  if p.god and not state.get("god",false):
   # Save both old sightings and buildings still visible on entry.
   scouted_buildings=last_seen.duplicate()
   for id in units:
    if rememberable_enemy_building(units[id]):scouted_buildings[id]=units[id]
  if state.get("god",false)!=p.god:reset_preview()
  # What this seat could see before this update, to tell a tree that was
  # watched as it fell from one that is found lying there.
  var watched=vis.visibility
  if p.fog.is_empty():
   # The bridge omits unchanged frames. Preserve the last pair for
   # inspection while leaving the textures and visibility image alone.
   p.fog=state.get("fog","")
   p.shade=state.get("shade","")
  else:
   if p.has("sight"):vis.show_fog(p.sight,p.light,p.veil)
   else:vis.set_fog(p.fog,p.shade)
   invalidate_minimap_supplies(true)
  state=p
  validate_neutral_selection()
  if state.get("note","")=="" and not shared_hero_notice.is_empty() and Time.get_ticks_msec()<shared_hero_notice_until:state.note=shared_hero_notice
  if p.has("surgeEvents") or p.has("surgeReactions") or surge_packet_active:
   vis.observe_surge(p.get("surgeEvents",[]),p.get("surgeReactions",[]),p.has("correction"))
   surge_packet_active=p.has("surgeEvents") or p.has("surgeReactions")
  observe_prophet_events(p.get("prophetEvents",[]))
  # A newer packet can change the chart even at the same tick (correction,
  # revealed tiles or a changed remembered resource). Do not key by time.
  chart_dirty=true
  lap("")
  # Units that did not change keep the very same row.
  var full=p.get("full",true)
  var gone=p.get("gone",[])
  var changed=p.rows if p.has("rows") else preload("res://intake.gd").new_rows(p)
  var fresh=snapshot_rows(full,changed,gone)
  for f in p.fx:
   if f.get("boom",false) and f.has("from"):vis.retire(f)
  lap("  rows")
  lap("  fog")
  update_intel(fresh,vis.visibility,ending_god,null if full else gone)
  lap("  intel")
  vis.forest.update(p)
  var deposits=p.get("deposits",[])
  vis.update_wells(deposits,p.god)
  # Use current sight, not the inspection reply. A packet may still
  # describe a different node just after the player switches targets.
  if survey>0 and nodes.has(survey) and vis.visibility:
   var source=nodes[survey]
   if vis.visibility.get_pixel(int(source[1]),int(source[2])).r<.9:survey=0
  # A newly placed pump also closes the survey of the bare pad.
  if survey<0 and not deposits.any(func(a):return Vector2(a[0],a[1])==pipe_point(-survey)):
   survey=0
  for id in p.lost:
   if survey==int(id):survey=0
   forget_resource(int(id))
   vis.remove(int(id))
  # A cut tree, picked bush or mined heap changes its picture in place.
  for d in p.get("drain",[]):
   var nid=int(d[0])
   if not nodes.has(nid):continue
   var node=nodes[nid].duplicate()
   node.resize(7)
   var stood=int(node[5])==1 and (node[6]==null or int(node[6])==0) and int(d[1])==1
   node[6]=int(d[1])
   nodes[nid]=node
   if not vis.objs.has(nid):continue
   vis.plant(node)
   if stood and not full and WildlifeInfo.visible_cell(Vector2(node[1],node[2]),watched) and WildlifeInfo.visible_cell(Vector2(node[1],node[2]),vis.visibility):vis.falling.begin(vis,vis.objs[nid],node,vis.fx.clock)
  var previous_units=units
  units=fresh
  if deck.has_method("advance_marker_source"):deck.advance_marker_source(previous_units,fresh,changed,gone,full or p.has("correction") or p.god or ending_god)
  if hud_owned_index.valid or units.size()>=HudOwnedRows.MIN_VISIBLE:
   hud_owned_index.advance(previous_units,fresh,changed,gone,session.seat,full)
  if viewport_index.valid or viewport_index.blocked:viewport_index.advance(previous_units,fresh,changed,gone,full or p.has("correction") or p.god or ending_god)
  visible_squads=null
  view_dirty=true
  lap("  scenery")
  deck.track_launches(p.get("strikes",[]),fresh,p.tick)
  # The panel's lists can wait for a frame that has no news to digest, and
  # never rebuild twice in one frame: after a stall several updates arrive
  # together, and a rebuild for each would only make the next frame later.
  var frame=Engine.get_process_frames()
  if motion.frames.is_empty() or deck_due and deck_frame!=frame:
   refresh_deck_data()
   deck_frame=frame
   deck_due=false
  else:deck_due=true
  motion.push(p.tick,units)
  # A new soldier may appear in the same packet that removes the last
  # selected member. Read the old row before dropping its ID.
  if selected and (full or fresh.size()+gone.size()>previous_units.size()):
   whole_squads(changed,previous_units)
  selected=visible_selection()
  waiting_fx.append_array(p.fx)
  refresh()
  lap("  panel")

# Empty deltas still advance fog, effects, selection and the motion clock.
# Only the immutable ID table can be shared across these snapshots.
func snapshot_rows(full,changed:Dictionary,gone)->Dictionary:
 if not full and changed.is_empty() and gone.is_empty():return units
 var fresh={} if full else units.duplicate()
 fresh.merge(changed,true)
 for id in gone:fresh.erase(int(id))
 return fresh

# Check the live IDs after squad arrivals, even on same-size swaps.
# Both paths detach from saved arrays and preserve selection order.
func visible_selection():
 if units.has_all(selected):return selected.duplicate()
 return selected.filter(func(id):return units.has(id))

# A locate shortcut may run before the coalesced panel rebuild. Reuse a
# valid ordered owned-row index, otherwise let the explicit click scan
# the authoritative current visible rows; no extra per-frame scan.
func locator_owned_rows():
 if units.size()<HudOwnedRows.MIN_VISIBLE:return null
 return hud_owned_index.rows(units,session.get("seat"))

# Workforce and freight display only: trust the index on the latest accepted
# immutable packet. Direct/preview callers or stale sources scan as before.
func workforce_display_rows():
 if units.size()<HudOwnedRows.MIN_VISIBLE or motion.frames.is_empty() or not is_same(motion.frames.back()[1],units):return null
 return hud_owned_index.peek_rows(units,session.get("seat"))

# A coalesced panel rebuild invalidates its unit marker cache after a packet
# may already have queued a chart repaint. Keep that later change dirty too.
func refresh_deck_data():
 if units.size()>=HudOwnedRows.MIN_VISIBLE:
  var owner=session.get("seat")
  var rows=hud_owned_index.rows(units,owner)
  if deck.has_method("update_snapshot_data"):deck.update_snapshot_data(rows)
  else:deck.update_data(rows)
  if rows==null and hud_owned_index.can_seed:hud_owned_index.seed(units,owner,deck.own)
 elif deck.has_method("update_snapshot_data"):deck.update_snapshot_data()
 else:deck.update_data()
 chart_dirty=true

func invalidate_minimap_supplies(fog_only=false):
 supply_geometry_revision+=1
 if not fog_only:supply_source_revision=supply_geometry_revision

# The deck may see several packets at once. A later fog packet must
# never mask an earlier resource removal, replay restore or new map.
func minimap_supply_source_revision():
 return supply_source_revision if resource_grid else -1

func minimap_supply_revision()->int:
 return supply_geometry_revision

func index_resources(source):
 resource_grid=preload("res://resource_grid.gd").new(source)
 # Stage changes replace node arrays, leaving the starting records intact.
 nodes=resource_grid.original.duplicate()
 invalidate_minimap_supplies()

# Keep the resource minimap's ordered subset in lockstep with the actual
# resource registry. The command panel keeps the existing sight test;
# drain updates change only row[6], not marker positions or resource class.
func minimap_resources():
 return resource_grid.supplies.values() if resource_grid else nodes.values()

func forget_resource(id):
 var old=nodes.get(id)
 nodes.erase(id)
 if resource_grid:
  if resource_grid.supplies.erase(id):invalidate_minimap_supplies()
 elif old and old[5]!=1:invalidate_minimap_supplies()

func restore_resource(id):
 var node=resource_grid.original.get(id)
 if node:
  nodes[id]=node
  if node[5]!=1:
   if not resource_grid.supplies.has(id):invalidate_minimap_supplies()
   resource_grid.supplies[id]=node

# Replaying remote orders corrects the existing match. Never rebuild the
# map or reset camera, chat and hotkeys as if the player had just joined.
func reconcile_replay(correction):
 if deck and deck.has_method("invalidate_marker_source"):deck.invalidate_marker_source()
 hud_owned_index.invalidate()
 viewport_index.invalidate()
 # Ordinary correction.stable is not the neutral identity namespace.
 clear_neutral_selection()
 if correction.restored:
  for id in correction.restored:restore_resource(int(id))
  resource_grid.refresh=true
  update_scene=true
 if not correction.has("stable"):return
 # Only entities allocated before the changed order are guaranteed to
 # retain their IDs. Never attach an old selection or rig to a new unit.
 visible_squads=null
 var stable=int(correction.stable)
 # Earlier motion frames can share the latest table. Detach before pruning.
 units=units.duplicate()
 for registry in [units,last_seen]:
  for id in registry.keys():
   if id>stable:
    vis.remove(id)
    registry.erase(id)
 selected=selected.filter(func(id):return id<=stable)
 for key in groups:
  groups[key]=groups[key].filter(func(id):return id<=stable)
  var anchors=group_squads.get(key,{})
  for sq in anchors.keys():
   if anchors[sq]>stable:anchors.erase(sq)
 for id in deck.launches.keys():
  if id>stable:deck.launches.erase(id)
 if hover>stable:hover=-1
 waiting_fx.clear()
 motion.reset(true)
 reset_preview()

func enemy_building(u):
 return not friendly(u[2]) and db.types[u[1]].get("b",false)

# Older senders may have exposed a just-committed site before its first
# work tick. Use the same owner-specific build time as the progress card;
# do not turn that unworked row into persistent fog memory.
func rememberable_enemy_building(u):
 if not enemy_building(u):return false
 if u.size()<=9 or u[9]<=0:return true
 var players=session.get("players",[])
 var owner=int(u[2])
 if deck and deck.has_method("spec") and owner>=0 and owner<players.size() and players[owner] is Dictionary and players[owner].has("civ"):
  var definition=deck.spec(u[1],int(players[owner].civ))
  if definition.has("time") and float(definition.time)>0. and float(u[9])>=10.*float(definition.time):return false
 return true

func lose_sight(id,ending_god):
 var u=units[id]
 if not ending_god and rememberable_enemy_building(u):
  last_seen[id]=u
 else:vis.remove(id)

func scan_missing_units(fresh,ending_god):
 for id in units:
  if not fresh.has(id):lose_sight(id,ending_god)

# Keep only the last visible building pose, separate from selectable
# units and order targets. Scout the center tile to invalidate the record.
func update_intel(fresh,light,ending_god=false,gone=null):
 # A delta starts with every old ID and erases gone IDs after merging.
 # Only a single removal is unambiguous. Full snapshots and batches
 # still need the previous dictionary order for removals and fog memory.
 if gone==null or gone.size()>1:
  scan_missing_units(fresh,ending_god)
 elif gone.size()==1:
  var id=int(gone[0])
  if units.has(id):lose_sight(id,ending_god)
 if ending_god:
  last_seen=scouted_buildings
  scouted_buildings={}
 for id in last_seen.keys():
  var u=last_seen[id]
  if fresh.has(id) or light.get_pixel(int(u[3]),int(u[4])).r>.9:
   last_seen.erase(id)
   vis.remove(id)
   continue
 if last_seen:draw_intel()

func draw_intel():
 for id in last_seen:
  var u=last_seen[id]
  if on_screen(Vector2(u[3],u[4]),170*zoom):
   if not vis.objs.has(id):vis.update(u,0.,visual_clock,true)
  else:vis.remove(id)

# Both ground positions are offscreen. A high aircraft or the arc of a
# shell may still cross the window. Only test events sent through fog.
func crosses_view(f):
 var source=Vector2(f.x,f.y)
 var view=Rect2(Vector2.ZERO,size).grow(90.)
 if not f.has("tx"):
  return f.get("sky",false) and view.has_point(screen(source,Visuals.event_display_height(f,2.5)))
 var top=0.
 if f.has("flight"):
  # Include the muzzle height and the six-tile artillery apex.
  top=9.
 elif f.get("sky",false) or f.get("toAir",false):
  if f.get("sky",false):top=vis.flight_height(db.types[f.k])
  if f.get("toAir",false):top=maxf(top,Visuals.event_display_height(f,2.8))
  top+=1.4 # Allow for launch sockets and the SAM arc.
 else:return false
 var target=Vector2(f.tx,f.ty)
 var path=Rect2(screen(source),Vector2.ZERO).expand(screen(target))
 path=path.expand(screen(source,top)).expand(screen(target,top))
 return path.intersects(view)

# Rounds fly in the 3D field from the firing unit's real muzzle (see
# projectiles.gd). Explosions of indirect fire, bombs and the strategic
# strike arrive as their own sight-filtered impact events. Deaths stay here.
func dispatch_effects():
 # The presentation clock trails snapshots. Use the queued launch to raise
 # the weapon before sampling the live socket on the firing frame.
 for event in waiting_fx:
  if event.t>motion.cursor+1.5:break
  if event.k in vis.WINDUP and event.has("tx"):
   vis.aim_launch(event,1.-smoothstep(.03,1.5,event.t-motion.cursor))
 var due=0
 for f in waiting_fx:
  if f.t>motion.cursor+.03:break
  due+=1
  desk.cue.combat(self,f)
  # Keep the strategic strike even when the camera is elsewhere.
  if f.get("nuclear",false):
   vis.fx.detonate(Vector3(f.x,0.,f.y),f.t*.1,float(f.radius))
   continue
  if f.get("boom",false) and (f.k=="worker" or db.types[f.k].get("category","")=="Infantry"):continue
  # A worker's tool swing has no round to draw.
  if f.get("melee",false):continue
  if not on_screen(Vector2(f.x,f.y),90) and (not f.has("tx") or not on_screen(Vector2(f.tx,f.ty),90)):
   if not crosses_view(f):continue
  var born=f.t*.1
  if f.get("impact",false):
   vis.fx.blast(Vector3(f.x,0.,f.y),f.k,born)
   continue
  if f.get("boom",false):
   if effects.size()>=(94 if session.stress else 256):continue
   var pt=Vector3(f.x,.4,f.y)
   var end=pt
   var def=db.types[f.k]
   # Every ground vehicle goes up in the same heavy blast as armour.
   var kind="wreck" if not def.get("b",false) and not def.get("air",false) and not def.get("sea",false) else "blast"
   if f.get("sky",false):end.y=Visuals.event_display_height(f,2.5)
   effects.append([pt,end,0.,kind,f.k,.17,2.6 if kind=="wreck" else 1.12,f.t])
   continue
  if session.stress and vis.fx.rounds.size()>=120 and not f.has("flight"):continue
  var start=vis.muzzle(f)
  var to_air=f.get("toAir",false)
  var end=Vector3(f.tx,Visuals.event_display_height(f,2.8) if to_air else .52,f.ty)
  var opts={"seat":int(f.get("seat",0)),"to_air":to_air,"born":born,"tick":int(f.t),"launcher":vis.launcher_length(f)}
  if session.stress:opts.stress=true
  if f.k in ["guard","fort"] and f.has("from"):
   opts.burst=vis.burst_socket.bind(int(f.from))
  if f.get("bomb",false):
   opts.style="bomb"
   opts.flight=.1*f.flight
   end.y=.14
  elif f.has("flight"):
   opts.flight=.1*f.flight
   end.y=.14
  elif f.has("travel"):
   # The simulation holds the damage back until this round arrives.
   opts.flight=.1*f.travel
   opts.to=int(f.get("to",0))
  if not f.has("flight") and not to_air:
   # Direct fire strikes the face toward the gun, not the target's center.
   var flat=Vector3(end.x-start.x,0.,end.z-start.z)
   if flat.length()>1.:end-=flat.normalized()*.35
  vis.fx.fire(start,end,f.k,opts)
 # Drop the consumed prefix once, even when hundreds of weapons fire together.
 if due:waiting_fx=waiting_fx.slice(due)

# The winning side cheers over the last battlefield.
var cheered=-1
func jubilant_seats()->Dictionary:
 var seats={}
 var winner=int(state.get("win",-1))
 if winner<0:return seats
 seats[winner]=true
 var allies=session.get("allies",[])
 for i in allies.size():
  if winner<allies.size() and allies[i]==allies[winner]:seats[i]=true
 return seats

const VIEW_OFFSET=Vector3(1.,.81649658,1.)
func move_camera():
 viewport_index.invalidate()
 var center=Vector3(focus.x,0.,focus.y)
 camera.size=size.y/(28.28427*zoom)
 camera.position=center+VIEW_OFFSET*190
 camera.look_at(center)
 RenderingServer.global_shader_parameter_set("view_zoom",zoom)
 if vis and vis.outlines:vis.outlines.sync(camera,size)
 view_dirty=true
 update_scene=true

func screen(pt,h=0.):
 var d=pt-focus
 return size*.5+Vector2((d.x-d.y)*20,(d.x+d.y)*10-h*24.4949)*zoom

func at(p):
 var d=(p-size*.5)/zoom
 return focus+Vector2(d.y*.05+d.x*.025,d.y*.05-d.x*.025)

func proj(p):
 return screen(Vector2(p.x,p.z),p.y)

func on_screen(p,pad):
 var v=screen(p)
 return v.x>=-pad and v.x<size.x+pad and v.y>=-pad and v.y<size.y+pad

# The nearest point of the battlefield to one that may lie on the panel.
func on_field(p):
 return Vector2(clampf(p.x,0.,size.x),clampf(p.y,32.,size.y-panel_y-1.))

# Match visibility uses the snapshot position and the viewport. Neither
# changes between packets while the camera is still.
func update_units_in_view():
 if viewport_index.valid and viewport_index.try_update(units,units_in_view,vis.objs,focus,size,zoom,session.get("seat",-1)):
  view_dirty=false
  return
 units_in_view.clear()
 # The view is a box in these two screen directions (see screen()).
 var wide:float=(size.x*.5+170*zoom)/(20.*zoom)
 var tall:float=(size.y*.5+170*zoom)/(10.*zoom)
 var across:float=focus.x-focus.y
 var down:float=focus.x+focus.y
 var known=vis.objs
 for id in units:
  var u=units[id]
  var x:float=u[3]
  var y:float=u[4]
  # An elevated fixed-wing model can enter the view from below even
  # while its ground position lies outside the ordinary padded viewport.
  # Most rows are outside the horizontal bounds during a camera pan.
  # Reject those before evaluating the unchanged vertical extensions.
  var inside=false
  if absf(x-y-across)<=wide:
   var vertical=x+y-down
   inside=absf(vertical)<=tall or (vertical>tall and vertical<=tall+5. and u[1] in Visuals.FIXED_WINGS and not u[13])
   # The highest canopy can be visible ~14 tiles above its landing site.
   if not inside and vertical>tall and vertical<=tall+20. and Visuals.Arrivals.active(u):inside=true
  if inside:units_in_view.append(u)
  elif known.has(id):vis.remove(id)
 if units.size()>=ViewportRows.MIN_ROWS:viewport_index.seed(units,units_in_view,known,focus,size,zoom,session.get("seat",-1))
 elif viewport_index.valid:viewport_index.invalidate()
 view_dirty=false

func adjust_view():
 var win=get_window()
 # Use physical pixels on wide displays. Keep the commands legible on smaller screens.
 var resolution=win.size.max(Vector2i(1280,720)) if win.size.x>=1280 and win.size.y>=720 else Vector2i(1280,720)
 if win.content_scale_size!=resolution:win.content_scale_size=resolution

func resize():
 size=get_viewport().get_visible_rect().size
 if page=="home":home()
 elif page=="setup":setup_ui()
 elif page=="scenario" and is_instance_valid(scenario_editor):scenario_editor.arrange()
 elif page=="presets":presets_ui()
 elif page=="preset_details":preset_details_ui()
 elif page=="share_setup":share_setup_ui()
 elif page=="share_archive":share_archive_ui()
 elif page=="handicaps":handicaps_ui()
 elif page=="options":options_ui()
 elif page=="hotkeys":hotkeys_ui()
 elif page=="lobby":lobby_ui()
 elif page=="game":
  move_camera()
  ui_tag=""
  refresh()
  if desk.page=="build":desk.position_finder_input()
  elif desk.page=="journal":desk.journal.position_input()
 elif page=="model_table":model_table.layout()
 elif page=="inspect":inspect()

# Milliseconds spent per part of a frame, for --test=perf and the frame
# monitor (F9).
var laps={}
var lap_from=0
func lap(name):
 if test!="perf" and monitor==null:return
 var now=Time.get_ticks_usec()
 if name!="":
  var a=laps.get(name,[0,0,0])
  laps[name]=[a[0]+now-lap_from,maxi(a[1],now-lap_from),a[2]+int(now-lap_from>6000)]
  frame_laps[name]=frame_laps.get(name,0)+now-lap_from
 lap_from=now

# The frame monitor shows the frame rate on screen and writes every slow
# frame to frame-log.txt in the game's user folder, with the parts of the
# game that took the time, so a stutter on a player's own PC can be traced.
const RenderBenchmark=preload("res://render_benchmark.gd")
var render_benchmark=RenderBenchmark.new()
var benchmark_live:Label
var benchmark_result:Label
var benchmark_mode_button:Button
var benchmark_compare_button:Button
var benchmark_fit_button:Button
var benchmark_controls:Array[Control]=[]
var benchmark_update_age=1.
var benchmark_last_frame_usec=0

func benchmark_available():
 return page=="game" and session.get("stress",false) and not session.get("online",false) and vis and vis.crowd and vis.crowd.benchmark

func benchmark_signature():
 return [state.get("tick",-1),focus,zoom,size,get_window().size,selected.duplicate()]

func benchmark_set_mode(enabled:bool)->bool:
 if not benchmark_available():return false
 var ok=vis.crowd.set_full_geometry(enabled)
 if not ok:
  render_benchmark.message=vis.crowd.stress_geometry.error if vis.crowd.stress_geometry else "Full geometry unavailable."
 benchmark_update_age=1.
 return ok

func benchmark_toggle():
 if not benchmark_available() or render_benchmark.active():return
 render_benchmark.reset()
 benchmark_set_mode(not vis.crowd.full_geometry)

func benchmark_compare():
 if not benchmark_available():return
 if render_benchmark.active():
  render_benchmark.stop("Comparison cancelled.")
  benchmark_set_mode(render_benchmark.original_mode)
  return
 if not state.get("pause",false):
  render_benchmark.message="Pause the match first (Space)."
  return
 var before=vis.crowd.full_geometry
 # Decode once, outside both measured windows. Both modes hold the same
 # asset cache; neither result includes initial asset loading.
 if not benchmark_set_mode(true):return
 benchmark_set_mode(false)
 render_benchmark.start(before,benchmark_signature())
 benchmark_last_frame_usec=Time.get_ticks_usec()
 benchmark_update_age=1.

func benchmark_fit():
 if not benchmark_available() or render_benchmark.active():return
 if not is_equal_approx(zoom,FIELD_ZOOM):
  zoom=FIELD_ZOOM
  move_camera()
  return
 var rows=units.values().filter(func(u):return not db.types[u[1]].get("b",false) and u[7]>0)
 var fit=RenderBenchmark.fit(rows,size,panel_y)
 if fit:
  zoom=fit.zoom
  center_at(fit.focus)

func benchmark_ui():
 if not benchmark_available():return
 var x=14.
 var y=97.
 var panel=mount(Panel.new(),x,y,480,102)
 panel.add_theme_stylebox_override("panel",skin(Color("111e27ee"),Color("9a845c")))
 panel.mouse_filter=Control.MOUSE_FILTER_STOP
 benchmark_mode_button=button("Full 3D" if not vis.crowd.full_geometry else "Optimized",x+8,y+7,134,32,benchmark_toggle,true)
 benchmark_compare_button=button("Compare A/B",x+150,y+7,149,32,benchmark_compare)
 benchmark_fit_button=button("Fit all armies",x+307,y+7,165,32,benchmark_fit)
 benchmark_live=label("",x+11,y+42,458,25,13,GOLD)
 benchmark_result=label("",x+11,y+68,458,25,12,LIGHT)
 benchmark_controls.assign([panel,benchmark_mode_button,benchmark_compare_button,benchmark_fit_button,benchmark_live,benchmark_result])
 benchmark_update_age=1.
 for control in benchmark_controls:control.visible=not deck.tree_open and desk.page==""
 benchmark_display()

func benchmark_display():
 if not benchmark_available() or not is_instance_valid(benchmark_live):return
 var crowd=vis.crowd
 var counts=crowd.geometry_counts()
 var mode="FULL 3D" if crowd.full_geometry else "OPTIMIZED"
 benchmark_live.text="%s  ·  %d FPS  ·  %d view actors  ·  %d 3D infantry"%[mode,Engine.get_frames_per_second(),units_in_view.size(),counts.infantry]
 benchmark_result.text=render_benchmark.report()
 benchmark_mode_button.text="Optimized" if crowd.full_geometry else "Full 3D"
 benchmark_mode_button.disabled=render_benchmark.active()
 benchmark_fit_button.disabled=render_benchmark.active()
 benchmark_fit_button.text="Restore field zoom" if not is_equal_approx(zoom,FIELD_ZOOM) else "Fit all armies"
 benchmark_compare_button.text="Cancel comparison" if render_benchmark.active() else "Compare A/B"
 benchmark_compare_button.disabled=not render_benchmark.active() and not state.get("pause",false)

func benchmark_frame(dt:float,clock_usec:int=-1):
 if not benchmark_available():return
 var now=Time.get_ticks_usec() if clock_usec<0 else clock_usec
 # Engine delta can be clamped on a slow machine. Measure the actual
 # interval between rendered frames, including severe stalls.
 var wall=float(now-benchmark_last_frame_usec)/1000000. if benchmark_last_frame_usec>0 and now>benchmark_last_frame_usec else dt
 benchmark_last_frame_usec=now
 for control in benchmark_controls:
  if is_instance_valid(control):control.visible=not showing_menu and not chatting and not deck.tree_open and desk.page=="" and not over()
 if render_benchmark.active():
  var action=render_benchmark.step(wall,benchmark_signature(),state.get("pause",false) and not showing_menu and not chatting and not deck.tree_open and desk.page=="",not vis.crowd.full_geometry and (vis.crowd.pictures.busy() or not vis.crowd.posing.is_empty()))
  if action=="geometry":
   if not benchmark_set_mode(true):
    render_benchmark.stop("Geometry unavailable; comparison cancelled.")
    benchmark_set_mode(render_benchmark.original_mode)
  elif action=="restore":benchmark_set_mode(render_benchmark.original_mode)
 benchmark_update_age+=wall
 if benchmark_update_age>=.25:
  benchmark_update_age=0.
  benchmark_display()

const SLOW_FRAME_MS=25.
var monitor:Label=null
var frame_laps={}
var frame_times:PackedFloat32Array=[]
var frame_lines:PackedStringArray=[]
var frame_packets=0
var frame_slow=0
var frame_shown=0
func toggle_monitor():
 if monitor:
  flush_frames()
  monitor.get_parent().queue_free()
  monitor=null
  return
 var layer=CanvasLayer.new()
 layer.layer=120
 add_child(layer)
 monitor=Label.new()
 monitor.position=Vector2(14,40)
 monitor.add_theme_font_size_override("font_size",15)
 monitor.add_theme_color_override("font_outline_color",Color.BLACK)
 monitor.add_theme_constant_override("outline_size",5)
 monitor.mouse_filter=Control.MOUSE_FILTER_IGNORE
 layer.add_child(monitor)
 RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(),true)
 frame_times.clear()
 frame_slow=0
 frame_laps.clear()
 frame_packets=0
 var build_path=OS.get_executable_path().get_base_dir().path_join("version.txt")
 frame_lines.append("\n== %s  %s  %s  %s  %dx%d" % [Time.get_datetime_string_from_system(),FileAccess.get_file_as_string(build_path).strip_edges() if FileAccess.file_exists(build_path) else "PC",RenderingServer.get_video_adapter_name(),RenderingServer.get_current_rendering_driver_name(),get_viewport().size.x,get_viewport().size.y])
 frame_lines.append("A slow frame is over %d ms. Each line lists the parts of the game that took the time, largest first." % SLOW_FRAME_MS)

func watch_frame(dt:float):
 var ms=dt*1000.
 frame_times.append(ms)
 if frame_times.size()>240:frame_times.remove_at(0)
 if ms>SLOW_FRAME_MS and page=="game":
  frame_slow+=1
  var parts=frame_laps.keys()
  parts.sort_custom(func(a,b):return frame_laps[a]>frame_laps[b])
  var said=parts.slice(0,6).map(func(k):return "%s %.1f"%[k.strip_edges(),frame_laps[k]/1000.])
  var rid=get_viewport().get_viewport_rid()
  frame_lines.append("tick %d  frame %.1f ms  draw cpu %.1f gpu %.1f  updates %d  units %d  photos %s  zoom %.2f  |  %s" % [int(state.get("tick",0)),ms,RenderingServer.viewport_get_measured_render_time_cpu(rid),RenderingServer.viewport_get_measured_render_time_gpu(rid),frame_packets,units.size(),"yes" if vis and vis.crowd and vis.crowd.pictures.busy() else "no",zoom,", ".join(said)])
 frame_laps.clear()
 frame_packets=0
 var now=Time.get_ticks_msec()
 if now-frame_shown<500:return
 frame_shown=now
 var total=0.
 var worst=0.
 for t in frame_times:
  total+=t
  worst=maxf(worst,t)
 var mean=total/maxf(1.,frame_times.size())
 monitor.text="Frame monitor (F9)   %d fps   %.1f ms average   %.0f ms worst   %d slow frames\nLog: %s" % [roundi(1000./maxf(mean,.01)),mean,worst,frame_slow,ProjectSettings.globalize_path("user://frame-log.txt")]
 if frame_lines.size()>40:flush_frames()

func flush_frames():
 if frame_lines.is_empty():return
 var path="user://frame-log.txt"
 var f=FileAccess.open(path,FileAccess.READ_WRITE) if FileAccess.file_exists(path) else null
 # Keep the log small: start over past a megabyte.
 if f and f.get_length()>1<<20:
  f.close()
  f=null
 if f==null:f=FileAccess.open(path,FileAccess.WRITE)
 if f==null:return
 f.seek_end()
 f.store_string("\n".join(frame_lines)+"\n")
 f.close()
 frame_lines.clear()

func _process(dt):
 if page=="home" and is_instance_valid(civ_note):civ_note.text=civ_files.note
 if monitor:watch_frame(dt)
 lap("")
 advance_order_marks(dt)
 hold_pointer()
 var before=int(state.get("tick",-1))
 network()
 if squad_drag and (page!="game" or not state):squad_drag={}
 if deck_due and page=="game" and int(state.get("tick",-1))==before:
  deck_due=false
  deck_frame=Engine.get_process_frames()
  lap("")
  refresh_deck_data()
  lap("  deck")
 lap("network")
 timer+=dt
 elapsed+=dt
 # A rejoin that gets no answer goes back to the menu, where it can be tried again.
 if (auto_rejoin or rejoining) and page=="loading" and Time.get_ticks_msec()-rejoin_since>20000:
  auto_rejoin=false
  rejoining=false
  home()
  status="The match could not be rejoined just now. Choose Rejoin Match to try again."
  hud.queue_redraw()
 if page=="loading" and Time.get_ticks_msec()-started>12000 and status=="":
  status="The local engine did not respond. Check the engine folder and restart."
  hud.queue_redraw()
 if page=="lobby":
  poll-=dt
  if poll<=0 and not busy:request("poll" if lobby.has("room") else "list")
  if lobby_stale:refresh_lobby()
 if squad_floor:
  squad_floor.visible=page=="game" and not state.is_empty()
  if squad_floor.visible:squad_floor.queue_redraw()
 if page=="game" and state:
  var delta=Vector2.ZERO
  if not battle_book.opened and results_tab<0 and not chatting and not showing_menu and not deck.tree_open and not desk.page:
   delta=Input.get_vector("ui_left","ui_right","ui_up","ui_down")
   if delta==Vector2.ZERO:delta=edge_push()
   if delta!=Vector2.ZERO:
    watch.manual()
    focus=at(size*.5+delta.limit_length()*EDGE_SPEED*dt).clamp(Vector2.ZERO,Vector2.ONE*vis.mapn)
    move_camera()
  if not battle_book.opened and not battle_book.armed:repeat_delete(dt)
  if squad_drag:update_facing()
  if watch.on():watch.advance(dt)
  # The engine reports the pace it really keeps when it cannot keep up.
  var pace=float(state.get("rate",state.speed))
  if not state.pause:visual_clock+=dt*pace
  if update_scene:
   if last_seen:draw_intel()
   resource_grid.sync(vis,nodes,screen(Vector2.ZERO),size,zoom)
   update_scene=false
  lap("scenery")
  motion.advance(dt,pace,state.pause or state.win!=-1)
  # Let the last explosions play out after the clock has stopped.
  epilogue=epilogue+dt if state.win!=-1 else 0.
  vis.fx.set_clock(motion.cursor*.1+epilogue)
  if surge_packet_active:vis.surge_tick=motion.cursor
  vis.throttle=zoom<.81 or (units.size()>155 and zoom<1.6)
  var view_changed=view_dirty
  if view_dirty:update_units_in_view()
  # Soldiers and hulls move by the match clock between steps. Everything else
  # is posed each frame.
  if cheered!=int(state.win):
   # The clock stops with the match, so ask for one more step.
   cheered=int(state.win)
   motion.stepped=true
  if view_changed or motion.stepped or rendered_decks!=vis.deck_version:
   rendered_decks=vis.deck_version
   # A big army takes its next step over two or three frames. The shaders
   # carry the rest on in a straight line until their turn comes.
   steps=units_in_view
   step_at=0
   others_next=[]
   step_share=maxi(300,ceili(steps.size()/(1. if view_changed else 3.)))
   if motion.stepped:
    vis.crowd.watch_heroes(steps,motion.following,motion.to_tick)
    vis.crowd.jubilant=jubilant_seats()
   motion.stepped=false
  if step_at<steps.size():
   var last=mini(steps.size(),step_at+step_share)
   for i in range(step_at,last):
    var u=steps[i]
    var id=int(u[0])
    if not vis.crowd.plot(u,motion.prev.get(id),motion.following.get(id),motion.from_tick,motion.to_tick,visual_clock):others_next.append(u)
    elif unit_effect_paint.requested.has(id):unit_effect_paint.follow_crowd_pose(self,id)
   step_at=last
   if step_at>=steps.size():others=others_next
  for u in others:
   var pose=motion.sample(u) if not db.types[u[1]].get("b",false) or u[1] in ["atGun","flak"] else u
   if u[1]=="silo" and u[14]>0:
    pose=u.duplicate()
    pose[14]=maxf(0.,u[14]+motion.cursor-state.tick)
   vis.crowd.present(pose,0. if state.pause else dt*pace,visual_clock)
  vis.crowd.choose(selected,int(session.seat))
  vis.crowd.advance(motion.cursor)
  unit_effect_paint.sync_crowd(self,not watch.clean(),view_changed)
  vis.crowd.develop(zoom)
  if session.get("stress",false):benchmark_frame(dt)
  lap("units")
  dispatch_effects()
  desk.cue.finish_frame(self,dt)
  vis.advance_remains(motion.cursor+epilogue*10.)
  vis.wildlife(state.get("wild",[]),dt,visual_clock)
  vis.update_strikes(state.get("strikes",[]),motion.cursor)
  if state.has("discoveries"):vis.sync_discoveries(state.discoveries)
  battle_flights.advance(vis,state.get("battleEvents",[]),units)
  vis.falling.advance(vis,vis.fx.clock)
  vis.crowd.treads.advance(vis.fx.clock)
  vis.fx.advance()
  lap("effects")
  if place and not placement_preview_blocked() and not deck.tree_open and not over() and (pipe_start or mouse.y>=32 and mouse.y<size.y-panel_y and not deck.hero_strip_contains(mouse)):
   preview_site(snap_pos(at(on_field(mouse) if pipe_start else mouse)))
  if timer>.058:
   hover=pick(mouse) if not watch.clean() and mouse.y>=32 and mouse.y<size.y-panel_y and not group_strip_contains(mouse) and not city_view_strip_contains(mouse) and not deck.hero_strip_contains(mouse) else -1
   timer=0.
  hud.queue_redraw()
 refresh_canvases(dt)
 if page=="inspect":
  visual_clock+=dt
  if not pan:spin+=dt*.19
  var k=inspect_keys[inspect_idx]
  var u=[0,k,0,0,0,spin,spin+sin(visual_clock*.86)*.84,1,1,0,visual_clock*1.6,1,false,true,0,"",inspect_firing,[],[1] if sin(visual_clock)>0 else [],[],0]
  if db.types[k].get("b",false):u[5]=0;u[6]=0
  if k=="president" and not president_walk:u[11]=0
  if k=="worker" and study_job:
   u.resize(27)
   u[11]=2
   u[15]="build" if study_job==1 else "gather"
   u[26]=[-1,-1,1,2,0][study_job]
  if k=="silo":u[14]=fposmod(visual_clock*10.,96.)
  vis.update(u,dt,visual_clock)
  if db.types[k].get("b",false) and not vis.model_for(k,study_civ).get("flat",false):vis.objs[0].body.rotation.y=-spin
  if demo_windup>0.:
   demo_windup=maxf(0.,demo_windup-dt)
   launch_demo(k,1.-smoothstep(0.,.36,demo_windup),demo_windup==0.)
  vis.falling.advance(vis,vis.fx.clock)
  if vis.crowd:vis.crowd.treads.advance(vis.fx.clock)
  vis.fx.advance(dt)
  hud.queue_redraw()
 if page in ["inspect","game"]:
  for j in range(effects.size()-1,-1,-1):
   var fx=effects[j]
   fx[2]=maxf(0.,(motion.cursor-fx[7])*.1) if page=="game" else fx[2]+dt
   if fx[2]>=fx[6]:effects.remove_at(j)
 lap("rest")
 if test!="":qa()

func clear():
 if page!="game":
  viewport_index.invalidate()
  clear_neutral_selection()
 if is_instance_valid(local_playtest_panel) and (page not in ["setup","lobby"] or page=="setup" and local_playtest_panel.shared_mode!=0 or page=="lobby" and (local_playtest_panel.shared_mode==0 or local_playtest_panel.shared_mode==1 and in_room() or local_playtest_panel.shared_mode==2 and not in_room())):close_local_playtest_panel()
 if is_instance_valid(hero_choice_modal) and page not in ["setup","game"] and not shared_hero_setup_allowed():close_hero_choice()
 benchmark_controls.clear()
 for node in ui.get_children():
  ui.remove_child(node)
  node.queue_free()
 hud.queue_redraw()

func skin(bg,edge):
 var st=StyleBoxFlat.new()
 st.bg_color=bg
 st.border_color=edge
 st.set_border_width_all(1)
 st.set_corner_radius_all(4)
 st.content_margin_left=8
 st.content_margin_right=8
 return st
func mount(n,x,y,w,h):
 ui.add_child(n)
 n.position=Vector2(x,y)
 n.size=Vector2(w,h)
 n.focus_mode=Control.FOCUS_NONE
 n.add_theme_font_size_override("font_size",15)
 return n
func label(txt,x,y,w,h,fs=16,c=LIGHT):
 var n=mount(Label.new(),x,y,w,h)
 n.text=txt
 n.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
 n.add_theme_font_size_override("font_size",fs)
 n.add_theme_color_override("font_color",c)
 n.clip_text=true
 return n
func button(txt,x,y,w,h,cb,gold=false):
 var b=mount(Button.new(),x,y,w,h)
 b.text=txt
 b.clip_text=true
 b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 b.add_theme_color_override("font_color",Color("14212a") if gold else LIGHT)
 b.add_theme_color_override("font_hover_color",Color.WHITE)
 b.add_theme_stylebox_override("normal",skin(GOLD if gold else Color("203542"),Color("ebce96") if gold else Color("516473")))
 b.add_theme_stylebox_override("hover",skin(Color("385468"),GOLD))
 b.add_theme_stylebox_override("pressed",skin(Color("142535"),GOLD))
 b.pressed.connect(cb)
 return b
func choice(arr,index,x,y,w,cb,h=38):
 var b=mount(OptionButton.new(),x,y,w,h)
 for i in arr:b.add_item(i)
 b.fit_to_longest_item=false
 b.clip_text=true
 b.select(index)
 b.add_theme_stylebox_override("normal",skin(Color("192e3d"),Color("415766")))
 b.item_selected.connect(cb)
 return b
func edit(txt,x,y,w,limit,h=38):
 var n=mount(LineEdit.new(),x,y,w,h)
 n.focus_mode=Control.FOCUS_ALL
 n.text=txt
 n.max_length=limit
 return n
# Main menu, game setup and options, in the Age of Empires II HD manner:
# a title over the cover art, a hanging banner of menu buttons and a
# setup screen whose every toggle reaches the local match engine.
const SERIF=preload("res://ui/LiberationSerif-Bold.ttf")
const REGICIDE=5
const DEATH_MATCH=6
const HILL=7
const WONDER_RACE=8
const DEFEND_WONDER=9
const OBJECTIVE_MODES={"regicide":REGICIDE,"hill":HILL,"wonder":WONDER_RACE,"defend":DEFEND_WONDER}
const SPECIAL_MODES=[REGICIDE,DEATH_MATCH,HILL,WONDER_RACE,DEFEND_WONDER]
const MODES=["Standard game","Conquest","City start","Frontline","Benchmark","Regicide","Death Match","King of the Hill","Wonder Race","Defend the Wonder"]
const MODE_INFO=["Start in the 1970s with a headquarters, a few workers and a small guard.","Start in the 2000s with an established base, an army and large stockpiles.","Explore a developed base with Modern Day forces. Rivals start normally.","Two Conquest armies meet on Sapphire Coast. Press H for your base.","A paused 2,000-unit benchmark with optimized/full 3D rendering and an FPS comparison.",
 "Keep your crowned command tank alive. Ctrl+H finds it. Lose it or your last producer and you are out.",
 "Start with a Conquest base, all available technology and 50,000 of each resource.",
 "Hold the center with armed ground units for 3 minutes. Rivals pause the clock. Leaving resets it.",
 "First to finish a three-minute Wonder at a University wins. Everyone sees the site.",
 "Build a Wonder at a University, then keep it standing for five minutes. Everyone sees the site."]
const MAP_INFO=["A wooded island with a wide sandy shore.","A sea inlet splits the snowy island. Pine forests.","Dry grassland rings a central bay.","Wide open sand with scattered oases, palm groves and steel outcrops.","Open desert around a great lake ringed with palms.","Endless dunes. Few oases and long marches between bases.","Each army holds its own island. Ports and landings decide it.","North against south with shared sight. Odd seats hold the north coast, even seats the south.","Four lakes shelter a central plain.","Four causeways cross a circular lake.","Four deep inlets divide the coast around a central crossing.","Wide fertile plains, a narrow coast and four reservoirs. Plenty of room for cities.","Fertile banks around a winding river with three wide natural crossings.","Snowy highlands and rocky ridges with four wide passes.","Four winding coastal inlets shelter a broad, dry central meadow.","Colossal Florida, Cuba and playable Caribbean islands.","Colossal Middle East and Western Asia, fixed geography.","Colossal Gaul with thin rivers and scarce natural fords."]
const SIZES=["Small","Medium","Large","Huge","Vast","Colossal"]
const PLENTY=["Low","Standard","High","Very high"]
const POPS=[75,100,150,200,250,300,400,500,750,1000,1500,2000]
const VICTORY=["Conquest","Headquarters","Time limit","Prosperity"]
const VICTORY_KEYS=["conquest","hq","time","prosperity"]
const PROSPERITY=3
const PROSPERITY_GOALS=["5,000 points","10,000 points","20,000 points","40,000 points","80,000 points"]
const MINUTES=[15,30,45,60,90]
const SECONDARY_DEADLINES=MatchPresets.DEADLINES
const REVEAL=["Normal","Explored","All visible"]
const SPEEDS=["Normal","Fast"]
const LEVELS=["Peaceful","Standard","Veteran"]
const COLOR_NAMES=["Blue","Red","Green","Yellow","Purple","Cyan","Orange","Grey","Pink","Brown","Lime","Maroon"]
# Up to twelve seats. Team 0 is free for all; teams 1-6 are alliances.
const MAX_SEATS=12
const MAX_TEAMS=6
const TEAM_TINTS=[Color("e9c46a"),Color("7fb7e6"),Color("e58a7b"),Color("8fd19a"),Color("c39be0"),Color("e6a65c")]
var menu_mode="main"
var from_setup=false
var preview_tex
var preview_n=208
var preview_bases=[]
var preview_key=""
var swatches=[]

func stone(bg,edge,border=2,radius=3):
 var st=StyleBoxFlat.new()
 st.bg_color=bg
 st.border_color=edge
 st.set_border_width_all(border)
 st.set_corner_radius_all(radius)
 st.content_margin_left=14
 st.content_margin_right=14
 st.shadow_color=Color(0,0,0,.5)
 st.shadow_size=5
 return st
func menu_button(txt,x,y,w,h,cb,info=""):
 var b=mount(Button.new(),x,y,w,h)
 b.text=txt
 b.tooltip_text=info
 b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 b.add_theme_font_override("font",SERIF)
 b.add_theme_font_size_override("font_size",24 if h>=50 else 19)
 b.add_theme_color_override("font_color",Color("f1dcae"))
 b.add_theme_color_override("font_hover_color",Color("fff4d6"))
 b.add_theme_color_override("font_pressed_color",GOLD)
 b.add_theme_color_override("font_disabled_color",Color("7d725f"))
 b.add_theme_stylebox_override("normal",stone(Color("2a2419f2"),Color("9b7f4c")))
 b.add_theme_stylebox_override("hover",stone(Color("4a3b22f6"),Color("f2cf86")))
 b.add_theme_stylebox_override("pressed",stone(Color("1b160ef6"),GOLD))
 b.add_theme_stylebox_override("disabled",stone(Color("1d1a15d8"),Color("4d4535")))
 b.pressed.connect(cb)
 return b
func heading(txt,x,y,w,fs=22,align=HORIZONTAL_ALIGNMENT_LEFT):
 var n=label(txt,x,y,w,fs+12,fs,GOLD)
 n.add_theme_font_override("font",SERIF)
 n.horizontal_alignment=align
 return n

func load_profile():
 var cfg=ConfigFile.new()
 if cfg.load("user://setup.cfg")!=OK:return
 for k in profile:
  if cfg.has_section_key("setup",k):
   var v=cfg.get_value("setup",k)
   if typeof(v)==typeof(profile[k]):profile[k]=v
 # The old ceiling was 500, the last of eight choices. Lift it once to 2,000.
 if int(cfg.get_value("options","pops",8))<POPS.size() and int(profile.pop)==7:profile.pop=POPS.size()-1
 profile.gatherPace=GatherPace.normalized(profile.gatherPace)
 profile.seatEras=SeatEras.normalized(profile.seatEras)
 profile.depositAbundance=DepositAbundance.normalized(profile.depositAbundance)
 sound=bool(cfg.get_value("options","sound",sound))
 var show_groups=cfg.get_value("options","group_strip_open",true)
 group_strip_open=show_groups if show_groups is bool else true
 city_views_open=CityViews.read(cfg)
 economy_needs_on=EconomyNeeds.read(cfg)
 terrain_surface=Ground.preference(cfg.get_value("options","terrain_surface","auto"))
 terrain_edges=Ground.read_edges(cfg)
 if vis and vis.has_method("set_surface_edges"):vis.set_surface_edges(terrain_edges)
 field_atmosphere=Atmosphere.read(cfg)
 key_bindings=Hotkeys.read(cfg)
 set_health_contrast(HealthDisplay.read(cfg))
 player_scores_visible=ScoreDisplay.read(cfg)
 var cue_banners=cfg.get_value("options","scenario_cue_banners",true);scenario_cue_banners=cue_banners if cue_banners is bool else true
 var cue_links=cfg.get_value("options","scenario_cue_links",true);scenario_cue_links=cue_links if cue_links is bool else true
 if deck:deck.scores_open=player_scores_visible
 vis.load_models(cfg)
func save_profile():
 if test!="":return OK
 var cfg=ConfigFile.new()
 for k in profile:cfg.set_value("setup",k,profile[k])
 cfg.set_value("options","sound",sound)
 cfg.set_value("options","group_strip_open",group_strip_open)
 CityViews.write(cfg,city_views_open)
 EconomyNeeds.write(cfg,economy_needs_on)
 cfg.set_value("options","terrain_surface",Ground.preference(terrain_surface))
 Ground.write_edges(cfg,terrain_edges)
 Atmosphere.write(cfg,field_atmosphere)
 Hotkeys.write(cfg,key_bindings)
 HealthDisplay.write(cfg,high_contrast_health)
 ScoreDisplay.write(cfg,player_scores_visible)
 cfg.set_value("options","scenario_cue_banners",scenario_cue_banners)
 cfg.set_value("options","scenario_cue_links",scenario_cue_links)
 cfg.set_value("options","pops",POPS.size())
 vis.save_models(cfg)
 return cfg.save("user://setup.cfg")
func preset_limits():
 return {"map":db.maps.size(),"count":MAX_SEATS,"civ":db.nations.size(),"mode":MODES.size(),"size":SIZES.size(),"level":LEVELS.size(),"resources":PLENTY.size(),"era":ERAS.size(),"pop":POPS.size(),"victory":VICTORY.size(),"minutes":MINUTES.size(),"reveal":REVEAL.size(),"speed":SPEEDS.size()}

func ensure_seats():
 # Old profiles or a removed custom nation can contain missing or invalid
 # seats. Normalize the local settings without touching commander identity.
 profile.merge(MatchPresets.normalize(profile,DEFAULTS,preset_limits()),true)

func preset_nations():
 var ids=[]
 var custom=db.get("civ_keys",{})
 for i in db.nations.size():
  ids.append("custom:"+str(custom[i]) if custom.has(i) else str(db.nations[i][0]))
 return ids

func load_match_presets():
 var cfg=ConfigFile.new()
 if cfg.load("user://match_presets.cfg")==OK:match_presets=MatchPresets.read(cfg)

func save_match_presets():
 if test!="":return OK
 var cfg=ConfigFile.new()
 MatchPresets.write(cfg,match_presets)
 var temp="user://match_presets.tmp"
 var error=cfg.save(temp)
 if error!=OK:return error
 # Replace only a complete config; failed writes leave the old slots intact.
 return DirAccess.rename_absolute(temp,"user://match_presets.cfg")

func apply_preset_change(i,record):
 var old=match_presets[i]
 match_presets[i]=record
 if save_match_presets()!=OK:
  match_presets[i]=old
  presets_notice="Could not save preset. No changes made."
  return false
 presets_notice="Preset deleted." if record==null else "Preset saved: "+record.name
 return true

func preset_save(i,name):
 var title=MatchPresets.clean_name(name)
 if title=="":title="Preset %d"%(i+1)
 if apply_preset_change(i,{"name":title,"setup":MatchPresets.capture(profile,DEFAULTS,preset_limits(),preset_nations(),db.maps)}) and not local_playtest_rules.is_empty():
  presets_notice+=" • Playtest rules omitted; current draft unchanged."
 presets_ui()

func preset_rename(i,name):
 if match_presets[i]==null:return
 var title=MatchPresets.clean_name(name)
 if title=="":presets_notice="Enter a name first."
 else:apply_preset_change(i,{"name":title,"setup":match_presets[i].setup.duplicate(true)})
 presets_ui()

func preset_delete(i):
 apply_preset_change(i,null)
 presets_ui()

func preset_load(i):
 var slot=match_presets[i]
 if slot==null:return
 var restored=MatchPresets.restore(slot.setup,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 var reset_playtest=not local_playtest_rules.is_empty()
 # Portable presets predate these match-only flags; loading one keeps its
 # previous legacy semantics, without inheriting the current draft.
 reset_local_playtest_rules(true)
 profile.merge(restored.settings,true)
 if profile.map_seed=="":randomize_map_seed()
 status=("Playtest rules reset • " if reset_playtest else "")+"Loaded "+slot.name
 if not restored.missing.is_empty():status+=" • Missing map/nation replaced by default"
 # Loading deliberately changes the setup, but not identity/options. The
 # existing setup save happens only when the player leaves or starts.
 preview_key=""
 setup_ui()

func open_presets():
 if page!="setup" or not apply_map_seed():return
 presets_notice=""
 presets_ui()

# Describe the effective saved rule rather than just its opening mode.
func setup_rule_summary(saved):
 var mode=0 if watching and int(saved.mode) in [2,4] else int(saved.mode)
 var deadline=int(saved.get("secondaryDeadline",0))
 var ignored=" · Secondary deadline ignored" if deadline else ""
 if mode in OBJECTIVE_MODES.values() or mode in [3,4]:return MODES[mode]+ignored
 var rule=VICTORY[saved.victory]
 if saved.victory==PROSPERITY:rule+=" · "+PROSPERITY_GOALS[saved.minutes]
 if saved.victory==2:return rule+" · %d minutes"%MINUTES[saved.minutes]+ignored
 if deadline>0:rule+=" · %dm deadline"%deadline if mode in [0,1] else ignored
 return rule

func setup_handicap_summary(saved):
 var rate=GatherPace.normalized(saved.get("gatherPace",100))
 var eras=SeatEras.normalized(saved.get("seatEras",{}))
 var abundance=DepositAbundance.normalized(saved.get("depositAbundance",100))
 if saved.seatResources.is_empty() and saved.get("aiTargets",{}).is_empty() and saved.get("aiEconomy",{}).is_empty() and saved.get("seatWorkers",{}).is_empty() and eras.is_empty() and rate==GatherPace.NORMAL and abundance==DepositAbundance.NORMAL and not saved.get("expandedPowerbook",false):return ""
 var mode=0 if watching and int(saved.mode) in [2,4] else int(saved.mode)
 if mode in [2,3,4,DEATH_MATCH]:return " · Handicaps ignored in this mode"
 var active=saved.seats.slice(0,int(saved.count))
 var count=SeatResources.ordered(saved.seatResources,active).filter(func(v):return v!=SeatResources.NORMAL).size()
 var targets=SeatAiTargets.ordered(saved.get("aiTargets",{}),active,watching).filter(func(v):return v!=0).size()
 var economies=SeatAiEconomy.ordered(saved.get("aiEconomy",{}),active,watching).filter(func(v):return v!=0).size()
 var workers=SeatWorkers.ordered(saved.get("seatWorkers",{}),active).filter(func(v):return v!=0).size()
 var parts=[]
 if saved.get("expandedPowerbook",false):parts.append("Expanded Powerbook: all seats" if mode==0 else "Expanded Powerbook saved (Standard only)")
 if workers:parts.append("%d starting workforce overrides"%workers)
 if rate!=GatherPace.NORMAL:parts.append("Worker gathering %d%%"%rate)
 if abundance!=DepositAbundance.NORMAL:parts.append("Deposit capacity %d%%"%abundance if mode==0 else "Deposit capacity saved (Standard only)")
 if count:parts.append("%d active resource handicaps"%count)
 if targets:parts.append("%d AI targets"%targets)
 if economies:parts.append("%d AI economy preferences"%economies if mode==0 else "AI economy saved (Standard only)")
 elif not saved.get("aiEconomy",{}).is_empty():parts.append("AI economy saved for inactive seats or Watch")
 var epoch_count=SeatEras.ordered(eras,active).filter(func(v):return v>=0).size()
 if epoch_count:parts.append("%d era overrides"%epoch_count if mode==0 else "Era overrides inactive")
 return " · "+" · ".join(parts) if parts else " · Handicaps saved for inactive seats"

# Inspect the portable setup without mutating the current match or profile.
func setup_overview(saved):
 return "%s · %s · %s · %d players · %s"%[MODES[saved.mode],setup_rule_summary(saved),db.maps[saved.map],saved.count,"Random seed" if saved.map_seed=="" else "Seed "+saved.map_seed]+setup_handicap_summary(saved)

func setup_details_text(saved,missing):
 var lines=[setup_overview(saved),
  "Saved choices: %s map · %s difficulty · %s resources · %s · %d population"%[SIZES[saved.size],LEVELS[saved.level],PLENTY[saved.resources],ERAS[saved.era],POPS[saved.pop]],
  "%s visibility · %s speed · God mode %s (subject to match restrictions)"%[REVEAL[saved.reveal],SPEEDS[saved.speed],"On" if saved.god else "Off"],
  "Playtest rules are one-match only and not included in saved or shared setups."]
 if watching and saved.mode in [2,4]:lines.append("Watch uses Standard mode for this saved opening.")
 if not missing.is_empty():
  lines.append("WARNING — Missing map/nation uses default. Unavailable installed content:")
  var names=[]
  for value in missing:
   var item=str(value).replace("\n"," ").replace("\r"," ").left(128)
   if not names.has(item):names.append(item)
  for item in names:lines.append("• "+item)
 lines.append("Seat settings (saved values; fixed modes may ignore overrides)")
 for i in int(saved.count):
  var seat=saved.seats[i]
  var color=str(seat.color)
  var nation=str(db.nations[seat.civ][0]).left(128)
  var role="You" if i==0 and not watching else "AI"
  var amount=SeatResources.percent(saved.seatResources.get(color,100))
  var workers=SeatWorkers.target(saved.get("seatWorkers",{}).get(color,0))
  var aim=SeatAiTargets.target(saved.get("aiTargets",{}).get(color,0))
  var economy=SeatAiEconomy.choice(saved.get("aiEconomy",{}).get(color,0))
  var epoch=SeatEras.era(saved.get("seatEras",{}).get(color,SeatEras.INHERIT))
  var team="FFA" if not seat.team else "Team "+str(seat.team)
  var line="%d · %s · %s · %s · %s"%[i+1,role,nation,COLOR_NAMES[seat.color],team]
  if amount!=100:line+=" · Supplies %d%%"%amount
  if workers:line+=" · %d starting workers"%workers
  if epoch>=0:line+=" · Epoch "+ERAS[epoch]
  if aim:line+=" · AI target %d%s"%[aim," (ignored in Solo)" if role=="You" else ""]
  if economy:line+=" · "+SeatAiEconomy.NAMES[economy]+(" (ignored here)" if role=="You" or (int(saved.mode)!=0 and not (watching and int(saved.mode) in [2,4])) else "")
  lines.append(line)
 return "\n".join(lines)

func bounded_setup_details(text,x,y,w,h):
 var box=mount(TextEdit.new(),x,y,w,h)
 box.editable=false
 box.wrap_mode=TextEdit.LINE_WRAPPING_BOUNDARY
 box.focus_mode=Control.FOCUS_ALL
 box.text=text
 return box

var preset_detail_slot=-1
var preset_detail_box:TextEdit
func open_preset_details(i):
 if page!="presets" or i<0 or i>=match_presets.size() or match_presets[i]==null:return
 preset_detail_slot=i
 preset_details_ui()

func preset_details_ui():
 if preset_detail_slot<0 or preset_detail_slot>=match_presets.size() or match_presets[preset_detail_slot]==null:
  presets_ui();return
 page="preset_details"
 clear()
 var x=size.x*.5-406
 var y=size.y*.5-244
 var slot=match_presets[preset_detail_slot]
 var restored=MatchPresets.restore(slot.setup,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 heading("Preset details",x+18,y+12,776,28,HORIZONTAL_ALIGNMENT_CENTER)
 label(slot.name,x+26,y+55,760,32,18,GOLD)
 label("Review the saved match and seat settings. Nothing changes until you Load." if restored.missing.is_empty() else "Missing map/nation uses default. Review the warning and seat choices before Load.",x+26,y+88,760,26,14,FADE if restored.missing.is_empty() else GOLD)
 preset_detail_box=bounded_setup_details(setup_details_text(restored.settings,restored.missing),x+26,y+125,760,278)
 button("Back to presets",x+26,y+425,180,44,presets_ui)
 menu_button("Load preset",x+526,y+422,260,48,preset_load.bind(preset_detail_slot))

func presets_ui():
 page="presets"
 clear()
 var x=size.x*.5-406
 var y=size.y*.5-244
 heading("Match presets",x+18,y+12,776,28,HORIZONTAL_ALIGNMENT_CENTER)
 label("Save your current local setup, or load a saved roster and match rules.",x+26,y+53,760,24,14,FADE)
 label("Commander name, display options and one-match Playtest rules are not saved.",x+26,y+77,760,22,13,FADE)
 for i in MatchPresets.SLOT_COUNT:
  var slot=match_presets[i]
  var row=y+113+i*44
  label(str(i+1),x+26,row,24,32,15,GOLD)
  var name_box=edit(slot.name if slot!=null else "",x+52,row,190,MatchPresets.NAME_LIMIT,32)
  name_box.placeholder_text="Empty slot"
  var detail_button=button("Details",x+250,row,70,32,open_preset_details.bind(i))
  detail_button.disabled=slot==null
  var load_button=button("Load",x+326,row,100,32,preset_load.bind(i))
  load_button.disabled=slot==null
  var save_button=button("Replace" if slot!=null else "Save new",x+434,row,110,32,func():preset_save(i,name_box.text))
  save_button.tooltip_text="Replace this saved setup with the current match settings." if slot!=null else "Save the current setup to this empty slot."
  var rename_button=button("Rename",x+552,row,105,32,func():preset_rename(i,name_box.text))
  rename_button.disabled=slot==null
  var delete_button=button("Delete",x+665,row,105,32,preset_delete.bind(i))
  delete_button.disabled=slot==null
  if slot!=null:
   var saved=MatchPresets.restore(slot.setup,DEFAULTS,preset_limits(),preset_nations(),db.maps).settings
   load_button.tooltip_text=setup_overview(saved)
 label(presets_notice,x+26,y+391,760,24,14,GOLD)
 button("Share setup…",x+26,y+434,186,36,open_setup_share).tooltip_text="Copy this local setup or validate a pasted setup code."
 menu_button("Back to setup",size.x*.5-140,y+425,280,48,setup_ui)

# A share page holds text and validation separately from the live profile.
# Only the explicit Apply button can replace the current setup.
var share_text=""
var share_notice=""
var share_validated={}
var share_checked_text=""
var share_box:TextEdit
var share_apply:Button
var share_feedback:Label
var share_detail:TextEdit
var share_archive_button:Button
var share_archive_code=""
var share_archive_name=""
var share_archive_slot=-1
var share_archive_notice=""
var share_archive_save:Button
func open_setup_share():
 if page!="presets":return
 share_text=""
 share_notice="Copy the current setup, or paste a code to validate."
 share_validated={}
 share_checked_text=""
 share_setup_ui()

func refresh_share_summary():
 var valid=share_validated.get("ok",false)
 if is_instance_valid(share_feedback):
  if valid:
   var saved=share_validated.settings
   var warning=" • Missing map/nation uses default" if not share_validated.missing.is_empty() else ""
   if watching and saved.mode in [2,4]:warning+=" • Watch uses Standard mode"
   share_feedback.text="Validated — ready to apply"+warning+"\n"+("Playtest rules reset on Apply · " if not local_playtest_rules.is_empty() else "")+setup_rule_summary(saved)+" · %d players"%saved.count
  else:share_feedback.text=share_notice
 if is_instance_valid(share_detail):
  share_detail.text=setup_details_text(share_validated.settings,share_validated.missing) if valid else ""
  share_detail.scroll_vertical=0
 if is_instance_valid(share_apply):share_apply.disabled=not valid
 if is_instance_valid(share_archive_button):share_archive_button.disabled=not valid

func share_feedback_update(message):
 share_notice=message
 refresh_share_summary()

func share_changed():
 if not is_instance_valid(share_box):return
 share_text=share_box.text
 share_validated={}
 share_checked_text=""
 if share_text.length()>SetupShare.MAX_CODE_LENGTH or share_text.to_utf8_buffer().size()>SetupShare.MAX_CODE_LENGTH:
  share_feedback_update("Setup code is too long (8 KiB maximum).")
 else:share_feedback_update("Select Validate code before applying it.")

func set_share_text(value):
 share_box.text=value
 share_changed()

func copy_current_setup():
 var value=SetupShare.export_code(profile,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 set_share_text(value)
 DisplayServer.clipboard_set(value)
 share_feedback_update("Setup copied. Playtest rules omitted; current draft unchanged." if not local_playtest_rules.is_empty() else "Current setup copied. You can also select and copy the text.")

func paste_setup():
 var value=DisplayServer.clipboard_get()
 if value.length()>SetupShare.MAX_CODE_LENGTH or value.to_utf8_buffer().size()>SetupShare.MAX_CODE_LENGTH:
  set_share_text("")
  share_feedback_update("Clipboard setup code is too long (8 KiB maximum).")
  return
 set_share_text(value)

func validate_setup_share():
 share_changed()
 share_validated=SetupShare.decode(share_text,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 if not share_validated.ok:
  share_feedback_update(share_validated.error)
  return
 share_checked_text=share_text
 var data=share_validated.settings
 var summary=setup_overview(data)
 if not share_validated.missing.is_empty():summary+=" · Missing map/nation uses default"
 if watching and data.mode in [2,4]:summary+=" · Watch uses Standard mode"
 share_feedback_update(summary+" — ready to apply.")

func apply_setup_share():
 # Even a direct invocation cannot apply text that changed after validation.
 if page!="share_setup" or not share_validated.get("ok",false) or share_checked_text!=share_box.text:return
 var checked=SetupShare.decode(share_box.text,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 if not checked.ok:
  share_validated={}
  share_feedback_update(checked.error)
  return
 var reset_playtest=not local_playtest_rules.is_empty()
 # Imported portable setups keep the existing explicit legacy reset.
 reset_local_playtest_rules(true)
 profile.merge(checked.settings,true)
 if profile.map_seed=="":randomize_map_seed()
 status="Playtest rules reset • Setup applied." if reset_playtest else "Shared setup applied."
 if not checked.missing.is_empty():status+=" • Missing map/nation replaced by default"
 preview_key=""
 share_validated={}
 share_checked_text=""
 setup_ui()

# Archive a validated portable setup without applying it to the live
# profile. Retain original stable content references even when currently
# unavailable; the ordinary preset Load will resolve and warn as before.
func share_empty_slots()->Array:
 var out=[]
 for i in match_presets.size():
  if match_presets[i]==null:out.append(i)
 return out

func open_share_archive():
 if page!="share_setup" or not share_validated.get("ok",false) or share_checked_text!=share_box.text:return
 var checked=SetupShare.decode(share_box.text,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 if not checked.ok:
  share_validated={};share_feedback_update(checked.error);return
 share_archive_code=share_box.text
 share_archive_name="";share_archive_notice=""
 var slots=share_empty_slots()
 share_archive_slot=slots[0] if not slots.is_empty() else -1
 share_archive_ui()

func share_archive_ready()->bool:
 return page=="share_archive" and share_archive_slot>=0 and share_archive_slot<match_presets.size() and match_presets[share_archive_slot]==null and MatchPresets.clean_name(share_archive_name)!=""

func refresh_archive_save():
 if is_instance_valid(share_archive_save):share_archive_save.disabled=not share_archive_ready()

func cancel_share_archive():
 share_archive_code="";share_archive_name="";share_archive_slot=-1;share_archive_notice=""
 if share_text!=share_checked_text:
  share_validated={};share_checked_text="";share_notice="Select Validate code before applying or saving it."
 share_setup_ui()

func save_share_archive():
 if not share_archive_ready():return
 if share_archive_code!=share_text or share_archive_code!=share_checked_text:
  share_archive_notice="Code changed. Cancel and validate it again."
  share_archive_ui();return
 var checked=SetupShare.decode(share_archive_code,DEFAULTS,preset_limits(),preset_nations(),db.maps)
 if not checked.ok:
  share_archive_notice=checked.error
  share_archive_ui();return
 var title=MatchPresets.clean_name(share_archive_name)
 if not apply_preset_change(share_archive_slot,{"name":title,"setup":checked.portable.duplicate(true)}):
  share_archive_notice=presets_notice+" Retry Save or Cancel."
  share_archive_ui();return
 presets_notice+=" • Current setup unchanged."
 share_archive_code="";share_archive_name="";share_archive_slot=-1;share_archive_notice=""
 presets_ui()

func share_archive_ui():
 page="share_archive"
 clear()
 var x=size.x*.5-338
 var y=size.y*.5-172
 heading("Save shared setup as preset",x+16,y+10,644,28,HORIZONTAL_ALIGNMENT_CENTER)
 label("Keep this validated code without applying it to your current match.",x+16,y+60,644,28,15,LIGHT)
 label("Only local preset storage changes. Your current setup and draft rules stay intact.",x+16,y+88,644,26,13,FADE)
 var slots=share_empty_slots()
 if slots.is_empty():
  share_archive_slot=-1
  label("All six preset slots are occupied. Free a slot in Match presets first.",x+16,y+132,644,30,16,GOLD)
 else:
  if not share_archive_slot in slots:share_archive_slot=slots[0]
  label("Empty slot",x+16,y+124,140,36,15,FADE)
  choice(slots.map(func(i):return "Slot %d — empty"%(i+1)),slots.find(share_archive_slot),x+174,y+124,484,func(i):
   share_archive_slot=slots[i];refresh_archive_save(),36)
  label("Preset name",x+16,y+170,140,36,15,FADE)
  var name_box=edit(share_archive_name,x+174,y+170,484,MatchPresets.NAME_LIMIT,36)
  name_box.placeholder_text="Name this setup"
  name_box.text_changed.connect(func(t):share_archive_name=t;refresh_archive_save())
 if not share_validated.get("missing",[]).is_empty():
  label("Missing content references stay saved. Review warnings when loading.",x+16,y+218,644,28,14,GOLD)
 label(share_archive_notice,x+16,y+250,644,28,14,GOLD)
 button("Cancel",x+16,y+294,160,44,cancel_share_archive)
 share_archive_save=button("Save preset",x+474,y+294,184,44,save_share_archive,true)
 refresh_archive_save()

func share_setup_ui():
 page="share_setup"
 clear()
 var x=size.x*.5-406
 var y=size.y*.5-244
 heading("Share a match setup",x+18,y+12,776,28,HORIZONTAL_ALIGNMENT_CENTER)
 label("Copy the current match setup, or paste a shared code below.",x+26,y+55,760,24,14,FADE)
 label("Local only: identity, display, installed art and one-match Playtest rules are not included.",x+26,y+79,760,24,13,FADE)
 share_box=mount(TextEdit.new(),x+26,y+112,760,180)
 share_box.focus_mode=Control.FOCUS_ALL
 share_box.wrap_mode=TextEdit.LINE_WRAPPING_BOUNDARY
 share_box.text=share_text
 share_box.placeholder_text="Paste an Age of Nukes setup code here."
 share_box.text_changed.connect(share_changed)
 button("Copy current",x+26,y+303,116,34,copy_current_setup)
 button("Paste code",x+150,y+303,114,34,paste_setup)
 button("Validate code",x+272,y+303,126,34,validate_setup_share)
 share_apply=button("Apply setup",x+406,y+303,114,34,apply_setup_share,true)
 share_archive_button=button("Save as preset…",x+528,y+303,144,34,open_share_archive)
 share_archive_button.tooltip_text="Archive this validated code in an empty named preset without applying it."
 button("Back",x+680,y+303,106,34,presets_ui)
 share_apply.disabled=not share_validated.get("ok",false)
 share_feedback=label("",x+26,y+345,760,46,14,GOLD)
 share_feedback.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 share_detail=bounded_setup_details("",x+26,y+398,760,86)
 share_detail.placeholder_text="Validated setup details and warnings appear here. Scroll to review all seats."
 refresh_share_summary()

func open_scenario_editor():
 if is_instance_valid(scenario_editor):return
 clear()
 page="scenario"
 from_setup=false
 scenario_editor=preload("res://scenario_editor.gd").new(self)
 ui.add_child(scenario_editor)

func close_scenario_editor():
 scenario_editor=null
 home()

func discard_scenario_playtest():
 if is_instance_valid(scenario_playtest_editor):scenario_playtest_editor.queue_free()
 scenario_playtest_editor=null
 scenario_playtest_hash=""

func park_scenario_playtest(packet):
 # An init is a new concrete session. Only the editor's own exact local
 # Playtest/Watch request can arm return; ordinary/online/mismatched sessions
 # do not inherit an old authoring screen.
 discard_scenario_playtest()
 if page=="scenario" and is_instance_valid(scenario_editor) and scenario_editor.matches_playtest(packet):
  scenario_playtest_editor=scenario_editor
  scenario_playtest_hash=str(packet.scenarioHash)
  scenario_playtest_editor.park_for_playtest()
  scenario_playtest_editor.reparent(self,false)
 scenario_editor=null

func can_return_to_scenario_editor():
 return page=="game" and is_instance_valid(scenario_playtest_editor) and not session.get("online",true) and scenario_playtest_hash!="" and session.get("scenarioHash","")==scenario_playtest_hash

func restore_scenario_playtest():
 var editor=scenario_playtest_editor
 scenario_playtest_editor=null
 scenario_playtest_hash=""
 if not is_instance_valid(editor):home();return
 desk.reset()
 chatting=false
 match_msg=""
 lobby={}
 opening=false
 from_setup=false
 status=""
 vis.reset()
 clear()
 page="scenario"
 scenario_editor=editor
 editor.reparent(ui,false)
 editor.resume_after_playtest()
 hud.queue_redraw()

func home():
 reset_shared_hero()
 reset_local_playtest_rules()
 close_hero_choice()
 battle_flights.reset()
 battle_book.cancel()
 if civs_waiting:
  civs_waiting=false
  get_tree().reload_current_scene.call_deferred()
  return
 desk.reset()
 city_views.reset()
 city_views_pending_draw=false
 chatting=false
 match_msg=""
 page="home"
 status=""
 lobby={}
 opening=false
 from_setup=false
 vis.reset()
 clear()
 var cx=title_x()
 var title=heading("AGE OF NUKES",cx-420,size.y*.045,840,76,HORIZONTAL_ALIGNMENT_CENTER)
 title.add_theme_color_override("font_shadow_color",Color(0,0,0,.85))
 title.add_theme_constant_override("shadow_offset_x",3)
 title.add_theme_constant_override("shadow_offset_y",4)
 var build_path=OS.get_executable_path().get_base_dir().path_join("version.txt")
 var build_id=FileAccess.get_file_as_string(build_path).strip_edges().left(22) if FileAccess.file_exists(build_path) else "PC"
 var sub=label("F I E L D    C O M M A N D",cx-300,size.y*.045+92,600,24,16,Color("f3e4c0"))
 sub.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 var x=banner_x()+34
 var w=banner_w()-68
 var y=size.y*.3
 heading("Model Library" if menu_mode=="models" else "Main Menu",x,y-62,w,24,HORIZONTAL_ALIGNMENT_CENTER)
 var items=home_menu_items()
 var step=minf(70. if items.size()<6 else 59.,(size.y-y-42.)/maxf(1.,items.size()))
 for item in items:
  menu_button(item[0],x,y,w,step-9.,item[1],item[2])
  y+=step
 label(build_id,18,size.y-34,300,24,13,FADE)
 var keys=label("F9   Frame monitor      F11   Fullscreen",size.x-418,size.y-34,400,24,13,FADE)
 keys.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
 civ_note=label(civ_files.note,cx-300,size.y-34,600,24,14,GOLD)
 civ_note.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
func home_menu_items():
 var items=[]
 if menu_mode=="models":
  items=[["Model Assignments",open_model_table,"Pick a default appearance for each unit and building, then choose national exceptions."],["3D Unit Study",inspect,"Turn, zoom and fire every unit and building model."],["3D Model Stress Trial",open_trial3d,"Controlled textured 3D movement and renderer benchmark, not full match simulation."],["All Models",library.open,"Every 3D model in the repository with its ID, and the units and buildings that use it."],["Back",func():menu_mode="main";home(),""]]
 else:
  items=[["Rejoin Match",rejoin,"Your online match is still on. Jump back in where you left off."]] if resume_code else []
  items+=[["Single Player",solo_ui,"Set up a match against computer opponents."],["Watch a Match",watch_ui,"Set up computer players against each other, then sit back with the whole map in view."],["Multiplayer",open_lobby,"Host or join a game through the lobby service."],["Scenario Builder",open_scenario_editor,"Paint terrain, add resources, customize players, and save or play a portable scenario."],["Model Library",func():menu_mode="models";home(),"Inspect every unit and building model."],["Options",options_ui,"Sound and display."],["Quit",func():get_tree().quit(),"Exit to the desktop."]]
 return items

func open_model_table():
 page="model_table"
 clear()
 model_table=preload("res://model_table.gd").new()
 ui.add_child(model_table)
 model_table.open(self)

func open_trial3d():
 if page!="home":return
 get_tree().change_scene_to_file("res://trial3d.tscn")

func title_x():
 return (banner_x()+banner_w()+size.x)*.5
func banner_x():
 return maxf(70.,size.x*.09)
func banner_w():
 return 420.

func set_health_contrast(enabled:bool):
 high_contrast_health=enabled
 RenderingServer.global_shader_parameter_set("high_contrast_health",enabled)
 hud.queue_redraw()
 dash_age=1.

func set_field_atmosphere(value):
 field_atmosphere=Atmosphere.preference(value)
 Atmosphere.apply(field_atmosphere)

# A local view preference, never a scenario rule or network order. Roll back
# the current choice if the ordinary profile writer reports failure.
func set_terrain_edges(value):
 var next=Ground.edge_preference(value)
 if next==terrain_edges:return true
 var previous=terrain_edges
 terrain_edges=next
 var result=save_profile()
 if result is int and result!=OK:
  terrain_edges=previous
  return false
 if vis and vis.has_method("set_surface_edges"):vis.set_surface_edges(terrain_edges)
 if is_instance_valid(scenario_editor):scenario_editor.apply_local_surface_edges(terrain_edges)
 return true
func surface_edge_option_selected(index):
 if index<0 or index>=Ground.EDGE_STYLES.size():return
 var good=set_terrain_edges(Ground.EDGE_STYLES[index])
 if is_instance_valid(terrain_edge_option):terrain_edge_option.select(Ground.EDGE_STYLES.find(terrain_edges))
 if is_instance_valid(terrain_edge_status):terrain_edge_status.text="" if good else "Could not save local surface edges. Previous choice kept."
func options_ui():
 page="options"
 clear()
 var w=560.
 var x=size.x*.5-w*.5
 var y=maxf(12.,size.y*.5-254.)
 heading("Options",x,y,w,34,HORIZONTAL_ALIGNMENT_CENTER)
 y+=46
 label("Sound effects",x+40,y,220,38,17,LIGHT)
 choice(["On","Off"],0 if sound else 1,x+280,y,220,func(i):sound=i==0;save_profile())
 y+=38
 label("Display",x+40,y,220,38,17,LIGHT)
 choice(["Window","Fullscreen"],1 if get_window().mode==Window.MODE_FULLSCREEN else 0,x+280,y,220,func(i):get_window().mode=Window.MODE_FULLSCREEN if i==1 else Window.MODE_WINDOWED)
 y+=38
 label("Ground appearance",x+40,y,220,38,17,LIGHT)
 var ground_choice=choice(Ground.SURFACE_NAMES,Ground.SURFACES.find(terrain_surface),x+280,y,220,func(i):
  terrain_surface=Ground.SURFACES[i]
  preview_key=""
  save_profile())
 ground_choice.tooltip_text="Your map's unpainted ground appearance and minimap colors only. Scenario-authored tiles keep their painted appearance. Terrain, vegetation and other players are unchanged."
 y+=38
 label("Painted surface edges",x+40,y,220,38,17,LIGHT)
 terrain_edge_option=choice(Ground.EDGE_NAMES,Ground.EDGE_STYLES.find(terrain_edges),x+280,y,220,surface_edge_option_selected)
 terrain_edge_option.tooltip_text="Local rendered V6 painted surface edges only. Smooth blends narrow boundaries; Crisp is the original performance fallback. Terrain, minimap, scenario file and other players are unchanged."
 terrain_edge_status=label("",x+40,y+38,w-80,18,12,Color("f1ae70"))
 y+=56
 label("Field atmosphere",x+40,y,220,38,17,LIGHT)
 var atmosphere_choice=choice(Atmosphere.NAMES,Atmosphere.index(field_atmosphere),x+280,y,220,func(i):
  set_field_atmosphere(Atmosphere.MODES[i])
  save_profile())
 atmosphere_choice.tooltip_text="Local battlefield color mood only. The original light and shadow direction, visibility, team colors, previews and minimap stay unchanged."
 y+=38
 label("Health bars",x+40,y,220,38,17,LIGHT)
 var health_choice=choice(["Classic","High contrast"],int(high_contrast_health),x+280,y,220,func(i):
  set_health_contrast(i==1)
  save_profile())
 health_choice.tooltip_text="High contrast uses a bright cyan fill, a dark amber track and thicker battlefield bars. Changes only your own display."
 y+=38
 label("Economy alerts",x+40,y,220,38,17,LIGHT)
 choice(["On","Off"],0 if economy_needs_on else 1,x+280,y,220,func(i):set_economy_needs(i==0)).tooltip_text="Local population-cell indicator for persistent civilian needs. The manual needs panel remains available."
 y+=38
 label("Keyboard shortcuts",x+40,y,220,38,17,LIGHT)
 button("Edit hotkeys…",x+280,y,220,38,open_hotkeys)
 y+=38
 label("Commander name",x+40,y,220,38,17,LIGHT)
 var name_box=edit(profile.name,x+280,y,220,18)
 name_box.text_changed.connect(func(t):profile.name=t.strip_edges() if t.strip_edges()!="" else "Commander")
 y+=38
 label("Match setup",x+40,y,220,38,17,LIGHT)
 button("Restore defaults",x+280,y,220,38,func():
  for k in ["mode","size","resources","era","pop","victory","minutes","secondaryDeadline","reveal","speed","god","level"]:profile[k]=DEFAULTS[k]
  profile.seats=[]
  profile.seatResources={}
  profile.aiTargets={}
  profile.aiEconomy={}
  profile.seatWorkers={}
  profile.seatEras={}
  profile.gatherPace=GatherPace.NORMAL
  profile.depositAbundance=DepositAbundance.NORMAL
  profile.expandedPowerbook=false
  save_profile()
  options_ui())
 menu_button("Back",x+w*.5-120,y+54,240,50,func():save_profile();home())

func mode_info(mode):
 return MODE_INFO[mode].replace("Ctrl+H",Hotkeys.label(self,"hq",Hotkeys.CTRL)).replace("Press H","Press "+Hotkeys.label(self,"hq"))

func hotkey_bindings()->Dictionary:
 return key_bindings

func open_hotkeys():
 hotkey_save_error=""
 hotkey_draft=Hotkeys.normalized(key_bindings)
 hotkey_capture="";hotkey_tab=0
 hotkeys_ui()

func hotkeys_ui():
 page="hotkeys"
 clear()
 var x=size.x*.5-338
 var y=size.y*.5-253
 heading("Keyboard shortcuts",x,y,676,42,HORIZONTAL_ALIGNMENT_CENTER)
 label("Choose a row, then press a replacement key or chord.",x+16,y+52,644,26,16,LIGHT)
 label("F12–F24 or Alt + a safe letter; Ctrl + letter for non-family shortcuts.",x+16,y+80,644,26,14,FADE)
 var management=button("Management",x+18,y+111,310,31,select_hotkey_tab.bind(0))
 var dashboards=button("Dashboards",x+338,y+111,308,31,select_hotkey_tab.bind(1))
 management.toggle_mode=true;dashboards.toggle_mode=true
 management.set_pressed_no_signal(hotkey_tab==0);dashboards.set_pressed_no_signal(hotkey_tab==1)
 var actions=Hotkeys.LEGACY_ACTIONS if hotkey_tab==0 else Hotkeys.DASHBOARD_ACTIONS
 for i in actions.size():
  var action=actions[i]
  var row=y+151+i*48
  label(Hotkeys.NAMES[action],x+18,row,268,37,16,LIGHT)
  var chord=Hotkeys.chord_text(hotkey_draft[action])
  button("Press a key…" if hotkey_capture==action else chord,x+(280 if hotkey_tab==1 else 300),row,176 if hotkey_tab==1 else 180,37,begin_hotkey_capture.bind(action))
  var reset=button("Default",x+(466 if hotkey_tab==1 else 492),row,88 if hotkey_tab==1 else 154,37,reset_hotkey.bind(action))
  reset.disabled=hotkey_draft[action]==Hotkeys.DEFAULTS[action]
  if hotkey_tab==1:
   var unbind=button("Unbind",x+560,row,86,37,unbind_hotkey.bind(action))
   unbind.disabled=hotkey_draft[action]==[0,0]
 if hotkey_tab==1:
  label("Default finder: Ctrl+F / Meta+F. Default freight: Ctrl+T.",x+18,y+309,644,26,14,FADE)
  label("Economy needs starts unbound. All dashboard buttons remain available.",x+18,y+337,644,26,14,FADE)
 hotkey_feedback=label(hotkey_save_error if hotkey_save_error!="" else "HQ, idle and production keep modifiers; group and command keys are reserved." if hotkey_tab==0 else "Reserved groups, camera and command-grid keys remain protected.",x+18,y+400,644,28,14,GOLD)
 button("Reset all",x+18,y+449,144,44,reset_hotkeys)
 button("Cancel",x+328,y+449,144,44,cancel_hotkeys)
 button("Save hotkeys",x+484,y+449,162,44,save_hotkeys,true)

func select_hotkey_tab(index):
 hotkey_tab=clampi(index,0,1);hotkey_capture=""
 hotkeys_ui()

func unbind_hotkey(action):
 if not action in Hotkeys.DASHBOARD_ACTIONS:return
 hotkey_draft[action]=[0,0];hotkey_capture=""
 hotkeys_ui()
 hotkey_feedback.text="Draft unbound. The dashboard can still be opened by its button."

func begin_hotkey_capture(action):
 hotkey_capture=action
 hotkeys_ui()
 hotkey_feedback.text="Press the replacement chord, or Esc to cancel capture."

func reset_hotkey(action):
 hotkey_draft[action]=Hotkeys.DEFAULTS[action].duplicate()
 hotkey_capture=""
 hotkeys_ui()

func reset_hotkeys():
 hotkey_draft=Hotkeys.defaults()
 hotkey_capture=""
 hotkeys_ui()

func cancel_hotkeys():
 hotkey_capture=""
 hotkey_save_error=""
 hotkey_draft={}
 options_ui()

func save_hotkeys():
 hotkey_capture=""
 # The candidate is visible to the synchronous profile writer only.
 # Keep live shortcuts and the editable draft intact if the write fails.
 var previous=key_bindings
 key_bindings=Hotkeys.normalized(hotkey_draft)
 if save_profile()!=OK:
  key_bindings=previous
  hotkey_save_error="Could not save hotkeys. Previous shortcuts are active. Retry Save or Cancel."
  hotkeys_ui()
  return
 hotkey_save_error=""
 hotkey_draft={}
 options_ui()

func capture_hotkey(e:InputEventKey):
 if not e.pressed or e.echo:return
 if e.keycode==KEY_ESCAPE:
  if hotkey_capture!="":
   hotkey_capture=""
   hotkeys_ui()
  else:cancel_hotkeys()
  return
 if hotkey_capture=="":return
 # Do not turn a modifier pressed before its letter into a binding.
 if e.keycode in [KEY_CTRL,KEY_SHIFT,KEY_ALT,KEY_META]:return
 var result=Hotkeys.capture(hotkey_draft,hotkey_capture,e)
 if result.has("error"):
  hotkey_feedback.text=result.error
  return
 hotkey_draft[hotkey_capture]=result.value
 hotkey_capture=""
 hotkeys_ui()
 hotkey_feedback.text="Draft updated. Save hotkeys to apply."

# ---------------------------------------------------------------- match lobby
# One full-screen lobby for a solo match and for a room people are gathering
# in. Players fill the left half, all twelve seats in view; the map and every
# match setting fill the right half. A solo match edits the saved profile. In
# a room everyone edits its table, and a change goes to everyone at once.
const LOBBY_TOP=66.
const LOBBY_BOTTOM=74.
func in_room():return page=="lobby" and lobby.has("room")
func rules():return table if in_room() else profile
func solo_ui():
 reset_local_playtest_rules()
 randomize_map_seed()
 watching=false
 setup_ui()
func watch_ui():
 reset_local_playtest_rules()
 randomize_map_seed()
 watching=true
 setup_ui()
func viewer():return watching and page=="setup"
var guide
const HeroChoice=preload("res://hero_choice.gd")
var hero_choice_modal
var starting_hero_choice=-1
var starting_hero_confirmed=false
var hero_choice_entry:Button
var shared_hero_entry:Button
var shared_hero_draft={}
var shared_hero_pending=false
var shared_hero_epoch=0 # Native room action scope; not a wire value.
var shared_hero_pending_scope={}
var shared_hero_starting=false
var shared_hero_notice=""
var shared_hero_notice_until=0
var shared_ready_notice={}
const LocalPlaytestPanel=preload("res://local_playtest_panel.gd")
const ONLINE_AI_GROWTH_TARGET=300
var local_playtest_panel
var local_playtest_entry:Button
var shared_rules_entry:Button
# Match-local draft only. Never merged into profile, presets, room codes or
# authored scenario files.
var local_playtest_rules={}
var local_match_options={}
const LOCAL_STANDARD_DEFAULTS={"heroChoice":true,"finiteFarms":true,"unifiedRoads":true}
# Seed once per eligible setup, not on redraw. An explicit Legacy choice
# (including preset/share Apply) is a valid empty draft, not uninitialized.
var local_playtest_draft_initialized=false

func local_playtest_setup_allowed():
 return page=="setup" and not watching and match_mode()==0

func local_match_setup_allowed():
 return page=="setup" and not watching and match_mode() in [0,1,REGICIDE,DEATH_MATCH,HILL,WONDER_RACE,DEFEND_WONDER]

func reset_local_playtest_rules(legacy=false,keep_match_options=false):
 close_local_playtest_panel()
 local_playtest_rules={}
 if not keep_match_options:local_match_options={}
 local_playtest_draft_initialized=legacy
 starting_hero_choice=-1
 starting_hero_confirmed=false

func open_local_playtest_panel():
 if not local_match_setup_allowed() or is_instance_valid(local_playtest_panel) or is_instance_valid(hero_choice_modal) or is_instance_valid(guide):return
 local_playtest_panel=LocalPlaytestPanel.new(self)
 add_child(local_playtest_panel)

func open_shared_rules(readonly=false):
 if page!="lobby" or in_room()!=readonly or is_instance_valid(local_playtest_panel) or is_instance_valid(hero_choice_modal) or is_instance_valid(guide) or opening:return
 local_playtest_panel=LocalPlaytestPanel.new(self,2 if readonly else 1,int(table.get("sharedRules",0)) if readonly else 0,int(table.get("aiGrowthTarget",0)) if readonly else 0)
 add_child(local_playtest_panel)

func close_local_playtest_panel():
 if is_instance_valid(local_playtest_panel):
  local_playtest_panel.hide()
  local_playtest_panel.queue_free()
 local_playtest_panel=null
 if page=="setup" and is_instance_valid(local_playtest_entry) and local_playtest_entry.is_inside_tree():local_playtest_entry.grab_focus()
 if page=="lobby" and is_instance_valid(shared_rules_entry) and shared_rules_entry.is_visible_in_tree() and shared_rules_entry.focus_mode!=Control.FOCUS_NONE and not shared_rules_entry.disabled:shared_rules_entry.grab_focus()

func apply_local_playtest_rules(draft:Dictionary,match_draft=null):
 if not local_match_setup_allowed():return
 if match_draft is Dictionary:
  local_match_options={}
  for key in ["disableMagic","disableWildlife","enableMud"]:
   if match_draft.get(key,false)==true:local_match_options[key]=true
 if not local_playtest_setup_allowed():
  setup_ui()
  return
 if status.begins_with("Playtest rules reset • "):status=status.trim_prefix("Playtest rules reset • ")
 local_playtest_draft_initialized=true
 local_playtest_rules={}
 for key in ["heroChoice","finiteFarms","unifiedRoads","civilianPlanner","governmentCenters"]:
  if draft.get(key,false)==true:local_playtest_rules[key]=true
 if not local_playtest_rules.get("heroChoice",false):
  starting_hero_choice=-1
  starting_hero_confirmed=false
 setup_ui()
 if is_instance_valid(local_playtest_entry):local_playtest_entry.grab_focus()

func local_playtest_packet():
 if not local_playtest_setup_allowed() or local_playtest_rules.is_empty():return {}
 var packet={"version":1}
 for key in ["heroChoice","finiteFarms","unifiedRoads","civilianPlanner","governmentCenters"]:
  if local_playtest_rules.get(key,false):packet[key]=true
 if packet.get("heroChoice",false) and starting_hero_choice>=0 and not hero_choice_model(starting_hero_choice).is_empty():packet.startingHero=starting_hero_choice
 return packet if packet.size()>1 else {}

func shared_hero_room():
 if not in_room():return false
 var version=lobby.room.get("sharedRulesVersion",0);var mask=lobby.room.options.get("sharedRules",0)
 return (version is int or version is float) and (float(version)==2. or float(version)==3.) and (mask is int or mask is float) and float(mask)==float(int(mask)) and bool(int(mask)&8) and (int(mask)<=15 if float(version)==2. else int(mask)>=16 and int(mask)<=63) and int(lobby.room.options.get("mode",-1))==0
func shared_hero_setup_allowed():
 if not shared_hero_room() or shared_hero_pending or shared_hero_starting:return false
 var id=int(lobby.seat);var players=lobby.room.get("players",[])
 return id>=0 and id<players.size() and (id==0 or not players[id].get("ready",false))
# Missing acknowledgement is not an explicitly confirmed Random choice.
func shared_hero_confirmed_draft():
 if not shared_hero_room() or shared_hero_draft.get("roomCode","")!=str(lobby.room.code) or int(shared_hero_draft.get("seat",-1))!=int(lobby.seat):return false
 var raw=shared_hero_draft.get("heroModel",-2)
 return (raw is int or raw is float) and is_finite(float(raw)) and float(raw)==float(int(raw)) and (int(raw)==-1 or not hero_choice_model(int(raw)).is_empty())
func shared_hero_current_draft():
 return int(shared_hero_draft.heroModel) if shared_hero_confirmed_draft() else -1

# Only native enabled-room controls require an explicit acknowledged
# opening choice. The existing bridge, Ready proof and Random fallback
# remain unchanged; confirming the portrait never queues Ready/Start.
func shared_hero_room_action(action:String,args:Dictionary,code:String,seat:int,epoch:int,scope:Dictionary={}):
 if page!="lobby" or epoch!=shared_hero_epoch or not shared_hero_room() or str(lobby.room.code)!=code or int(lobby.seat)!=seat:return
 if scope.is_empty():scope=room_action_context()
 var positive=action=="start" or args.get("ready")==true
 if not room_action_same_context(scope,positive):
  if positive:room_action_reprompt(action)
  return
 if shared_hero_pending or shared_hero_starting:return
 var players=lobby.room.get("players",[])
 if seat<0 or seat>=players.size() or players[seat].get("bot",false):return
 if action=="start":
  if seat!=0 or not room_ready() or setup_problem()!="":return
 elif action=="ready":
  var ready=args.get("ready")
  if seat==0 or not ready is bool or ready==players[seat].get("ready",false):return
  if not ready:request(action,args,scope);return
 else:return
 if not shared_hero_confirmed_draft():
  if shared_hero_setup_allowed():open_hero_choice()
  return
 request(action,args,scope)
func reset_shared_hero():
 shared_hero_epoch+=1
 shared_hero_draft={};shared_hero_pending=false;shared_hero_pending_scope={};shared_hero_starting=false;shared_ready_notice={}
 if page=="lobby" and is_instance_valid(hero_choice_modal):close_hero_choice()
func hero_choice_setup_allowed():
 return local_playtest_setup_allowed() and local_playtest_rules.get("heroChoice",false) or shared_hero_setup_allowed()

func local_rule_active(key:String):
 if page!="game":return false
 var rules=session.get("localPlaytestRules")
 var init_flag=session.get("init",false)
 var seat_number=session.get("seat",-1)
 if not rules is Dictionary or not init_flag is bool or not init_flag:return false
 var version=rules.get("version",0)
 var value=rules.get(key,false)
 if not (version is int or version is float) or float(version)!=1. or not value is bool or not value:return false
 if not (seat_number is int or seat_number is float) or float(seat_number)!=0.:return false
 return not watch.on() and not session.get("watch",false) and not session.get("online",false) and not session.has("scenarioHash") and not session.get("stress",false) and not session.get("front",false) and not session.get("conquest",false) and not session.get("deathMatch",false)

func shared_rule_active(bit:int):
 var connected=session.get("online",false)
 if not connected is bool or not connected:return false
 if page!="game" or watch.on() or session.get("watch",false) or session.has("scenarioHash") or session.get("stress",false) or session.get("front",false) or session.get("conquest",false) or session.get("deathMatch",false):return false
 var report=session.get("sharedRules")
 var init_flag=session.get("init",false)
 if not init_flag is bool or not init_flag or not report is Dictionary:return false
 var version=report.get("version",0);var mask=report.get("mask",0);var seat_number=session.get("seat",-1)
 if not (version is int or version is float) or float(version) not in [1.,2.,3.] or not (mask is int or mask is float) or float(mask)!=float(int(mask)) or int(mask)<1 or int(mask)>(7 if float(version)==1. else 15 if float(version)==2. else 63) or float(version)==3. and int(mask)<16:return false
 var players=session.get("players",[])
 if not players is Array:return false
 if not (seat_number is int or seat_number is float) or float(seat_number)!=float(int(seat_number)) or int(seat_number)<0 or int(seat_number)>=players.size():return false
 return bool(int(mask)&bit)

func hero_choice_active():
 var flag=session.get("heroChoice",false)
 return flag is bool and flag and local_rule_active("heroChoice")

func hero_choice_model(id:int):
 # Random/unselected is not a gallery identity. No lookup is needed.
 if id<0:return {}
 if LeaderProfiles.is_identity(id):return LeaderProfiles.identity(id)
 for m in vis.presidents:
  if int(m.get("heroModel",-2))==id:return m
 return {}

func hero_choice_current():
 if session.get("players",[]).is_empty():return -2
 return int(session.players[0].get("heroModel",-2))

func hero_choice_available(id:int):
 if hero_choice_model(id).is_empty():return false
 for i in range(1,session.get("players",[]).size()):
  if int(session.players[i].get("heroModel",-2))==id:return false
 return true

func open_hero_choice(replacement=false,launch=false):
 if is_instance_valid(hero_choice_modal) or is_instance_valid(local_playtest_panel) or is_instance_valid(guide):return
 if replacement and (not hero_choice_active() or state.get("dead",false) or state.get("win",-1)!=-1) or not replacement and not hero_choice_setup_allowed():return
 if replacement:squad_drag={}
 hero_choice_modal=HeroChoice.new(self,replacement,hero_choice_current() if replacement else shared_hero_current_draft() if in_room() else starting_hero_choice,launch and not replacement and local_playtest_setup_allowed())
 add_child(hero_choice_modal)

func close_hero_choice():
 if is_instance_valid(hero_choice_modal):
  hero_choice_modal.hide()
  hero_choice_modal.queue_free()
 hero_choice_modal=null
 if page=="setup" and is_instance_valid(hero_choice_entry) and hero_choice_entry.is_inside_tree():hero_choice_entry.grab_focus()
 if page=="lobby" and is_instance_valid(shared_hero_entry) and shared_hero_entry.is_visible_in_tree() and not shared_hero_entry.disabled:shared_hero_entry.grab_focus()

func apply_starting_hero_choice(id:int,launch=false):
 if not hero_choice_setup_allowed() or id!=-1 and hero_choice_model(id).is_empty():return
 if shared_hero_setup_allowed():
  shared_hero_pending=true
  shared_hero_pending_scope={"roomCode":str(lobby.room.code),"seat":int(lobby.seat)}
  send({"op":"shared_hero_choice","roomCode":shared_hero_pending_scope.roomCode,"seat":shared_hero_pending_scope.seat,"heroModel":id})
  refresh_lobby();return
 starting_hero_choice=id
 starting_hero_confirmed=true
 if launch:
  start_setup()
  return
 setup_ui()
 if is_instance_valid(hero_choice_entry):hero_choice_entry.grab_focus()

func recruit_chosen_hero(id:int):
 if not hero_choice_active() or not hero_choice_available(id) or state.get("dead",false) or state.get("win",-1)!=-1:return
 deck.train("president",1,id)

func update_hero_choice(packet):
 if not hero_choice_active() or not packet.has("heroChoiceModel"):return
 var raw=packet.heroChoiceModel
 if not (raw is int or raw is float) or not is_finite(float(raw)) or float(raw)!=float(int(raw)):return
 var id=int(raw)
 if not hero_choice_available(id):return
 if hero_choice_current()==id:return
 session.players[0].heroModel=id
 if vis.roster and not vis.roster.is_empty():vis.roster[0].heroModel=id
 dash_age=1.
 if is_instance_valid(hero_choice_modal):hero_choice_modal.rebuild()

func open_guide(civ=-1,match_tree=false):
 if is_instance_valid(guide):return
 if page=="game":cancel_placement_gesture()
 guide=preload("res://guide.gd").new()
 add_child(guide)
 guide.host=self
 guide.match_tree=match_tree
 guide.open(db,int(profile.civ) if civ<0 else civ)

func setup_ui():
 page="setup"
 from_setup=true
 ensure_seats()
 clear()
 var mode=match_mode()
 heading(("Watch a Match   ·   " if watching else "Single Player   ·   ")+MODES[mode],26,14,size.x*.6,28)
 var note=label("Every seat is a computer player. You see the whole map and can look in on anyone." if viewer() else mode_info(mode),size.x*.40,20,size.x*.6-26,28,14,FADE)
 note.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
 if local_playtest_setup_allowed():
  if not local_playtest_draft_initialized:
   local_playtest_rules=LOCAL_STANDARD_DEFAULTS.duplicate(true)
   local_playtest_draft_initialized=true
  note.size.x=maxf(60,note.size.x-(350 if hero_choice_setup_allowed() else 184))
  note.text="Playtest rules: %d / 5"%local_playtest_rules.size()
  note.clip_text=true
  note.tooltip_text="Standard Solo begins with hero choice, finite farms and unified roads. Rules apply to this match only."
  local_playtest_entry=button("Playtest rules"+(" (%d)"%local_playtest_rules.size() if not local_playtest_rules.is_empty() else ""),size.x-188,14,166,36,open_local_playtest_panel)
  local_playtest_entry.focus_mode=Control.FOCUS_ALL
  local_playtest_entry.tooltip_text="Review local match rules, including disabling non-hero magic or wild animals."
  if hero_choice_setup_allowed():
   var selected_model=hero_choice_model(starting_hero_choice)
   hero_choice_entry=button("Choose hero",size.x-354,14,156,36,open_hero_choice)
   hero_choice_entry.focus_mode=Control.FOCUS_ALL
   hero_choice_entry.tooltip_text="Starting hero: "+str(selected_model.get("name","Random"))+" · existing identities only."
   note.text="Hero: "+str(selected_model.get("name","Random"))
   note.tooltip_text+=" "+hero_choice_entry.tooltip_text
  else:hero_choice_entry=null
 else:
  reset_local_playtest_rules(false,true)
  local_playtest_entry=null
  hero_choice_entry=null
  if local_match_setup_allowed():
   note.size.x=maxf(60,note.size.x-184)
   local_playtest_entry=button("Match rules",size.x-188,14,166,36,open_local_playtest_panel)
   local_playtest_entry.tooltip_text="Disable non-hero magic powers or wild animals for this match."
 seat_table()
 settings_panel()
 request_preview()
 var by=size.y-LOBBY_BOTTOM+11
 var problem=setup_problem()
 var go=menu_button("Start Game",size.x-286,by,270,52,start_setup_from_menu,"Watch the match with these settings." if viewer() else "Choose a hero or Random and begin the match." if hero_choice_setup_allowed() and not starting_hero_confirmed else "Begin the match with these settings.")
 go.disabled=problem!=""
 menu_button("Back",size.x-446,by,150,52,leave_setup)
 menu_button("Tech Tree",size.x-606,by,150,52,open_guide)
 button("Presets & share",26,by+8,136,36,open_presets).tooltip_text="Save, inspect, load or share a local match setup."
 if problem!="" or status!="":
  var setup_status=label(problem if problem!="" else status,172,by+12,size.x-792,28,14,GOLD)
  if problem=="" and status.begins_with("Playtest rules reset"):
   setup_status.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
   setup_status.tooltip_text=status+". One-match rules reset to legacy defaults."
 elif viewer():label("Click a team number to change it, right-click to clear it.   Hover over a nation for its bonuses.",172,by+12,size.x-792,28,14,FADE)
 else:
  own_bonuses=label("",172,by-2,size.x-792,56,13,FADE)
  own_bonuses.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  own_bonuses.clip_text=true
  show_bonuses()
func leave_setup():
 save_profile()
 home()
# A setting changed: show it, and in a room tell everyone.
func changed():
 if in_room():
  share_table()
  lobby_ui()
 else:setup_ui()
func geographic_choice(map_id):
 return int(map_id)>=15 and int(map_id)<=17

func set_rule(key,value):
 if in_room() and int(table.get("aiGrowthTarget",0))==ONLINE_AI_GROWTH_TARGET and key in ["mode","level"]:return
 if key=="mode" and in_room() and bool(int(table.get("sharedRules",0))&15):return
 if key=="size" and geographic_choice(rules().map):return
 rules()[key]=value
 if key=="map" and geographic_choice(value):rules().size=SIZES.size()-1
 changed()

func match_mode():
 var mode=int(rules().mode)
 # The city start only builds up seat one, and the benchmark has no players.
 if viewer() and mode in [2,4]:return 0
 if mode in SPECIAL_MODES:return mode
 return mini(mode,1) if in_room() else mode
# Frontline is a duel and the benchmark always fills four seats.
func fixed_match():return match_mode() in [3,4]
func team_map():
 return not fixed_match() and db.maps[int(rules().map)]=="Team Islands"
# The seat behind each row. In a room the people come first, in the order they
# joined, then the computers. A person who finds no free seat takes the first
# computer's.
func rows():
 if not in_room():return range(seat_count())
 var people=lobby.room.players.size()
 return range(people)+range(people,table.seats.size()).filter(func(i):return table.seats[i].bot)
func seat_count():
 if in_room():return rows().size()
 var mode=match_mode()
 return 2 if mode==3 else 4 if mode==4 else clampi(int(profile.count),2,MAX_SEATS)
# Team per player as the match engine reads it: 0 free for all, 1-6 a team.
func seat_teams():
 var out=[]
 for i in rows():
  out.append(out.size()%2+1 if team_map() else 0 if fixed_match() else int(rules().seats[i].get("team",0)))
 return out
func setup_problem():
 if in_room() and int(table.get("aiGrowthTarget",0))==ONLINE_AI_GROWTH_TARGET and seat_count()>8:return "AI target 300 supports at most 8 players. Remove computers or host Automatic."
 var teams=seat_teams()
 if teams.size()>1 and teams[0]!=0 and teams.all(func(t):return t==teams[0]):return "Everyone is on team %d. Put someone on another team."%teams[0]
 return ""

func seat_panel():
 return Rect2(16,LOBBY_TOP,floorf((size.x-48)*.53),size.y-LOBBY_TOP-LOBBY_BOTTOM)
func side_panel():
 var r=seat_panel()
 return Rect2(r.end.x+16,r.position.y,size.x-r.end.x-32,r.size.y)
const SEAT_HEAD=62.
func row_height():
 return minf((seat_panel().size.y-SEAT_HEAD-10)/MAX_SEATS,74.)
# Left edge and width of the name, nation, colour, team and close columns.
func seat_columns():
 var r=seat_panel()
 var x=r.position.x+58
 var end=r.end.x-12
 var w=end-x-34-6-62-8-12
 var wide=[floorf(w*.36),floorf(w*.35),floorf(w*.29)]
 return [[x,wide[0]],[x+wide[0]+6,wide[1]],[x+wide[0]+wide[1]+12,wide[2]],[end-102,62.],[end-34,34.]]

func seat_table():
 var r=seat_panel()
 var online=in_room()
 var rows=rows()
 var count=rows.size()
 var people=lobby.room.players.size() if online else 0
 var fixed=fixed_match()
 var cols=seat_columns()
 heading("Players   %d of %d"%[count,MAX_SEATS],r.position.x+14,r.position.y+5,220,20)
 if not fixed:
  var bx=r.end.x-12
  for item in [["Fill all 12",add_computers.bind(MAX_SEATS) if online else set_count.bind(MAX_SEATS),104.,"Put a computer player in every free seat. Friends who join later take their place." if online else "Open every seat at once."],["2 teams",split_teams.bind(2),78.,"Share the players out between two teams."],["No teams",split_teams.bind(0),88.,"Everyone for themselves."]]:
   bx-=item[2]
   var b=button(item[0],bx,r.position.y+8,item[2],28,item[1])
   b.add_theme_font_size_override("font_size",13)
   b.tooltip_text=item[3]
   b.disabled=team_map() and item[0]!="Fill all 12"
   bx-=6
 for c in 4:
  var head=label(["Commander","Nation","Colour","Team"][c],cols[c][0],r.position.y+40,cols[c][1],18,12,FADE)
  if c==3:head.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 var rh=row_height()
 for n in MAX_SEATS:
  var y=r.position.y+SEAT_HEAD+n*rh
  var h=rh-5.
  if n>=count:
   if fixed:continue
   var add=button("Open   ·   + Add computer" if online else "+   Add player %d"%(n+1),cols[0][0],y,r.end.x-12-cols[0][0],h,add_computers.bind(count+1) if online else set_count.bind(n+1))
   add.add_theme_color_override("font_color",FADE)
   add.add_theme_stylebox_override("normal",skin(Color("16242d99"),Color("33444f")))
   add.tooltip_text="This seat is open: the next friend to join takes it. Click to put a computer player in it." if online else "Click to open every seat up to this one."
   continue
  var i=rows[n]
  var seat=rules().seats[i]
  var member=lobby.room.players[i] if i<people else null
  if member:
   # Who is here, and whether they are ready for the host to start.
   room_member_labels(member,i,cols[0],y,h)
  elif i==0 and not online and not viewer():
   var name_box=edit(profile.name,cols[0][0],y,cols[0][1],18,h)
   name_box.text_changed.connect(func(t):profile.name=t.strip_edges() if t.strip_edges()!="" else "Commander")
  else:label("Computer",cols[0][0]+(6 if online else 10),y,cols[0][1]-10,h,15,FADE if online else LIGHT)
  if member and i!=int(lobby.seat):
   # Each person picks their own nation; it is sent when the match starts.
   var civ=room_civ(lobby.room,member)
   var nation_label=label(db.nations[civ][0],cols[1][0]+10,y,cols[1][1]-10,h,15)
   nation_label.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
   nation_label.mouse_filter=Control.MOUSE_FILTER_PASS
   nation_label.tooltip_text=bonuses(civ)
  else:
   var civ=int(profile.civ)%db.nations.size() if member else int(seat.civ)%db.nations.size()
   var pick=choice(db.nations.map(func(v):return v[0]),civ,cols[1][0],y,cols[1][1],set_room_civ if member else set_civ.bind(i),h)
   pick.disabled=match_mode()==4
   tell_bonuses(pick,civ)
  var tint=choice(COLOR_NAMES,int(seat.color),cols[2][0],y,cols[2][1],set_color.bind(i),h)
  for c in COLOR_NAMES.size():tint.set_item_icon(c,swatch(c))
  tint.disabled=match_mode()==4
  team_button(i,n,cols[3][0],y,cols[3][1],h)
  if not member and not fixed and (online or i and count>2):
   button("×",cols[4][0],y,cols[4][1],h,drop_computer.bind(i) if online else close_seat.bind(i)).tooltip_text="Remove this player."

# Reserve the actual status text width, not a fixed 76 pixels of every
# Commander column. The smallest room layout would otherwise leave a
# human's name only 41 pixels. Keep the full state and name on hover.
func room_member_labels(member,i,col,y,h):
 var full="Host" if i==0 else "Ready" if member.ready else "Not ready"
 var compact=col[1]<160.
 var status_size=11 if compact else 12
 var status_label=label(full,col[0],y,64,h,status_size,Color("a3edae") if i==0 or member.ready else FADE)
 var face=status_label.get_theme_font("font")
 var state_width=ceilf(face.get_string_size(full,HORIZONTAL_ALIGNMENT_LEFT,-1,status_size).x)+4.
 var name_min=face.get_string_size(member.name,HORIZONTAL_ALIGNMENT_LEFT,-1,13).x
 if compact and full=="Not ready" and name_min+state_width>col[1]-11.:
  status_label.text="Wait"
  state_width=ceilf(face.get_string_size(status_label.text,HORIZONTAL_ALIGNMENT_LEFT,-1,status_size).x)+4.
 status_label.position.x=col[0]+col[1]-3.-state_width
 status_label.size.x=state_width
 status_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
 var name_start=col[0]+4.
 var name_width=status_label.position.x-name_start-4.
 var name_label=label(member.name,name_start,y,name_width,h,16)
 var font=name_label.get_theme_font("font")
 var fs=16
 while fs>13 and font.get_string_size(member.name,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>name_width:fs-=1
 name_label.add_theme_font_size_override("font_size",fs)
 name_label.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
 for n in [name_label,status_label]:
  n.mouse_filter=Control.MOUSE_FILTER_PASS
  n.tooltip_text=member.name+"  ·  "+full

# The team is one button: each click moves on, 1 to 6 and round again.
func team_button(i,n,x,y,w,h):
 var t=int(seat_teams()[n])
 var text=("N" if n%2==0 else "S") if team_map() else str(t) if t else "–"
 var b=button(text,x,y,w,h,func():set_team(i,int(rules().seats[i].get("team",0))%MAX_TEAMS+1))
 b.add_theme_font_override("font",SERIF)
 b.add_theme_font_size_override("font_size",20)
 if t and not team_map():
  b.add_theme_color_override("font_color",Color("14212a"))
  b.add_theme_stylebox_override("normal",skin(TEAM_TINTS[t-1],Color("f4e6c4")))
 b.disabled=fixed_match() or team_map()
 b.tooltip_text="North coast against south coast, by seat." if team_map() else "Click for the next team, 1 to 6. Right-click for no team. Allies share sight and win together."
 b.gui_input.connect(func(e):
  if e is InputEventMouseButton and e.pressed and e.button_index==MOUSE_BUTTON_RIGHT and not b.disabled:set_team.call_deferred(i,0))
 return b

func set_count(n):
 profile.count=clampi(n,2,MAX_SEATS)
 setup_ui()
# Closing a seat keeps everyone else as they are and moves them up one.
func close_seat(i):
 profile.seats.append(profile.seats.pop_at(i))
 set_count(seat_count()-1)
# Computers sit behind the seats left for people. The last free seat becomes
# the new computer's, until the room holds this many players.
func add_computers(total):
 var seats=table.seats
 var people=lobby.room.players.size()
 while seat_count()<total:
  var free=seats.filter(func(s):return not s.bot).size()-1
  if free<people:break
  var seat=seats.pop_at(free)
  seat.bot=true
  seat.civ=(int(profile.civ)+seat_count())%db.nations.size()
  seat.team=0
  seats.append(seat)
 changed()
func drop_computer(i):
 var seats=table.seats
 var seat=seats.pop_at(i)
 seat.bot=false
 seat.team=0
 seats.insert(seats.filter(func(s):return not s.bot).size(),seat)
 changed()
func split_teams(n):
 var seats=rules().seats
 var order=rows()
 for i in seats.size():
  if not i in order:order.append(i)
 for k in order.size():seats[order[k]].team=k%n+1 if n else 0
 changed()
func set_team(i,v):
 rules().seats[i].team=v
 changed()
# What the chosen nation does differently, on the nation button and in its list.
func bonuses(civ):
 var d=db.doctrines[civ]
 return str(db.nations[civ][0])+"  ·  "+str(d.title)+("\n\n• "+"\n• ".join(PackedStringArray(d.text)) if d.text else "")
func tell_bonuses(pick,civ):
 pick.tooltip_text=bonuses(civ)
 for i in db.nations.size():pick.get_popup().set_item_tooltip(i,bonuses(i))
 pick.item_selected.connect(func(v):pick.tooltip_text=bonuses(v))
# The host's own nation, spelled out below the players.
var own_bonuses
func show_bonuses():
 if not is_instance_valid(own_bonuses):return
 var civ=int(profile.seats[0].civ)
 var d=db.doctrines[civ]
 own_bonuses.text=str(db.nations[civ][0])+("  ·  "+str(d.title)+":  "+".  ".join(PackedStringArray(d.text))+"." if d.text else "  ·  No national bonuses yet.")
func set_civ(v,i):
 rules().seats[i].civ=v
 if in_room():changed()
 elif i==0:
  profile.civ=v
  show_bonuses()
func set_color(v,i):
 # Keep colours unique: trade with the seat that had it.
 var seats=rules().seats
 if not in_room():
  SeatResources.swap(profile.seatResources,int(seats[i].color),v)
  SeatAiTargets.swap(profile.aiTargets,int(seats[i].color),v)
  SeatAiEconomy.swap(profile.aiEconomy,int(seats[i].color),v)
  SeatWorkers.swap(profile.seatWorkers,int(seats[i].color),v)
  SeatEras.swap(profile.seatEras,int(seats[i].color),v)
 for j in seats.size():
  if j!=i and int(seats[j].color)==v:seats[j].color=seats[i].color
 seats[i].color=v
 changed()
func swatch(c):
 while swatches.size()<=c:
  var img=Image.create_empty(18,18,false,Image.FORMAT_RGBA8)
  img.fill(Color("111111"))
  img.fill_rect(Rect2i(2,2,14,14),vis.base_palette[swatches.size()%vis.base_palette.size()])
  swatches.append(ImageTexture.create_from_image(img))
 return swatches[c]

const SETTING_TIPS={"Game mode":"Choose a starting position or a special victory objective. Wonder projects are available at Universities in both Wonder modes.","Map":"The battlefield. Desert maps are large, open and dry.","Map size":"The real size of the battlefield, sea and all. Small keeps everyone close, Huge gives twelve armies room. Many players on a small map stretch it until every base fits.","Difficulty":"Computer opponents: Peaceful never attacks, Veteran attacks early and often.","Resources":"Starting stockpiles: half, normal, double or four times.","Starting era":"Begin in a later era with its upgrades already researched.","Population limit":"Maximum reserved population for each player, not the map total. Squads can contain more members than their reserved population.","Victory":"Conquest: destroy every unit producer. Headquarters: lose your HQ and every town center and you lose. Time limit: the largest standing force and economy wins when time runs out. Prosperity: earn civilian income to reach the goal first; last surviving side can also win.","Time limit":"Length of a Time limit match.","Deadline":"Optional secondary game-time deadline. Primary victory or elimination wins first. Otherwise allies pool exact standing unit and building value; unspent supplies are excluded and the lowest active seat breaks ties. Local Standard and Conquest starts only.","Prosperity goal":"Genuine earned resources per original team seat. Gathering, fishing, freight, oil, taxes and local commission count; starting supplies, gifts, relief, refunds and market exchanges do not. God mode is disabled.","Reveal map":"Explored shows the terrain. All visible removes the fog of war.","Game speed":"Fast runs the match at double speed.","God mode":"Infinite resources, instant construction/training, full vision, maximum population, unlimited power points and instant power recharge. Solo only. Type /god in chat to toggle.","Allow Cheats":"Lets everyone in this match use God mode: type /god in the match chat to turn it on or off for yourself. Off unless someone ticks it."}
const SETTING_ROW=54.
# The room's conversation sits below its settings.
func talk_height():return clampf(side_panel().size.y*.25,128.,240.) if in_room() else 0.
func settings_top():
 return side_panel().end.y-talk_height()-4*SETTING_ROW-(2 if in_room() else 8)
# A box that shows on the dark panel whether or not it is ticked.
var tick_boxes={}
func tick_box(on):
 if not tick_boxes.has(on):
  var img=Image.create_empty(22,22,false,Image.FORMAT_RGBA8)
  img.fill(GOLD if on else Color("8fa3b0"))
  img.fill_rect(Rect2i(2,2,18,18),Color("192e3d"))
  if on:
   for k in 12:
    # Down to the foot of the tick, then up to its far end.
    var at=Vector2i(5+k,10+k) if k<4 else Vector2i(5+k,16-k)
    img.fill_rect(Rect2i(at.x-1,at.y-1,3,3),GOLD)
  tick_boxes[on]=ImageTexture.create_from_image(img)
 return tick_boxes[on]
# A blank saved setting means a fresh random seed for each local setup.
# The preview and next match share that draw until the user asks for another.
const MapSeed=preload("res://map_seed.gd")
var map_seed_edit:LineEdit
var map_seed_label:Label
var random_map_seed=-1
func randomize_map_seed():
 random_map_seed=randi_range(0,MapSeed.MAX_SEED)
func local_seed_control():
 return page=="setup" and not match_mode() in [2,3,4]
func local_map_seed():
 if match_mode() in [2,3,4]:return 24129
 var explicit=MapSeed.parse(profile.get("map_seed",""))
 if explicit>=0:return explicit
 if random_map_seed<0:randomize_map_seed()
 return random_map_seed
func apply_map_seed():
 if not local_seed_control():return true
 if not is_instance_valid(map_seed_edit) or map_seed_edit.get_parent()!=ui:return true
 var v=map_seed_edit.text.strip_edges()
 var seed=MapSeed.parse(v)
 if not v.is_empty() and seed<0:
  map_seed_label.text="Invalid seed"
  map_seed_label.tooltip_text="Enter an integer from 0 to %d, or clear it for random."%MapSeed.MAX_SEED
  return false
 profile.map_seed="" if v.is_empty() else str(seed)
 map_seed_edit.text=profile.map_seed
 map_seed_edit.placeholder_text=str(local_map_seed())
 map_seed_label.text="Random seed" if v.is_empty() else "Map seed"
 map_seed_label.tooltip_text="Seed used for the preview and next match."
 request_preview()
 return true
func seed_controls(r):
 var x=r.position.x+16
 var y=r.position.y+56
 var available=r.size.x-32
 var field_width=available-286.
 map_seed_label=label("Random seed" if MapSeed.parse(profile.get("map_seed",""))<0 else "Map seed",x,y,88,30,12,FADE)
 map_seed_edit=edit(MapSeed.normalized(profile.get("map_seed","")),x+91,y,field_width,10,30)
 map_seed_edit.placeholder_text=str(local_map_seed())
 map_seed_edit.tooltip_text="0–%d; blank means random. Press Enter or Apply."%MapSeed.MAX_SEED
 map_seed_edit.text_submitted.connect(func(_v):apply_map_seed())
 var tail=x+91+field_width+5
 button("Apply",tail,y,54,30,apply_map_seed)
 button("New",tail+59,y,48,30,func():
  randomize_map_seed()
  map_seed_edit.text=""
  apply_map_seed()).tooltip_text="Choose another random map seed."
 button("Copy seed",tail+112,y,77,30,func():
  if apply_map_seed():DisplayServer.clipboard_set(str(local_map_seed()))).tooltip_text="Copy the seed for this preview and next match."

func secondary_deadline_allowed(mode,victory):
 return mode in [0,1] and victory in [0,1,PROSPERITY]

func settings_panel():
 var r=side_panel()
 var mode=match_mode()
 var fixed_map=fixed_match()
 # Conquest always opens in the 2000s; a later start is still possible.
 var floor_era=1 if mode==1 else 0
 var now=rules()
 var geographic_size=not fixed_map and geographic_choice(now.map)
 var shared= in_room() and bool(int(now.get("sharedRules",0))&15)
 var growth= in_room() and int(now.get("aiGrowthTarget",0))==ONLINE_AI_GROWTH_TARGET
 var modes=[0,1,3] if viewer() else [0,1] if in_room() else [0,1,2,3,4]
 modes.append_array(SPECIAL_MODES)
 var rich=mode==DEATH_MATCH
 var objective=mode in [REGICIDE,HILL,WONDER_RACE,DEFEND_WONDER]
 var race=not objective and not fixed_map and int(now.victory)==PROSPERITY
 # Peaceful computer players would never finish a match among themselves.
 var floor_level=1 if viewer() else 0
 var rows=[
  ["Game mode",modes.map(func(m):return MODES[m]),modes.find(mode),func(i):set_rule("mode",modes[i]),shared or growth],
  ["Map",db.maps,int(now.map),func(i):set_rule("map",i),fixed_map],
  ["Map size",SIZES,SIZES.size()-1 if geographic_size else int(now.size),func(i):set_rule("size",i),fixed_map or geographic_size],
  ["Difficulty",LEVELS.slice(floor_level),maxi(int(now.level),floor_level)-floor_level,func(i):set_rule("level",i+floor_level),mode==4 or growth],
  ["Resources",["50,000 each"] if rich else PLENTY,0 if rich else int(now.resources),func(i):set_rule("resources",i),fixed_map or rich],
  ["Starting era",ERAS.slice(floor_era),3 if rich else maxi(int(now.era),floor_era)-floor_era,func(i):set_rule("era",i+floor_era),fixed_map or rich],
  ["Population limit",POPS.map(func(n):return str(n)),int(now.pop),func(i):set_rule("pop",i),fixed_map],
  ["Victory",[MODES[mode]] if objective else VICTORY,0 if objective else clampi(int(now.victory),0,VICTORY.size()-1),func(i):set_rule("victory",i),fixed_map or objective],
  ["Prosperity goal" if race else "Time limit",PROSPERITY_GOALS if race else MINUTES.map(func(n):return "%d minutes"%n),clampi(int(now.minutes),0,MINUTES.size()-1),func(i):set_rule("minutes",i),fixed_map or objective or (not race and int(now.victory)!=2)],
  ["Reveal map",REVEAL,2 if viewer() else int(now.reveal),func(i):set_rule("reveal",i),fixed_map or viewer()],
  ["Game speed",SPEEDS,int(now.speed),func(i):set_rule("speed",i),fixed_map],
 ]
 if not in_room() and not viewer():rows.append(["God mode",["Off","On"],1 if profile.god and not race else 0,func(i):profile.god=i==1,fixed_map or race])
 var secondary_allowed=not in_room() and secondary_deadline_allowed(mode,int(now.victory))
 if not in_room():
  rows.append(["Deadline",SECONDARY_DEADLINES.map(func(n):return "%d min"%n if n else "Off"),maxi(0,SECONDARY_DEADLINES.find(profile.secondaryDeadline)) if secondary_allowed else 0,func(i):set_rule("secondaryDeadline",SECONDARY_DEADLINES[i]),not secondary_allowed])
 var w=(r.size.x-28-24)/3.
 for j in rows.size():
  var row=rows[j]
  # Keep the map preview and all twelve seats at 1024x600. Only the
  # bottom Solo row gains a fourth column; room layout remains unchanged.
  var narrow=rows.size()==13 and j>=9
  var width=(r.size.x-28-36)/4. if narrow else w
  var x=r.position.x+14+(width+12)*(j-9 if narrow else j%3)
  var y=settings_top()+int(j/3)*SETTING_ROW
  if narrow:y=settings_top()+3*SETTING_ROW
  label(row[0],x,y,width,18,12,FADE)
  var opt=choice(row[1],row[2],x,y+18,width,row[3],32)
  opt.disabled=row[4]
  var preset=rich and row[0] in ["Game mode","Resources","Starting era"] or objective and row[0] in ["Game mode","Victory"]
  opt.tooltip_text="Geographic maps use the full 448 × 448 Colossal layout so islands and cities stay playable." if geographic_size and row[0]=="Map size" else "AI target 300 fixes Hardest Conquest. Host a new room to change it." if growth and row[0] in ["Game mode","Difficulty"] else "Shared rules require Standard; leave and host a new room to change them." if shared and row[0]=="Game mode" else "Secondary deadline is available only with normal local Conquest, HQ or Prosperity victory. A saved choice is retained but ignored in this mode." if row[0]=="Deadline" and not secondary_allowed else "God mode is disabled for the Prosperity race." if race and row[0]=="God mode" else mode_info(mode) if preset else SETTING_TIPS[row[0]]
 if in_room():
  var x=r.position.x+14+(w+12)*(rows.size()%3)
  var tick=mount(CheckBox.new(),x,settings_top()+int(rows.size()/3)*SETTING_ROW+18,w,32)
  tick.text="Allow Cheats"
  for on in [false,true]:tick.add_theme_icon_override("checked" if on else "unchecked",tick_box(on))
  tick.button_pressed=bool(now.cheats) and not race
  tick.disabled=race
  tick.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
  tick.tooltip_text="God mode is disabled for the Prosperity race." if race else SETTING_TIPS["Allow Cheats"]
  tick.toggled.connect(func(on):set_rule("cheats",on))
 var shown_map=0 if fixed_map else int(now.map)
 var handicap_available=local_handicap_control()
 heading(db.maps[shown_map],r.position.x+16,r.position.y+5,r.size.x-32-(228 if shared_hero_room() else 106 if handicap_available or in_room() else 0),20)
 if in_room():
  var mask=int(now.get("sharedRules",0))
  var count=int(bool(mask&1))+int(bool(mask&2))+int(bool(mask&4))+int(bool(mask&8))+int(bool(mask&16))+int(bool(mask&32))
  shared_rules_entry=button("AI 300" if growth else "Rules %d/6"%count,r.end.x-108,r.position.y+4,92,26,open_shared_rules.bind(true),count>0 or growth)
  shared_rules_entry.focus_mode=Control.FOCUS_ALL
  shared_rules_entry.tooltip_text="AI growth target 300 for all computers, capped by the match population. Fixed Hardest Conquest; at most 8 players. Click to review rules." if growth else "Read the room-wide optional rules. Fixed at hosting."
  if shared_hero_room():
   var model=hero_choice_model(shared_hero_current_draft())
   shared_hero_entry=button("Choose hero",r.end.x-226,r.position.y+4,112,26,open_hero_choice)
   shared_hero_entry.focus_mode=Control.FOCUS_ALL
   shared_hero_entry.disabled=not shared_hero_setup_allowed()
   shared_hero_entry.tooltip_text=("Starting request confirmed locally: "+str(model.get("name","Random"))+" · resolved when all seats agree. Duplicate requests resolve by seat order.") if shared_hero_confirmed_draft() else "Starting request not chosen. Choose a hero or explicitly confirm Random before Ready or Start."
 if handicap_available:
  var active=advanced_override_count()
  var b=button("Advanced +%d"%active if active else "Advanced…",r.end.x-112,r.position.y+4,96,26,open_handicaps,active>0)
  b.add_theme_font_size_override("font_size",12)
  b.tooltip_text="Advanced local settings · %d active overrides. Player: supplies, workforce, epoch, AI. AI economy: civilian priorities. Match-wide: gathering pace, deposit capacity, Powerbook."%active
 var about=label(MAP_INFO[shown_map] if shown_map<MAP_INFO.size() else "",r.position.x+16,r.position.y+34,r.size.x-32,20,13,FADE)
 about.tooltip_text=about.text
 if local_seed_control():seed_controls(r)

# Advanced local setup. A draft never changes the real profile until Save.
var handicap_draft={}
var seat_workers_draft={}
var seat_workers_picker
var gather_pace_draft=GatherPace.NORMAL
var deposit_abundance_draft=DepositAbundance.NORMAL
var expanded_powerbook_draft=false
var deposit_abundance_picker
var gather_pace_picker
var ai_target_draft={}
var ai_economy_draft={}
var ai_economy_picker
var ai_economy_feedback
var ai_target_picker
var seat_era_draft={}
var seat_era_picker
var seat_era_feedback
var ai_target_feedback
var ai_target_summary
var handicap_seat=0
var handicap_count=0
var handicap_input="100"
var handicap_edit
var handicap_picker
var handicap_feedback
var handicap_summary
var handicap_save
var handicap_tab=0 # 0 Player settings, 1 Match-wide settings, 2 AI economy
var handicap_warning

func local_handicap_control():
 return page=="setup" and match_mode() not in [2,3,4,DEATH_MATCH]

func advanced_override_count():
 var active=profile.seats.slice(0,seat_count())
 var n=SeatResources.ordered(profile.seatResources,active).filter(func(v):return v!=100).size()
 n+=SeatWorkers.ordered(profile.seatWorkers,active).filter(func(v):return v!=0).size()
 n+=SeatAiTargets.ordered(profile.aiTargets,active,watching).filter(func(v):return v!=0).size()
 if standard_deposit_control():n+=SeatAiEconomy.ordered(profile.aiEconomy,active,watching).filter(func(v):return v!=0).size()
 if local_era_control():n+=SeatEras.ordered(profile.seatEras,active).filter(func(v):return v>=0).size()
 if GatherPace.normalized(profile.gatherPace)!=GatherPace.NORMAL:n+=1
 if standard_deposit_control() and DepositAbundance.normalized(profile.depositAbundance)!=DepositAbundance.NORMAL:n+=1
 if standard_deposit_control() and profile.expandedPowerbook:n+=1
 return n

func select_handicap_tab(tab):
 if page!="handicaps" or tab not in [0,1,2] or tab==handicap_tab:return
 handicap_tab=tab
 handicaps_ui()

func local_era_control():
 # Watch resolves saved City/Benchmark choices to the Standard opening.
 return page in ["setup","handicaps"] and not in_room() and (int(profile.mode)==0 or watching and int(profile.mode) in [2,4])

func handicap_color():
 return int(profile.seats[handicap_seat].color)

func handicap_names():
 var names=[]
 for i in handicap_count:
  var seat=profile.seats[i]
  var value=SeatResources.percent(handicap_draft.get(str(seat.color)))
  var role="You" if i==0 and not watching else "Computer"
  var aim=SeatAiTargets.target(ai_target_draft.get(str(seat.color),0))
  var tag="" if role=="You" else " · AI "+(str(aim) if aim else "Auto")
  var workforce=SeatWorkers.target(seat_workers_draft.get(str(seat.color),0))
  if workforce:tag+=" · %d workers"%workforce
  names.append("%d · %s · %s · %s · %d%%"%[i+1,role,db.nations[seat.civ][0],COLOR_NAMES[seat.color],value]+tag)
 return names

func ai_economy_names():
 var names=[]
 for i in handicap_count:
  var seat=profile.seats[i]
  var role="You" if i==0 and not watching else "AI"
  var kind=SeatAiEconomy.choice(ai_economy_draft.get(str(seat.color),0))
  names.append("%d · %s · %s · %s · %s"%[i+1,role,db.nations[seat.civ][0],COLOR_NAMES[seat.color],SeatAiEconomy.NAMES[kind] if role=="AI" else "Not an AI seat"])
 return names

func open_handicaps():
 if not local_handicap_control() or not apply_map_seed():return
 handicap_count=seat_count()
 handicap_draft=SeatResources.normalized(profile.seatResources)
 ai_target_draft=SeatAiTargets.normalized(profile.aiTargets)
 ai_economy_draft=SeatAiEconomy.normalized(profile.aiEconomy)
 seat_workers_draft=SeatWorkers.normalized(profile.seatWorkers)
 seat_era_draft=SeatEras.normalized(profile.seatEras)
 gather_pace_draft=GatherPace.normalized(profile.gatherPace)
 deposit_abundance_draft=DepositAbundance.normalized(profile.depositAbundance)
 expanded_powerbook_draft=profile.expandedPowerbook
 handicap_seat=0
 handicap_tab=0
 handicap_input=str(SeatResources.percent(handicap_draft.get(str(handicap_color()))))
 handicaps_ui()

func handicap_update_feedback():
 var selected=SeatResources.parse(handicap_input)
 handicap_save.disabled=selected<0
 if is_instance_valid(handicap_warning):handicap_warning.text="Fix the player’s starting supplies before saving." if selected<0 else "Save applies all draft changes; Cancel discards all tabs."
 if handicap_tab!=0:return
 handicap_feedback.text="Enter a whole number from 25 to 400." if selected<0 else "100% inherits the selected Resources setting." if selected==100 else "This player receives %d%% of the normal starting stock."%selected
 handicap_summary.text="%d active resource overrides · %d saved"%[SeatResources.ordered(handicap_draft,profile.seats.slice(0,handicap_count)).filter(func(v):return v!=100).size(),handicap_draft.size()]
 ai_target_update_feedback()
 seat_era_update_feedback()

func handicap_changed(value):
 if page!="handicaps" or handicap_tab!=0:return
 handicap_input=value
 var selected=SeatResources.parse(value)
 if selected>=0:
  SeatResources.assign(handicap_draft,handicap_color(),selected)
  var names=handicap_names()
  handicap_picker.set_item_text(handicap_seat,names[handicap_seat])
 handicap_update_feedback()

func handicap_select(i):
 if page!="handicaps" or handicap_tab not in [0,2]:return
 if SeatResources.parse(handicap_input)<0:
  handicap_picker.select(handicap_seat)
  return
 handicap_seat=i
 handicap_input=str(SeatResources.percent(handicap_draft.get(str(handicap_color()))))
 handicaps_ui()

func ai_target_update_feedback():
 if not is_instance_valid(ai_target_feedback):return
 var bots=handicap_count-(0 if watching else 1)
 var cap=POPS[clampi(int(profile.pop),0,POPS.size()-1)]
 var aim=SeatAiTargets.target(ai_target_draft.get(str(handicap_color()),0))
 var effective=SeatAiTargets.effective(aim,bots,cap)
 if handicap_seat==0 and not watching:
  ai_target_feedback.text="Human player: your normal population limit applies."
 else:
  ai_target_feedback.text=("Automatic" if not aim else "Requested %d"%aim)+" · AI growth ceiling %d (match cap %d)."%[effective,cap]
 var values=SeatAiTargets.ordered(ai_target_draft,profile.seats.slice(0,handicap_count),watching)
 var total=0
 for i in values.size():
  if i>0 or watching:total+=SeatAiTargets.effective(values[i],bots,cap)
 ai_target_summary.text="Approx. AI total target: %d%s"%[total," · High totals may reduce performance." if total>2000 else ""]
 ai_target_summary.add_theme_color_override("font_color",GOLD if total>2000 else FADE)

func ai_target_changed(i):
 if page!="handicaps" or handicap_tab!=0:return
 if handicap_seat==0 and not watching:return
 SeatAiTargets.assign(ai_target_draft,handicap_color(),SeatAiTargets.OPTIONS[i])
 handicap_picker.set_item_text(handicap_seat,handicap_names()[handicap_seat])
 ai_target_update_feedback()

func ai_economy_allowed():
 return standard_deposit_control() and (handicap_seat>0 or watching)

func ai_economy_changed(i):
 if page!="handicaps" or handicap_tab!=2 or not ai_economy_allowed() or i not in SeatAiEconomy.OPTIONS:return
 SeatAiEconomy.assign(ai_economy_draft,handicap_color(),i)
 handicap_picker.set_item_text(handicap_seat,ai_economy_names()[handicap_seat])
 ai_economy_picker.select(i)
 ai_economy_update()

func ai_economy_update():
 if not is_instance_valid(ai_economy_feedback):return
 var value=SeatAiEconomy.choice(ai_economy_draft.get(str(handicap_color()),0))
 ai_economy_feedback.text="Current draft: "+SeatAiEconomy.NAMES[value] if ai_economy_allowed() else "Human seat or non-Standard opening: saved AI preferences are ignored."

func seat_workers_changed(i):
 if page!="handicaps" or handicap_tab!=0:return
 SeatWorkers.assign(seat_workers_draft,handicap_color(),SeatWorkers.OPTIONS[i])
 handicap_picker.set_item_text(handicap_seat,handicap_names()[handicap_seat])

func seat_era_update_feedback():
 if not is_instance_valid(seat_era_feedback):return
 if not local_era_control():
  seat_era_feedback.text="Saved overrides apply only to Standard Solo or Watch."
  return
 var pick=SeatEras.era(seat_era_draft.get(str(handicap_color()),SeatEras.INHERIT))
 var inherited=ERAS[clampi(int(profile.era),0,ERAS.size()-1)]
 var n=SeatEras.ordered(seat_era_draft,profile.seats.slice(0,handicap_count)).filter(func(v):return v>=0).size()
 seat_era_feedback.text=("%s · %d active overrides"%["Inherits "+inherited if pick<0 else "Starts in "+ERAS[pick],n])

func seat_era_changed(i):
 if page!="handicaps" or handicap_tab!=0:return
 if not local_era_control() or i<0 or i>=SeatEras.OPTIONS.size():return
 SeatEras.assign(seat_era_draft,handicap_color(),SeatEras.OPTIONS[i])
 seat_era_update_feedback()

# Watch may coerce a retained City/Benchmark selection to Standard while
# setting up. The effective mode is still Standard inside this modal.
func standard_deposit_control():
 var mode=int(profile.mode)
 if watching and mode in [2,4]:mode=0
 return not in_room() and mode==0

func deposit_abundance_changed(i):
 if page=="handicaps" and handicap_tab==1 and standard_deposit_control() and i>=0 and i<DepositAbundance.OPTIONS.size():deposit_abundance_draft=DepositAbundance.OPTIONS[i]

func gather_pace_changed(i):
 if page=="handicaps" and handicap_tab==1 and i>=0 and i<GatherPace.OPTIONS.size():gather_pace_draft=GatherPace.OPTIONS[i]

func handicap_reset(all=false):
 if all:
  handicap_draft={}
  ai_target_draft={}
  ai_economy_draft={}
  seat_workers_draft={}
  seat_era_draft={}
  gather_pace_draft=GatherPace.NORMAL
  deposit_abundance_draft=DepositAbundance.NORMAL
  expanded_powerbook_draft=false
 else:
  SeatResources.assign(handicap_draft,handicap_color(),100)
  SeatAiTargets.assign(ai_target_draft,handicap_color(),0)
  SeatAiEconomy.assign(ai_economy_draft,handicap_color(),0)
  SeatWorkers.assign(seat_workers_draft,handicap_color(),0)
  SeatEras.assign(seat_era_draft,handicap_color(),SeatEras.INHERIT)
 handicap_input="100"
 handicaps_ui()

func save_handicaps():
 if SeatResources.parse(handicap_input)<0:return
 profile.seatResources=SeatResources.normalized(handicap_draft)
 profile.aiTargets=SeatAiTargets.normalized(ai_target_draft)
 profile.aiEconomy=SeatAiEconomy.normalized(ai_economy_draft)
 profile.seatWorkers=SeatWorkers.normalized(seat_workers_draft)
 profile.seatEras=SeatEras.normalized(seat_era_draft)
 profile.gatherPace=GatherPace.normalized(gather_pace_draft)
 profile.depositAbundance=DepositAbundance.normalized(deposit_abundance_draft)
 profile.expandedPowerbook=expanded_powerbook_draft
 save_profile()
 setup_ui()

func handicaps_ui():
 page="handicaps"
 clear()
 # Only the active tab owns widgets. Draft values live independently.
 handicap_edit=null
 handicap_picker=null
 handicap_feedback=null
 handicap_summary=null
 ai_target_picker=null
 ai_economy_picker=null
 ai_economy_feedback=null
 ai_target_feedback=null
 ai_target_summary=null
 seat_workers_picker=null
 seat_era_picker=null
 seat_era_feedback=null
 gather_pace_picker=null
 deposit_abundance_picker=null
 var x=size.x*.5-340
 var y=size.y*.5-270
 heading("Advanced match settings",x+20,y+8,640,28,HORIZONTAL_ALIGNMENT_CENTER)
 button("Player settings",x+26,y+50,198,38,select_handicap_tab.bind(0),handicap_tab==0)
 button("Match-wide settings",x+240,y+50,198,38,select_handicap_tab.bind(1),handicap_tab==1)
 button("AI economy",x+454,y+50,200,38,select_handicap_tab.bind(2),handicap_tab==2)
 if handicap_tab==1:
  label("Applies to everyone in the local match. These are independent of each player's opening.",x+26,y+100,628,23,13,FADE)
  label("Worker gathering pace",x+26,y+139,244,38,16,LIGHT)
  gather_pace_picker=choice(GatherPace.NAMES,GatherPace.OPTIONS.find(gather_pace_draft),x+280,y+139,244,gather_pace_changed,38)
  gather_pace_picker.tooltip_text="Food, Timber and Steel worker labor only. Same cargo, travel, depletion and delivery rules; no change to oil, fishing, trade, taxes, training or construction."
  label("Changes collection labor only; cargo, travel and delivery stay the same.",x+26,y+181,628,24,13,FADE)
  label("Natural deposit capacity",x+26,y+234,244,38,16,LIGHT)
  deposit_abundance_picker=choice(DepositAbundance.NAMES,DepositAbundance.OPTIONS.find(deposit_abundance_draft),x+280,y+234,244,deposit_abundance_changed,38)
  deposit_abundance_picker.disabled=not standard_deposit_control()
  deposit_abundance_picker.tooltip_text="Standard Solo/Watch only: scale finite neutral Food, Timber, Steel and Oil reserves. Same map locations, starting supplies and gathering labor; no change to fields or other income."
  label("Changes finite neutral deposits; locations and gathering speed stay the same.",x+26,y+276,628,24,13,FADE)
  label("Available in Standard Solo and Watch." if standard_deposit_control() else "Saved deposit capacity is ignored outside Standard openings.",x+26,y+304,628,24,13,GOLD)
  label("Influence Powerbook",x+26,y+340,244,38,16,LIGHT)
  var expansion=choice(["Original (Solo only)","Expanded (all seats)"],1 if expanded_powerbook_draft else 0,x+280,y+340,270,func(i):expanded_powerbook_draft=i==1,38)
  expansion.disabled=not standard_deposit_control()
  expansion.tooltip_text="Expanded: five branching civilian powers; bots earn Influence and cast through the same rules. Watch is read-only. Standard local only."
  label("Expanded: five powers, ten milestones, shared AI progression; local Standard only.",x+26,y+382,628,24,13,FADE)
 elif handicap_tab==2:
  label("Choose a computer seat and its civilian economy priorities.",x+26,y+100,628,23,13,FADE)
  handicap_picker=choice(ai_economy_names(),handicap_seat,x+26,y+130,628,handicap_select,34)
  label("Economic preference",x+26,y+181,244,38,16,LIGHT)
  var value=SeatAiEconomy.choice(ai_economy_draft.get(str(handicap_color()),0))
  ai_economy_picker=choice(SeatAiEconomy.NAMES,value,x+280,y+181,244,ai_economy_changed,38)
  ai_economy_picker.disabled=not ai_economy_allowed()
  ai_economy_picker.tooltip_text="Automatic preserves the existing AI. Other styles change civilian priorities only, not combat or difficulty."
  var reset=button("Reset style",x+534,y+181,120,38,ai_economy_changed.bind(0))
  reset.disabled=not ai_economy_allowed()
  ai_economy_feedback=label("",x+26,y+227,628,24,13,GOLD)
  ai_economy_update()
  for i in SeatAiEconomy.NAMES.size():
   label(SeatAiEconomy.NAMES[i],x+26,y+266+i*38,100,26,14,LIGHT)
   var note=label(SeatAiEconomy.DESCRIPTIONS[i],x+132,y+266+i*38,522,30,12,FADE)
   note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  label("Standard local Solo/Watch only • Normal income, costs, caps and legal orders.",x+26,y+425,628,22,13,FADE)
 else:
  label("Choose a player. Changes follow that player's seat colour in saved setups.",x+26,y+100,628,23,13,FADE)
  handicap_picker=choice(handicap_names(),handicap_seat,x+26,y+130,628,handicap_select,34)
  label("Starting supplies (%)",x+26,y+178,244,34,16,LIGHT)
  handicap_edit=edit(handicap_input,x+280,y+178,124,5,34)
  handicap_edit.text_changed.connect(handicap_changed)
  handicap_edit.text_submitted.connect(func(_v):
   if SeatResources.parse(handicap_input)>=0:handicap_edit.release_focus())
  button("Reset player",x+414,y+178,116,34,handicap_reset.bind(false))
  handicap_feedback=label("",x+26,y+215,628,21,13,GOLD)
  handicap_summary=label("",x+26,y+239,628,20,12,FADE)
  label("AI growth target",x+26,y+264,244,34,16,LIGHT)
  var aim=SeatAiTargets.target(ai_target_draft.get(str(handicap_color()),0))
  ai_target_picker=choice(SeatAiTargets.OPTIONS.map(func(n):return str(n) if n else "Automatic"),SeatAiTargets.OPTIONS.find(aim),x+280,y+264,244,ai_target_changed,34)
  ai_target_picker.disabled=handicap_seat==0 and not watching
  ai_target_picker.tooltip_text="AI training and housing planning target, capped by match population. Automatic keeps the existing seat-count scaling."
  ai_target_feedback=label("",x+26,y+300,628,21,13,FADE)
  ai_target_summary=label("",x+26,y+324,628,20,12,FADE)
  label("Starting workers",x+26,y+350,244,34,16,LIGHT)
  var workforce=SeatWorkers.target(seat_workers_draft.get(str(handicap_color()),0))
  seat_workers_picker=choice(SeatWorkers.OPTIONS.map(func(n):return str(n) if n else "Automatic (8)"),SeatWorkers.OPTIONS.find(workforce),x+280,y+350,244,seat_workers_changed,34)
  seat_workers_picker.tooltip_text="Initial civilian workers only. Higher counts are limited by ordinary housing and legal HQ exits."
  label("Starting epoch",x+26,y+394,244,34,16,LIGHT)
  var chosen=SeatEras.era(seat_era_draft.get(str(handicap_color()),SeatEras.INHERIT))
  seat_era_picker=choice(SeatEras.NAMES,SeatEras.OPTIONS.find(chosen),x+280,y+394,244,seat_era_changed,34)
  seat_era_picker.disabled=not local_era_control()
  seat_era_picker.tooltip_text="Standard Solo and Watch only. Inherit the global starting era, or choose this player's existing epoch. Normal research and nation limits apply; no extra starting resources."
  seat_era_feedback=label("",x+26,y+430,628,20,12,FADE)
 handicap_warning=label("",x+26,y+455,628,20,13,GOLD)
 button("Reset all",x+26,y+480,144,44,handicap_reset.bind(true)).tooltip_text="Reset all player settings and both match-wide options in the draft."
 button("Cancel",x+328,y+480,144,44,setup_ui)
 handicap_save=button("Save settings",x+484,y+480,170,44,save_handicaps,true)
 handicap_update_feedback()

func start_setup_from_menu():
 if not apply_map_seed():return
 if local_playtest_setup_allowed() and hero_choice_setup_allowed() and not starting_hero_confirmed:
  # Confirm an existing identity or Random directly in the chooser to start;
  # closing the modal simply returns to setup without sending any order.
  open_hero_choice(false,true)
  return
 start_setup()

func start_setup():
 if not apply_map_seed():return
 save_profile()
 match match_mode():
  0:play(false,false)
  1:play(false,false,true)
  2:play(true,false)
  3:play(false,false,true,true)
  4:play(false,true)
  REGICIDE,DEATH_MATCH,HILL,WONDER_RACE,DEFEND_WONDER:play(false,false,false,false,match_mode())
# A setup in the form the match engine keeps it.
func room_options(t):
 var result={"map":int(t.map),"size":SIZES.size()-1 if geographic_choice(t.map) else int(t.size),"mode":int(t.mode),"level":int(t.level),
  "resources":int(t.resources),"era":int(t.era),"pop":POPS[clampi(int(t.pop),0,POPS.size()-1)],
  "victory":VICTORY_KEYS[clampi(int(t.victory),0,VICTORY_KEYS.size()-1)],"minutes":MINUTES[clampi(int(t.minutes),0,MINUTES.size()-1)],
  "reveal":int(t.reveal),"speed":int(t.speed)+1,"cheats":bool(t.cheats) and (int(t.victory)!=PROSPERITY or int(t.mode) in OBJECTIVE_MODES.values()),
  "seats":t.seats.map(func(s):return {"civ":int(s.civ),"color":int(s.color),"team":int(s.team),"bot":bool(s.bot)})}
 if int(t.get("sharedRules",0))!=0:result.sharedRules=int(t.sharedRules)
 if int(t.get("aiGrowthTarget",0))==ONLINE_AI_GROWTH_TARGET:result.aiGrowthTarget=ONLINE_AI_GROWTH_TARGET
 return result
# And back: the room's settings as its lobby service last had them.
func table_from_options(o):
 var result={"map":int(o.map),"size":int(o.size),"mode":int(o.mode),"level":int(o.level),"resources":int(o.resources),"era":int(o.era),
  "pop":maxi(0,POPS.find(int(o.pop))),"victory":maxi(0,VICTORY_KEYS.find(str(o.victory))),"minutes":maxi(0,MINUTES.find(int(o.minutes))),
  "reveal":int(o.reveal),"speed":int(o.speed)-1,"cheats":bool(o.cheats),"seats":o.seats.map(func(s):return s.duplicate())}
 if int(o.get("sharedRules",0))!=0:result.sharedRules=int(o.sharedRules)
 if int(o.get("aiGrowthTarget",0))==ONLINE_AI_GROWTH_TARGET:result.aiGrowthTarget=ONLINE_AI_GROWTH_TARGET
 return result
func read_table():
 var o=lobby.room.options
 table_base=o
 table=table_from_options(o)
const TABLE_KEYS=["map","size","mode","level","resources","era","pop","victory","minutes","reveal","speed"]
# The host remembers actual acknowledged changes within this same room.
# Initial creation may normalize its mode, and seats/cheats/local options
# are intentionally not remembered from shared rooms.
func remember_accepted_host_table(previous):
 if not in_room() or int(lobby.seat)!=0 or int(previous.get("seat",-1))!=0 or not previous.has("room"):return
 if str(previous.room.code)!=str(lobby.room.code) or not previous.room.has("options") or not lobby.room.has("options"):return
 if previous.room.options==lobby.room.options:return
 var prior=table_from_options(previous.room.options)
 var accepted=table_from_options(lobby.room.options)
 var dirty=false
 for k in TABLE_KEYS:
  if prior[k]!=accepted[k] and profile[k]!=accepted[k]:
   profile[k]=accepted[k]
   dirty=true
 if dirty:save_profile()
# Tell everyone what this player just changed. Pending proposals stay in
# the displayed table only; the authoritative reply remembers them.
func share_table():
 request("set",{"base":table_base,"options":room_options(table)})
# Host: the room is open to friends right away, with the settings of the last
# match. All of it can still change there.
func host_room(shared_mask:int=0):
 host_room_with_growth(shared_mask,0)
func host_room_with_growth(shared_mask:int,ai_growth_target:int):
 if opening or ai_growth_target not in [0,ONLINE_AI_GROWTH_TARGET]:return
 if ai_growth_target==ONLINE_AI_GROWTH_TARGET and bool(shared_mask&15):return
 opening=true
 save_profile()
 var t={"cheats":false,"seats":profile.seats.map(func(s):return {"civ":int(s.civ),"color":int(s.color),"team":0,"bot":false})}
 for k in TABLE_KEYS:t[k]=int(profile[k])
 if not t.mode in SPECIAL_MODES:t.mode=clampi(t.mode,0,1)
 if bool(shared_mask&15):t.mode=0
 if shared_mask>0:t.sharedRules=shared_mask
 if ai_growth_target==ONLINE_AI_GROWTH_TARGET:
  t.mode=1
  t.level=2
  t.aiGrowthTarget=ONLINE_AI_GROWTH_TARGET
 var o=room_options(t)
 o.title=profile.name
 request("create",o)
 lobby_ui()

func request_preview():
 var map=0 if fixed_match() else int(rules().map)
 # A room of one still shows where a second player would start.
 var teams=seat_teams()
 while teams.size()<2:teams.append(0)
 ask_preview(map,2 if fixed_match() else SIZES.size()-1 if geographic_choice(map) else int(rules().size),teams,local_map_seed() if page=="setup" else -1)
func ask_preview(map,map_size,teams,seed=-1):
 var key="%d/%d/%d/%s/%d"%[map,map_size,teams.size(),str(teams),seed]
 if key==preview_key:return
 preview_key=key
 var packet={"op":"preview","map":map,"size":map_size,"count":teams.size(),"teams":teams}
 if seed>=0:packet.seed=seed
 send(packet)
func show_preview(p):
 var raw=Marshalls.base64_to_raw(p.preview)
 var terrain_style=Ground.style(p,terrain_surface)
 var n=int(p.n)
 var img=Ground.preview(raw,n,terrain_style,Ground.surface_mask(p,n))
 if not img:return
 Ground.cliff_marks(img,p.get("cliffs",[]))
 preview_n=n
 preview_tex=ImageTexture.create_from_image(img)
 preview_bases=p.bases
 hud.queue_redraw()

func lobby_panel(r):
 box(r.position.x,r.position.y,r.size.x,r.size.y,Color("101b22f0"))
 hud.draw_rect(r,GOLD,false,1.)
 hud.draw_rect(r.grow(-4),Color("8a724966"),false,1.)
# Seat numbers in player colours, AOE style. colors: one per seat in play.
func draw_seats(colors):
 var r=seat_panel()
 var rh=row_height()
 for i in MAX_SEATS:
  var y=r.position.y+SEAT_HEAD+i*rh
  var on=i<colors.size()
  box(r.position.x+14,y,34,rh-5,Color("0a0f12"))
  box(r.position.x+16,y+2,30,rh-9,vis.base_palette[int(colors[i])%vis.base_palette.size()] if on else Color("26323a"))
  hud.draw_string(SERIF,Vector2(r.position.x+16,y+(rh-5)*.5+6),str(i+1),HORIZONTAL_ALIGNMENT_CENTER,30,18,Color("0c1014") if on else Color("5c6b73"))
# Map preview in the battlefield's 2:1 projection, as large as fits.
func draw_preview(area,colors):
 if not preview_tex:return
 var half=minf(area.size.y-16,area.size.x*.5-14)
 var sx=half/preview_n
 var sy=sx*.5
 var top=Vector2(area.get_center().x,area.get_center().y-half*.5)
 var pts=[]
 for v in [Vector2(0,0),Vector2(preview_n,0),Vector2.ONE*preview_n,Vector2(0,preview_n),Vector2.ZERO]:pts.append(top+Vector2((v.x-v.y)*sx,(v.x+v.y)*sy))
 hud.draw_polyline(pts,Color("0a0f12"),7.,true)
 hud.draw_polyline(pts,GOLD,3.,true)
 hud.draw_set_transform_matrix(Transform2D(Vector2(sx,sy),Vector2(-sx,sy),top))
 hud.draw_texture(preview_tex,Vector2.ZERO)
 hud.draw_set_transform(Vector2.ZERO)
 for i in preview_bases.size():
  var b=preview_bases[i]
  var pt=top+Vector2((b[0]-b[1])*sx,(b[0]+b[1])*sy)
  hud.draw_circle(pt,10.,Color("0a0f12"))
  hud.draw_circle(pt,8.,vis.base_palette[int(colors[i])%vis.base_palette.size()] if i<colors.size() else LIGHT)
  hud.draw_string(SERIF,pt+Vector2(-9,5),str(i+1),HORIZONTAL_ALIGNMENT_CENTER,18,13,Color("0c1014"))
 caption("%d × %d tiles"%[preview_n,preview_n],Vector2(area.position.x+16,area.end.y-10),13,FADE)
func draw_match_lobby():
 box(0,0,size.x,size.y,Color("050b12d0"))
 lobby_panel(seat_panel())
 lobby_panel(side_panel())
 var r=side_panel()
 var colors=rows().map(func(i):return rules().seats[i].color)
 draw_seats(colors)
 var top=90 if local_seed_control() else 56
 draw_preview(Rect2(r.position.x,r.position.y+top,r.size.x,settings_top()-r.position.y-top-6),colors)

func draw_home():
 # A hanging banner behind the menu column, AOE style.
 var x=banner_x()
 var w=banner_w()
 var bottom=size.y*.3+5*70+40
 var poly=PackedVector2Array([Vector2(x,0),Vector2(x+w,0),Vector2(x+w,bottom),Vector2(x+w*.5,bottom+56),Vector2(x,bottom)])
 hud.draw_colored_polygon(poly,Color("150f09e8"))
 var edge=poly.duplicate()
 edge.append(poly[0])
 hud.draw_polyline(edge,Color("0a0704"),7.)
 hud.draw_polyline(edge,Color("b99653"),2.5)
 var inner=PackedVector2Array([Vector2(x+10,0),Vector2(x+w-10,0),Vector2(x+w-10,bottom-6),Vector2(x+w*.5,bottom+42),Vector2(x+10,bottom-6),Vector2(x+10,0)])
 hud.draw_polyline(inner,Color("7c6438"),1.)
 hud.draw_circle(Vector2(x+w*.5,bottom+26),9.,Color("b99653"))
 hud.draw_circle(Vector2(x+w*.5,bottom+26),6.,Color("3a2a14"))
 # The nation's insignia heads the banner.
 var crest=minf(size.y*.3-92,150.)
 if crest>40:
  # The game icon's three chevrons inside a ringed medallion.
  var mid=Vector2(x+w*.5,(size.y*.3-62)*.5+4)
  hud.draw_circle(mid,crest*.5,Color("0a0704"))
  hud.draw_circle(mid,crest*.5-3,Color("b99653"))
  hud.draw_circle(mid,crest*.5-7,Color("1d150c"))
  hud.draw_arc(mid,crest*.5-12,0,TAU,64,Color("7c6438"),1.,true)
  var k=crest*.62/44.
  for shape in [[Vector2(5,7),Vector2(39,7),Vector2(33,13),Vector2(11,13)],[Vector2(10,17),Vector2(34,17),Vector2(28,23),Vector2(16,23)],[Vector2(17,27),Vector2(27,27),Vector2(22,38)]]:
   var pts=PackedVector2Array()
   for v in shape:pts.append(mid+(v-Vector2(22,22.5))*k)
   hud.draw_colored_polygon(pts,Color("e3b865"))
 # Title rules either side of the subtitle.
 var cx=title_x()
 var ty=size.y*.045+104
 for s in [-1,1]:
  hud.draw_line(Vector2(cx+s*170,ty),Vector2(cx+s*330,ty),GOLD,2.)
  hud.draw_circle(Vector2(cx+s*336,ty),3.5,GOLD)

func play(city,stress,conquest=false,front=false,mode=0):
 var viewing=viewer()
 var playtest=local_playtest_packet() if not city and not stress and not conquest and not front and mode==0 and not viewing else {}
 var match_options=local_match_options.duplicate() if local_match_setup_allowed() and not city and not stress and not front and not viewing else {}
 var local_count=seat_count()
 var seed=local_map_seed() if page=="setup" else -1
 clear()
 page="loading"
 started=Time.get_ticks_msec()
 status=""
 ensure_seats()
 var options={"name":profile.name,"civ":profile.civ,"map":profile.map,"count":profile.count,"level":profile.level,
  "size":SIZES.size()-1 if geographic_choice(profile.map) else profile.size,"resources":profile.resources,"era":profile.era,"pop":POPS[clampi(profile.pop,0,POPS.size()-1)],
  "victory":VICTORY_KEYS[clampi(profile.victory,0,VICTORY_KEYS.size()-1)],"minutes":MINUTES[clampi(profile.minutes,0,MINUTES.size()-1)],
  "reveal":profile.reveal,"speed":profile.speed+1,"god":bool(profile.god) and (int(profile.victory)!=PROSPERITY or mode in OBJECTIVE_MODES.values())}
 if seed>=0:options.seed=seed
 if not playtest.is_empty():options.localPlaytestRules=playtest
 if not match_options.is_empty():
  match_options.version=1
  options.matchOptions=match_options
 if from_setup and not city and not stress and not front and secondary_deadline_allowed(mode,int(profile.victory)) and profile.secondaryDeadline in SECONDARY_DEADLINES.slice(1):
  options.secondaryDeadline=profile.secondaryDeadline
 # Seat nations and colours come only from the setup screen.
 if from_setup:
  options.seats=profile.seats.slice(0,local_count)
  if not city and not stress and not front and mode!=DEATH_MATCH:
   var rates=SeatResources.ordered(profile.seatResources,options.seats)
   if rates.any(func(v):return v!=SeatResources.NORMAL):options.handicaps=rates
   var targets=SeatAiTargets.ordered(profile.aiTargets,options.seats,viewing)
   if targets.any(func(v):return v!=0):options.aiTargets=targets
   var workforces=SeatWorkers.ordered(profile.seatWorkers,options.seats)
   if workforces.any(func(v):return v!=0):options.seatWorkers=workforces
   var pace=GatherPace.normalized(profile.gatherPace)
   if pace!=GatherPace.NORMAL:options.gatherPace=pace
   if not conquest and mode==0:
    var economies=SeatAiEconomy.ordered(profile.aiEconomy,options.seats,viewing)
    if economies.any(func(v):return v!=0):options.aiEconomy=economies
    if profile.expandedPowerbook:options.expandedPowerbook=true
    var eras=SeatEras.ordered(profile.seatEras,options.seats)
    if eras.any(func(v):return v>=0):options.seatEras=eras
   var abundance=DepositAbundance.normalized(profile.depositAbundance)
   if abundance!=DepositAbundance.NORMAL and mode==0 and not conquest:options.depositAbundance=abundance
 if viewing:
  options.level=maxi(1,int(profile.level))
  options.watch=true
 options.merge({"op":"solo","mode":mode,"front":front,"conquest":conquest,"city":city,"stress":stress})
 send(options)
 # The selected rule vector now belongs to that match, not a later setup.
 reset_local_playtest_rules()

func inspect():
 demo_windup=0.
 page="inspect"
 clear()
 vis.reset()
 vis.studying=true
 vis.fog.set_image(vis.clear_sky())
 effects.clear()
 var k=inspect_keys[inspect_idx]
 var b=db.types[k].get("b",false)
 zoom=clampf(10.5/(db.types[k].size if b else (2.85 if k=="ship" else 1.7 if k=="apache" else .53 if k in ["worker","rifle","rocket"] else 1.)),2.,25.)
 focus=Vector2.ONE*(-1.15 if b else -.61)
 var looks=[1]
 for i in db.nations.size():
  if i!=1 and vis.offers_model(i,k):looks.append(i)
 if study_civ not in looks:study_civ=vis.unit_models.get(k,1)
 vis.roster=[{"civ":study_civ}]
 var model=vis.model_for(k,study_civ)
 var hero=k=="president" and not vis.presidents.is_empty()
 var styles=vis.presidents if hero else model.get("skins",[])
 vis.study_skin=mini(vis.study_skin,maxi(0,styles.size()-1))
 if styles:model=styles[vis.study_skin]
 if model.get("kit",false):zoom=clampf(22./model.span,1.6,22.)
 if k=="airport":zoom=2.55
 spin=.1
 move_camera()
 var national=vis.art_of(study_civ).has(k)
 var ids=library.ids_for(k,vis.study_skin if styles else -1,db.nations[study_civ][0] if national else "")
 label("UNIT STUDY     /     "+(str(db.nations[study_civ][0]).to_upper() if national else "SHARED MODELS")+("     /     "+", ".join(PackedStringArray(ids)) if ids else ""),36,25,650,25,14,GOLD)
 label(model.name,34,48,size.x-690,48,30)
 if hero:
  choice(styles.map(func(m):return m.name),vis.study_skin,size.x-613,33,170,preview_president)
 else:
  choice(looks.map(func(i):return "Shared models" if i==1 else db.nations[i][0]),maxi(0,looks.find(study_civ)),size.x-613,33,170,func(i):study_civ=looks[i];inspect())
 choice(inspect_keys.map(func(key):return "Hero" if key=="president" else db.types[key].name),inspect_idx,size.x-433,33,270,study)
 button("Back",size.x-141,32,110,40,home)
 if hero:
  var region=deck.hero_face_region(int(model.get("heroModel",-1)))
  if region.has_area():
   var profile=mount(TextureRect.new(),size.x-613,80,76,76)
   var face=AtlasTexture.new()
   face.atlas=HeroChoice.FACES
   face.region=region
   face.filter_clip=true
   profile.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
   profile.texture=face
   profile.mouse_filter=Control.MOUSE_FILTER_IGNORE
  label("Hero   /   %02d of %02d"%[vis.study_skin+1,styles.size()],size.x-525,99,360,36,15,GOLD)
 elif vis.universal(k):study_controls(k)
 button("Previous",size.x/2-215,size.y-77,133,44,cycle.bind(-1))
 if hero:
  button("Stand" if president_walk else "Run",size.x/2-68,size.y-77,136,44,toggle_president_walk,true)
 elif styles:
  button("Style %d / %d"%[vis.study_skin+1,styles.size()],size.x/2-68,size.y-77,136,44,next_style,true)
 else:
  button("Fire",size.x/2-68,size.y-77,136,44,fire_demo,true).disabled=not can_demo(k,model)
 button("Next",size.x/2+82,size.y-77,133,44,cycle.bind(1))
 button("All models",size.x-201,size.y-77,170,44,library.open)
 label("Wheel to zoom" if model.get("flat",false) else "Drag to rotate    /    Wheel to zoom",32,size.y-69,345,28,14,FADE)
func study_controls(k):
 var active=vis.unit_models.get(k,1)
 var source="Shared" if active==1 else db.nations[active][0]
 var mixed=false
 if vis.assignments and vis.assignments.choices.has(k):
  for i in int(db.built_in):
   if vis.assignments.get_cell(k,i):mixed=true
 label("Default   ·   "+source,size.x-613,78,285,36,15,GOLD)
 if study_civ<db.built_in:
  var action="Restore default" if study_civ==1 else "Use for all regular nations"
  var apply=button("In use" if active==study_civ and not mixed else action,size.x-325,78,224,36,apply_model.bind(k),active!=study_civ or mixed)
  apply.disabled=active==study_civ and not mixed
  apply.tooltip_text="Sets the default and clears all regular nation exceptions for this role on this computer."
 else:
  label("Custom pack preview",size.x-325,78,224,36,15,FADE)
 if k=="worker":
  choice(["Walk","Build and repair","Cut timber","Mine steel","Gather food"],study_job,36,106,205,func(i):study_job=i)

func preview_president(index):
 vis.study_skin=index
 president_walk=false
 inspect()

func toggle_president_walk():
 president_walk=not president_walk
 inspect()

func apply_president():
 vis.select_president(vis.presidents[vis.study_skin].source)
 save_profile()
 inspect()

func apply_model(k):
 vis.share_model(k,study_civ)
 save_profile()
 inspect()

func next_style():
 vis.study_skin=(vis.study_skin+1)%vis.model_for(inspect_keys[inspect_idx],study_civ).skins.size()
 inspect()
func study(index):
 inspect_idx=index
 if vis.universal(inspect_keys[index]):study_civ=vis.unit_models.get(inspect_keys[index],1)
 vis.study_skin=vis.president_index if inspect_keys[index]=="president" else 0
 president_walk=false
 inspect()
func cycle(j):
 study(posmod(inspect_idx+j,inspect_keys.size()))
func can_demo(k,model):
 return model and model.get("tip") and db.types[k].get("damage",0) and (not db.types[k].get("b",false) or model.has("trunnion"))

func fire_demo():
 if not vis.objs.has(0) or demo_windup>0.:return
 var k=inspect_keys[inspect_idx]
 if not can_demo(k,vis.objs[0].model):return
 if k in vis.WINDUP:
  demo_windup=.36
 else:launch_demo(k,1.)

func launch_demo(k,amount,release=true):
 var rig=vis.objs[0]
 var a=rig.gun if rig.model.turret else rig.yaw
 var shot={"x":0,"y":0,"k":k,"from":0,"angle":a,"seat":0,"t":inspect_firing}
 # Sweep the shared defense through a low and a high target in the
 # rotating study view. The coastal battery always aims at the surface.
 if rig.model.get("emplacement",false):
  var high=k!="coastal" and inspect_firing%2==1
  var mark=rig.body.to_global(Vector3(5.,vis.PLANE_HEIGHT if high else .52,1.6 if inspect_firing%2 else -1.6))
  shot.merge({"tx":mark.x,"ty":mark.z,"toAir":high,"height":mark.y})
  vis.aim_launch(shot,amount)
  if release:
   var opts={"born":vis.fx.clock,"to_air":high,"launcher":vis.launcher_length(shot),"burst":vis.burst_socket.bind(0)}
   vis.fx.fire(vis.muzzle(shot),mark,k,opts)
   inspect_firing+=1
  return
 if k in vis.WINDUP:vis.aim_launch(shot,amount)
 if not release:return
 var start=vis.muzzle(shot)
 var target=start+Vector3(cos(a),0,sin(a))*4
 var now=vis.fx.clock
 if k in ["arty","superArty","mlrs","mortar","bomber","heavyBomber"]:
  target.y=.14
  vis.fx.fire(start,target,k,{"flight":.7,"born":now,"launcher":vis.launcher_length(shot)})
  vis.fx.blast(target,k,now+.7)
 else:vis.fx.fire(start,target,k,{"born":now,"launcher":vis.launcher_length(shot)})
 inspect_firing+=1
 desk.cue.play(self,desk.cue.weapon(k))

# ---------------------------------------------------------------- multiplayer
func open_lobby():
 reset_shared_hero()
 close_local_playtest_panel()
 page="lobby"
 lobby={}
 opening=false
 busy=false
 pending=[]
 lobby_stale=false
 from_setup=false
 status="Connecting…"
 ensure_seats()
 lobby_ui()
 request("list")
# Room action acknowledgement is native-only. Bind a positive Ready/Start
# to what the player actually saw, not a newer setup the bridge happens
# to hold when a queued request finally leaves this UI.
func room_action_context()->Dictionary:
 if not in_room():return {}
 var r=lobby.room
 var id=int(lobby.seat)
 if id<0 or id>=r.get("players",[]).size():return {}
 return {"code":str(r.code),"seat":id,"epoch":shared_hero_epoch,"setup":str(r.get("setup","")),"title":str(r.get("wireTitle","")),"civ":int(profile.civ),"hero":shared_hero_current_draft() if shared_hero_confirmed_draft() else -2}

func room_action_same_context(scope:Dictionary,positive:bool)->bool:
 var now=room_action_context()
 if scope.is_empty() or now.is_empty() or scope.get("code")!=now.code or int(scope.get("seat",-1))!=now.seat or int(scope.get("epoch",-1))!=now.epoch:return false
 return not positive or (now.setup!="" and scope==now)

func room_action_reprompt(action):
 if not in_room():return
 var text="Settings changed. Ready again to confirm." if action=="ready" else "Room changed. Review the room and click Start again."
 status=text
 shared_ready_notice={"roomCode":str(lobby.room.code),"seat":int(lobby.seat),"text":text}
 refresh_lobby()

func room_action_allowed(action,args,scope:Dictionary)->bool:
 var positive=action=="start" or args.get("ready")==true
 if not room_action_same_context(scope,positive):
  if positive:room_action_reprompt(action)
  return false
 var id=int(lobby.seat);var players=lobby.room.get("players",[])
 if id<0 or id>=players.size() or players[id].get("bot",false):return false
 if action=="ready":
  var ready=args.get("ready")
  if id==0 or not ready is bool or ready==players[id].get("ready",false):return false
  if ready and (shared_hero_pending or shared_hero_starting):room_action_reprompt(action);return false
  return true
 if action=="start":
  if id!=0:return false
  if not room_ready() or setup_problem()!="" or shared_hero_pending or shared_hero_starting:
   room_action_reprompt(action);return false
  return true
 return false

func request(action,args={},scope:Dictionary={}):
 var scoped=action in ["ready","start"]
 if scoped:
  if scope.is_empty():scope=room_action_context()
  if not room_action_allowed(action,args,scope):return
 if busy:
  # Polls repeat on their own. Anything else waits its turn; a newer press of
  # the same button replaces an older one, and every message is kept.
  if action in ["poll","list"]:return
  pending=pending.filter(func(q):return q[0]=="chat" or q[0]!=action)
  pending.append([action,args,scope] if scoped else [action,args])
  return
 if scoped and (action=="start" or args.get("ready",false)):shared_ready_notice={}
 poll=1.6
 busy=true
 asked=action
 # The next change starts from what this one leaves behind.
 if action=="set":table_base=args.options
 send({"op":"room","action":action,"args":args,"name":profile.name,"civ":profile.civ})
func leave():
 hud_owned_index.invalidate()
 squad_edges.clear()
 squad_reach.clear()
 visible_squads=null
 var return_to_editor=can_return_to_scenario_editor()
 results_tab=-1
 send({"op":"reset"})
 showing_menu=false
 state={}
 session={}
 dragging=false
 pan=false
 minimoving=false
 if return_to_editor:restore_scenario_playtest()
 else:discard_scenario_playtest();home()
func leave_room():
 send({"op":"reset"})
 open_lobby()
func room_ready():
 var r=lobby.room
 return r.players.size()>=2 and r.players.all(func(m):return m.ready)

func send_pending():
 while not busy and not pending.is_empty() and page=="lobby":
  var q=pending.pop_front()
  request(q[0],q[1],q[2] if q.size()>2 else {})
# Rebuild the lobby for news from the lobby service while keeping what the
# player is typing, where the cursor is and an open list of nations.
func refresh_lobby():
 for n in ui.get_children():
  if n is OptionButton and not n.is_queued_for_deletion() and n.get_popup().visible:
   lobby_stale=true
   return
 lobby_stale=false
 var typed=ui.get_children().filter(func(n):return n is LineEdit and not n.is_queued_for_deletion()).map(func(n):return [n.text,n.has_focus(),n.caret_column])
 lobby_ui()
 var boxes=ui.get_children().filter(func(n):return n is LineEdit and not n.is_queued_for_deletion())
 if boxes.size()!=typed.size():return
 for i in boxes.size():
  boxes[i].text=typed[i][0]
  if typed[i][1]:boxes[i].grab_focus()
  boxes[i].caret_column=typed[i][2]
func lobby_ui():
 clear()
 if in_room():room_ui()
 else:browser_ui()
func browser_ui():
 heading("Multiplayer",26,14,size.x*.5,28)
 var r=Rect2(16,LOBBY_TOP,size.x-32,size.y-LOBBY_TOP-LOBBY_BOTTOM)
 var x=r.position.x+20
 var y=r.position.y+14
 label("Your name",x,y,90,36,14,FADE)
 var name_box=edit(profile.name,x+92,y,220,18,36)
 name_box.text_changed.connect(func(t):profile.name=t.strip_edges() if t.strip_edges()!="" else "Commander")
 label("Your nation",x+340,y,96,36,14,FADE)
 tell_bonuses(choice(db.nations.map(func(n):return n[0]),int(profile.civ),x+438,y,200,set_civ.bind(0),36),int(profile.civ))
 var code=edit("",r.end.x-300,y,130,6,36)
 code.placeholder_text="Room code"
 button("Join by code",r.end.x-160,y,140,36,func():save_profile();request("join",{"code":code.text.strip_edges().to_upper()}))
 y+=54
 var w=r.size.x-40
 var at=[0.,w*.40,w*.62]
 for c in 3:label(["Host","Room code","Players"][c],x+at[c],y,200,20,13,FADE)
 y+=26
 var list=lobby.get("rooms",[])
 if list.is_empty():label("No games listed. Host a game to invite friends." if status=="" else "",x,y+40,w,32,17,FADE)
 for room in list.slice(0,int((r.end.y-y-10)/44)):
  var people=mini(MAX_SEATS,int(room.get("cap",MAX_SEATS)))
  label(room.name,x+at[0],y,w*.38,36,17)
  label(str(room.get("code","")),x+at[1],y,w*.20,36,15,FADE)
  label("%d of %d"%[room.players.size(),people],x+at[2],y,w*.18,36,15)
  button("Join",r.end.x-140,y,120,36,func():save_profile();request("join",{"code":room.code})).disabled=room.players.size()>=people or opening
  y+=44
 var by=size.y-LOBBY_BOTTOM+11
 shared_rules_entry=menu_button("Host a Game",size.x-286,by,270,52,open_shared_rules,"Choose optional shared rules, then open a room friends can join.")
 shared_rules_entry.focus_mode=Control.FOCUS_ALL
 shared_rules_entry.disabled=opening
 menu_button("Back",size.x-446,by,150,52,leave)
 menu_button("Tech Tree",size.x-606,by,150,52,open_guide)
 label("Opening your room…" if opening else status,26,by+12,size.x-646,28,15,GOLD)

func room_ui():
 var r=lobby.room
 var id=int(lobby.seat)
 heading(r.name+"'s game",26,14,size.x*.5,28)
 var code=heading("Room   "+str(r.code),size.x*.5,14,size.x*.5-26,28,HORIZONTAL_ALIGNMENT_RIGHT)
 code.tooltip_text="Friends can type this code to join."
 seat_table()
 settings_panel()
 request_preview()
 # The conversation, with every change of settings in it.
 var side=side_panel()
 var x=side.position.x+16
 var w=side.size.x-32
 var y=side.end.y-talk_height()
 var talk_y=side.end.y-46
 var log=label("\n".join(r.get("chat",[]).slice(-12).map(talk_line)),x,y+4,w,talk_y-y-10,14,LIGHT)
 log.vertical_alignment=VERTICAL_ALIGNMENT_BOTTOM
 log.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 var line=edit(msg,x,talk_y,w-96,90,36)
 line.placeholder_text="Message the room"
 line.text_changed.connect(func(t):msg=t)
 var talk=func():
  if line.text.strip_edges()!="":
   request("chat",{"msg":line.text})
   line.clear()
   msg=""
 line.text_submitted.connect(func(_t):talk.call())
 button("Send",side.end.x-96,talk_y,80,36,talk)
 var by=size.y-LOBBY_BOTTOM+11
 var problem=setup_problem()
 var shared_opening=shared_hero_room()
 var needs_opening=shared_opening and not shared_hero_confirmed_draft()
 var action_scope=room_action_context()
 if id==0:
  var start_action=shared_hero_room_action.bind("start",{},str(r.code),id,shared_hero_epoch,action_scope) if shared_opening else request.bind("start",{},action_scope)
  var start_hint="Choose a hero or Random first; then click Start Game after your choice is accepted." if needs_opening else "Starts for everyone, with the settings shown here."
  menu_button("Start Game",size.x-286,by,270,52,start_action,start_hint).disabled=not room_ready() or problem!="" or shared_hero_pending or shared_hero_starting
 else:
  var rdy=r.players[id].ready
  var ready_args={"ready":not rdy}
  var ready_action=shared_hero_room_action.bind("ready",ready_args,str(r.code),id,shared_hero_epoch,action_scope) if shared_opening else request.bind("ready",ready_args,action_scope)
  var ready_hint="Choose a hero or Random first; then click Ready Up after your choice is accepted." if needs_opening and not rdy else "Ready confirms the exact current shared setup and your opening choice. Changes require Ready again." if int(r.options.get("sharedRules",0))!=0 or int(r.options.get("aiGrowthTarget",0))==ONLINE_AI_GROWTH_TARGET else ""
  menu_button("Cancel Ready" if rdy else "Ready Up",size.x-286,by,270,52,ready_action,ready_hint).disabled=shared_hero_pending or shared_hero_starting
 menu_button("Leave",size.x-446,by,150,52,leave_room)
 menu_button("Tech Tree",size.x-606,by,150,52,open_guide)
 var reconfirm=shared_ready_notice.get("text","") if shared_ready_notice.get("roomCode","")==str(r.code) and int(shared_ready_notice.get("seat",-1))==id and (id==0 or not r.players[id].get("ready",false)) else ""
 var hint=status if status!="" else reconfirm if reconfirm!="" else "Your room is open. Friends can join from the list or with the room code." if r.players.size()<2 else problem if problem!="" else "Waiting for everyone to be ready." if not room_ready() else "Everyone is ready." if id==0 else "Waiting for the host to start."
 label(hint,26,by+12,size.x-646,28,15,GOLD)
# One line of the room's conversation. A change of settings says who made it.
func talk_line(entry):
 if not entry is Dictionary:return str(entry)
 var names={"map":func(v):return "Map to "+db.maps[int(v)],"size":func(v):return "Map size to "+SIZES[int(v)],"mode":func(v):return "Game mode to "+MODES[int(v)],
  "level":func(v):return "Difficulty to "+LEVELS[int(v)],"resources":func(v):return "Resources to "+PLENTY[int(v)],"era":func(v):return "Starting era to "+ERAS[int(v)],
  "pop":func(v):return "Population limit to %d"%int(v),"victory":func(v):return "Victory to "+VICTORY[maxi(0,VICTORY_KEYS.find(str(v)))],"minutes":func(v):return "Prosperity goal to "+PROSPERITY_GOALS[maxi(0,MINUTES.find(int(v)))] if entry.set.get("victory",VICTORY_KEYS[clampi(int(table.get("victory",0)),0,VICTORY_KEYS.size()-1)])=="prosperity" else "Time limit to %d minutes"%int(v),
  "reveal":func(v):return "Reveal map to "+REVEAL[int(v)],"speed":func(v):return "Game speed to "+SPEEDS[int(v)-1],"cheats":func(v):return "Allow Cheats to "+("on" if v else "off")}
 var said=[]
 for k in names:
  if entry.set.has(k):said.append(names[k].call(entry.set[k]))
 if entry.seats:said.append("the players")
 return str(entry.who)+" changed "+", ".join(PackedStringArray(said))

# A person's nation in the room: the last one they announced, or the one
# they joined with.
func room_civ(r,m):
 var said=str(m.name)+": picks "
 var chat=r.get("chat",[])
 for k in range(chat.size()-1,-1,-1):
  var line=str(chat[k])
  if line.begins_with(said):
   var n=db.nations.map(func(v):return v[0]).find(line.substr(said.length()))
   if n>=0:return n
 return int(m.civ)%db.nations.size()
func set_room_civ(v):
 profile.civ=v
 if profile.has("seats") and profile.seats:profile.seats[0].civ=v
 save_profile()
 request("chat",{"msg":"picks "+str(db.nations[v][0])})

func own(u):
 return u[2]==session.seat
# Allies share an alliance key with this seat. Resources (-1) never do.
func friendly(seat):
 if seat==session.seat:return true
 var allies=session.get("allies",[])
 return seat>=0 and int(seat)<allies.size() and int(session.seat)<allies.size() and allies[int(seat)]==allies[int(session.seat)]
func carries_command_tank(u):
 return u and u[1]!="tank" and u[0]==state.get("commandFocus",0) and own(u)

func unit_name(u):
 if u[1]=="president":return vis.seat_hero(int(u[2])).name
 if u[1]=="tank" and u[0] in state.get("commandTanks",[]):return "Command tank"
 return preload("res://command.gd").civic_center_label(u[1],db.types[u[1]].names[int(session.players[int(u[2])].civ)])
func one():
 return units.get(selected[0]) if selected else null
# The command stream carries a whole squad as one stable negative token.
# Deployed member IDs remain in the render selection, not in network orders.
func command_ids(ids):
 var tokens=[]
 var have={}
 for id in ids:
  var u=units.get(id)
  if not u or not own(u):continue
  var sq=squad_of(u)
  var token=-sq if sq else int(id)
  if not have.has(token):
   have[token]=true
   tokens.append(token)
 return tokens

# Only the local selection page marker needs the first emitted token.
# Actual commands still use the complete ordered command_ids stream.
func display_command_prefix(ids):
 for id in ids:
  var u=units.get(id)
  if not u or not own(u):continue
  var sq=squad_of(u)
  return [-sq if sq else int(id)]
 return []

func give(kind,what="",point=Vector2.ZERO,target=0,mark=0,queued=Input.is_key_pressed(KEY_SHIFT),ids_override=[]):
 # A read-only neutral inspection cannot create an empty order packet.
 if not neutral_selection.is_empty() and selected.is_empty():return
 send({"op":"command","mark":mark,"data":{"kind":kind,"what":what,"ids":command_ids(selected) if ids_override.is_empty() else ids_override,"x":roundi(point.x*100),"y":roundi(point.y*100),"target":maxi(0,target),"queue":queued,"attack":attack}})
 desk.cue.play(self,"order")

# Delete removes one of your selected units or buildings per press, the
# last one selected first. Holding it repeats, faster the longer it is held.
var delete_held=-1.
var delete_wait=0.
func delete_one():
 if watch.on():return false
 var mine=selected.filter(func(id):return units.has(id) and own(units[id]) and not units[id][0] in state.get("commandTanks",[]))
 if mine.is_empty():
  if carries_command_tank(one()):deck.flash("Move the command tank out first.")
  delete_held=-1.
  return false
 var id=mine.back()
 send({"op":"command","data":{"kind":"delete","what":"","ids":[id],"x":0,"y":0,"target":0,"queue":false,"attack":false}})
 selected.erase(id)
 desk.cue.play(self,"build",null,.95)
 refresh()
 return true
func repeat_delete(dt):
 if delete_held<0.:return
 if not Input.is_key_pressed(KEY_DELETE) or chatting or showing_menu or deck.tree_open:
  delete_held=-1.
  return
 delete_held+=dt
 delete_wait-=dt
 var guard=0
 while delete_wait<=0. and delete_held>=0. and guard<8:
  if not delete_one():return
  delete_wait+=maxf(.03,.14-delete_held*.05)
  guard+=1

# The match is decided, or this player is out of it. The camera and the
# minimap stay free so they can look around before leaving.
func over():return state and (state.win!=-1 or state.dead)
func open_chat(team_only=false):
 if chatting or showing_menu or over() or watch.on() or Time.get_ticks_msec()<chat_ready:return
 if deck.tree_open:deck.toggle_tree()
 dragging=false
 minimoving=false
 pan=false
 if place!="":cancel_placement_gesture()
 pipe_start=0
 desk.channel=team_only
 chatting=true
 ui_tag=""
 refresh()

# The Enter that sends a line must not reach the map and open the next one.
var chat_ready=0
func close_chat():
 chatting=false
 match_msg=""
 ui_tag=""
 chat_ready=Time.get_ticks_msec()+120
 refresh()

func submit_chat():
 var text=match_msg.strip_edges()
 if text!="":desk.send(("/team " if desk.channel else "")+text)
 close_chat()

func speed(s,paused):
 if not session.online:send({"op":"speed","speed":s,"pause":paused})
func flip():
 speed(state.speed,not state.pause)
func end_match():
 battle_book.cancel()
 battle_flights.reset()
 if session.online and not state.dead and state.win==-1:send({"op":"resign"})
 resume_code=""
 leave()
# Back into the online match in progress.
func rejoin():
 auto_rejoin=false
 rejoining=true
 rejoin_since=Time.get_ticks_msec()
 page="loading"
 clear()
 status="Rejoining your match…"
 hud.queue_redraw()
 send({"op":"rejoin","name":profile.name,"civ":profile.civ})
func menu():
 showing_menu=not showing_menu
 if showing_menu and place!="":cancel_placement_gesture()
 if not session.online:
  if showing_menu:sampled=int(state.pause)
  speed(state.speed,showing_menu or sampled==1)
 ui_tag=""
 refresh()
# The camera moves when the pointer pushes against a side of the screen. The
# letters are free for commands.
const EDGE=3.
const EDGE_SPEED=1050.
var pointer_inside=true
# Focus loss revokes only the unfinished local placement gesture and quote.
var field_placement_suspended=false
func edge_push()->Vector2:
 if test!="" or pan or minimoving or not pointer_inside or not get_window().has_focus():return Vector2.ZERO
 var p=get_viewport().get_mouse_position()
 var push=Vector2(int(p.x>=size.x-1.-EDGE)-int(p.x<=EDGE),int(p.y>=size.y-1.-EDGE)-int(p.y<=EDGE))
 return push
func _notification(what):
 if what in [NOTIFICATION_WM_WINDOW_FOCUS_OUT,NOTIFICATION_APPLICATION_FOCUS_OUT]:
  squad_drag={}
  field_placement_suspended=true
  if page=="game" and place!="":cancel_placement_gesture()
 elif what in [NOTIFICATION_WM_WINDOW_FOCUS_IN,NOTIFICATION_APPLICATION_FOCUS_IN]:field_placement_suspended=false
 if what==NOTIFICATION_WM_MOUSE_EXIT:pointer_inside=false
 elif what==NOTIFICATION_WM_MOUSE_ENTER:pointer_inside=true
# Hold the pointer inside the window during a match, or it would slip past the
# side it should push. The menu, the end of a match and Alt+Tab let it go.
func hold_pointer():
 if test!="" or DisplayServer.get_name()=="headless":return
 var held=page=="game" and state and not showing_menu and not over() and get_window().has_focus()
 var want=Input.MOUSE_MODE_CONFINED if held else Input.MOUSE_MODE_VISIBLE
 if Input.mouse_mode!=want:Input.mouse_mode=want
func reset_preview():
 checked_tick=-1
 preview_pending=0
 check={}

# Only unfinished placement is canceled, never paid orders, selection or
# intentional queued construction. The next click may start a fresh gesture.
func cancel_placement_gesture():
 pipe_start=0
 reset_preview()

# Quotes are local UI work. A modal must not restart a canceled quote
# while the same placement mode is retained for returning to the field.
func placement_preview_blocked()->bool:
 return field_placement_suspended or showing_menu or chatting or desk.page!="" or is_instance_valid(guide) or results_tab>=0 or is_instance_valid(hero_choice_modal) or is_instance_valid(local_playtest_panel)

func preview_site(s):
 if placement_preview_blocked():return
 # Allow one outstanding query. While the bridge is busy, remember only
 # the latest snapped tile. Never delay a real order on a preview.
 if s!=checked:
  checked=s
  checked_tick=-1
  check={}
 var now=Time.get_ticks_msec()
 if preview_pending:
  if now<preview_deadline:return
 elif checked_tick>=0 and state.tick-checked_tick<4:return
 # Scouts and stock can change even with the mouse still. A lost reply
 # must also recover while paused, when simulation ticks aren't advancing.
 checked_tick=state.tick
 preview_serial+=1
 preview_pending=preview_serial
 preview_deadline=now+500
 send({"op":"check","request":preview_serial,"start":pipe_start,"k":place,"x":s.x,"y":s.y,"turn":place_turn})

# A Ctrl-drag only changes local housing; ordinary clicks and Shift repeat
# still enter the existing single-building path. The anchor is tile+1 so
# zero remains the shared no-drag sentinel.
func unified_roads():
 var flag=session.get("unifiedRoads",false)
 return flag is bool and flag and (local_rule_active("unifiedRoads") or shared_rule_active(2))
func housing_planner(k):
 return k in ["home","flats"] and session.get("housingPlanner",false) and not session.get("online",false) and not watch.on()
func housing_centers(site):
 var size_=int(db.types[place].size)
 var pitch=size_+1
 var tile=pipe_start-1
 var anchor=snap_pos(Vector2(tile%vis.mapn,floori(float(tile)/vis.mapn)))
 var diff=site-anchor
 var cols=1+floori(absf(diff.x)/pitch)
 var rows=1+floori(absf(diff.y)/pitch)
 if cols*rows>16:return []
 var spots=[]
 for row in rows:
  for col in cols:spots.append(anchor+Vector2(signf(diff.x)*pitch*col,signf(diff.y)*pitch*row))
 return spots
func place_build(site,queued):
 if field_placement_suspended:return
 # The event's Shift state owns both repeat mode and the queued order.
 # An extra tap on the same snapped footprint cannot buy a second site.
 var target=place_turn if can_turn(place) else pipe_start
 var key=[place,site,target,selected]
 var now=Time.get_ticks_msec()
 if not over() and (now>=repeat_until or key!=last_build):
  if housing_planner(place) and pipe_start:
   if housing_centers(site):give("buildPlot",place,site,pipe_start,0,queued)
   else:deck.flash("Housing block limit is 16 sites.")
  elif place=="road" and unified_roads():give("buildInfrastructure",place,site,target,0,queued)
  else:give("build",place,site,target,0,queued)
  last_build=[place,site,target,selected.duplicate()]
  repeat_until=now+250
 pipe_start=0
 if queued and not over():reset_preview()
 else:set_place("")

func snap_pos(v):
 if place=="oil":
  for a in state.deposits:
   var s=Vector2(a[0],a[1])
   if maxf(absf(v.x-s.x),absf(v.y-s.y))<1.5:return s
 var d=db.types[place]
 var h=Vector2(d.get("span",d.size),d.size)*.5
 if can_turn(place) and place_turn%2:h=Vector2(h.y,h.x)
 # Roads, bridges and markets share one even grid, so that they always meet.
 if d.has("grid"):return ((v-h)/float(d.grid)+Vector2.ONE*.5).floor()*float(d.grid)+h
 return (v-h+Vector2.ONE*.5).floor()+h
# Quarter turns clockwise for the next airfield. R turns it.
var place_turn=0
func can_turn(k):return k=="airport"
func turn_place():
 place_turn=(place_turn+1)%4
 reset_preview()
func set_place(k):
 squad_drag={}
 if watch.on():k=""
 elif k=="bridge" and unified_roads():k="road"
 intent=""
 choosing_rally=false
 pipe_start=0
 place=k
 attack=false
 last_build=[]
 reset_preview()
# Keep command order in the original array. Index membership only for
# the duration of a multi-unit operation so in-place edits stay visible.
func id_set(ids):
 var found={}
 for id in ids:found[id]=true
 return found

# A squad is picked as one: every soldier of a picked soldier's squad
# joins the selection (row 36 holds the squad, 0 for none).
func squad_of(u)->int:
 return int(u[36]) if u.size()>36 and u[36]!=null else 0
func whole_squads(changed=null,previous={}):
 var squads={}
 for id in selected:
  var u=units.get(id)
  if not u:u=previous.get(id)
  if u and squad_of(u) and own(u):squads[squad_of(u)]=true
 append_squad_members(selected,squads,changed,previous)

func append_squad_members(ids,squads,changed=null,previous={}):
 if squads.is_empty():return
 var have=id_set(ids)
 for id in (units if changed==null else changed):
  if previous.has(id) or have.has(id):continue
  var u=units.get(id)
  if u and squads.has(squad_of(u)) and own(u):ids.append(id)

func deselect(id):
 var u=units[id]
 var squad=squad_of(u)
 if not squad or not own(u):
  selected.erase(id)
  return
 selected=selected.filter(func(s):return units.has(s) and (not own(units[s]) or squad_of(units[s])!=squad))

func selection_count(ids):
 var count=0
 var squads={}
 for id in ids:
  var u=units.get(id)
  if not u:continue
  var sq=squad_of(u)
  if sq and own(u):squads[sq]=true
  else:count+=1
 return count+squads.size()

# An inspected enemy or ally cannot lead a group we issue orders to.
func owned_selection():
 var first=one()
 return selected if first and own(first) else []

func select_box(rect,add):
 clear_neutral_selection()
 survey=0
 var picked=owned_selection() if add else []
 var existing=id_set(picked)
 # Unit IDs are unique within a snapshot, so only the old selection
 # needs to be checked during a Shift-drag.
 for id in units:
  var u=units[id]
  if existing.has(id) or not own(u) or u[1]=="fpv" or db.types[u[1]].get("b",false):continue
  if rect.has_point(band(u)[0]):picked.append(id)
 # An empty Shift-drag leaves the current inspection alone.
 if picked or not add:
  selected=picked
  whole_squads()

# Control groups, AOE2 style: Ctrl+number stores the selection (Ctrl+Shift
# adds to the group), the number selects the group, Shift+number adds it to
# the selection, and pressing the number twice quickly centres the camera.
var last_group_key=-1
var last_group_at=-1000
func economy_needs_allowed():
 return page=="game" and session.has("seat") and not state.is_empty() and not watch.on() and not state.get("dead",false) and int(state.get("win",-1))==-1 and not session.get("stress",false)

func economy_needs_collecting():
 return economy_needs_allowed() and (economy_needs_on or desk.page=="needs")

func set_economy_needs(on):
 economy_needs_on=on
 desk.needs.reset()
 if page=="game":
  deck_due=true
  dash_age=1.
  if state:refresh()
 save_profile()

func set_scenario_cue_preference(key:String,on:bool)->bool:
 if not key in ["banners","links"]:return false
 var before=scenario_cue_banners if key=="banners" else scenario_cue_links
 if before==on:return true
 if key=="banners":scenario_cue_banners=on
 else:scenario_cue_links=on
 var result=save_profile()
 if result!=OK:
  if key=="banners":scenario_cue_banners=before
  else:scenario_cue_links=before
  return false
 if key=="banners" and not on and desk:desk.scenario_ui.cue_presenter.active_id=""
 return true

func set_player_scores_visible(on:bool):
 if player_scores_visible==on:return
 player_scores_visible=on
 if deck:deck.scores_open=on
 dash_age=1.
 save_profile()

func group_storage_allowed():
 return session.has("seat") and not state.is_empty() and not watch.on() and not state.get("dead",false) and int(state.get("win",-1))==-1

func group_controls_allowed():
 return group_storage_allowed() and not showing_menu and not chatting and not battle_book.opened and results_tab<0 and desk.page=="" and deck!=null and not deck.tree_open

# Ten local control group slots (keyboard order). Keep their footprint in
# the left action column, below the chat, clear of notices and score area.
func group_strip_rects():
 if page!="game" or not group_controls_allowed() or city_view_strip_available() and city_views_open:return []
 var y=size.y-panel_y-38.
 if not group_strip_open:return [[Rect2(6,y,92,32),-1]]
 var result=[]
 var compact=city_view_strip_available()
 for j in 10:result.append([Rect2(6+j*(24 if compact else 27),y,23 if compact else 26,32),KEY_0+((j+1)%10)])
 result.append([Rect2(247 if compact else 277,y,15 if compact else 17,32),-1])
 return result

func group_strip_contains(at):
 if page!="game" or not group_controls_allowed() or city_view_strip_available() and city_views_open:return false
 var y=size.y-panel_y-38.
 return Rect2(6,y,(256 if city_view_strip_available() else 288) if group_strip_open else 92,32).has_point(at)

func press_group_strip(e):
 if not group_strip_contains(e.position):return false
 if e.alt_pressed:return true # Never let an attempted map ping clear a group.
 for item in group_strip_rects():
  if not item[0].has_point(e.position):continue
  var key=item[1]
  if key==-1:
   if e.button_index==MOUSE_BUTTON_LEFT:toggle_group_strip()
   return true
  if e.button_index==MOUSE_BUTTON_RIGHT:
   clear_control_group(key)
  elif e.button_index==MOUSE_BUTTON_LEFT:
   var assign=e.ctrl_pressed or e.meta_pressed
   if assign and not selected.any(live_group_member):
    deck.flash("Select your own deployed units first. Right-click to clear a group.")
   else:control_group(key,assign,e.shift_pressed,e.double_click)
  # Consume all buttons here, including Alt-left/right; this is not ground.
  return true
 return true

# City views use the same left action column as the groups strip. The
# visible Views control is separate so group collapse/keyboard behavior
# remains available even when camera bookmarks are showing.
func city_view_strip_available():
 return page=="game" and group_controls_allowed() and not session.get("stress",false)

func city_view_actions_allowed():
 return city_view_strip_available() and not dragging and not minimoving and not pan

func city_view_strip_rects():
 if not city_view_strip_available():return []
 var y=size.y-panel_y-38.
 if not city_views_open:
  return [[Rect2(264 if group_strip_open else 100,y,30 if group_strip_open else 72,32),"toggle",-1]]
 var rows=[]
 for slot in CityViews.SLOTS:
  var x=6+slot*54
  rows.append([Rect2(x,y,31,32),"recall",slot])
  rows.append([Rect2(x+33,y,20,32),"save",slot])
 rows.append([Rect2(226,y,68,32),"toggle",-1])
 return rows

func city_view_strip_contains(at):
 if not city_view_strip_available():return false
 var y=size.y-panel_y-38.
 if city_views_open:return Rect2(6,y,288,32).has_point(at)
 return Rect2(264 if group_strip_open else 100,y,30 if group_strip_open else 72,32).has_point(at)

func toggle_city_views():
 if not city_view_actions_allowed():return
 city_views_open=not city_views_open
 city_views_pending_draw=true
 dash_age=1.
 save_profile()

func save_city_view(slot:int):
 if not city_view_actions_allowed():return
 if city_views.save(slot,focus,float(vis.mapn)):
  dash_age=1.
  deck.flash("City view %d saved."%(slot+1))

func recall_city_view(slot:int):
 if not city_view_actions_allowed():return
 var saved=city_views.recall(slot,float(vis.mapn))
 if saved==null:
  deck.flash("Save city view %d first."%(slot+1))
  return
 # Keep the active player's exact camera focus and fixed gameplay zoom.
 # center_at adds a HUD offset, so directly restoring focus avoids drift
 # when a view is recalled repeatedly or the window size changes.
 focus=saved
 move_camera()
 deck.flash("City view %d recalled."%(slot+1))

func clear_city_view(slot:int):
 if not city_view_actions_allowed():return
 if city_views.clear(slot):
  dash_age=1.
  deck.flash("City view %d cleared."%(slot+1))

func city_view_hotkey(e:InputEventKey):
 if not e.alt_pressed:return false
 var n=CityViews.digit(e)
 if n<1 or n>CityViews.SLOTS:return false
 # Alt-number used to fall through the undocumented ordinary group
 # branch. Never recall/store a group alongside a city bookmark.
 if city_view_actions_allowed() and not e.shift_pressed and not e.meta_pressed:
  if e.ctrl_pressed:save_city_view(n-1)
  else:recall_city_view(n-1)
 return true

func city_view_strip_drawn():
 city_views_pending_draw=false

func press_city_view_strip(e):
 # Both strips occupy the same space. Until the next paint, a click on
 # the still-visible previous layout must not trigger the new controls.
 if city_views_pending_draw and city_view_strip_available() and Rect2(6,size.y-panel_y-38.,288,32).has_point(e.position):return true
 if not city_view_strip_contains(e.position):return false
 if e.alt_pressed:return true # Never turn an attempted ping into a view.
 for item in city_view_strip_rects():
  if not item[0].has_point(e.position):continue
  var action=item[1]
  var slot=int(item[2])
  if e.button_index==MOUSE_BUTTON_LEFT:
   match action:
    "toggle":toggle_city_views()
    "save":save_city_view(slot)
    "recall":
     if e.ctrl_pressed or e.meta_pressed:save_city_view(slot)
     else:recall_city_view(slot)
  elif e.button_index==MOUSE_BUTTON_RIGHT and action=="recall":clear_city_view(slot)
  return true
 return true

func live_group_member(id):
 var u=units.get(id)
 return u is Array and u.size()>7 and own(u) and u[7]>0

# Index only a displayed snapshot, on first use. The bridge can replace
# visibility at the same tick. Never carry membership across packets.
var visible_squads=null
func displayed_squads():
 if visible_squads!=null:return visible_squads
 var roster={}
 for id in units:
  var u=units[id]
  var sq=squad_of(u)
  if not sq:continue
  var key=Vector2i(int(u[2]),sq)
  if not roster.has(key):roster[key]=[]
  roster[key].append(id)
 # Outside the packet receiver a preview may edit its rows in place.
 if motion.frames and is_same(motion.frames.back()[1],units):visible_squads=roster
 return roster

# Count just one deployed soldier per anchored squad on the HUD. A
# replacement can still represent a group whose assigned IDs all left.
# Actual recall below keeps all soldiers and the original command order.
func group_strip_members(key):
 if not session.has("seat") or watch.on():return []
 var members=groups.get(key,[]).filter(live_group_member)
 var anchors=group_squads.get(key,{})
 if anchors.is_empty():return members
 var missing=anchors.duplicate()
 for id in members:
  missing.erase(squad_of(units[id]))
  if missing.is_empty():return members
 var roster=displayed_squads()
 for sq in missing:
  for id in roster.get(Vector2i(session.seat,sq),[]):
   if live_group_member(id):
    members.append(id)
    break
 return members

func group_members(key):
 if not session.has("seat") or watch.on():return []
 var members=groups.get(key,[]).filter(live_group_member)
 var anchors=group_squads.get(key,{})
 if anchors.is_empty():return members
 append_squad_members(members,anchors)
 # A withdrawn or stale row can remain in a partial snapshot. Keep the
 # stored group and squad anchors, but never count or select that row.
 return members.filter(live_group_member)

func clear_control_group(key):
 if not group_storage_allowed():return
 groups.erase(key)
 group_squads.erase(key)
 last_group_key=-1
 dash_age=1.
 deck.flash("Group %d cleared"%(key-KEY_0))

func toggle_group_strip():
 if not group_controls_allowed():return
 group_strip_open=not group_strip_open
 dash_age=1.
 save_profile()

func control_group(key,assign,add,center_requested=false):
 if not group_storage_allowed():return
 var n=key-KEY_0
 if assign:
  var list=groups.get(key,[]).duplicate() if add else []
  # Remember each squad even if everyone boards a transport or the
  # first wave falls. Its oldest assigned ID guards against replay reuse.
  var anchors=group_squads.get(key,{}) if add else {}
  var taken=id_set(list)
  for id in selected:
   if taken.has(id) or not live_group_member(id):continue
   taken[id]=true
   list.append(id)
   var sq=squad_of(units[id])
   if sq:anchors[sq]=mini(id,anchors.get(sq,id))
  if list:
   groups[key]=list
   group_squads[key]=anchors
  else:
   clear_control_group(key)
   return
  deck.flash("Group %d: %d selected"%[n,selection_count(group_members(key))])
  last_group_key=-1
  dash_age=1.
  return
 var members=group_members(key)
 if not members:return
 var now=Time.get_ticks_msec()
 var again=not add and (center_requested or (key==last_group_key and now-last_group_at<450))
 last_group_key=-1 if add or again else key
 last_group_at=now
 set_place("")
 survey=0
 if add:
  selected=owned_selection()
  var existing=id_set(selected)
  for id in members:
   if not existing.has(id):selected.append(id)
 else:selected=members
 if again:
  var sum=Vector2.ZERO
  for id in members:sum+=camera_target(units[id])
  center_at(sum/members.size())
 refresh()
func select_all(mode):
 clear_neutral_selection()
 selected=[]
 for u in units.values():
  if u[1]=="fpv" or not own(u) or db.types[u[1]].get("b",false):continue
  if mode=="army" and u[0] in state.get("commandTanks",[]):continue
  if mode=="army" and db.types[u[1]].category!="Civil" or mode=="workers" and u[1]=="worker":selected.append(int(u[0]))
  if mode=="idle" and u[1]=="worker" and u[15]=="idle":
   selected=[int(u[0])]
   center_on(u)
   break
 set_place("")
 refresh()
# The displayed aircraft can be several tiles ahead of the last packet.
# Project its root on the map, directly under the moving selection ring.
func plane_ground(u):
 var d=db.types[u[1]]
 if not d.get("air",false) or d.get("facility","")!="airport" or u[13]:return null
 var rig=vis.objs.get(int(u[0]))
 return proj(rig.root.position) if rig else screen(Vector2(u[3],u[4]))

func camera_target(u):
 var ground=plane_ground(u)
 if ground==null:return Vector2(u[3],u[4])
 # Frame both ends unless the plane and its bar would cross the top HUD.
 var shape=band(u)
 var room=maxf(0.,(size.y-panel_y-32.)*.5-shape[1]-8.)
 return at(shape[0]+Vector2.DOWN*minf(room,(ground.y-shape[0].y)*.5))

func center_on(u):
 if squad_of(u) and selected.has(int(u[0])):
  var points:=selected_squad_points()
  if not points.is_empty():
   var center:=Vector2.ZERO
   for pt in points:center+=pt
   center_at(center/points.size())
   return
 center_at(camera_target(u))
func center_at(pt):
 watch.manual()
 focus=pt+watch.offset()
 move_camera()
func headquarters():
 # Capital remains the first destination. A surviving completed town
 # center is a much more useful home-base fallback than an arbitrary
 # producer. Use stable row IDs so repeating H cycles only these centers.
 var capitals=[]
 var centers=[]
 var pending=[]
 var fallback=[]
 for u in units.values():
  if not own(u) or u[7]<=0:continue
  if u[1]=="hq":
   if u[9]:pending.append(u)
   else:capitals.append(u)
  elif not u[9]:
   if u[1]=="townCenter":centers.append(u)
   elif db.types[u[1]].get("producer",false):fallback.append(u)
 if capitals:
  deck.focus_id(deck.choose_next(capitals,0))
 elif centers:
  var previous=selected.front() if selected and centers.any(func(u):return int(u[0])==int(selected.front())) else 0
  deck.focus_id(deck.choose_next(centers,previous))
 elif pending:
  deck.focus_id(deck.choose_next(pending,0))
 elif fallback:
  deck.focus_id(deck.choose_next(fallback,selected.front() if selected else 0))
  deck.flash("Rebuild your Capital under Military.")
func show_results(tab):
 if not state or state.win==-1 or not state.has("results"):return
 if tab>=0 and desk.page:
  desk.page=""
  desk.regions.clear()
  ui.visible=true
 results_tab=tab
 pan=false
 minimoving=false
 dragging=false
 cancel_placement_gesture()
 ui_tag=""
 refresh()

# A slim banner under the top bar, so the battlefield stays in view.
func result_rect():
 var w=minf(size.x-24.,852.)
 return Rect2((size.x-w)*.5,44,w,86)
func victory_name(key):
 if key in OBJECTIVE_MODES:return MODES[OBJECTIVE_MODES[key]]
 var index=VICTORY_KEYS.find(key)
 return VICTORY[maxi(index,0)]

# Death Match changes the opening, independent of the chosen victory rule.
func result_objective():
 var label_text=victory_name(session.get("victory","conquest"))
 if int(session.get("secondaryLimit",0))>0:label_text+=" · %dm deadline"%int(session.secondaryLimit/600)
 return MODES[DEATH_MATCH]+" · "+label_text if session.get("deathMatch",false) else label_text

func result_title():
 if watch.on():return watch.title()
 if state.win==-1:return "Eliminated"
 return "Draw" if state.win==-2 else "Victory" if friendly(state.win) else "Defeat"
func result_note():
 var race=state.get("prosperity",{})
 if race.get("decided",false):
  var side=race.sides.filter(func(a):return int(a.seat)==int(race.winner))
  if side:
   return "Prosperity: %s of %s earned%s"%[Results.side_value(side[0].earned),Results.side_value(side[0].goal)," • tied; lower active seat won" if race.tied else " • economic goal reached"]
 if state.win!=-1 and int(session.get("secondaryLimit",0))>0:
  var secondary_result=Results.deadline_note(self)
  if secondary_result:return secondary_result
 if race and state.win!=-1:return "No side survived the Prosperity race." if state.win==-2 else "The last surviving side won the Prosperity race."
 if state.get("wonder",{}).get("decided",false):
  if state.win==-2:return "Opposing Wonders reached the finish together."
  return "A Wonder survived for five minutes." if state.wonder.hold else "A Wonder was completed."
 if state.has("hill") and state.hill.held>=state.hill.goal:return "King of the Hill   ·   The center was held for three minutes."
 if state.win!=-1:
  var decision=Results.deadline_note(self)
  return decision if decision else "The whole map is open. Look around as long as you like."
 var rows=state.get("statusRows",[])
 var allies=0
 for i in rows.size():
  if i!=session.seat and friendly(i) and not rows[i][0]:allies+=1
 if not allies:return "You can keep watching."
 return "1 ally is still fighting." if allies==1 else "%d allies are still fighting."%allies
func refresh():
 validate_neutral_selection()
 if not state:return
 if selected:survey=0
 var u=one()
 var finished=over()
 if finished:chatting=false
 var tag="chat" if chatting else str([selected.size(),selected.front() if selected else -1,state.era,state.pause,state.speed,showing_menu,finished,state.win,u[17] if u else [],u[18].size() if u else 0,sound,economy_needs_on,chatting])
 # Native menu buttons must survive asynchronous snapshots while pressed.
 # Only a visible menu content change requires rebuilding its controls.
 if showing_menu:tag="menu:"+str([finished,session.get("online",false),session.get("seed"),can_return_to_scenario_editor(),sound,economy_needs_on])
 if not selected and (attack or choosing_rally or place or intent):set_place("")
 # Update the banner when an ally falls, without rebuilding it for clock ticks.
 if not showing_menu and finished and state.win==-1:tag+=result_note()
 if tag==ui_tag:return
 ui_tag=tag
 clear()
 if showing_menu:
  var x=size.x/2-154
  var y=size.y/2-121
  label("Command menu",x,y,318,38,27,GOLD)
  if not session.online and session.has("seed"):
   button("Map seed: %d · Copy"%int(session.seed),x,y+40,308,22,func():DisplayServer.clipboard_set(str(int(session.seed))))
  button("Resume" if not finished else "Look around",x,y+62,308,43,menu,true)
  button("Sound   "+("On" if sound else "Off"),x,y+111,308,36,func():sound=not sound;desk.cue.reset();save_profile();refresh())
  button("Economy alerts   "+("On" if economy_needs_on else "Off"),x,y+153,308,36,func():set_economy_needs(not economy_needs_on))
  button("Return to editor" if can_return_to_scenario_editor() else "Return to menu" if finished or not session.online else "Resign match",x,y+195,308,41,end_match)
  return
 if finished:
  set_place("")
  if results_tab>=0:
   Results.new().build(self)
   return
  var r=result_rect()
  var ready=state.win!=-1 and state.has("results")
  var width=r.size.x-(382 if ready else 230)
  label(result_title(),r.position.x+22,r.position.y+8,width,40,27,GOLD)
  label(result_note(),r.position.x+22,r.position.y+48,width,26,15,FADE)
  if ready:button("Results",r.end.x-342,r.position.y+21,146,43,show_results.bind(0)).tooltip_text="Match results   ·   Tab"
  button("Return to editor" if can_return_to_scenario_editor() else "Leave match",r.end.x-184,r.position.y+21,164,43,end_match,true)
  return
 if chatting:
  var chat=edit(match_msg,12,size.y-panel_y-47,minf(520,size.x-24),114 if desk.channel else 120)
  chat.placeholder_text="Team only   ·   Enter to send" if desk.channel else "All players   ·   /god toggles God mode for you   ·   Shift+Enter opens team chat" if session.online and session.get("cheats",false) else "All players   ·   Shift+Enter opens team chat" if session.online else "Solo chat   ·   God mode disabled for Prosperity" if session.get("victory","")=="prosperity" else "Solo chat   ·   /god toggles resources and vision"
  if desk.channel:chat.add_theme_color_override("font_color",Color("88e2b9"))
  chat.caret_column=match_msg.length()
  chat.text_changed.connect(func(text):match_msg=text)
  chat.text_submitted.connect(func(_text):
   # Leave the box after this key press has been dealt with.
   chat.accept_event()
   submit_chat.call_deferred())
  chat.grab_focus()
 else:benchmark_ui()

func mini_click(p):
 return deck.mini_click(p)
func band(u):
 var d=db.types[u[1]]
 var rig=vis.objs.get(int(u[0]))
 if rig!=null and vis.crowd:vis.crowd.sync(rig)
 var p:Vector2
 if rig!=null:p=proj(rig.root.position+Vector3.UP*rig.body.position.y)
 else:
  var height=0.
  if d.get("air",false) and not u[13]:
   height=Visuals.plane_height(Visuals.plane_approach(u[14])) if d.get("facility","")=="airport" else 2.5
  p=screen(Vector2(u[3],u[4]),height)
 var h=1.12 if u[1]=="president" else 1.05 if d.get("armor",false) or d.get("sea",false) else .86
 if d.get("b",false):
  var model=vis.lot(vis.model_for(u[1],vis.roster[int(u[2])].civ,int(u[2])),u[3],u[4])
  if model and model.get("flat",false):
   h=model.span*(model.anchor-.03)*1.1547
  else:h=d.size*.88
 if d.get("air",false) and d.get("facility","")=="airport" and not u[13]:
  h*=Visuals.air_growth(u[1])
 return [p,h*24.49*zoom]
func footprint(u):
 if u[1]=="gate":return Vector2(6,1) if int(u[14])%2 else Vector2(1,6)
 var d=db.types[u[1]]
 if u[1]=="airport" and vis.facing(u)%2:return Vector2(d.size,d.span)
 return Vector2(d.get("span",d.size),d.size)

const PICK_MIN=11.
const PICK_WIDE=21.

func pick_radius(u,d,rig):
 if d.get("sea",false) and rig and rig.has("length") and not d.get("buoy",false):
  return Visuals.naval_ring_radius(rig.length)
 var radius=PICK_WIDE if vis.lengths.has(u[1]) or d.get("armor",false) else 12.
 if d.get("air",false) and d.get("facility","")=="airport" and not u[13]:radius*=Visuals.air_growth(u[1])
 return radius

func hit(p,u,ground=null):
 var d=db.types[u[1]]
 if d.get("b",false):
  var point=at(p) if ground==null else ground
  if Diagonal.slope(u):
   for center in Diagonal.cells(u):
    var offset=(point-center).abs()
    if offset.x<=.5 and offset.y<=.5:return 499.+offset.length()
   return INF
  var rel=(point-Vector2(u[3],u[4])).abs()
  var extent=footprint(u)*.5
  if rel.x>extent.x or rel.y>extent.y:return INF
  return (499. if u[1]=="gate" else 500.)+rel.length()
 var shape=band(u)
 var r=(p-shape[0]+Vector2(0,shape[1]*.4)).length()
 return r if r<maxf(PICK_MIN,zoom*pick_radius(u,d,vis.objs.get(int(u[0])))) else INF
func visible_resource(id):
 if not nodes.has(id) or not vis.objs.has(id):return false
 var n=nodes[id]
 return not vis.visibility or vis.visibility.get_pixel(int(n[1]),int(n[2])).r>=.9

# Only reuse the existing ordered viewport index for a current immutable
# packet. A rig can persist or enter between culls; validate the entire
# presented subset and fall back to the original accepted row scan.
func pick_row_ids():
 var index=viewport_index
 if not index.valid or index.ready or view_dirty:return units
 if motion.frames.is_empty() or not is_same(motion.frames.back()[1],units):return units
 if not is_same(index.source,units) or not is_same(index.row_array,units_in_view) or index.members.size()!=units_in_view.size():return units
 if index.focus_at!=focus or index.size_at!=size or index.zoom_at!=zoom or index.seat_at!=session.get("seat",-1):return units
 if (vis.objs.size()+index.members.size())*2>=units.size():return units
 for id in vis.objs:
  if units.has(id)!=index.members.has(id):return units
 return index.members

func pick(p):
 var best=-1
 var score=INF
 # Screen X depends only on world X minus Z. Test that strip first
 # against the displayed rig, including interpolated ships and aircraft.
 # Leave a small margin for projection rounding at the map edges.
 var tile=at(p)
 var column=tile.x-tile.y
 var default_reach=maxf(PICK_MIN/zoom,PICK_WIDE)/20.+.001
 for id in pick_row_ids():
  var rig=vis.objs.get(id)
  if rig==null:continue
  var u=units[id]
  if u[1]=="fpv" and own(u):continue
  var d=db.types[u[1]]
  if not d.get("b",false):
   var reach=maxf(default_reach,pick_radius(u,d,rig)/20.+.001) if d.get("sea",false) or d.get("air",false) else default_reach
   # Crowd rigs only sync their root in band(). For those units test
   # the entire interpolated column range, including extrapolation.
   var moving=rig.get("place")
   if moving and moving.a!=null:
    var start=float(moving.a[3]-moving.a[4])
    var end=lerpf(start,float(moving.b[3]-moving.b[4]),1.4)
    if column<minf(start,end)-reach or column>maxf(start,end)+reach:continue
   else:
    var pos:Vector3=rig.root.position
    if absf(pos.x-pos.z-column)>reach:continue
  var f=hit(p,u,tile)
  if f<score:best=id;score=f
 if best==-1 and resource_grid:
  var depth=-INF
  var highest=-INF
  var ray_origin=Vector3(tile.x,0.,tile.y)+VIEW_OFFSET*6.
  for id in resource_grid.nearby((p-screen(Vector2.ZERO))/zoom,vis.detailed_nature):
   if not visible_resource(id):continue
   var n=nodes[id]
   # On this downward orthographic ray the highest intersection is
   # nearest. Keep the forgiving stem test for sprites and gaps in leaves.
   var surface=vis.resource_height(id,ray_origin,-VIEW_OFFSET)
   if surface>highest:
    highest=surface
    best=id
   if highest>-INF:continue
   var ground=Vector2(n[1],n[2])
   var base=screen(ground)
   var standing=n[5]==1 and (n.size()<7 or not n[6])
   var radius=zoom*(21 if standing else 14)
   if absf(p.x-base.x)>=radius:continue
   var height=.35 if n[5]!=1 else .16
   if standing:height=1.94 if n[3] in [4,5,6] else 1.52
   var top=screen(ground,height*n[4])
   var dist=p.distance_to(Vector2(base.x,clampf(p.y,top.y,base.y)))
   if dist>score or dist>=radius:continue
   # Two stems can overlap exactly. Prefer the nearer crown, independent
   # of which tree entered the camera first.
   if dist==score and base.y<=depth:continue
   score=dist
   depth=base.y
   best=id
 return best
# The narrow spaces between soldiers belong to their squad. Use displayed
# feet, and only when the ordinary model/resource picking found nothing.
func squad_ground_pick(p):
 var best=-1
 var distance=.64*20.*sqrt(2.)*zoom
 for id in units:
  var u=units[id]
  if not squad_of(u) or not own(u):continue
  var foot=band(u)[0]
  var d=((p-foot)*Vector2(1,2)).length()
  if d<distance:
   best=id
   distance=d
 return best

func clear_neutral_selection():
 if neutral_selection.is_empty():return
 neutral_selection={}
 dash_age=1.
 hud.queue_redraw()

func neutral_selection_row():
 if neutral_selection.is_empty() or page!="game" or not state or selected or survey or watch.clean() or state.get("reconnecting",false):return {}
 if not watch.on() and over():return {}
 if int(session.get("seat",-1))!=int(neutral_selection.seat):return {}
 return WildlifeInfo.selected_row(state.get("wild",[]),neutral_selection,vis.visibility)

func validate_neutral_selection():
 if not neutral_selection.is_empty() and neutral_selection_row().is_empty():clear_neutral_selection()

# Use the existing rendered pose only while its cell and actual report are
# in current sight. Wildlife rendering and harvesting remain unchanged.
func neutral_position(row):
 var point=Vector2(row.x,row.y)
 var animals=vis.get("animals")
 if animals!=null and animals.has(WildlifeInfo.identity(row)):
  var actor=animals[WildlifeInfo.identity(row)]
  if is_instance_valid(actor.node):
   var rendered=Vector2(actor.node.position.x,actor.node.position.z)
   if WildlifeInfo.visible_cell(rendered,vis.visibility):point=rendered
 return point

func neutral_marker_points(row):
 var point=neutral_position(row)
 var radius=1.18 if row.k=="cave" else .79 if row.k in ["horse","cow"] else .51
 var points=PackedVector2Array()
 for i in range(33):points.append(screen(point+Vector2.from_angle(i*TAU/32.)*radius))
 return points

func draw_neutral_selection():
 var row=neutral_selection_row()
 if row.is_empty() or showing_menu or deck.tree_open or results_tab>=0 or desk.page!="" or battle_book.opened:return
 var points=neutral_marker_points(row)
 hud.draw_polyline(points,Color("152019"),3.2,true)
 hud.draw_polyline(points,Color("c4ddaa"),1.65,true)

func choose(p,double=false):
 clear_neutral_selection()
 var id=pick(p)
 if id==-1:id=squad_ground_pick(p)
 var add=Input.is_key_pressed(KEY_SHIFT)
 if not add:selected=[]
 survey=0
 # Looking at a unit is looking in on its side.
 if watch.on() and units.has(id) and int(units[id][2])>=0:watch.follow(units[id][2])
 if not selected and not units.has(id):
  if nodes.has(id):survey=id
  else:
   for a in state.deposits:
    var delta=(at(p)-Vector2(a[0],a[1])).abs()
    if maxf(delta.x,delta.y)<1.5:
     survey=-floori(a[0])-vis.mapn*floori(a[1])
     break
  if survey:send({"op":"inspect","id":survey})
  elif not state.get("reconnecting",false) and not watch.clean() and (watch.on() or not over()):
   # Ordinary unit, squad, resource and bare oil picks keep precedence.
   # No command or survey packet is needed for this visible local row.
   # A visible carcass keeps its existing Food hover/harvest hit. Do not
   # reinterpret that click as selecting a nearby live animal underneath.
   var hit_wild=wildlife_at(p)
   var corpse_hit=not hit_wild.is_empty() and float(hit_wild.get("food",0))>0 and WildlifeInfo.visible_cell(Vector2(hit_wild.x,hit_wild.y),vis.visibility)
   var row={} if corpse_hit else WildlifeInfo.nearest(state.get("wild",[]),p,func(v):return screen(neutral_position(v),.58 if v.k=="cave" else .36),vis.visibility,zoom,true)
   if not row.is_empty():
    neutral_selection={"id":WildlifeInfo.identity(row),"kind":str(row.k),"seat":int(session.seat)}
    dash_age=1.
    hud.queue_redraw()
 if units.has(id):
  var u=units[id]
  if double and own(u):
   selected=owned_selection()
   var have=id_set(selected)
   var air=db.types[u[1]].get("air",false)
   var view=Rect2(Vector2.ZERO,size)
   for o in units.values():
    if o[1]!=u[1] or not own(o) or have.has(int(o[0])):continue
    # Use the same displayed aircraft position as box selection. During
    # takeoff and landing the actual height differs from cruise altitude.
    var visible=view.has_point(band(o)[0]) if air else on_screen(Vector2(o[3],o[4]),0)
    if visible or o[0]==id:selected.append(int(o[0]))
   whole_squads()
  elif selected.has(id):
   deselect(id)
  elif not add or own(u):
   if add and selected and (not own(one()) or db.types[one()[1]].get("b",false)!=db.types[u[1]].get("b",false) or db.types[u[1]].get("b",false) and u[1]!=one()[1]):selected=[]
   selected.append(id)
   whole_squads()
  if own(u):desk.cue.play(self,"select")
 refresh()
func pipe_point(j):
 return Vector2(int(j)%vis.mapn+.5,floori(j/float(vis.mapn))+.5)

# Only an explicit click on a break with builders can spend supplies.
# Minimap orders, attack orders and mixed army selections stay normal.
func pipe_gap(pt):
 if not state.breaks or place or attack or intent or choosing_rally or dragging or not selected:return []
 var j=floori(pt.x)+vis.mapn*floori(pt.y)
 if pt.x<0 or pt.x>=vis.mapn or pt.y<0 or pt.y>=vis.mapn:return []
 for gap in state.breaks:
  if not gap.has(float(j)):continue
  if selected.all(func(id):return units.has(id) and own(units[id]) and units[id][1] in ["worker","engineer"]):return gap
 return []

# Hold right-click over empty ground or a selected member to choose the
# facing of a game formation. A multi-entity drag also chooses its columns.
var squad_drag={}
var facing_serial=0

func facing_tokens()->Array:
 if not selected or not session.has("seat"):return []
 for id in selected:
  var u=units.get(id)
  if not u or not own(u) or u[7]==null or u[7]<=0 or db.types.get(u[1],{}).get("b",false) or u[1]=="fpv":return []
 var tokens=command_ids(selected)
 tokens.sort()
 # Ordinary individual orders remain immediate; a deployed squad is one
 # formation entity, and mixed movable selections may use an envelope.
 return [] if tokens.size()==1 and tokens[0]>0 else tokens

func selected_squad_token()->int:
 var tokens=facing_tokens()
 return int(tokens[0]) if tokens.size()==1 and tokens[0]<0 else 0

func facing_allowed():
 return (page=="game" and group_controls_allowed() and not battle_book.armed
  and not is_instance_valid(guide) and not is_instance_valid(deck.get("research_browser"))
  and not (place or attack or intent or choosing_rally or dragging or pan or minimoving))

# A turn begun on a selected actor stays at the existing group center.
# Each squad is one entity even if it has more members than other blocks.
func facing_center():
 var parts={}
 for id in selected:
  var u=units.get(id)
  if not u or not own(u):continue
  var token=-squad_of(u) if squad_of(u) else int(id)
  if not parts.has(token):parts[token]=[Vector2.ZERO,0]
  parts[token][0]+=Vector2(u[3],u[4])
  parts[token][1]+=1
 var pt=Vector2.ZERO
 for part in parts.values():pt+=part[0]/float(part[1])
 return pt/maxf(1.,parts.size())

func facing_heading(cursor)->int:
 var delta=at(cursor)-squad_drag.origin
 # Once the actual pointer has engaged a turn, returning toward the
 # anchor narrows the envelope without becoming an ordinary quick click.
 if cursor.distance_to(squad_drag.start)<9. or delta.length_squared()<.0001:return int(squad_drag.get("last_heading",-1))
 var heading=posmod(roundi(rad_to_deg(delta.angle())),360)
 squad_drag.last_heading=heading
 return heading

func facing_columns(cursor)->int:
 var count=squad_drag.tokens.size()
 if count<=1:return 1
 var reach=clampf(50.+15.*count,80.,230.)
 var spread=clampf((cursor.distance_to(squad_drag.start)-9.)/(reach-9.),0.,1.)
 return clampi(roundi(lerpf(1.,float(count),spread)),1,count)

func facing_what(heading,columns):
 return "unit@"+str(heading) if squad_drag.tokens.size()==1 else "unit@"+str(heading)+":"+str(columns)

func clear_facing_preview():
 squad_drag.hull=PackedVector2Array()
 squad_drag.hulls=[]
 squad_drag.points=PackedVector2Array()
 squad_drag.entities=[]
 squad_drag.emblems=[]
 squad_drag.emblem_cache={}
 squad_drag.preview_columns=0

func update_facing():
 if not facing_allowed() or facing_tokens()!=squad_drag.tokens:
  squad_drag={}
  return
 var heading=facing_heading(mouse)
 var columns=facing_columns(mouse)
 var now=Time.get_ticks_msec()
 squad_drag.heading=heading
 squad_drag.columns=columns
 if selected.size()!=squad_drag.count:
  squad_drag.count=selected.size()
  clear_facing_preview()
  squad_drag.request=0
  squad_drag.after=0
  squad_drag.retry=0
 # One pending local request, capped at 20 Hz. Refresh a held pose
 # twice a second for terrain changes or a newly available queue slot.
 if heading<0 or now<squad_drag.after:return
 if now<squad_drag.retry and (squad_drag.request or squad_drag.sent==heading and squad_drag.sent_columns==columns):return
 squad_drag.sent=heading
 squad_drag.sent_columns=columns
 facing_serial+=1
 squad_drag.request=facing_serial
 squad_drag.after=now+(200 if squad_drag.tokens.size()>DestinationEmblems.FULL_DETAIL_LIMIT else 50)
 squad_drag.retry=now+500
 var pt=squad_drag.point
 send({"op":"squadPreview","request":facing_serial,"data":{"kind":"go","what":facing_what(heading,columns),
  "ids":squad_drag.tokens,"x":roundi(pt.x*100),"y":roundi(pt.y*100),"queue":squad_drag.queued}})

func finish_facing(cursor):
 var drag=squad_drag
 var heading=facing_heading(cursor)
 var columns=facing_columns(cursor)
 var what=facing_what(heading,columns) if heading>=0 else formation+" "
 squad_drag={}
 if not facing_allowed() or facing_tokens()!=drag.tokens:return
 if cursor.x<0 or cursor.x>=size.x or cursor.y<32 or cursor.y>=size.y-panel_y or group_strip_contains(cursor) or city_view_strip_contains(cursor) or deck.hero_strip_contains(cursor):return
 if heading<0:
  # A quick click retains the original actor/ground context and the
  # modifier held at press. Never redirect a stale clicked actor.
  if drag.target:
   var u=units.get(int(drag.target))
   if not u or not own(u) or u[7]==null or u[7]<=0 or int(drag.target) not in selected:return
  send_move(drag.origin,drag.target,what,drag.queued)
 else:send_move(drag.point,0,what,drag.queued,drag.tokens)

func draw_facing():
 if squad_drag.heading<0:return
 var rim=Color("15170f",.88)
 var tint=Color("a4ffaf")
 # Between replies rotate only the latest footprint for the SAME width.
 # A new column count never displays the old layout as if it were current.
 if squad_drag.preview_columns==squad_drag.columns and squad_drag.has("center"):
  var turn=deg_to_rad(squad_drag.heading-squad_drag.angle)
  var center=squad_drag.center
  var project=func(pt):return screen(center+(pt-center).rotated(turn))
  for hull in squad_drag.hulls:
   var edge=PackedVector2Array()
   for pt in hull:edge.append(project.call(pt))
   if edge.size()>2:
    hud.draw_polyline(edge,rim,4.,true)
    hud.draw_polyline(edge,tint,1.8,true)
  # On dense selections the emblem renderer already batches every actual
  # point; avoid duplicating thousands of ordinary circles behind it.
  var dense_complete=squad_drag.emblems.size()>DestinationEmblems.FULL_DETAIL_LIMIT and squad_drag.emblems.size()==squad_drag.points.size()+squad_drag.hulls.size()
  if not dense_complete:
   for pt in squad_drag.points:
    var q=project.call(pt)
    hud.draw_circle(q,5.0*zoom,rim,true,-1.,true)
    hud.draw_circle(q,3.2*zoom,tint,true,-1.,true)
  DestinationEmblems.draw(hud,squad_drag.emblems,project,Rect2(0,32,size.x,size.y-panel_y-32),zoom,tint,1.,squad_drag.emblem_cache,[focus,size,zoom,panel_y,turn])
 var start=screen(squad_drag.point)
 var axis=screen(squad_drag.point+Vector2.from_angle(deg_to_rad(squad_drag.heading)))-start
 var tip=start+axis.normalized()*clampf(axis.length()*2.,32.,88.)
 var back=(start-tip).normalized()*10.
 var head=PackedVector2Array([tip+back.rotated(.58),tip,tip+back.rotated(-.58)])
 for width in [5.,2.]:
  var ink=rim if width>2. else tint
  hud.draw_line(start,tip,ink,width,true)
  hud.draw_polyline(head,ink,width,true)
 if squad_drag.tokens.size()>1:
  var caption="%d columns · %d rows"%[squad_drag.columns,ceili(float(squad_drag.tokens.size())/squad_drag.columns)]
  var font=ThemeDB.fallback_font
  var extent=font.get_string_size(caption,HORIZONTAL_ALIGNMENT_LEFT,-1,13)
  var label=Vector2(clampf(tip.x-extent.x*.5,6.,size.x-extent.x-6.),clampf(tip.y-12.,50.,size.y-panel_y-8.))
  hud.draw_rect(Rect2(label-Vector2(4,15),extent+Vector2(8,4)),rim)
  hud.draw_string(font,label,caption,HORIZONTAL_ALIGNMENT_LEFT,-1,13,tint)

# Wildlife IDs have their own space, including depleted-health carcasses.
# Ordinary terrain and unit picks continue to win over a neutral contact.
func wildlife_at(point):
 var best={}
 var distance=INF
 for v in state.get("wild",[]):
  var dead=float(v.get("food",0))>0
  var height=.13 if dead else .58 if v.k=="cave" else .36
  var hit=screen(Vector2(v.x,v.y),height).distance_to(point)
  if hit<distance and hit<(36 if v.k=="cave" else 20 if dead else 18)*zoom:
   best=v
   distance=hit
 return best

func field_order(pt,id,spread=false,queued=Input.is_key_pressed(KEY_SHIFT)):
 if selected and id<=0:
  var v=wildlife_at(screen(pt))
  if v:
   if float(v.get("food",0))>0:
    if selected.any(func(i):return units.has(i) and own(units[i]) and units[i][1]=="worker"):
     give("up","harvestWild",Vector2(v.x,v.y),int(v.id),0,false)
    else:deck.flash("Select villagers to harvest Food.")
   else:give("up","hunt",Vector2(v.x,v.y),int(v.id))
   return
 if spread and selected.any(func(i):return units.has(i) and units[i][1]=="worker" and own(units[i])):
  # A worker standing on a plot normally wins picking over the field.
  for u in units.values():
   if u[1]!="field" or not own(u):continue
   var delta=(pt-Vector2(u[3],u[4])).abs()
   if maxf(delta.x,delta.y)>=db.types.field.size*.5:continue
   if u[9]:
    deck.flash("Finish this field before assigning a crew.")
    return
   intent="farm"
   order(pt,int(u[0]))
   return
 var gap=pipe_gap(pt)
 if gap and not (units.has(id) and not own(units[id])):
  var center=pt.floor()+Vector2.ONE*.5
  give("up","patch",center,gap.size())
  return
 if facing_allowed():
  var tokens=facing_tokens()
  var member=units.get(id)
  var own_member=id>0 and id in selected and member and own(member) and member[7]!=null and member[7]>0
  if not tokens.is_empty() and (id==-1 or own_member):
   squad_drag={"tokens":tokens,"token":tokens[0] if tokens.size()==1 else 0,
    "point":facing_center() if own_member else pt,"origin":pt,"target":maxi(0,id),
    "start":mouse,"queued":queued,"heading":-1,"last_heading":-1,"columns":1,"count":selected.size(),
    "sent":-1,"sent_columns":0,"request":0,"after":0,"retry":0}
   clear_facing_preview()
   return
 order(pt,id)

func gathering_selection():
 return selected.all(func(i):return units.has(i) and own(units[i]) and units[i][1] in ["worker","hq"])

# Visible actor clicks retain the existing command ID; ground clicks are fixed.
func ability_target(pt,id):
 var v=units.get(id)
 if v and v[7]>0 and v[0]!=one()[0]:return [Vector2(v[3],v[4]),int(v[0])]
 return [pt,0]

func order(pt,id):
 if not selected or watch.on():return
 choosing_rally=false
 if intent in ["follow","guard"] and (not units.has(id) or not own(units[id])):
  deck.flash("Select a friendly unit to "+intent+".")
  return
 if not one() or not own(one()):return
 var visual_id=FantasyVFX.id_from_order(intent)
 if visual_id!="":
  var prophet=ProphetPaint.selected(self)
  var clicked=ability_target(pt,id)
  var why=ProphetPaint.target_reason(self,prophet,clicked[0])
  if why:deck.flash(why);return
  give("up",intent,clicked[0],clicked[1])
  intent=""
  return
 if intent in InvokerPaint.SPELLS:
  var inv=InvokerPaint.selected(self,"invoker")
  if not inv or not InvokerPaint.faith(inv):intent="";return
  var clicked=ability_target(pt,id)
  var why=InvokerPaint.target_reason(self,inv,intent,clicked[0])
  if why:deck.flash(why);return
  give("up",intent,clicked[0],clicked[1])
  intent=""
  return
 if intent=="airstrike":
  var hero=one()
  if hero[1]!="president":intent="";return
  var why=deck.strike_reason(hero)
  if why:deck.flash(why);intent="";return
  var clicked=ability_target(pt,id)
  var target:Vector2=clicked[0]
  if not target.is_finite() or target.x<1 or target.y<1 or target.x>=vis.mapn-1 or target.y>=vis.mapn-1:
   deck.flash("Choose a valid map point.")
   return
  give("up","airstrike",target,clicked[1])
  intent=""
  return
 # A point on the canopy projects onto ground several tiles behind the
 # trunk. Anchor gathering and HQ rallies, leaving movement orders alone.
 if nodes.has(id) and not intent and not attack and gathering_selection():
  pt=Vector2(nodes[id][1],nodes[id][2])
 send_move(pt,id,formation+" "+intent,Input.is_key_pressed(KEY_SHIFT))

# Ordinary ground-move feedback is local and provisional until the existing
# visibility-safe bridge preview arrives. This is not command acceptance.
const MOVE_PREVIEW_WAIT=2.0
func advance_order_marks(dt):
 for i in range(order_marks.size()-1,-1,-1):
  var mark=order_marks[i]
  if mark.get("awaiting_preview",false):
   mark.wait_age+=dt
   if mark.wait_age>=MOVE_PREVIEW_WAIT:order_marks.remove_at(i)
   else:mark.age=minf(.20,mark.age+dt)
  else:
   mark.age+=dt
   if mark.age>=.66:order_marks.remove_at(i)

func order_mark_alpha(mark):
 if mark.get("awaiting_preview",false):return .82
 var t=mark.age/.66
 return smoothstep(0.,.07,t)*(1.-smoothstep(.33,1.,t))

func send_move(pt,id,what,queued,ids_override=[]):
 var target=units.get(id)
 var hostile=target!=null and not friendly(target[2]) and not intent in ["bombard","mine"]
 order_serial+=1
 if not queued:order_marks.clear()
 if order_marks.size()>=4:order_marks.pop_front()
 var red=hostile or attack or intent in ["bombard","mine"] or intent.begins_with("sortie")
 var mark={"serial":order_serial,"point":pt,"age":0.,"points":PackedVector2Array(),
  "squads":[],"target":id if hostile else 0,"red":red}
 if id<=0 and not red and intent.is_empty():
  mark.tracks_preview=true
  mark.awaiting_preview=true
  mark.wait_age=0.
 order_marks.append(mark)
 if mark.get("awaiting_preview",false):hud.queue_redraw()
 give("go",what,pt,id,order_serial if id<=0 else 0,queued,ids_override)
 intent=""
 attack=false
func _unhandled_input(e):
 if is_instance_valid(local_playtest_panel):
  get_viewport().set_input_as_handled()
  return
 if is_instance_valid(hero_choice_modal):
  get_viewport().set_input_as_handled()
  return
 if page=="scenario":
  if is_instance_valid(scenario_editor):scenario_editor.key(e)
  return
 if is_instance_valid(guide):return
 if page=="game" and deck and is_instance_valid(deck.get("research_browser")):
  deck.research_browser.remaining_key(e)
  return
 if page=="hotkeys":return
 # Native text editing gets first refusal. Any remaining keys belong to
 # the finder or read-only journal, never to hotkeys, groups or field commands.
 if page=="game" and desk.page in ["build","journal"] and e is InputEventKey:
  if e.pressed and not e.echo:desk.key(e)
  return
 if page=="preset_details":
  if e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_ESCAPE:presets_ui()
  return
 if page=="share_setup":
  if e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_ESCAPE:presets_ui()
  return
 if page=="share_archive":
  if e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_ESCAPE:cancel_share_archive()
  return
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode==KEY_F11:
   get_window().mode=Window.MODE_WINDOWED if get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
  if e.keycode==KEY_F9:
   toggle_monitor()
   return
  if page=="inspect":
   if e.keycode==KEY_ESCAPE:home()
   elif e.keycode==KEY_SPACE:fire_demo()
   elif e.keycode==KEY_LEFT:cycle(-1)
   elif e.keycode==KEY_RIGHT:cycle(1)
   return
  if page=="lobby" and e.keycode==KEY_ESCAPE:
   if in_room():leave_room()
   else:leave()
   return
  if page in ["presets","handicaps"] and e.keycode==KEY_ESCAPE:setup_ui();return
  if page in ["setup","options"] and e.keycode==KEY_ESCAPE:save_profile();home();return
  if page=="model_table" and e.keycode==KEY_ESCAPE:home();return
  if page=="home" and menu_mode!="main" and e.keycode==KEY_ESCAPE:menu_mode="main";home();return
  if page!="game" or not state:return
  if chatting:return
  if results_tab>=0:
   match e.keycode:
    KEY_TAB,KEY_ESCAPE:show_results(-1)
    KEY_LEFT:show_results(posmod(results_tab-1,Results.TABS.size()))
    KEY_RIGHT:show_results((results_tab+1)%Results.TABS.size())
   return
  if not showing_menu and state.win!=-1 and e.keycode==KEY_TAB and desk.page!="scenario_objectives":show_results(0);return
  # A hidden panel must not respond to its old shortcuts. Keep only the
  # watcher controls, playback and camera movement while recording.
  if watch.clean():
   if e.keycode==KEY_ESCAPE:watch.toggle_cinematic();return
   if watch.hotkey(e):return
   if e.keycode in [KEY_SPACE,KEY_P]:flip()
   return
  if not showing_menu and desk.key(e):return
  if not showing_menu and not state.dead and state.win==-1:
   if e.keycode in [KEY_ENTER,KEY_KP_ENTER]:open_chat(e.shift_pressed);return
   if e.keycode==KEY_F2:deck.show_tree();return
   if e.keycode==KEY_F5:deck.toggle_nation();return
   if deck.tree_open:
    if e.keycode==KEY_ESCAPE:deck.toggle_tree()
    return
  if e.keycode==KEY_ESCAPE:
   if place or attack or choosing_rally or intent:set_place("")
   elif (selected or survey or not neutral_selection.is_empty()) and not showing_menu:selected=[];survey=0;clear_neutral_selection();refresh()
   else:menu()
   return
  if Hotkeys.matches(self,"hq",e) and over() and not showing_menu:
   if e.ctrl_pressed and state.win==-1:visit_objective()
   else:headquarters()
   return
  if showing_menu or over():return
  if watch.on() and watch.hotkey(e):return
  if not watch.on() and city_view_hotkey(e):return
  if can_turn(place) and e.keycode==KEY_R:turn_place();return
  if Hotkeys.matches(self,"hq",e) and e.ctrl_pressed and visit_objective():return
  if deck.hotkey(e):return
  var action_key=e.keycode
  if Hotkeys.matches(self,"hq",e):action_key=KEY_H
  elif Hotkeys.matches(self,"idle",e):action_key=KEY_I
  elif action_key in [KEY_H,KEY_I]:action_key=0
  match action_key:
   KEY_SPACE,KEY_P:flip()
   KEY_H:headquarters()
   KEY_I:select_all("idle")
   KEY_X:set_place("");attack=true
   KEY_O:show_vision=not show_vision
   KEY_B:select_all("workers")
   KEY_G:select_all("army")
   KEY_DELETE:
    delete_one()
    delete_held=0.
    delete_wait=.42
  # The number row by position too, so layouts that need Shift for digits work.
  var digit=-1
  for code in [e.keycode,e.physical_keycode]:
   if digit<0 and code>=KEY_0 and code<=KEY_9:digit=code
   elif digit<0 and code>=KEY_KP_0 and code<=KEY_KP_9:digit=KEY_0+code-KEY_KP_0
  if digit>=0:
   control_group(digit,e.ctrl_pressed or e.meta_pressed,e.shift_pressed)
   return
 if page not in ["game","inspect"] or showing_menu or chatting or results_tab>=0:return
 if page=="game" and place!="" and field_placement_suspended and e is InputEventMouse:return
 if e is InputEventMouseMotion:
  mouse=e.position
  if pan:
   if page=="inspect":spin+=e.relative.x*.009
   else:watch.manual();focus=at(size*.5-e.relative).clamp(Vector2.ZERO,Vector2.ONE*vis.mapn);move_camera()
  if minimoving:center_at(mini_click(mouse))
 if not e is InputEventMouseButton:return
 mouse=e.position
 if page=="game" and state and watch.clean():
  # The full window is the battlefield; there are no invisible panel hits.
  if e.button_index==MOUSE_BUTTON_MIDDLE:pan=e.pressed
  else:watch_click(e)
  return
 # Live, local group buttons are above the main panel; intercept before
 # Alt-click pings or ground commands. A drag released here still ends normally.
 if page=="game" and state and e.pressed and press_city_view_strip(e):return
 if page=="game" and state and e.pressed and press_group_strip(e):return
 if page=="game" and state and e.pressed and deck.press_hero_strip(e):return
 if page=="game" and state and not deck.tree_open and desk.mouse(e):return
 if page=="game" and deck.tree_open:
  if e.pressed:deck.press(e)
  return
 if e.button_index==MOUSE_BUTTON_MIDDLE or page=="inspect" and e.button_index==MOUSE_BUTTON_LEFT:pan=e.pressed
 if page=="game" and state and e.pressed and (mouse.y>=size.y-panel_y or mouse.y<32):
  if not over() or deck.on_map(mouse) and e.button_index==MOUSE_BUTTON_LEFT:deck.press(e)
  return
 if page=="game" and state and watch.on():
  watch_click(e)
  return
 if e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP]:
  if page=="inspect" or benchmark_available():
   zoom=clampf(zoom*(1.135 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .881),.12 if benchmark_available() else .45,FIELD_ZOOM*2. if benchmark_available() else 32.)
   move_camera()
  return
 if page!="game" or not state:return
 if not e.pressed and e.button_index==MOUSE_BUTTON_LEFT:
  minimoving=false
  finish_drag(e)
  return
 if not e.pressed:return
 if mouse.y<32 or state.dead or state.win!=-1:return
 if e.button_index==MOUSE_BUTTON_RIGHT:
  # An airfield launch button waits for a right-click on the destination.
  if intent.begins_with("sortie"):order(at(mouse),pick(mouse))
  elif place or attack or choosing_rally or intent:set_place("")
  else:field_order(at(mouse),pick(mouse),e.ctrl_pressed,e.shift_pressed)
 if e.button_index==MOUSE_BUTTON_LEFT:
  if place:
   if housing_planner(place) and e.ctrl_pressed:
    var v=snap_pos(at(mouse))
    if v.x>=0 and v.y>=0 and v.x<vis.mapn and v.y<vis.mapn:
     pipe_start=1+floori(v.x)+vis.mapn*floori(v.y)
     reset_preview()
    return
   if place in ["wall","reinforced","gate","pipe","road"]:
    var v=at(mouse)
    pipe_start=floori(v.x)+vis.mapn*floori(v.y)
    reset_preview()
    return
   place_build(snap_pos(at(mouse)),e.shift_pressed)
  elif choosing_rally or attack or intent:order(at(mouse),pick(mouse))
  elif e.double_click:choose(mouse,true)
  else:
   dragging=true
   origin=mouse
   # The corner stays on the ground while the camera moves.
   drag_from=at(mouse)
# Watching: drag the ground to move, click to look closer, wheel to zoom.
func watch_click(e):
 if e.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP]:
  if e.pressed and not watch.area().has_point(mouse):watch.wheel(e.button_index==MOUSE_BUTTON_WHEEL_UP)
 elif e.button_index==MOUSE_BUTTON_LEFT:
  if not e.pressed:
   minimoving=false
   if pan and mouse.distance_to(origin)<5 and not watch.clean():choose(mouse)
   pan=false
  elif watch.area().has_point(mouse):deck.press(e)
  else:
   pan=true
   origin=mouse
 elif e.button_index==MOUSE_BUTTON_RIGHT and e.pressed:
  selected=[]
  survey=0
  clear_neutral_selection()
  refresh()
# The left button is up: lay the line or take the units in the box.
func finish_drag(e):
 if pipe_start:
  if placement_preview_blocked() or deck.tree_open or over():
   cancel_placement_gesture()
   return
  # Over the panel at the edge of the screen the line ends at the last
  # ground in view, so a drag can go on for as long as the camera moves.
  place_build(snap_pos(at(on_field(mouse))),e.shift_pressed)
  return
 if dragging:
  dragging=false
  var corner=screen(drag_from)
  if mouse.distance_to(corner)<5:choose(mouse)
  else:
   select_box(Rect2(corner,mouse-corner).abs(),e.shift_pressed)
   refresh()

# Capture release even if a Control has moved under the pointer.
func facing_input(e)->bool:
 # Motion over native controls is consumed before _unhandled_input.
 # Still update the held gesture from the real global pointer event.
 if e is InputEventMouse:mouse=e.position
 if e is InputEventMouseMotion:
  # Latch on the actual event even if an outward-and-back drag happens
  # between render frames. Network preview requests remain frame-limited.
  squad_drag.heading=facing_heading(mouse)
  squad_drag.columns=facing_columns(mouse)
 if e is InputEventMouseButton:
  if e.button_index==MOUSE_BUTTON_RIGHT and not e.pressed:
   finish_facing(e.position)
   return true
  if e.pressed:squad_drag={}
 elif e is InputEventKey and e.pressed and not e.echo and e.keycode not in [KEY_SHIFT,KEY_W,KEY_A,KEY_S,KEY_D,KEY_UP,KEY_DOWN,KEY_LEFT,KEY_RIGHT]:
  squad_drag={}
  return e.keycode==KEY_ESCAPE
 return false

func _input(e):
 if page=="game" and place!="" and field_placement_suspended and e is InputEventMouse:return
 if is_instance_valid(local_playtest_panel):
  if local_playtest_panel.key(e):get_viewport().set_input_as_handled()
  return
 if is_instance_valid(hero_choice_modal):
  if hero_choice_modal.key(e):get_viewport().set_input_as_handled()
  return
 if squad_drag and facing_input(e):
  get_viewport().set_input_as_handled()
  return
 if is_instance_valid(guide):return
 if page=="game" and battle_book.input(self,e):
  get_viewport().set_input_as_handled()
  return
 if page=="game" and deck and is_instance_valid(deck.get("research_browser")) and deck.research_browser.global_key(e):
  get_viewport().set_input_as_handled()
  return
 if page=="hotkeys" and e is InputEventKey and (hotkey_capture!="" or e.keycode==KEY_ESCAPE):
  capture_hotkey(e)
  get_viewport().set_input_as_handled()
  return
 if page=="game" and desk.page=="journal" and e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_ESCAPE:
  desk.key(e)
  get_viewport().set_input_as_handled()
  return
 if page=="game" and desk.page=="build" and e is InputEventKey and e.pressed and not e.echo and (e.keycode==KEY_ESCAPE or desk.finder_shortcut(e)):
  desk.key(e)
  get_viewport().set_input_as_handled()
  return
 # Buttons light up under the pointer and answer keys at once.
 if not e is InputEventMouseMotion or deck and deck.tree_open or mouse.y<34. or mouse.y>=size.y-panel_y-40. or e.position.y>=size.y-panel_y-40.:dash_age=1.
 # Buttons keep pointer movement to themselves, so a drag reads it here.
 if page=="game" and e is InputEventMouse and (dragging or pipe_start):mouse=e.position
 if chatting and page=="game" and e is InputEventKey and e.pressed and e.keycode==KEY_ESCAPE:
  close_chat()
  get_viewport().set_input_as_handled()
  return
 if e is InputEventMouseButton and not e.pressed:
  if e.button_index==MOUSE_BUTTON_MIDDLE or page=="inspect":pan=false
  if e.button_index==MOUSE_BUTTON_LEFT:
   minimoving=false
   if get_viewport().gui_get_hovered_control()!=null:
    # Let go over a button: the drag still counts.
    if page=="game" and state:finish_drag(e)
    dragging=false
    pipe_start=0
    if watch.on():pan=false
func housing_caption(preview):
 var n=int(preview.get("count",0))
 var reason=preview.get("reason","")
 if reason=="overflow":return "Housing block limit: 16 sites. Drag a smaller area."
 if reason=="blocked":return "Housing block obstructed · No sites purchased"
 if reason=="supplies":return "Need supplies · %d Timber · %d Steel"%[int(preview.cost[1]),int(preview.cost[2]) if preview.cost.size()>2 else 0]
 if reason:return "Invalid housing block"
 var cost=preview.cost
 var prefix="Fog estimate · " if preview.get("uncertain",false) else ""
 return "%s%d sites · %d Timber · %d Steel"%[prefix,n,int(cost[1]),int(cost[2]) if cost.size()>2 else 0]

func line_price(preview):
 var count=preview.get("route",[]).size()
 if not count:return "No clear route"
 var prefix="Estimate in fog   ·   " if preview.get("uncertain",false) else ""
 return "%s%d section%s   /   %d timber   /   %d steel"%[prefix,count,"" if count==1 else "s",preview.cost[1],preview.cost[2]]

func pipeline_caption(preview):
 if not preview.has("pipeline"):return ""
 var result=preview.pipeline
 var status="No refinery link"
 if result.gain>0:
  status="%d new pump%s linked   ·   +%d Oil/s"%[result.pumps,"" if result.pumps==1 else "s",result.gain]
 elif result.pumps>0:status="Refinery linked   ·   Field depleted"
 elif result.linked:status="Refinery linked   ·   No extra oil"
 return status if preview.valid else "Need supplies   ·   "+status

# Ordinary civilian quotes report geometry, not affordability. Keep the
# server result intact and use the current visible stock only for this hint.
func ordinary_placement_shortage(site:Vector2):
 if pipe_start or not db.types.has(place) or db.types[place].get("category","")!="Economy" or state.get("god",false):return ""
 if check.get("check","")!=place or not check.get("valid",false) or Vector2(check.x,check.y)!=site:return ""
 var stock=state.get("stock",[])
 var price=deck.prices(db.types[place])
 if stock.size()<price.size():return ""
 var missing=[]
 for i in price.size():
  var need=ceili(float(price[i])-float(stock[i]))
  if need>0:missing.append("%d %s"%[need,db.res[i]])
 return ", ".join(missing)

func caption(txt,p,fs=16,c=LIGHT,width=-1):
 hud.draw_string(ThemeDB.fallback_font,p,txt,HORIZONTAL_ALIGNMENT_LEFT,width,fs,c)
func box(x,y,w,h,c):
 hud.draw_rect(Rect2(x,y,w,h),c)
# Marks a locked gate, for its owner and allies.
func padlock(p):
 hud.draw_circle(p,13.,Color("0a141ad8"))
 hud.draw_arc(p,13.,0.,TAU,28,GOLD,1.5,true)
 hud.draw_arc(p+Vector2(0,-2),4.,PI,TAU,14,GOLD,2.,true)
 box(p.x-6,p.y-2,12,9,GOLD)
# A subtle ground contact point preserves the selected aircraft's map
# reference without drawing a distracting vertical tether. Fade on touchdown.
func draw_plane_ground(plane:Vector2,ground:Vector2):
 var gap=ground.y-plane.y
 var fade=smoothstep(10.*zoom,32.*zoom,gap)
 if fade<=0.:return
 var radius=clampf(3.5*zoom,3.,6.)
 hud.draw_circle(ground,radius,Color(INK,.8*fade))
 hud.draw_circle(ground,radius-1.5,Color(LIGHT,.95*fade))

# Use the displayed pose so the crown follows motion between snapshots.
func draw_command_tanks():
 for number in state.commandTanks:
  var id=int(number)
  if not units.has(id) or not vis.objs.has(id):continue
  var shape=band(units[id])
  var p=shape[0]-Vector2(0,shape[1]+20.)
  hud.draw_circle(p,12.,Color("0a141ae8"))
  hud.draw_colored_polygon([p+Vector2(-8,-4),p+Vector2(-4,0),p+Vector2(0,-7),p+Vector2(4,0),p+Vector2(8,-4),p+Vector2(6,5),p+Vector2(-6,5)],GOLD)

func diamond(a,dim,color):
 var corners=[]
 for v in [Vector2(-1,-1),Vector2(1,-1),Vector2(1,1),Vector2(-1,1)]:corners.append(screen(a+dim*v*.5))
 hud.draw_colored_polygon(corners,Color(color,.18))
 corners.append(corners[0])
 hud.draw_polyline(corners,color,1.25,true)
# World anchors survive camera pans. Use the rendered pose for a moving
# target. Drop the tracking flash immediately if it leaves visibility.
# Cache one world-space footprint per squad at the confirmed destination.
# Eight rounded offsets per slot are enough for a clean, compact contour.
func squad_destination_hull(squad):
 var corners=PackedVector2Array()
 for slot in squad:
  var pt=Vector2(float(slot[0]),float(slot[1]))
  for j in 8:corners.append(pt+Vector2.from_angle(j*TAU/8.)*.38)
 return Geometry2D.convex_hull(corners)

func draw_order_mark(mark):
 var emblems=mark.get("emblems",[])
 # Old or partially populated local preview replies retain their existing
 # dots. Exact typed replies replace them with one class emblem per entity.
 var complete=not emblems.is_empty() and emblems.size()==mark.points.size()+mark.get("squads",[]).size()
 var t=mark.age/.66
 var alpha=order_mark_alpha(mark)
 var provisional=mark.get("awaiting_preview",false) or mark.get("preview_empty",false)
 var light=Color("fff2b0") if provisional else Color("ff6751") if mark.red else Color("a4ffaf")
 var tint=Color(light,alpha)
 var rim=Color("15170f",alpha*.84)
 var p=screen(mark.point)
 var radius=8.
 if mark.target:
  var target=units.get(mark.target)
  if target==null:return
  var d=db.types[target[1]]
  p=band(target)[0]
  if d.get("b",false):
   if Diagonal.slope(target):
    for center in Diagonal.cells(target):diamond(center,Vector2.ONE,tint)
    return
   var dim=footprint(target)
   var corners=PackedVector2Array()
   for v in [Vector2(-1,-1),Vector2(1,-1),Vector2(1,1),Vector2(-1,1),Vector2(-1,-1)]:
    corners.append(screen(Vector2(target[3],target[4])+v*(dim*.5+Vector2.ONE*(.05+.25*t))))
   hud.draw_polyline(corners,rim,4.,true)
   hud.draw_polyline(corners,tint,2.,true)
   return
  radius=23. if d.get("armor",false) or d.get("sea",false) or d.get("air",false) else 11.
 # Apply the 2:1 ground projection once for the whole group.
 hud.draw_set_transform(Vector2.ZERO,0,Vector2(1.,.5))
 var center=p*Vector2(1.,2.)
 var wave=(radius+(11. if mark.target else 20.)*(1.-pow(1.-t,3.)))*zoom
 hud.draw_arc(center,wave,0,TAU,44,rim,4.,true)
 hud.draw_arc(center,wave,0,TAU,44,tint,2.,true)
 if mark.target:
  for j in 4:
   var start=j*PI*.5-.41
   hud.draw_arc(center,radius*zoom,start,start+.82,10,Color("ffe6c4",alpha),2.6,true)
 else:
  if not complete:
   var dot=(3.4+1.3*(1.-t))*zoom
   for point in mark.points:
    var q=screen(point)
    if q.x< -10 or q.x>size.x+10 or q.y< -10 or q.y>size.y+10:continue
    q.y*=2.
    hud.draw_circle(q,dot+1.6,rim,true,-1.,true)
    hud.draw_circle(q,dot,tint,true,-1.,true)
  # Squad order feedback is one outlined formation footprint, not fifteen
  # individual command dots. Individual actors keep their normal markers.
  for hull in mark.get("squads",[]):
   var edge=PackedVector2Array()
   for pt in hull:edge.append(screen(pt)*Vector2(1,2))
   var fill=edge.duplicate()
   if fill.size()>3 and fill[0]==fill[-1]:fill.remove_at(fill.size()-1)
   if fill.size()>=3:hud.draw_colored_polygon(fill,Color(light,alpha*.10))
   hud.draw_polyline(edge,rim,4.,true)
   hud.draw_polyline(edge,tint,1.8,true)
  if not complete:hud.draw_circle(center,3.4*zoom,Color("ffffdf",alpha),true,-1.,true)
 hud.draw_set_transform(Vector2.ZERO)
 # World positions use the existing projection, but unit emblems stay
 # upright and square after the ground ellipse transform is reset.
 if not mark.target and not emblems.is_empty():
  if not mark.has("emblem_cache"):mark.emblem_cache={}
  DestinationEmblems.draw(hud,emblems,Callable(self,"screen"),Rect2(Vector2(0,32),Vector2(size.x,maxf(0.,size.y-panel_y-32.))),zoom,light,alpha,mark.emblem_cache,[focus,size,zoom,panel_y])

# All feet share the same projected radius. Reuse the sixteen offsets
# while the camera pans, even when soldiers stand on different bridge tiles.
var squad_rim=PackedVector2Array()
var rim_zoom=0.
var squad_edges={}

# Camera pans and a rigid march translate every foot by the same amount.
# Compare against the original sample so subpixel changes never accumulate.
func translated_squad_edge(saved,points:PackedVector2Array)->PackedVector2Array:
 var feet:PackedVector2Array=saved.feet
 if feet==points:return saved.edge
 if feet.size()!=points.size():return PackedVector2Array()
 var shift:=points[0]-feet[0]
 for i in range(1,feet.size()):
  # Allow a thousandth of a pixel for screen projection rounding.
  if (feet[i]+shift).distance_squared_to(points[i])>.000001:return PackedVector2Array()
 return Transform2D(0.,shift)*saved.edge

# Hover and inspection outline a squad without changing selection, orders
# or health bars. Only use members in the current visibility snapshot.
func squad_rings():
 var rings=[]
 # Keep just the last frame's visible groups. A new zoom changes both
 # the foot ellipse and whether the small-scale contour uses insets.
 var previous=squad_edges if rim_zoom==zoom else {}
 squad_edges={}
 # A queued CanvasItem draw can run after leave() clears the match.
 if not session.has("seat"):return rings
 var extra={}
 if units.has(hover) and squad_of(units[hover]) and hover not in selected:
  extra[Vector2i(int(units[hover][2]),squad_of(units[hover]))]=true
 for id in selected:
  var u=units.get(id)
  if u and not own(u) and squad_of(u):extra[Vector2i(int(u[2]),squad_of(u))]=true
 if not selected and not extra:return rings
 var radius=.38*20.*sqrt(2.)*zoom
 if rim_zoom!=zoom:
  rim_zoom=zoom
  squad_rim.resize(16)
  for i in 16:squad_rim[i]=Vector2.from_angle(i*TAU/16.)*Vector2(radius,radius*.5)
 var groups_by_id={}
 var ids=selected
 if extra:
  ids=selected.duplicate()
  var roster=displayed_squads()
  for sq in extra:
   for id in roster.get(sq,[]):
    if id not in selected:ids.append(id)
 for id in ids:
  var u=units.get(id)
  if not u or not squad_of(u):continue
  var sq=Vector2i(int(u[2]),squad_of(u))
  if not groups_by_id.has(sq):groups_by_id[sq]=PackedVector2Array()
  var rig=vis.objs.get(id)
  var p=rig.get("place") if rig else null
  var foot=Vector2(u[3],u[4])
  var height=0.
  if p and p.a!=null:
   # Match step_place in the soldier batch, including short extrapolation.
   var t=clampf((vis.crowd.clock-p.t0)/maxf(p.t1-p.t0,.001),0.,1.4)
   foot=Vector2(lerpf(p.a[3],p.b[3],t),lerpf(p.a[4],p.b[4],t))
   height=p.ground1
  elif rig:
   var pos=rig.root.position
   foot=Vector2(pos.x,pos.z)
   height=pos.y
  groups_by_id[sq].append(screen(foot,height))
 # Cull only whole groups. Even if no foot is onscreen the perimeter
 # can still cross the view. Allow for the radius and the outer stroke.
 var view=Rect2(Vector2.ZERO,size).grow(radius+3.)
 for sq in groups_by_id:
  var points:PackedVector2Array=groups_by_id[sq]
  var bounds=Rect2(points[0],Vector2.ZERO)
  for pt in points:bounds=bounds.expand(pt)
  if not view.intersects(bounds,true):continue
  var saved=previous.get(sq)
  if saved:
   var translated:=translated_squad_edge(saved,points)
   if not translated.is_empty():
    squad_edges[sq]=saved
    rings.append(translated)
    continue
  # Only the outermost centers can contribute to the rounded envelope.
  var outer=Geometry2D.convex_hull(points) if points.size()>2 else points
  var edge=PackedVector2Array()
  var count=outer.size()
  if count>1 and outer[0]==outer[-1]:count-=1
  for i in count:
   for offset in squad_rim:edge.append(outer[i]+offset)
  var outline=squad_outline(Geometry2D.convex_hull(edge),points,radius)
  squad_edges[sq]={"feet":points,"edge":outline}
  rings.append(outline)
 return rings

# Follow the outside arcs of adjacent feet. Pull the long tangents inward
# slightly between boots, never farther than the nearest foot allows.
# Even when the squad opens up, this stays a single closed outline.
func squad_outline(hull:PackedVector2Array,feet:PackedVector2Array,radius:float)->PackedVector2Array:
 if feet.size()<2 or radius<6.:return hull
 var edge=PackedVector2Array()
 var stretch:=Vector2(1.,2.)
 var centers:=Transform2D(Vector2.RIGHT,Vector2.DOWN*2.,Vector2.ZERO)*feet
 for i in range(1,hull.size()):
  edge.append(hull[i-1])
  var a:=hull[i-1]*stretch
  var line:=hull[i]*stretch-a
  var length:=line.length()
  if length<radius*.7:continue
  var normal:=line.orthogonal()/length
  if normal.dot(centers[0]-a)<0:normal=-normal
  var steps:=mini(64,ceili(length/(radius*.32)))
  for j in range(1,steps):
   var p:=a+line*(float(j)/steps)
   var nearest:=radius*radius*1.5
   for foot:Vector2 in centers:nearest=minf(nearest,p.distance_squared_to(foot))
   var inset:=clampf(sqrt(nearest)-radius,0.,radius*.21)
   edge.append((p+normal*inset)/stretch)
 edge.append(hull[-1])
 return edge

# Match the single card in the panel. Never combine a mixed selection
# or let an inspected enemy contribute sight or attack information.
func selected_squad_points()->PackedVector2Array:
 var points:=PackedVector2Array()
 if selected.size()<2 or not session.has("seat"):return points
 var first=one()
 if not first or not own(first) or not squad_of(first):return points
 var sq=squad_of(first)
 for id in selected:
  var u=units.get(id)
  if not u or squad_of(u)!=sq or not own(u):return PackedVector2Array()
  points.append(Vector2(u[3],u[4]))
 return points

# A nearby soldier covers an interval of this soldier's range circle.
# Draw just the gaps between covered intervals, including across angle 0.
# This leaves genuine gaps open when a formation splits around a barrier.
func squad_range_arcs(points:PackedVector2Array,radius:float)->Array[Vector4]:
 var arcs:Array[Vector4]=[]
 if radius<=0.:return arcs
 for i in points.size():
  var p:=points[i]
  var covered:Array[Vector2]=[]
  var duplicate:=false
  for j in points.size():
   if i==j:continue
   var delta:=points[j]-p
   if delta==Vector2.ZERO:
    if j<i:
     duplicate=true
     break
    continue
   var distance:=delta.length()
   if distance>=2.*radius:continue
   var half_angle:=acos(distance/(2.*radius))
   var start:=fposmod(delta.angle()-half_angle,TAU)
   var end:=start+2.*half_angle
   covered.append(Vector2(start,minf(end,TAU)))
   if end>TAU:covered.append(Vector2(0.,end-TAU))
  if duplicate:continue
  covered.sort_custom(func(a,b):return a.x<b.x)
  var cursor:=0.
  for span in covered:
   if span.x>cursor+.00001:arcs.append(Vector4(p.x,p.y,cursor,span.x))
   cursor=maxf(cursor,span.y)
  if cursor<TAU-.00001:arcs.append(Vector4(p.x,p.y,cursor,TAU))
 return arcs

# Cache world angles so panning and zooming only reproject the arcs.
var squad_reach={}
func squad_range_overlay():
 if not show_vision:return {}
 var points:=selected_squad_points()
 if points.is_empty():return {}
 var u=one()
 var sight=float(u[27])
 var reach=float(deck.spec(u[1],int(session.players[int(u[2])].civ)).range)
 if not squad_reach or squad_reach.points!=points or squad_reach.sight!=sight or squad_reach.reach!=reach:
  squad_reach={"points":points,"sight":sight,"reach":reach,
   "white":squad_range_arcs(points,sight),"gold":squad_range_arcs(points,reach)}
 return squad_reach

func draw_squad_arcs(arcs,radius,tint,width):
 for arc in arcs:
  # screen() rotates the ground by 45 degrees before halving Y.
  var center=screen(Vector2(arc.x,arc.y))*Vector2(1,2)
  var samples=1+ceili((arc.w-arc.z)*128./TAU)
  hud.draw_arc(center,28.284*zoom*radius,arc.z+PI/4.,arc.w+PI/4.,samples,tint,width,true)

func squad_route(u):
 return state.get("squadRoutes",{}).get(str(squad_of(u))) if own(u) else null

func draw_squad_ranges():
 var overlay=squad_range_overlay()
 if not overlay:return
 hud.draw_set_transform(Vector2.ZERO,0,Vector2(1,.5))
 draw_squad_arcs(overlay.white,overlay.sight,Color("ecf4e696"),1.35)
 draw_squad_arcs(overlay.gold,overlay.reach,Color("ffcf7396"),1.45)
 hud.draw_set_transform(Vector2.ZERO)
 var route=squad_route(one())
 if not route:return
 # A split formation can still agree on future turns. Leave the first
 # dot disconnected until everyone shares the same active leg again.
 var anchor=null
 if route.via!=null:
  var center:=Vector2.ZERO
  for point in overlay.points:center+=point
  anchor=screen(Vector2(route.via[0],route.via[1]))
  waypoint_line(screen(center/overlay.points.size()),anchor)
  hud.draw_circle(anchor,5,GOLD,false,1.8,true)
 draw_waypoints(anchor,route.turns)

func waypoint_line(start,finish):
 if start.is_equal_approx(finish):return
 if not Rect2(Vector2.ZERO,size).grow(2).intersects(Rect2(start,finish-start).abs(),true):return
 hud.draw_dashed_line(start,finish,GOLD,1.2,7.)

func draw_waypoints(anchor,turns):
 for v in turns:
  var to=screen(Vector2(v[0],v[1]))
  if anchor!=null:waypoint_line(anchor,to)
  hud.draw_circle(to,4,GOLD)
  anchor=to

func draw_squad_floor():
 for edge in squad_rings():
  if edge.size()<3:continue
  squad_floor.draw_polyline(edge,Color("15241d99"),3.5,true)
  squad_floor.draw_polyline(edge,Color("fffff3ed"),1.6,true)

# Keep the same field geometry and colours as the instanced marks shader.
func field_health_bar(p:Vector2,w:float,elevation:float,share:float,owner_color=null):
 var height=HealthDisplay.field_height(high_contrast_health)
 var t=(p-Vector2(w*.5,elevation+2+height)).round()
 box(t.x-1,t.y-1,w+2,height+2,Color("131814"))
 box(t.x,t.y,w,height,HealthDisplay.field_empty(high_contrast_health))
 box(t.x,t.y,w*clampf(share,0.,1.),height,HealthDisplay.field_fill(high_contrast_health))
 # Another seat's colour shows as a small tab at the bar's left end.
 if owner_color!=null:box(t.x-4,t.y-1,3,height+2,owner_color)

# Borrow the crowd's membership only for this draw. Input or a packet can
# still change the selection after the crowd update and before paint().
func field_selection_marks():
 if selected.size()<=16 or vis.objs.size()<=16:return selected
 if vis.crowd is Crowd and selected==vis.crowd.picked_ids:return vis.crowd.picked
 return id_set(selected)

func paint():
 if not db or page=="model_table":return
 if page in ["home","lobby","loading","setup","options","presets","share_setup","handicaps","hotkeys"]:
  var r=maxf(size.x/1672.,size.y/941.)
  var extent=Vector2(1672,941)*r
  hud.draw_texture_rect(vis.textures.cover,Rect2((size-extent)*.5,extent),false)
  box(0,0,size.x,size.y,Color("09162535"))
  if page=="home":
   for j in 24:box(0,j*6,size.x,6,Color(0,0,0,.42*(1.-j/24.)))
   draw_home()
  elif page=="setup" or in_room():draw_match_lobby()
  elif page=="lobby":
   box(0,0,size.x,size.y,Color("050b12c0"))
   lobby_panel(Rect2(16,LOBBY_TOP,size.x-32,size.y-LOBBY_TOP-LOBBY_BOTTOM))
  elif page in ["presets","share_setup"]:
   box(0,0,size.x,size.y,Color("050b12a8"))
   lobby_panel(Rect2(size.x*.5-406,size.y*.5-244,812,488))
  elif page=="handicaps":
   box(0,0,size.x,size.y,Color("050b12a8"))
   lobby_panel(Rect2(size.x*.5-340,size.y*.5-240,680,480))
  elif page=="hotkeys":
   box(0,0,size.x,size.y,Color("050b12a8"))
   lobby_panel(Rect2(size.x*.5-346,size.y*.5-260,692,520))
  elif page=="options":
   box(0,0,size.x,size.y,Color("050b12a8"))
   var o=Rect2(size.x*.5-300,size.y*.5-256,600,512)
   box(o.position.x,o.position.y,o.size.x,o.size.y,Color("101b22f4"))
   hud.draw_rect(o.grow(-2),GOLD,false,1.)
   hud.draw_rect(o.grow(-7),Color("8a7249"),false,1.)
  else:
   box(0,size.y/2-37,size.x,74,INK)
   caption(status if status else "Preparing battlefield…",Vector2(70,size.y/2+7),19,GOLD)
  return
 if page=="inspect":
  box(0,0,size.x,4,GOLD)
  for i in range(-8,9):
   for s in [1,-1]:
    var pt=screen(Vector2.ZERO)+Vector2(0,i*zoom*10)
    hud.draw_line(pt-Vector2(1800,s*900),pt+Vector2(1800,s*900),Color("76a0b513"),1.)
  show_fx()
  return
 if not state:return
 if watch.clean():
  paint_clean_watch()
  return
 var team=int(session.seat)
 draw_neutral_selection()
 if survey and state.inspection and state.inspection[0]==survey:
  var info=state.inspection
  if state.has("surveyPatch"):
   for id in state.surveyPatch.ids:
    if int(id)==survey or not nodes.has(int(id)):continue
    var source=nodes[int(id)]
    var pt=screen(Vector2(source[1],source[2]))
    hud.draw_circle(pt,3.5,INK)
    hud.draw_circle(pt,2.,GOLD)
  diamond(Vector2(info[4],info[5]),Vector2.ONE*(3. if survey<0 else 1.),Color("ffe7a0"))
 for a in state.deposits:
  var v=Vector2(a[0],a[1])
  if not on_screen(v,60):continue
  var pt=screen(v)+Vector2(0,-30*zoom)
  # The field itself is drawn on the ground; this tag only carries the reserve.
  box(pt.x-34,pt.y-12,68,24,INK)
  deck.symbol(3,Rect2(pt.x-32,pt.y-10,20,20))
  caption(str(int(a[2])) if a[2]>0 else "%d / s"%ceili(state.gathering.oil*.25),pt+Vector2(-9,5),13,GOLD if a[2]>0 else Color("ff9675"))
 var repair_gap=[]
 var over_field=mouse.y>=32 and mouse.y<size.y-panel_y and not showing_menu and not deck.tree_open and not group_strip_contains(mouse) and not city_view_strip_contains(mouse) and not deck.hero_strip_contains(mouse)
 if state.breaks and over_field:
  if not units.has(hover) or own(units[hover]):repair_gap=pipe_gap(at(mouse))
 # Hover is sampled less often than drawing. Recheck sight before marking
 # a target, and let an explicit pipeline repair take priority.
 if over_field and not repair_gap and not dragging and not place and not intent and not attack:
  if hover!=survey and visible_resource(hover) and (not selected or gathering_selection()):
   diamond(Vector2(nodes[hover][1],nodes[hover][2]),Vector2.ONE,GOLD)
 for gap in state.breaks:
  var tint=GOLD if gap==repair_gap else Color("ff7850")
  for j in gap:
   var v=pipe_point(j)
   if on_screen(v,30):
    diamond(v,Vector2.ONE,tint)
    caption("×",screen(v)+Vector2(-7,6),21,tint)
 draw_squad_ranges()
 var marked=field_selection_marks()
 for id in vis.objs:
  if not units.has(id):continue
  var u=units[id]
  if u.size()>34 and u[34] is Dictionary:battle_book.status(self,u)
  if u[1]=="gate" and u.size()>34 and u[34] and u[34].locked:padlock(screen(Vector2(u[3],u[4]))-Vector2(0,34*zoom))
  var sel=id in marked
  if not sel and id!=hover and u[7]>=u[8] and u[9]==0:continue
  var d=db.types[u[1]]
  # The batches carry the bars and rings of soldiers and vehicles.
  var batched=vis.crowd!=null and vis.crowd.marks_unit(id)
  # Selection is the authority for health bars. Crowd batching only changes
  # the mesh draw, so a selected enemy still gets a bar even when its rig is
  # rendered by the instanced crowd.
  var draw_health=HealthDisplay.should_draw_field_bar(sel,batched)
  if batched and not (sel and (draw_health or u[19] or selected.size()==1 and own(u) and (show_vision or intent=="airstrike" or u.size()>34 and u[34] is Dictionary and u[34].has("abilityOrder")))):continue
  var pp=band(u)
  var p=pp[0]
  var ground=plane_ground(u) if sel else null
  if ground!=null:draw_plane_ground(p,ground)
  var b=d.get("b",false)
  if b and not u[9] and u[7]<u[8]*.65 and not d.get("surface",false) and u[1]!="field":
   building_damage(u,vis.objs[id],d.size)
  if sel and selected.size()==1 and own(u) and (show_vision or intent=="airstrike"):
   var anchor=ground if ground!=null else screen(Vector2(u[3],u[4]))
   hud.draw_set_transform(anchor,0,Vector2(1,.5))
   hud.draw_arc(Vector2.ZERO,28.284*zoom*u[27],0,TAU,128,Color("ecf4e696"),1.35,true)
   if d.get("range",0)>0:hud.draw_arc(Vector2.ZERO,28.284*zoom*deck.spec(u[1],int(session.players[int(u[2])].civ)).range,0,TAU,100,Color("ffcf7396"),1.45,true)
   if show_vision and intent!="airstrike":deck.hero_support_ring(u,zoom)
   hud.draw_set_transform(Vector2.ZERO)
   if u[30]:draw_waypoints(anchor,u[30])
  if (sel or id==hover) and not batched and not squad_of(u):
   if b:
    if Diagonal.slope(u):
     for center in Diagonal.cells(u):diamond(center,Vector2.ONE,Color("f5efd995"))
    else:diamond(Vector2(u[3],u[4]),footprint(u),Color("f5efd995"))
   else:
    hud.draw_set_transform(p,0,Vector2(1,.5))
    var radius=23. if d.get("armor",false) or d.get("sea",false) else 10.
    if d.get("sea",false) and not d.get("buoy",false):radius=Visuals.naval_ring_radius(vis.objs[id].get("length",0.))
    hud.draw_arc(Vector2.ZERO,zoom*radius,0,TAU,48 if d.get("sea",false) else 32,Color("fffff3e0"),1.32,true)
    hud.draw_set_transform(Vector2.ZERO)
  if draw_health:
   var w=clampf((23 if not b else d.size*14)*zoom,19,97)
   var owner_color=null if own(u) else vis.palette[clampi(int(u[2]),0,vis.palette.size()-1)]
   field_health_bar(p,w,pp[1],float(u[7])/maxf(1.,u[8]),owner_color)
  if sel and u[19]:
   var end=screen(Vector2(u[19][0],u[19][1]))
   hud.draw_dashed_line(ground if ground!=null else p,end,GOLD,1.,6.)
   hud.draw_circle(end,5,GOLD)
  if sel and own(u) and u.size()>34 and u[34] is Dictionary and u[34].has("abilityOrder"):
   var pending=u[34].abilityOrder
   var target=screen(Vector2(pending.x,pending.y))
   hud.draw_dashed_line(ground if ground!=null else p,target,GOLD,1.5,8.)
   hud.draw_arc(target,7.,0.,TAU,24,GOLD,1.8,true)
 if state.has("hill"):
  var objective=state.hill
  var radius=objective.radius*sqrt(2.)*20.*zoom
  draw_hill(hud,screen(Vector2(objective.x,objective.y)),radius,radius*.5,false)
 if state.has("commandTanks"):draw_command_tanks()
 unit_effect_paint.draw(self)
 InvokerPaint.draw(self,over_field)
 ProphetPaint.draw(self,over_field)
 show_fx()
 for mark in order_marks:draw_order_mark(mark)
 if squad_drag:draw_facing()
 if over_field and hover<=0 and not (dragging or place or intent or attack or squad_drag):
  var v=wildlife_at(mouse)
  if v and float(v.get("food",0))>0:
   var label_pos=Vector2(clampf(mouse.x+15,6.,size.x-175.),clampf(mouse.y-50,36.,size.y-panel_y-47.))
   box(label_pos.x,label_pos.y,169,43,Color("101b22ed"))
   deck.symbol(0,Rect2(label_pos+Vector2(5,2),Vector2(22,22)))
   var amount=float(v.food)
   var shown=str(int(amount)) if amount==floor(amount) else "%.1f"%amount
   caption("%s  ·  %s Food"%[str(v.k).capitalize(),shown],label_pos+Vector2(29,17),12,GOLD)
   caption("Right-click with villagers",label_pos+Vector2(7,35),12,LIGHT)
 if dragging:
  var corner=screen(drag_from)
  hud.draw_rect(Rect2(corner,mouse-corner).abs(),LIGHT,false,1.)
 var placement_shortage=""
 if place and (pipe_start or mouse.y>=32 and mouse.y<size.y-panel_y and not deck.hero_strip_contains(mouse)):
  var d=db.types[place]
  var s=snap_pos(at(on_field(mouse) if pipe_start else mouse))
  var ok=check.valid if check and s==Vector2(check.x,check.y) else null
  if place=="road" and unified_roads() and not RoadCorridorView.matches(check,s,pipe_start):ok=null
  var estimate=ok and check.get("uncertain",false)
  placement_shortage=ordinary_placement_shortage(s)
  var caution=estimate or not placement_shortage.is_empty()
  var tint=Color("c4d2dc") if ok==null else (GOLD if caution else (Color("71f890") if ok else Color("ff6550")))
  if housing_planner(place) and pipe_start:
   var spots=housing_centers(s)
   var quoted=check.get("spots",[]) if check and s==Vector2(check.x,check.y) else []
   for j in spots.size():
    var answer=quoted[j].valid if j<quoted.size() else null
    var doubtful=answer==true and (not ok or estimate)
    var color=Color("c4d2dc") if answer==null else (Color("ff6550") if not answer else GOLD if doubtful else Color("71f890"))
    diamond(spots[j],Vector2.ONE*d.size,color)
    deck.ghost(spots[j],answer,doubtful)
  elif place!="gate" or not check.get("route",[]):diamond(s,Vector2(d.size,d.span) if can_turn(place) and place_turn%2 else Vector2(d.get("span",d.size),d.size),tint)
  if housing_planner(place) and pipe_start:pass
  elif place=="road" and unified_roads():RoadCorridorView.draw(self,check,s,pipe_start,tint,ok)
  elif place in ["wall","reinforced","gate","pipe","road"]:
   for j in check.get("route",[]):
    # A road plate is two tiles wide and lies around the corner of its cell.
    var wide=int(d.size)
    var lift=.5 if wide==1 else 0.
    diamond(Vector2(int(j)%vis.mapn+lift,floori(j/float(vis.mapn))+lift),Vector2.ONE*wide,tint)
  else:deck.ghost(s,ok,caution)
 var note="Reconnecting…" if state.reconnecting else ("Place "+deck.name_for(place)+("    /    R to turn it" if can_turn(place) else "")+"    /    Shift to repeat" if place else "Choose rally point" if choosing_rally else deck.name_for(intent)+"   /   Right-click a destination" if intent.begins_with("sortie") else intent.capitalize()+"   /   Choose a target" if intent else "Choose attack destination" if attack else "Paused    /    Space to resume" if state.pause else state.note)
 if not state.reconnecting and FantasyVFX.id_from_order(intent)!="" and not chatting and desk.page=="" and results_tab<0:
  var prophet=ProphetPaint.selected(self)
  var why=ProphetPaint.target_reason(self,prophet,at(on_field(mouse)))
  note=why if why else FantasyVFX.name_for(FantasyVFX.id_from_order(intent))+" · Test spell · Left-click ground · Esc cancels"
 if not state.reconnecting and intent in InvokerPaint.SPELLS and not chatting and desk.page=="" and results_tab<0:
  var inv=InvokerPaint.selected(self,"invoker")
  if inv and InvokerPaint.faith(inv):
   var f=InvokerPaint.faith(inv)
   var why=InvokerPaint.target_reason(self,inv,intent,at(on_field(mouse)))
   note=why if why else "%s · %d Faith · Left-click %s · Esc cancels"%[InvokerPaint.NAMES[intent],int(f.options[intent].cost),"water" if f.options[intent].get("water",false) else "ground"]
 if not state.reconnecting and place in ["wall","reinforced","gate","pipe","road"]:
  note="Drag from pump to refinery   /   Click to repair a gap" if place=="pipe" else "Click a wall or drag to align a six-tile gate" if place=="gate" else "Drag a road   /   Shift to add bends   /   Connect market edges" if place=="road" else "Drag straight or diagonally   /   Shift to repeat"
 if not state.reconnecting and place=="road" and unified_roads():note="Drag road · water becomes a bridge · Shift to queue"
 if place and not state.reconnecting:
  if place=="road" and unified_roads():
   var site=snap_pos(at(on_field(mouse) if pipe_start else mouse))
   note=RoadCorridorView.caption(check) if RoadCorridorView.matches(check,site,pipe_start) else "Checking road and bridge sections…"
  elif housing_planner(place) and pipe_start:
   var spots=housing_centers(snap_pos(at(on_field(mouse))))
   if spots.is_empty():note="Housing block limit: 16 sites. Drag a smaller area."
   elif not check or not check.has("spots") or Vector2(check.x,check.y)!=snap_pos(at(on_field(mouse))):note="Checking %d housing sites…"%spots.size()
   else:note=housing_caption(check)
  elif not check:note="Checking site…"
  elif pipe_start or check.has("pipeline"):note=line_price(check)
  elif check.get("check","")==place and not check.get("valid",false):
   note={"oil":"Place a pump directly on a marked oil reserve.","port":"Choose a clear shoreline with room for ships.","dock":"Choose a clear shoreline with room for ships.","airport":"Clear the entire runway or press R to rotate."}.get(place,"Site blocked. Check the terrain, resources and structures.")
  elif placement_shortage:
   note=("Estimate in fog · " if check.get("uncertain",false) else "")+"Need "+placement_shortage+" · "+deck.name_for(place)
  elif check.get("uncertain",false) and check.get("valid",false):note="Estimate in fog   ·   Scout to confirm placement"
 if repair_gap:
  var cost=db.types.pipe.prices[int(session.players[session.seat].civ)]
  var n=repair_gap.size()
  var action="Right-click to repair" if state.stock[1]>=n*cost[1] and state.stock[2]>=n*cost[2] else "Need supplies"
  note="%s   ·   %d pipe%s   ·   %d Timber   %d Steel"%[action,n,"s" if n!=1 else "",n*cost[1],n*cost[2]]
 var forecast=pipeline_caption(check) if place=="pipe" and not state.reconnecting else ""
 var mixed_note=place=="road" and unified_roads() and not state.reconnecting
 if mixed_note:
  var site=snap_pos(at(on_field(mouse) if pipe_start else mouse))
  if RoadCorridorView.matches(check,site,pipe_start):forecast=RoadCorridorView.cost(check,db.res)
 var extra=22 if forecast else 0
 if not note and state.has("commandFocus") and state.tick<150 and not watch.on() and not over():note="Regicide   ·   %s finds your command tank"%Hotkeys.label(self,"hq",Hotkeys.CTRL)
 if state.has("wonder"):draw_wonders(not note.is_empty())
 if note:
  # A mixed quote has three resource prices instead of the old two. Keep
  # the full actual line readable at the ordinary native viewports.
  var note_width=minf(size.x-24.,maxf(470.,ThemeDB.fallback_font.get_string_size(forecast,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x+30.)) if mixed_note else 470.
  if placement_shortage and not mixed_note:note_width=minf(size.x-24.,maxf(note_width,ThemeDB.fallback_font.get_string_size(note,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x+30.))
  box(12,42,note_width,34+extra,INK)
  caption(note,Vector2(23,65),15,GOLD,note_width-20.)
  if forecast:caption(forecast,Vector2(23,86),14,LIGHT,note_width-20.)
 if state.get("god",false):
  box(12,78+extra,205,24,INK)
  caption("GOD MODE" if session.online else "GOD MODE   ·   Solo",Vector2(22,95+extra),14,GOLD)
 if chatting and desk.channel:
  box(12,size.y-panel_y-72,180,22,INK)
  caption("TEAM ONLY",Vector2(21,size.y-panel_y-56),13,Color("88e2b9"))
 if state.get("chat",[]):draw_chat(105+extra)
 draw_strategic(not note.is_empty())

# Cinematic view still shows the battlefield's actual smoke, impact and
# explosion effects; only the informational overlay and controls disappear.
func paint_clean_watch():
 unit_effect_paint.draw(self,false)
 for id in vis.objs:
  var u=units.get(id)
  if u==null or u[9] or u[7]>=u[8]*.65:continue
  var d=db.types[u[1]]
  if d.get("b",false) and not d.get("surface",false) and u[1]!="field":building_damage(u,vis.objs[id],d.size)
 show_fx()

# Everything that draws writes to hud. Lend that name to another canvas.
func on_canvas(canvas,draw):
 if page!="game" or not state or not deck:return
 var field=hud
 hud=canvas
 deck.h=canvas
 watch.h=canvas
 draw.call()
 hud=field
 deck.h=field
 watch.h=field

# Redraw snapshot-owned chart contents at most ten times a second, only
# when dirty. The button panel and the moving lens retain their own cadence.
func refresh_canvases(dt):
 if not glass:return
 # Suspend the cached panel and its per-frame lens while recording. Dirty
 # their caches so everything returns immediately when the HUD is restored.
 var clean=page=="game" and watch.clean()
 pane.visible=not clean
 lens.visible=not clean
 if monitor:monitor.visible=not clean
 if clean:
  dash_age=1.
  chart_age=1.
  chart_dirty=true
  return
 var fit=Vector2i(size.ceil())
 if glass.size!=fit:
  glass.size=fit
  dash_age=1.
  chart_age=1.
  chart_dirty=true
 dash_age+=dt
 chart_age=minf(1.,chart_age+dt)
 var now=[page,size,showing_menu,deck.tree_open,place,intent,attack,selected.duplicate(),survey,neutral_selection.duplicate(),battle_book.opened]
 if now!=dash_view:
  dash_view=now
  dash_age=1.
  chart_age=1.
  chart_dirty=true
 # Cycling the map filter alters the chart, even with no new snapshot.
 if deck.mode!=chart_mode:
  chart_mode=deck.mode
  chart_dirty=true
  chart_age=1.
 if chart_dirty and chart_age>=.1:
  chart_age=0.
  chart_dirty=false
  chart.queue_redraw()
  glass.render_target_update_mode=SubViewport.UPDATE_ONCE
 if dash_age>=.1:
  dash_age=0.
  dash.queue_redraw()
  glass.render_target_update_mode=SubViewport.UPDATE_ONCE
 lens.queue_redraw()

func draw_lens():
 deck.draw_lens()
 battle_book.draw(self)
 if showing_menu:
  box(0,0,size.x,size.y,Color("07151b90"))
  box(size.x/2-189,size.y/2-135,378,270,INK)
 elif over():
  var r=result_rect()
  box(r.position.x,r.position.y,r.size.x,r.size.y,INK)
  hud.draw_rect(r,GOLD,false,1.5)
 desk.draw()

func draw_chat(top=105):
 # Newest messages stay closest to the editor. Reopen it to recall older lines.
 var y=size.y-panel_y-(77. if chatting and desk.channel else 55.)
 if not chatting and deck.hero_strip_rects():y=minf(y,size.y-panel_y-120.)
 var font=ThemeDB.fallback_font
 var wrap=TextServer.BREAK_MANDATORY|TextServer.BREAK_WORD_BOUND|TextServer.BREAK_ADAPTIVE
 for j in range(state.chat.size()-1,-1,-1):
  var entry=state.chat[j]
  if not chatting and state.tick-entry[2]>120:break
  var sender=int(entry[0])
  var text=("[Team] " if entry.size()>3 else "[All] " if session.online else "")+session.players[sender].name+" · "+entry[1]
  var height=ceilf(font.get_multiline_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,414,14,-1,wrap).y)+8
  if y-height<top:break
  y-=height
  box(12,y,430,height,Color("08151dd9"))
  box(12,y,3,height,vis.palette[sender])
  hud.draw_multiline_string(font,Vector2(21,y+4+font.get_ascent(14)),text,HORIZONTAL_ALIGNMENT_LEFT,414,14,-1,LIGHT,wrap)
  y-=2

func flight_point(a,b,t,height):
 return a.lerp(b,t)-Vector2(0.,height*4.*t*(1.-t))

# Draw from the interpolated match clock so pausing freezes every plume.
# Damaged buildings smoke, thicker as they weaken; they show no flames.
func building_damage(u,rig,tiles:float):
 var hp=float(u[7])/u[8]
 var width=tiles*zoom*21.
 var count=2 if hp<.25 and tiles>=3 else 1
 for j in count:
  var phase=motion.cursor*.1+int(u[0])*.73+j*2.13
  var seat=proj(vis.damage_point(rig,rig.get("variant",u[14]),j))
  var scale_fx=clampf(width*.52,16*zoom,65*zoom)
  for i in 3:
   var life=fposmod(phase*.57+i/3.,1.)
   var pos=seat+Vector2(.54*life+.045*sin(phase*4.+i),-1.46*life)*scale_fx
   burst(pos,scale_fx*(.64+life),4+int(life*4),sin(PI*life)*(.82 if hp<.42 else .54))

func show_fx():
 for fx in effects:
  var age=fx[2]
  if age<0.:continue
  var a=proj(fx[0])
  var b=proj(fx[1])
  var small=db.types.get(fx[4],{}).get("art",fx[4])=="rifle"
  if fx[3] in ["wreck","blast"]:Blast.explosion(self,fx,b,age)
  else:
   var t=age-fx[5]
   burst(b,clampf(zoom*(12 if small else 24),9,190),1 if t<.09 else 2 if t<.18 else 3,clampf(1.-t*2.2,0.,1.))
 if page=="game":WorkdayPaint.draw(self)
func burst(pt,s,i,opacity=1.):
 hud.draw_texture_rect_region(vis.textures.effects,Rect2(pt-Vector2.ONE*s/2,Vector2.ONE*s),Rect2(192*(i%4),192*int(i/4),192,192),Color(1,1,1,opacity))

func qa():
 if page=="loading":return
 if test=="renderbench":
  if not state or page!="game":return
  if test_stage==0:
   if not benchmark_available() or not state.pause or int(state.army)!=2000 or not is_instance_valid(benchmark_mode_button):
    printerr("Benchmark did not open with its real paused four-army fixture and controls")
    get_tree().quit(81)
    return
   benchmark_fit()
   test_stage=1
  elif test_stage==1 and not view_dirty and step_at>=steps.size():
   var army=units.values().filter(func(u):return u[1] in Visuals.BENCHMARK_MODELS)
   var visible=units_in_view.filter(func(u):return u[1] in Visuals.BENCHMARK_MODELS)
   var infantry=army.filter(func(u):return u[1] in ["rifle","rocket"])
   benchmark_toggle()
   var counts=vis.crowd.geometry_counts()
   if army.size()!=2000 or visible.size()!=army.size() or not vis.crowd.full_geometry or counts.infantry!=infantry.size() or counts.impostor_parts!=0:
    printerr("Full 3D coverage failed: ",army.size()," total, ",visible.size()," in view, ",counts)
    get_tree().quit(82)
    return
   flip()
   test_stage=2
  elif test_stage==2 and not state.pause and state.tick>=2:
   if not vis.crowd.full_geometry or vis.crowd.geometry_counts().infantry==0:
    printerr("Full mesh rendering did not stay active during play")
    get_tree().quit(83)
    return
   benchmark_toggle()
   if vis.crowd.full_geometry or vis.crowd.geometry_counts().infantry!=0:
    printerr("Optimized renderer did not restore while playing")
    get_tree().quit(84)
    return
   print("Pass: actual 2,000-unit benchmark, all armies fitted and full mesh coverage, continued play and optimized restore")
   get_tree().quit()
  return
 if test=="lobby":
  if busy:return
  print("Lobby read: ",lobby.has("rooms")," ",status)
  get_tree().quit(0 if lobby.has("rooms") else 1)
  return
 if test=="strategy":
  if not state:return
  var silo=units.values().filter(func(a):return own(a) and a[1]=="silo")[0]
  if test_stage==0:
   selected=[int(silo[0])]
   center_on(silo)
   speed(2,false)
   test_stage=1
  elif test_stage==1 and deck.unit and deck.unit[1]=="silo":
   deck.activate("designate",false)
   order(Vector2(99,99),0)
   test_stage=2
  elif test_stage==2 and deck.unit[34].has("aim"):
   deck.activate("confirmStrike",false)
   test_stage=3
  elif test_stage==3 and silo[14]>40:
   var rig=vis.objs[int(silo[0])]
   var door=rig.parts[rig.model.keys.find("east")]
   var rocket=rig.parts[rig.model.keys.find("missile")]
   if (not state.deadline)==(db.nations[deck.faction][0]!="Iran") or not state.strikes or door.position.x<rig.model.travel-.01 or not rocket.visible or rocket.position.y<0:
    printerr("Launch animation or public countdown missing")
    get_tree().quit(31)
    return
   snap_qa("doors")
   test_stage=4
  elif test_stage==4 and silo[14]>85:
   var rig=vis.objs[int(silo[0])]
   if rig.parts[rig.model.keys.find("missile")].visible or rig.parts[rig.model.keys.find("east")].position.x>.01:
    get_tree().quit(32)
    return
   if not deck.launches.has(int(silo[0])) or deck.route_progress(state.strikes[0],motion.cursor)<=0.:
    printerr("Missing missile route after liftoff")
    get_tree().quit(33)
    return
   print("Verified launch confirmation, countdown, doors, missile route and reset")
   get_tree().quit()
  return
 # Control groups and per-unit formations, driven through the real key
 # handler and command buttons on the city start.
 if test=="groups":
  if not state or not deck.buttons:return
  var army=units.values().filter(func(a):return own(a) and not db.types[a[1]].get("b",false) and db.types[a[1]].category!="Civil" and not db.types[a[1]].get("air",false) and not db.types[a[1]].get("sea",false)).map(func(a):return int(a[0]))
  var crew=units.values().filter(func(a):return own(a) and a[1]=="worker").map(func(a):return int(a[0]))
  var press=func(code,ctrl=false,shift=false):
   var key=InputEventKey.new()
   key.pressed=true
   key.keycode=code
   key.ctrl_pressed=ctrl
   key.shift_pressed=shift
   _unhandled_input(key)
  if test_stage==0:
   army.sort()
   selected=army.duplicate()
   press.call(KEY_1,true)
   selected=crew.slice(0,3)
   press.call(KEY_2,true)
   selected=[]
   press.call(KEY_1)
   var picked=selected.duplicate()
   picked.sort()
   if picked!=army or place or attack or intent:
    printerr("Group 1 did not select the stored army ",picked.size()," of ",army.size())
    get_tree().quit(41)
    return
   press.call(KEY_KP_2,false,true)
   if selected.size()!=army.size()+3 or not crew.slice(0,3).all(func(id):return selected.has(id)):
    printerr("Shift+2 did not add group 2 to the selection")
    get_tree().quit(42)
    return
   press.call(KEY_2)
   var before=focus
   press.call(KEY_2)
   if selected.size()!=3 or focus.distance_to(before)<.5:
    printerr("Double tap on 2 did not centre the camera on group 2 ",selected.size()," ",before," ",focus)
    get_tree().quit(43)
    return
   press.call(KEY_7)
   if selected.size()!=3:
    printerr("An empty group changed the selection")
    get_tree().quit(44)
    return
   print("Verified control groups: store, select, add with Shift, numpad, double-tap centring")
   selected=army.duplicate()
   crowd_seen={"start":army.map(func(id):return Vector2(units[id][3],units[id][4])),"tick":state.tick}
   zoom=2.2
   center_on(units[army[0]])
   snap_qa("before")
   deck.activate("box",false)
   test_stage=1
   elapsed=0.
  elif test_stage==1:
   if state.tick<crowd_seen.tick+30:return
   snap_qa("after")
   var shaped=army.filter(func(id):return units.has(id) and units[id][35]=="box").size()
   var moved=0
   for i in army.size():
    if units.has(army[i]) and Vector2(units[army[i]][3],units[army[i]][4]).distance_to(crowd_seen.start[i])>.3:moved+=1
   if shaped!=army.size() or moved<army.size()/3:
    printerr("Box formation not stored or not formed on the spot: ",shaped," box, ",moved," moved of ",army.size())
    get_tree().quit(45)
    return
   if deck.common_shape(army.map(func(id):return units[id]))!="box":
    printerr("Active formation is not the selection's")
    get_tree().quit(46)
    return
   var mixed=army.slice(0,2).map(func(id):return units[id])+crew.map(func(id):return units[id])
   if deck.common_shape(mixed)!="line":
    printerr("Most common formation should be Line for mostly untouched workers")
    get_tree().quit(47)
    return
   print("Verified per-unit Box formation, re-forming on the spot and most-common display")
   test_stage=2
  elif state.tick>=crowd_seen.tick+110:
   snap_qa("formed")
   get_tree().quit()
  return
 # Crowd check: march the city army out through its gate and back, count
 # touching hulls in every snapshot and capture the march (IT_CAPTURE).
 if test=="perf":
  if not state:return
  if test_stage==0:
   RenderingServer.render_loop_enabled=false
   if session.stress:
    if state.pause:send({"op":"speed","speed":1,"pause":false})
   elif state.speed!=8:send({"op":"speed","speed":8,"pause":false})
   if state.tick>=(int(OS.get_environment("IT_TICKS")) if OS.get_environment("IT_TICKS") else 3000):
    send({"op":"speed","speed":1,"pause":false})
    if session.stress:center_at(Vector2(104,76))
    # Look where the most vehicles are.
    var best=null
    var most=-1
    var rolling=units.values().filter(func(u):return not db.types[u[1]].get("b",false))
    for u in rolling:
     var n=0
     for v in rolling:
      if absf(u[3]-v[3])<14. and absf(u[4]-v[4])<14.:n+=3 if db.types[v[1]].get("armor",false) else 1
     if n>most:
      most=n
      best=u
    zoom=float(OS.get_environment("IT_ZOOM")) if OS.get_environment("IT_ZOOM") else FIELD_ZOOM
    if not session.stress:center_at(Vector2(best[3],best[4]))
    test_stage=1
    elapsed=0.
  elif test_stage==1 and elapsed>(.8 if OS.get_environment("IT_HOLD") else 3.):
   # Software rendering takes seconds per frame: hold the battle meanwhile.
   if session.stress and OS.get_environment("IT_HOLD"):send({"op":"speed","speed":1,"pause":true})
   laps={}
   crowd_seen={"frames":0,"draws":0,"tris":0,"cpu":0.,"gpu":0.}
   RenderingServer.render_loop_enabled=true
   RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(),true)
   test_stage=2
   elapsed=0.
  elif test_stage==2 and vis.crowd.pictures.busy():
   # Vehicles are still being photographed: measure what a match looks like.
   elapsed=0.
  elif test_stage==2:
   crowd_seen.frames+=1
   crowd_seen.draws+=RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
   crowd_seen.tris+=RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
   crowd_seen.cpu+=RenderingServer.viewport_get_measured_render_time_cpu(get_viewport().get_viewport_rid())
   if crowd_seen.frames>4 and (elapsed>12. or crowd_seen.frames>300 or OS.get_environment("IT_HOLD")):
    var n=float(crowd_seen.frames)
    var on={}
    for u in units_in_view:on[u[1]]=on.get(u[1],0)+1
    print("PERF units ",units.size()," in view ",units_in_view.size()," objects ",vis.objs.size()," frames ",n," ms/frame ",elapsed*1000./n," draws ",crowd_seen.draws/n," triangles ",int(crowd_seen.tris/n)," render cpu ms ",crowd_seen.cpu/n)
    for name in laps:print("PERF ",name," mean ",laps[name][0]/n/1000.," ms, worst ",laps[name][1]/1000.,"  over 6 ms: ",laps[name][2])
    print("PERF view ",on)
    snap_qa("view")
    get_tree().quit()
  return
 if test=="crowd":
  if not state or not deck.buttons:return
  var hq=units.values().filter(func(u):return own(u) and u[1]=="hq")
  if not hq:return
  var base=Vector2(hq[0][3],hq[0][4])
  if test_stage==0:
   selected=units.values().filter(func(a):return own(a) and not db.types[a[1]].get("b",false) and db.types[a[1]].category!="Civil" and not db.types[a[1]].get("air",false) and not db.types[a[1]].get("sea",false)).map(func(a):return int(a[0]))
   zoom=float(OS.get_environment("IT_ZOOM")) if OS.get_environment("IT_ZOOM") else 2.4
   center_at(base+Vector2(3,22))
   order(base+Vector2(1,27),0)
   crowd_seen={"touch":0,"frames":0,"tick":-1}
   test_stage=1
   elapsed=0.
  else:
   if state.tick!=crowd_seen.tick:
    crowd_seen.tick=state.tick
    crowd_seen.frames+=1
    var group=selected.filter(func(id):return units.has(id)).map(func(id):return units[id])
    for i in group.size():
     for j in range(i+1,group.size()):
      var a=group[i]
      var b=group[j]
      # Rough drawn widths: infantry .25, vehicles .62 (engine hull discs).
      var r=(.62 if db.types[a[1]].get("armor",false) else .25)+(.62 if db.types[b[1]].get("armor",false) else .25)
      if Vector2(a[3],a[4]).distance_to(Vector2(b[3],b[4]))<r*.8:crowd_seen.touch+=1
   var shot=int(elapsed/1.5)
   if shot>=test_stage and shot<=8:
    snap_qa("%d"%shot)
    test_stage=shot+1
    if shot==4:order(base+Vector2(9,9),0)
   if elapsed>14.:
    print("Crowd march: ",crowd_seen.touch," touching pairs over ",crowd_seen.frames," snapshots")
    get_tree().quit()
  return
 if test=="orders":
  if not state:return
  if test_stage==0:
   selected=units.values().filter(func(a):return own(a) and not db.types[a[1]].get("b",false)).map(func(a):return int(a[0]))
   formation="staggered"
   order(Vector2(104,76),0)
   test_stage=1
   elapsed=0.
  elif test_stage==1:
   if not order_marks:
    printerr("No formation preview")
    get_tree().quit(24)
    return
   if not order_marks[0].points or elapsed<.15:return
   if order_marks[0].points.size()!=500 or order_marks[0].red:
    printerr("Incorrect formation markers")
    get_tree().quit(25)
    return
   var enemy=units.values().filter(func(a):return not own(a) and a[1]=="tank")[0]
   selected=[selected[0]]
   order(Vector2(enemy[3],enemy[4]),int(enemy[0]))
   if order_marks.size()!=1 or not order_marks[0].red or order_marks[0].target!=enemy[0]:
    printerr("No target flash")
    get_tree().quit(26)
    return
   test_stage=2
   elapsed=0.
  elif elapsed>.85:
   if order_marks:
    printerr("Feedback remained after fade")
    get_tree().quit(27)
    return
   print("Verified 500 formation markers, enemy focus flash and paused fade")
   get_tree().quit()
  return
 # Riflemen told to board the armored personnel carrier: it drives to meet
 # them, takes six or more, and lights its cabin windows.
 if test=="board":
  if not state:return
  var carrier=units.values().filter(func(u):return own(u) and u[1]=="apc")
  if not carrier:return
  var ifv=carrier[0]
  if test_stage==0:
   selected=units.values().filter(func(u):return own(u) and u[1]=="rifle").map(func(u):return int(u[0]))
   center_on(ifv)
   origin=Vector2(ifv[3],ifv[4])
   speed(2,false)
   give("go","line",Vector2(ifv[3],ifv[4]),int(ifv[0]))
   test_stage=1
   elapsed=0.
  elif test_stage==1:
   if int(ifv[29])>=6:
    var rig=vis.objs.get(int(ifv[0]))
    if rig==null or not rig.has("lights") or rig.get("lit",0)<=0:
     printerr("ERROR: a loaded transport shows no cabin lights")
     get_tree().quit(34)
     return
    center_on(ifv)
    snap_qa("loaded")
    print("Transport loaded ",int(ifv[29]),"/6 after driving ",snappedf(origin.distance_to(Vector2(ifv[3],ifv[4])),.1)," tiles")
    get_tree().quit()
   elif elapsed>40.:
    printerr("ERROR: riflemen never boarded, aboard ",ifv[29])
    get_tree().quit(33)
  return
 if test=="mines":
  # Iran's small ships lay a mine; the button, the marker and the mine show.
  if not state:return
  var layers=units.values().filter(func(u):return own(u) and u[1] in deck.LAYERS)
  if not layers:
   printerr("ERROR: no minelayer")
   get_tree().quit(35)
   return
  var ship=layers[0]
  if test_stage==0:
   selected=[int(ship[0])]
   center_on(ship)
   test_stage=1
   elapsed=0.
  elif test_stage==1 and elapsed>.8:
   snap_qa("orders")
   if not deck.buttons.any(func(b):return b[1]==["do","layMine"]):
    printerr("ERROR: no Lay sea mine button")
    get_tree().quit(36)
    return
   deck.activate("layMine",false)
   if intent!="mine":
    printerr("ERROR: Lay sea mine did not wait for a spot")
    get_tree().quit(37)
    return
   # A little way out to sea, past the bow or the stern.
   var spot=Vector2(ship[3],ship[4])
   for turn in 16:
    var next=spot+Vector2.from_angle(turn*TAU/16.)*3.
    if vis.water_at(next.x,next.y) and vis.water_at(spot.x+(next.x-spot.x)*1.5,spot.y+(next.y-spot.y)*1.5):
     spot=next
     break
   order(spot,0)
   test_stage=2
   elapsed=0.
  elif test_stage==2 and units.values().any(func(u):return u[1]=="seaMine" and own(u)):
   test_stage=3
   elapsed=0.
  elif test_stage==3 and elapsed>1.:
   snap_qa("laid")
   print("Sea mine laid and visible")
   get_tree().quit()
  elif elapsed>30.:
   printerr("ERROR: the mine was never laid")
   get_tree().quit(38)
  return
 if test=="dive":
  if not state:return
  var sub=units.values().filter(func(u):return own(u) and u[1]=="sub")[0]
  if test_stage==0:
   selected=[int(sub[0])]
   center_on(sub)
   test_stage=1
   elapsed=0.
  elif test_stage==1 and elapsed>.6:
   snap_qa("surface")
   deck.activate("dive",false)
   test_stage=2
   elapsed=0.
  elif test_stage==2 and elapsed>1. and sub[34].submerged:
   snap_qa("under")
   print("Dive cycle visible")
   deck.activate("surface",false)
   test_stage=3
   elapsed=0.
  elif test_stage==3 and elapsed>.6 and not sub[34].submerged:
   # Straight after surfacing the boat recharges: Dive stays on the panel,
   # greyed out with the reason, and pressing it does nothing.
   var dive=deck.buttons.filter(func(b):return b[1]==["do","dive"])
   if not dive or str(dive[0][2][1]).find("Recharging")<0:
    printerr("ERROR: Dive should be disabled with a reason while recharging")
    get_tree().quit(31)
    return
   deck.activate("dive",false)
   test_stage=4
   elapsed=0.
  elif test_stage==4 and elapsed>.6:
   if sub[34].submerged:
    printerr("ERROR: a disabled Dive still submerged the boat")
    get_tree().quit(32)
    return
   snap_qa("recharging")
   print("Dive disabled while recharging: ",sub[34].dive)
   get_tree().quit()
  return
 if test=="runway":
  if not state:return
  var airbase=units.values().filter(func(u):return own(u) and u[1]=="airport")[0]
  if test_stage==0:
   selected=[int(airbase[0])]
   center_on(airbase)
   deck.order_for(selected.front(),"train","bomber",0)
   speed(2,false)
   test_stage=1
  elif test_stage==1:
   var launches=deck.buttons.filter(func(item):return item[1][0]=="dispatch")
   if not launches:return
   if airbase[34].strip!="clear" or units.has(launches[0][1][2]):
    push_error("Aircraft exposed before launch")
    get_tree().quit(1)
    return
   if airbase[14]>0 or vis.objs[int(airbase[0])].get("doors",0.)>0:
    push_error("Hangar doors open before a launch")
    get_tree().quit(1)
    return
   var click=InputEventMouseButton.new()
   click.position=launches[0][0].get_center()
   click.button_index=MOUSE_BUTTON_LEFT
   click.pressed=true
   deck.press(click)
   test_stage=2
  elif test_stage in [2,3]:
   # The doors must slide fully open around the departure, whatever the
   # frame rate, and the leaves must follow them.
   var rig=vis.objs[int(airbase[0])]
   test_doors=maxf(test_doors,minf(airbase[14],rig.parts[rig.model.keys.find("doorN0")].position.z/rig.model.doors.doorN0))
   if test_stage==2:
    if airbase[34].strip=="takeoff":
     mouse=Vector2(size.x-463,size.y-25)
     test_stage=3
    return
   if airbase[34].strip!="clear":return
   if test_doors<.99:
    push_error("Hangar doors shut on departure")
    get_tree().quit(1)
    return
   snap_qa("roster")
   # The launch buttons are on the airfield's command panel. Pick one,
   # then right-click the map: the field's bombers attack-move there.
   for k in ["sortie","sortieFighters","sortieBombers"]:
    if not deck.buttons.any(func(item):return item[1]==["do",k]):
     push_error("Missing airfield launch button "+k)
     get_tree().quit(1)
     return
   deck.activate("sortieBombers",false)
   var click=InputEventMouseButton.new()
   click.position=size*.5+Vector2(-180,-120)
   click.button_index=MOUSE_BUTTON_RIGHT
   click.pressed=true
   _unhandled_input(click)
   if intent!="":
    push_error("Sortie target not taken by right-click")
    get_tree().quit(1)
    return
   test_stage=4
   elapsed=0.
  elif test_stage==4:
   var bombers=units.values().filter(func(u):return own(u) and u[1]=="bomber")
   if bombers and bombers[0][15]=="advance" and airbase[14]==0.:
    print("Airfield launch, doors, roster and bomber sortie complete")
    get_tree().quit()
   elif elapsed>12.:
    push_error("Bomber sortie not flown or doors left open")
    get_tree().quit(1)
  return
 if test=="front":
  if not state:return
  if test_stage==0:
   selected=units.values().filter(func(u):return own(u) and u[1] in ["arty","mlrs"]).map(func(u):return int(u[0]))
   test_stage=1
  elif state.tick>=test_stage*9:
   snap_qa(str(test_stage))
   print("Combat ",state.tick," / ",effects.size()," FX / ",vis.remains.size()," casualties")
   test_stage+=1
   if test_stage==10:get_tree().quit()
  return
 # Art review: IT_LINEUP="drone,fpv,boat" stands each unit kind in a row by the HQ, then captures.
 # IT_ZOOM, IT_GAP set the view; IT_ACTION (1 walk, 2 work) and IT_CARRY=1 pose them.
 if test=="lineup":
  if not state or not deck.buttons:return
  if not state.pause:
   speed(1,true)
   return
  var hq=units.values().filter(func(u):return own(u) and u[1]=="hq")[0]
  if test_stage==0:
   hud_owned_index.invalidate()
   deck.invalidate_marker_source()
   units=units.duplicate()
   var kinds=OS.get_environment("IT_LINEUP").split(",",false)
   for i in kinds.size():
    # An entry may name a job and resource too: "worker:gather:1" chops timber.
    var spec=kinds[i].split(":")
    var k=spec[0]
    var d=db.types[k]
    var x=hq[3]+4.+(i%6)*(float(OS.get_environment("IT_GAP")) if OS.get_environment("IT_GAP") else 2.2)
    var y=hq[4]+5.+int(i/6)*2.6
    units[60000+i]=[60000+i,k,session.seat,x,y,.8+i*.7,.3,d.hp,d.hp,0,i*.37,int(OS.get_environment("IT_ACTION")) if OS.get_environment("IT_ACTION") else 0,OS.get_environment("IT_CARRY")=="1",true,0,spec[1] if spec.size()>1 else "idle",-100,[],[],[],350,0,-1,0,[],0,int(spec[2]) if spec.size()>2 else -1,d.vision,"aggressive",0,[],"",-1,0,null]
   var gap=float(OS.get_environment("IT_GAP")) if OS.get_environment("IT_GAP") else 2.2
   focus=Vector2(hq[3]+4.+(mini(kinds.size(),6)-1)*gap*.5,hq[4]+5.+int((kinds.size()-1)/6)*1.3)
   zoom=float(OS.get_environment("IT_ZOOM")) if OS.get_environment("IT_ZOOM") else zoom
   move_camera()
   update_scene=true
  test_stage+=1
  if test_stage==40:
   snap_qa("units")
   get_tree().quit()
  return
 # Lay a straight road, a corner and a junction, and picture them.
 if test=="roads":
  if not state or elapsed<.25:return
  var hq=units.values().filter(func(u):return own(u) and u[1]=="hq")[0]
  var base=Vector2(floorf(hq[3]/2.)*2.,floorf(hq[4]/2.)*2.)+Vector2(float(OS.get_environment("ROAD_DX")) if OS.has_environment("ROAD_DX") else -18.,float(OS.get_environment("ROAD_DY")) if OS.has_environment("ROAD_DY") else 12.)
  var roads=units.values().filter(func(u):return own(u) and u[1]=="road" and u[9]==0)
  match test_stage:
   0:
    selected=units.values().filter(func(u):return own(u) and u[1]=="worker").map(func(u):return int(u[0]))
    var cell=func(v):return floori(v.x)+vis.mapn*floori(v.y)
    # Three drags, as a player lays them: a straight, a bend and a branch.
    give("build","road",base+Vector2(12,0),cell.call(base))
    give("build","road",base+Vector2(12,8),cell.call(base+Vector2(12,2)))
    give("build","road",base+Vector2(4,6),cell.call(base+Vector2(4,2)))
    test_stage=1
   1:
    if roads.size()>=20 or elapsed>90.:
     center_at(base+Vector2(6,4))
     test_stage=2;elapsed=0.
   2:
    if elapsed>1.5:
     print("Roads built ",roads.size())
     snap_qa("roads")
     get_tree().quit()
  return
 # Build a market, buy Steel and read the shared price list on the card.
 if test=="market":
  if not state or not deck.buttons or elapsed<.25:return
  var markets=units.values().filter(func(u):return own(u) and u[1]=="market" and u[9]==0)
  match test_stage:
   0:
    var hq=units.values().filter(func(u):return own(u) and u[1]=="hq")[0]
    selected=[int(units.values().filter(func(u):return own(u) and u[1]=="worker")[0][0])]
    for off in [Vector2(-22,0),Vector2(0,24),Vector2(24,-20),Vector2(-9,-24),Vector2(-24,-14)]:
     give("build","market",Vector2(hq[3],hq[4])+off)
    selected=[int(units.values().filter(func(u):return own(u) and u[1]=="worker")[1][0])]
    # The city start is crowded and its layout varies; the limit stops at four.
    for j in 16:
     give("build","townCenter",Vector2(hq[3],hq[4])+Vector2.RIGHT.rotated(j*TAU/16.)*(26.+j%3*5.))
   1:
    if not markets:
     if elapsed>40.:
      printerr("ERROR: market was not built")
      get_tree().quit(61)
     return
    selected=[int(markets[0][0])]
    center_at(Vector2(markets[0][3],markets[0][4]))
    refresh()
   2:
    snap_qa("lot")
    var before=int(state.market.buy[2])
    origin=Vector2(before,0)
    for j in 3:deck.activate("buy2",false)
   3:
    if int(state.market.buy[2])<=int(origin.x):
     if elapsed>3.:
      printerr("ERROR: buying did not raise the shared price")
      get_tree().quit(62)
     return
    print("Steel price ",int(origin.x)," -> ",int(state.market.buy[2]))
    snap_qa("card")
    var slot=deck.buttons.filter(func(a):return a[1]==["do","buy0"])
    if not slot:
     printerr("ERROR: market card has no buy buttons")
     get_tree().quit(63)
     return
    mouse=slot[0][0].get_center()
   4:
    snap_qa("tooltip")
    mouse=Vector2.ZERO
    selected=[int(units.values().filter(func(u):return own(u) and u[1]=="worker")[0][0])]
    refresh()
   5:
    if not deck.buttons.any(func(a):return a[1]==["do","townCenter"]):
     printerr("ERROR: town center missing from the Economy build page")
     get_tree().quit(64)
     return
    snap_qa("economy")
    deck.page=1
   6:
    if not deck.buttons.any(func(a):return a[1]==["do","hospital"]):
     printerr("ERROR: hospital missing from the Military build page")
     get_tree().quit(65)
     return
    snap_qa("military")
   7:
    var towns=units.values().filter(func(u):return own(u) and u[1]=="townCenter" and u[9]==0)
    if not towns:
     if elapsed>60.:
      print("Town centers ",units.values().filter(func(u):return u[1]=="townCenter").map(func(u):return [u[2],u[3],u[4],u[9]]))
      printerr("ERROR: town center was not built")
      get_tree().quit(66)
     return
    selected=[int(towns[0][0])]
    center_on(towns[0])
    refresh()
   8:
    if not deck.buttons.any(func(a):return a[1]==["do","worker"]):
     printerr("ERROR: town center does not train workers")
     get_tree().quit(67)
     return
    snap_qa("town")
    print("Market card verified")
    get_tree().quit()
  test_stage+=1
  elapsed=0.
  return
 if test=="roster":
  if not state or not deck.buttons:return
  if not state.pause:
   speed(1,true)
   return
  var keys=db.types.keys().filter(func(k):return not db.types[k].get("tech",false))
  if test_stage>=keys.size():
   print("Roster model and selection checks ",test_stage)
   # 62 units (including the two local fictional test units) and 41 buildings.
   # Also checked separately by tools/mechanics.mjs.
   get_tree().quit(0 if test_stage==103 else 8)
   return
  var k=keys[test_stage]
  var d=db.types[k]
  var id=50000+test_stage
  var u=[id,k,session.seat,focus.x,focus.y,.8,.3,d.hp,d.hp,0,0.,1,false,false,0,"idle",-100,d.get("train",[]).filter(func(t):return db.types[t].get("tier",1)<2),[],[],350,0,-1,0,[],0,-1,d.vision,"aggressive",0,[],""]
  hud_owned_index.invalidate()
  deck.invalidate_marker_source()
  units=units.duplicate()
  if test_stage>0:
   vis.remove(id-1)
   units.erase(id-1)
  units[id]=u
  selected=[id]
  vis.update(u,.016,2.,true)
  var portrait=deck.art(k,1)
  if k=="invoker":
   var rig=vis.objs.get(id,{})
   if not d.get("magicLocal",false) or d.pop!=3 or d.look!="worker" or not rig.get("model") or portrait.size()!=2 or not selected.has(id):
    printerr("ERROR: Invoker roster identity, model or selection missing")
    get_tree().quit(8)
    return
   print("Invoker model and selection verified")
  if k=="prophet":
   var rig=vis.objs.get(id,{})
   if not d.get("visualTest",false) or d.damage!=0 or d.look!="worker" or not rig.get("model") or portrait.size()!=2:
    printerr("ERROR: Prophet roster identity, placeholder model or selection missing")
    get_tree().quit(8)
    return
   print("Prophet model and selection verified")
  hud.queue_redraw()
  test_stage+=1
  return
 if test=="branches":
  if not state or not deck.buttons:return
  if test_stage==0:
   deck.toggle_tree()
  elif test_stage<=deck.BRANCHES.size()*2:
   if test_stage%2 and test_stage>1:snap_qa("tab%d"%int((test_stage-3)/2))
   deck.branch=int((test_stage-1)/2)
   # Hover a node so the details footer is drawn for every tab.
   var nodes=deck.buttons.filter(func(b):return b[1][0]=="site")
   if nodes and test_stage%2==0:mouse=nodes[nodes.size()/2][0].get_center()
   deck.first_row=0 if test_stage%2 else deck.max_row
  else:
   snap_qa("tab%d"%(deck.BRANCHES.size()-1))
   deck.toggle_tree()
   print("Tree branch checks complete")
   get_tree().quit()
  test_stage+=1
  return
 if test=="teams" and not teams_checked:
  if not state or elapsed<.3:return
  teams_checked=true
  var problems=[]
  if session.players.size()!=12:problems.append("seats %d"%session.players.size())
  if session.get("allies",[]).size()!=12 or not session.get("teams",false):problems.append("alliances")
  if not friendly(1) or friendly(2) or friendly(-1):problems.append("friendly")
  if vis.palette.size()<12 or vis.palette[11]==vis.palette[0]:problems.append("colours")
  if problems:
   printerr("ERROR: team setup did not reach the match: ",problems)
   get_tree().quit(52)
   return
  print("Team match verified")
 if test=="launch":
  if not state or elapsed<.3:return
  var problems=[]
  if session.players.size()!=3:problems.append("seats %d"%session.players.size())
  if int(session.players[1].color)!=6 or vis.palette[1]!=vis.base_palette[6]:problems.append("seat colour")
  if int(session.players[2].civ)!=0:problems.append("seat nation")
  if not state.god or int(state.cap)!=150:problems.append("god mode population %d"%int(state.cap))
  if int(state.era)!=1:problems.append("starting era")
  if session.get("biome","")!="desert" or not vis.desert:problems.append("desert biome")
  if problems:
   printerr("ERROR: setup screen options did not reach the match: ",problems)
   get_tree().quit(51)
   return
  print("Setup screen launch verified")
  get_tree().quit()
  return
 if test=="watch":
  if not state or not deck.buttons or elapsed<.25:return
  var fail=func(why):
   printerr("ERROR: watched match: ",why)
   get_tree().quit(52)
  var press=func(code):
   var key=InputEventKey.new()
   key.pressed=true
   key.keycode=code
   _unhandled_input(key)
  var click=func(p,button=MOUSE_BUTTON_LEFT):
   for down in [true,false]:
    var e=InputEventMouseButton.new()
    e.button_index=button
    e.pressed=down
    e.position=p
    _unhandled_input(e)
  var table=func(cmd):
   for b in deck.buttons:
    if b[1]==cmd:return b[0].get_center()
   return Vector2.ZERO
  match test_stage:
   0:
    if not watch.on() or session.players.any(func(p):return p.name==profile.name) or state.god:fail.call("setup");return
    if watch.board().size()!=session.players.size() or session.players.size()!=seat_count():fail.call("table");return
    if vis.visibility.get_pixel(3,3).r<.9 or vis.visibility.get_pixel(vis.mapn-3,vis.mapn-3).r<.9:fail.call("fog");return
    if not watch.action:fail.call("camera should start with the action");return
    snap_qa("start")
    click.call(table.call(["watch","player",1]))
    test_stage=1
    elapsed=0.
   1:
    if int(session.seat)!=1 or watch.action:fail.call("follow from the table");return
    var home_at=watch.home_of(1)
    if test_wait==0 and focus.distance_to(home_at)>12.:fail.call("camera did not visit");return
    # A click on someone else's building looks in on them.
    var third=2 if session.players.size()>2 else 0
    var other=units.values().filter(func(u):return int(u[2])==third and u[1]=="hq")[0]
    if test_wait==0:
     test_wait=int(other[0])
     center_on(other)
     elapsed=0.
     return
    click.call(screen(Vector2(other[3],other[4])))
    if int(session.seat)!=third or selected!=[int(other[0])]:fail.call("follow from the field");return
    test_stage=2
    elapsed=0.
   2:
    if not own(one()) or deck.buttons.any(func(b):return b[1][0]=="cancel" or b[1][0]=="do" and b[1][1] in ["demolition","rally","worker","attack"]):fail.call("orders offered");return
    var hp=units.size()
    press.call(KEY_DELETE)
    press.call(KEY_X)
    press.call(KEY_ENTER)
    click.call(size*.4,MOUSE_BUTTON_RIGHT)
    if attack or place or chatting or order_marks or units.size()!=hp:fail.call("took an order");return
    press.call(KEY_1)
    if int(session.seat)!=0:fail.call("number key");return
    # Drag, then zoom around the pointer.
    var was=focus
    for step in 3:
     var e=InputEventMouseButton.new() if step!=1 else InputEventMouseMotion.new()
     e.position=size*.4+Vector2(60*step,0)
     if step==1:e.relative=Vector2(90,0)
     else:
      e.button_index=MOUSE_BUTTON_LEFT
      e.pressed=step==0
     _unhandled_input(e)
    if focus.distance_to(was)<1. or pan or dragging:fail.call("drag");return
    var under=at(size*.4)
    mouse=size*.4
    watch.wheel(false)
    if at(size*.4).distance_to(under)>.1:fail.call("zoom");return
    zoom=FIELD_ZOOM
    move_camera()
    for i in 3:watch.next_speed()
    press.call(KEY_C)
    test_stage=3
    elapsed=0.
   3:
    if elapsed<1.:return
    if int(state.speed)!=[1,2,4,8][3] or not watch.action:fail.call("speed");return
    if state.tick<float(OS.get_environment("IT_TICKS") if OS.get_environment("IT_TICKS") else "300"):return
    if watch.board().any(func(r):return not r[1] and (r[5]<1 or r[7]<3)):fail.call("someone is not playing");return
    snap_qa("later")
    # A player who drops out is left behind. The end names the winner.
    var out=int(session.seat)
    state.board[out][1]=true
    watch.advance(.1)
    if int(session.seat)==out:fail.call("stayed with a beaten player");return
    state.win=int(session.seat)
    ui_tag=""
    refresh()
    if result_title()!=session.players[int(session.seat)].name+" wins" or not over():fail.call("result "+result_title());return
    print("Watched match verified at tick ",state.tick," pace ",state.rate," losses ",watch.board().map(func(r):return int(r[8]))," camera on ",watch.goal)
    get_tree().quit()
  return
 if test=="commands":
  if not state or not deck.buttons or elapsed<.25:return
  var panel_cmds=func():
   var out=[]
   for b in deck.buttons:
    if b[1][0]=="do" and b[0].position.y>=size.y-panel_y and b[0].position.x<deck.x0:out.append(b[1][1])
   return out
  var rifles=func():return units.values().filter(func(u):return own(u) and u[1]=="rifle").map(func(u):return int(u[0]))
  match test_stage:
   0:
    speed(1,true)
    selected=[int(units.values().filter(func(u):return own(u) and u[1]=="home")[0][0])]
    refresh()
   1:
    var got=panel_cmds.call()
    print("House commands ",got)
    if got!=["clear","demolition"]:
     printerr("ERROR: a house should only offer Esc and Demolish")
     get_tree().quit(41)
     return
    snap_qa("house")
    selected=[]
    refresh()
   2:
    var got=panel_cmds.call()
    if not "idle" in got:
     printerr("ERROR: global shortcuts missing with nothing selected")
     get_tree().quit(42)
     return
    snap_qa("none")
    origin=Vector2(rifles.call().size(),0)
    selected=rifles.call()
    speed(1,false)
    var key=InputEventKey.new()
    key.keycode=KEY_DELETE
    key.pressed=true
    _unhandled_input(key)
    if selected.size()!=int(origin.x)-1:
     printerr("ERROR: one Delete press should remove one unit from the selection")
     get_tree().quit(43)
     return
   3:
    if rifles.call().size()!=int(origin.x)-1:
     if elapsed>3.:
      printerr("ERROR: Delete did not remove exactly one unit")
      get_tree().quit(44)
     return
    print("Delete removed one of ",int(origin.x))
    origin=Vector2(rifles.call().size(),0)
    selected=rifles.call()
    var hold=InputEventKey.new()
    hold.keycode=KEY_DELETE
    hold.pressed=true
    Input.parse_input_event(hold)
   4:
    if elapsed<1.4:return
    var up=InputEventKey.new()
    up.keycode=KEY_DELETE
    up.pressed=false
    Input.parse_input_event(up)
    var removed=int(origin.x)-selected.size()
    print("Holding Delete for 1.4 s removed ",removed)
    if removed<5:
     printerr("ERROR: holding Delete should keep deleting")
     get_tree().quit(45)
     return
    # Demolish shows for every building and for units too.
    var site=units.values().filter(func(u):return own(u) and u[1] in ["camp","airport","mill","port"])
    if site.is_empty():
     printerr("ERROR: no camp, airport, mill or port to check Demolish on")
     get_tree().quit(49)
     return
    origin=Vector2(0,0)
    selected=[int(site[0][0])]
    refresh()
   5:
    var got=panel_cmds.call()
    if not "demolition" in got:
     printerr("ERROR: no Demolish button for a "+str(units[selected[0]][1])+" ",got)
     get_tree().quit(46)
     return
    selected=rifles.call()
    refresh()
   6:
    var got=panel_cmds.call()
    if not "demolition" in got:
     printerr("ERROR: no Demolish button for a unit ",got)
     get_tree().quit(47)
     return
    var before=selected.size()
    deck.activate("demolition",false)
    if selected.size()==before:
     printerr("ERROR: Demolish did not delete a selected unit")
     get_tree().quit(48)
     return
    print("Command panel, Delete and Demolish verified")
    get_tree().quit()
  test_stage+=1
  elapsed=0.
  return
 if test in ["panel","wide"]:
  if not state or not deck.buttons or elapsed<.23:return
  var cmd
  match test_stage:
   0:
    if test=="wide":get_window().size=Vector2i(1920,1080)
    var scroll=InputEventMouseButton.new()
    scroll.pressed=true
    scroll.position=Vector2(375,231)
    scroll.button_index=MOUSE_BUTTON_WHEEL_UP
    _unhandled_input(scroll)
    assert(zoom==FIELD_ZOOM)
    speed(1,true)
   1:
    if not state.pause:return
    snap_qa("overview")
    var t=units.values().filter(func(u):return own(u) and u[1]=="tank")[0]
    selected=[int(t[0])]
   2:
    snap_qa("stats")
    selected=[int(units.values().filter(func(u):return own(u) and u[1]=="mill")[0][0])]
   3:
    if not deck.producers:return
    for k in ["tank","lightTank","destroyer","heavyTank"]:
     deck.activate(k,false)
   4:
    if one()[18].size()!=4:return
    speed(2,false)
   5:
    if one()[18][0][1]>95:return
    speed(1,true)
   6:
    if not state.pause:return
    snap_qa("queue")
    var slot=deck.buttons.filter(func(a):return a[1][0]=="cancel")[1]
    var click=InputEventMouseButton.new()
    click.pressed=true
    click.position=slot[0].get_center()
    click.button_index=MOUSE_BUTTON_LEFT
    _unhandled_input(click)
   7:
    if one()[18].size()!=3:return
    print("Queue ",one()[18])
    if one()[18][1][0]!="destroyer":get_tree().quit(5);return
    selected=[int(deck.staff[0][0])]
   8:
    mouse=Vector2(38,size.y-panel_y+58)
   9:
    snap_qa("tooltip")
    deck.activate("home",false)
    mouse=Vector2(512,222)
   10:
    snap_qa("preview")
    set_place("")
    select_all("army")
   11:
    snap_qa("army")
    var here=Vector2(113.0,48.0)
    print("Map round trip ",deck.mini_click(deck.map_point(here)).distance_to(here))
    selected=[int(units.values().filter(func(u):return own(u) and u[1]=="camp")[0][0])]
   12:
    if not deck.producers:return
    for j in 3:deck.activate("rifle",true)
   13:
    if one()[18].size()!=15:return
    # The fifteenth order can arrive after the previous HUD draw.
    if deck.buttons.filter(func(a):return a[1][0]=="cancel").size()!=15:
     if elapsed>2.:get_tree().quit(7)
     return
    snap_qa("full")
    print("UI test complete at ",size," zoom ",zoom)
    get_tree().quit()
  test_stage+=1
  elapsed=0.
  return
 if test=="controls":
  if not state and test_stage<4:return
  if elapsed>.3 and test_stage==0:
   var tanks=units.values().filter(func(a):return a[1]=="tank" and own(a))
   var tank=tanks[0]
   var p=screen(Vector2(tank[3],tank[4]),.38)
   for pressed in [true,false]:
    var event=InputEventMouseButton.new()
    event.position=p
    event.button_index=MOUSE_BUTTON_LEFT
    event.pressed=pressed
    get_viewport().push_input(event,true)
   if not selected.has(int(tank[0])):
    print("QA selection failed ",selected)
    get_tree().quit(2)
    return
   print("Mouse selected ",unit_name(one()))
   var click=InputEventMouseButton.new()
   click.position=screen(Vector2(tank[3]+4,tank[4]+3))
   click.button_index=MOUSE_BUTTON_RIGHT
   click.pressed=true
   get_viewport().push_input(click,true)
   origin=Vector2(tank[3],tank[4])
   test_stage=1
   elapsed=0
  elif test_stage==1 and elapsed>1.:
   var t=one()
   var change=origin.distance_to(Vector2(t[3],t[4]))
   print("Move distance ",change)
   if change<.2:get_tree().quit(3);return
   menu()
   test_stage=2
   elapsed=0
  elif test_stage==2 and elapsed>.3:
   print("Pause ",state.pause)
   if not state.pause:get_tree().quit(4);return
   menu()
   select_all("workers")
   set_place("home")
   test_stage=3
   elapsed=0
  elif test_stage==3 and elapsed>.3:
   print("Placement preview ",check.has("valid"))
   var enter=InputEventKey.new()
   enter.pressed=true
   enter.keycode=KEY_ENTER
   _unhandled_input(enter)
   if not chatting or not ui.get_children().any(func(child):return child is LineEdit):
    printerr("Enter did not open match chat")
    get_tree().quit(5)
    return
   var editor=ui.get_child(0)
   editor.text="QA message"
   editor.text_changed.emit(editor.text)
   editor.text_submitted.emit(editor.text)
   test_stage=4
   elapsed=0
  elif test_stage==4 and state.get("chat",[]).is_empty():
   if elapsed>1.:get_tree().quit(6)
   return
  elif test_stage==4:
   if state.chat[-1][0]!=session.seat or state.chat[-1][1]!="QA message" or session.players[int(session.seat)].name!=profile.name:
    printerr("Named chat missing ",state.chat)
    get_tree().quit(7)
    return
   match_msg="/god"
   submit_chat()
   test_stage=5
   elapsed=0
  elif test_stage==5 and not state.get("god",false):
   if elapsed>1.:get_tree().quit(8)
   return
  elif test_stage==5:
   var fog=Marshalls.base64_to_raw(state.fog)
   if state.stock.any(func(value):return value!=999999) or Array(fog).any(func(value):return value!=255):
    printerr("God mode resources or vision missing")
    get_tree().quit(9)
    return
   print("Named chat and solo god mode verified")
   leave()
   inspect()
   test_stage=6
  elif test_stage>=6:
   if test_stage<6+inspect_keys.size():
    cycle(1)
    test_stage+=1
   else:
    print("Model cycle complete")
    get_tree().quit()
  return
 if elapsed>.5 and test_stage==0:
  print("QA ",page,"  objects ",vis.objs.size(),"  units ",units.size())
  test_stage=1
  if page=="game" and not session.stress:
   if test=="tree":deck.show_tree()
   elif test=="city":select_all("workers")
   else:headquarters()
  if page=="inspect":fire_demo()
  if page=="game" and session.stress:
   print("Stress initial ",state.army)
   flip()
  elapsed=0.
 if test_stage==1 and elapsed>.45:
  test_stage=2
  if DisplayServer.get_name()!="headless":
   get_viewport().get_texture().get_image().save_png(OS.get_environment("IT_CAPTURE")+"/"+test+".png")
  print("QA complete ",test," tick ",state.get("tick",-1))
  get_tree().quit()
# A room as the lobby service would describe it, for screenshots. No network.
func qa_room():
 page="lobby"
 var seats=[]
 for i in MAX_SEATS:seats.append({"civ":i%4,"color":i,"team":i%3+1,"bot":i>7})
 lobby={"seat":0,"room":{"name":"Commander","code":"K7QX2P","cap":12,
  "options":{"map":4,"size":3,"mode":1,"level":2,"resources":2,"era":1,"pop":500,"victory":"time","minutes":45,"reveal":1,"speed":1,"cheats":false,"seats":seats},
  "players":[{"name":"Commander","civ":1,"ready":true},{"name":"Marta","civ":0,"ready":true},{"name":"Iron Badger","civ":3,"ready":false}],
  "chat":["Marta: ready when you are",{"who":"Marta","set":{"map":4,"size":3},"seats":false},{"who":"Commander","set":{},"seats":true},"Iron Badger: one minute"]}}
 read_table()
 lobby_ui()
func snap_qa(kind):
 if DisplayServer.get_name()!="headless":
  get_viewport().get_texture().get_image().save_png(OS.get_environment("IT_CAPTURE")+"/"+test+"-"+kind+".png")


# The clock is 174 x 26 with a small gutter between neighboring labels.
const WONDER_HALF=Vector2(87,13)
const WONDER_ROW=28.
func wonder_label(goal,placed,panels,top,bottom):
 var point=goal
 var best=INF
 var margin=WONDER_HALF.x+4.
 for row in range(1+floori((bottom-top)/WONDER_ROW)):
  var y=top+row*WONDER_ROW
  var right=size.x
  for panel in panels:
   if panel.has_area() and y+WONDER_HALF.y>panel.position.y and y-WONDER_HALF.y<panel.end.y:
    right=minf(right,panel.position.x)
  var candidate=Vector2(clampf(goal.x,margin,right-margin),y)
  var distance=candidate.distance_squared_to(goal)
  if distance>=best:continue
  var occupied=false
  for other in placed:
   if is_equal_approx(other.y,y) and absf(other.x-candidate.x)<2.*WONDER_HALF.x+4.:
    occupied=true
    break
  if not occupied:
   best=distance
   point=candidate
   if best<.01:break
 return point

# Some command panels use a fixed ribbon instead of a folding table.
func score_bounds():
 if deck.has_method("score_area"):return deck.score_area()
 return Rect2(size.x-333,size.y-panel_y-28,328,27)

func draw_wonders(has_note=false):
 if not state.wonder.sites:return
 var panels=[score_bounds(),watch.area() if watch.on() else desk.alert_area()]
 if has_note and not over():panels.append(objective_rect(true))
 var placed=[]
 var projects=[]
 var top=78.+WONDER_HALF.y
 var bottom=size.y-panel_y-WONDER_HALF.y-4.
 for site in state.wonder.sites:
  var location=Vector2(site.x,site.y)
  var anchor=screen(location,3.8)
  if anchor.x<0 or anchor.x>=size.x or anchor.y>=size.y-panel_y:continue
  # At close zoom the roof can be above the field even when centered.
  if anchor.y<32 and screen(location).y<32:continue
  var goal=anchor-Vector2(0,15)
  if not placed:
   # Track the first roof while panning, keeping a row for every seat.
   var slack=bottom-top-(MAX_SEATS-1)*WONDER_ROW
   top+=minf(fposmod(clampf(goal.y,top,bottom)-top,WONDER_ROW),slack)
  var point=wonder_label(goal,placed,panels,top,bottom)
  placed.append(point)
  projects.append(site)
  # Draw connectors first so they never cross another clock's text.
  if point.distance_squared_to(goal)>14.*14.:
   hud.draw_line(point,anchor,vis.palette[int(site.i)],1.5,true)
 for j in placed.size():
  var point=placed[j]
  var site=projects[j]
  hud.draw_rect(Rect2(point-WONDER_HALF,2.*WONDER_HALF),INK)
  deck.wonder_star(hud,point-Vector2(70,0),10.,vis.palette[int(site.i)])
  caption(wonder_clock(site),point+Vector2(-52,5),14,GOLD,136)

# Both HUD buttons and Ctrl+H use the current snapshot. A Wonder may
# have fallen or the command tank may have boarded a transport since draw.
func visit_objective():
 if state.win!=-1:return false
 if state.has("wonder"):
  if not state.wonder.sites:
   last_wonder=null
   if state.dead:return false
  visit_wonder()
 elif state.has("hill"):center_at(Vector2(state.hill.x,state.hill.y))
 elif not state.dead and state.has("commandFocus"):deck.focus_id(int(state.commandFocus))
 else:return false
 return true

func visit_wonder():
 var sites=state.wonder.sites
 if sites:
  # Match the simulation's finish order. Array indices shift when a
  # University falls, and the same commander can start a new project.
  var next=sites[0]
  if last_wonder:
   for site in sites:
    if site.end>last_wonder.end or (site.end==last_wonder.end and site.i>last_wonder.i):
     next=site
     break
  last_wonder=next
  center_at(Vector2(next.x,next.y))
  return
 for u in units.values():
  if own(u) and u[1]=="university" and not u[9]:
   deck.focus_id(int(u[0]))
   return
 deck.flash("No completed University for this player." if watch.on() else "Build a University in the 2000s or later.")

func wonder_clock(site,tick=state.tick):
 if tick>=site.end:return "Complete"
 var building=tick<site.ready
 var seconds=maxi(0,ceili(((site.ready if building else site.end)-tick)*.1))
 return "%s   %d:%02d"%["Building" if building else "Defending",int(seconds/60),seconds%60]

# Leave room for "Defending", the clock and Ctrl+H even with wide names.
# Measure each commander once, outside the steady-state draw path.
func objective_name(seat):
 var name=session.players[int(seat)].name
 if not objective_names.has(name):
  var short=name.left(18)
  while short and ThemeDB.fallback_font.get_string_size(short+("…" if short!=name else ""),HORIZONTAL_ALIGNMENT_LEFT,-1,15).x>136:
   short=short.left(-1)
  objective_names[name]=short+("…" if short!=name else "")
 return objective_names[name]

func wonder_status():
 var plan=state.wonder
 if not plan.sites:
  if watch.on():return "No active Wonder   ·   Find University   ·   "+Hotkeys.label(self,"hq",Hotkeys.CTRL)
  return ("Defend" if plan.hold else "Race")+"   ·   Start a Wonder at a University   ·   "+Hotkeys.label(self,"hq",Hotkeys.CTRL)
 var first=plan.sites[0]
 var name=objective_name(first.i)
 if plan.sites.size()>1 and plan.sites[1].end==first.end:name="Joint lead"
 return "Wonder   ·   %s   ·   %s   ·   %s"%[name,wonder_clock(first),Hotkeys.label(self,"hq",Hotkeys.CTRL)]

func hill_status(h):
 var side=int(h.side)
 var owner="Neutral"
 if side>=100:owner="Team %d"%(side-100)
 elif side>=0:owner=objective_name(side)
 var remaining=ceili((h.goal-h.held)/10.)
 var status="   ·   Contested" if h.contested else ""
 return "Hill   ·   %s%s   ·   %d:%02d   ·   %s"%[owner,status,int(remaining/60),remaining%60,Hotkeys.label(self,"hq",Hotkeys.CTRL)]

# The same tile circle projected onto the battlefield and minimap. Only
# the public owner is used, so no unit in fog acquires a marker.
func draw_hill(canvas,point,rx,ry,mini):
 var h=state.hill
 var tint=Color("ff994e") if h.contested else GOLD
 if not h.contested and h.side>=0:
  var seat=session.allies.find(h.side)
  if seat>=0:tint=vis.palette[seat].lightened(.25)
 canvas.draw_set_transform(point,0.,Vector2(1.,ry/rx))
 canvas.draw_arc(Vector2.ZERO,rx,0,TAU,96,Color("08131ccc"),4. if mini else 6.,true)
 canvas.draw_arc(Vector2.ZERO,rx,0,TAU,96,tint,2. if mini else 3.,true)
 if h.held>0:
  canvas.draw_arc(Vector2.ZERO,rx+3. if mini else rx+7.,-PI*.5,-PI*.5+TAU*h.held/h.goal,96,Color.WHITE,2.,true)
 canvas.draw_set_transform(Vector2.ZERO)

# Leave the right edge for player controls or the spectator table.
# On narrow screens move below field messages while a build hint is up.
func objective_rect(has_note):
 var x=size.x-470-(watch.W+8 if watch.on() else 304)
 var y=42.
 if has_note and x<490:
  y=size.y-panel_y-(114 if chatting else 40)
  var scores=score_bounds()
  if Rect2(x,y,458,30).intersects(scores):
   # A tall spectator panel can push scores left of the minimap.
   if scores.position.x-466>=2.*(WONDER_HALF.x+4.):x=scores.position.x-466
   else:y=scores.position.y-38
 return Rect2(x,y,458,30)

func draw_strategic(has_note=false):
 if (state.has("hill") or state.has("wonder")) and state.win==-1 and not state.dead:
  var r=objective_rect(has_note)
  desk.objective_area=r
  box(r.position.x,r.position.y,r.size.x,r.size.y,INK)
  hud.draw_rect(r,GOLD if r.has_point(mouse) else desk.LINE,false,1.)
  caption(wonder_status() if state.has("wonder") else hill_status(state.hill),r.position+Vector2(12,21),15,GOLD,434)
 var banners=[]
 var deadline=state.get("deadline")
 if deadline and deadline.end>state.tick:
  var left=ceili((deadline.end-state.tick)*.1)
  banners.append("%s must win in %d:%02d or lose power"%[session.players[int(deadline.i)].name,int(left/60),left%60])

 var targets=state.get("strikes",[]).duplicate()
 var silo=one()
 if silo and silo[1]=="silo" and silo.size()>34 and silo[34] and silo[34].has("aim"):
  targets.append(silo[34].aim)
  banners.append("Launch hits both sides. First user must win in 8 minutes or be eliminated.")
 for strike in targets:
  var center_pt=screen(Vector2(strike.x,strike.y))
  hud.draw_set_transform(center_pt,0.,Vector2(1.,.5))
  hud.draw_arc(Vector2.ZERO,float(strike.get("radius",16))*28.284*zoom,0,TAU,96,Color("ff694c"),2.5,true)
  hud.draw_circle(Vector2.ZERO,6.,Color("ff694c"))
  hud.draw_set_transform(Vector2.ZERO)
  if strike.has("end"):
   var seconds=ceili((strike.end-state.tick)*.1)
   banners.append("Nuclear impact in %ds   ·   Sector %d, %d   ·   Disperse!"%[seconds,strike.x,strike.y])
 banners.append_array(state.get("alerts",[]))
 # The connection, first: the match keeps going while it reconnects.
 if session.get("online",false):
  if int(state.get("reconnecting",0))>0:banners.push_front("Connection lost %ds   ·   Reconnecting automatically, the match goes on"%int(state.reconnecting))
 # Keep the entire strategic warning visible beside the field reports at 1024px.
 var left=minf(size.x*.5-307.,size.x-924.)
 for j in mini(8,banners.size()):
  box(left,77+29*j,614,28,Color("381714eb"))
  caption(banners[j],Vector2(left+11,97+29*j),15,Color("ffdda3"),594)
