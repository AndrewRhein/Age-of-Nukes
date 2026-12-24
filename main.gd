extends Node3D
const Blast=preload("res://blast.gd")
const GOLD=Color("edc889")
const INK=Color("0c1b27f7")
const LIGHT=Color("e4edea")
const FADE=Color("a2b7bf")
var world=Node3D.new()
var camera=Camera3D.new()
var hud=Control.new()
var ui=Control.new()
var vis
var db
var size=Vector2(1280,720)
var server=TCPServer.new()
var peer
var token
var pid=-1
var ready_net=false
var inbox=PackedByteArray()
var started=Time.get_ticks_msec()
var page="loading"
var status=""
var host_mode=0
# Lobby host options: seat count and team preset.
var host_seats=2
var host_teams=0
var teams_checked=false
const DEFAULTS={"name":"Commander","civ":1,"map":0,"count":2,"level":1,"mode":0,"size":2,"resources":1,"era":0,"pop":11,"victory":0,"minutes":1,"reveal":0,"speed":0,"god":false,"seats":[]}
var profile=DEFAULTS.duplicate(true)
var session={}
var state={}
var units={}
var nodes={}
var resource_grid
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
var groups={}
var mouse=Vector2.ZERO
var hover=-1
var dragging=false
var pan=false
var minimoving=false
var epilogue=0.
var origin
var pipe_start=0
var place=""
var attack=false
var order_marks=[]
var order_serial=0
var check={}
var checked=Vector2(-1,-1)
var checked_tick=-1
var effects=[]
var timer=0.
var ui_tag=""
var showing_menu=false
var lobby={}
var busy=false
var poll=0.
var test=""
var test_stage=0
var crowd_seen={}
var elapsed=0.
var test_doors=0.
var visual_clock=0.
var inspect_keys=["tank","bradley","arty","humvee","apache","jet","ship","worker","rifle","rocket","hq","home","flats","office","market","farm","mill","airport","port","lab"]
var inspect_idx=0
var spin=0.
var inspect_firing=0
var demo_windup=0.
var sampled=-1
var sound=true
var panel_y=176
var deck
var library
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
 layer.add_child(hud)
 layer.add_child(ui)
 for c in [hud,ui]:
  c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
  c.mouse_filter=Control.MOUSE_FILTER_IGNORE
 hud.draw.connect(paint)
 size=get_viewport().get_visible_rect().size
 vis=preload("res://visuals.gd").new(world)
 db=vis.db
 for k in db.catalog:
  var model=db.catalog[k]
  if model.get("kit",false) and not model.get("flat",false) and not k in inspect_keys:
   inspect_keys.append(k)
 deck=preload("res://command.gd").new(self)
 library=preload("res://library.gd").new()
 add_child(library)
 get_viewport().size_changed.connect(resize)
 for a in OS.get_cmdline_user_args():
  if a.begins_with("--test="):test=a.trim_prefix("--test=")
 if test=="":load_profile()
 ensure_seats()
 if server.listen(0,"127.0.0.1")!=OK:
  status="Local match service unavailable."
  return
 token=Crypto.new().generate_random_bytes(24).hex_encode()
 var folder=OS.get_executable_path().get_base_dir().path_join("engine")
 if OS.has_feature("editor"):folder=ProjectSettings.globalize_path("res://engine")
 var app=folder.path_join("node.exe") if OS.get_name()=="Windows" else "node"
 if OS.has_feature("editor") and not FileAccess.file_exists(app):app="node"
 pid=OS.create_process(app,[folder.path_join("bridge.mjs"),str(server.get_local_port()),token],false)
 if pid<0:status="Could not launch the local engine. Extract the whole folder first."
 hud.queue_redraw()

func _exit_tree():
 if peer:peer.disconnect_from_host()
 if pid>0 and OS.is_process_running(pid):OS.kill(pid)
 server.stop()

func send(data):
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
   var packet=JSON.parse_string(inbox.slice(pos,i).get_string_from_utf8())
   pos=i+1
   if not ready_net:
    if not packet is Dictionary or packet.get("token","")!=token:
     peer.disconnect_from_host()
     inbox.clear()
     peer=null
     return
    ready_net=true
    server.stop()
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
    if test in ["seats","teams"]:
     # Twelve seats in six teams of two on the setup screen, then a match.
     profile.mode=0;profile.map=3;profile.size=2;profile.count=12
     for s in MAX_SEATS:profile.seats[s].team=int(s/2)+1
     setup_ui()
     if test=="teams":start_setup()
    if test=="launch":
     # Start from the setup screen with non-default seats and options.
     setup_ui()
     profile.map=5;profile.size=1;profile.count=3;profile.pop=2;profile.god=true;profile.reveal=2;profile.era=1;profile.resources=2
     set_color(1,6)
     set_civ(2,0)
     start_setup()
    if test=="options":options_ui()
    if test=="models":menu_mode="models";home()
    if test in ["desert","oasis","dunes"]:
     profile.map=["desert","oasis","dunes"].find(test)+3
     play(false,false)
    if test in ["city","solo","stress","foreign","controls","panel","wide","roster","conquest","tree","branches","front","runway","dive","orders","strategy","commands","lineup","crowd","groups","board","market"]:
     if test=="strategy":profile.civ=1
     if test=="market":profile.god=true
     if test=="foreign":profile.civ=2
     play(test in ["strategy","city","panel","wide","runway","dive","commands","crowd","groups","board","market"],test in ["stress","orders"],test in ["conquest","tree"],test=="front")
    if test=="inspect":inspect()
   elif packet is Dictionary:receive(packet)
  if pos:inbox=inbox.slice(pos)

func receive(p):
 if p.has("error"):
  busy=false
  status=p.error
  if page=="lobby":lobby_ui()
  hud.queue_redraw()
 elif p.has("lobby"):
  busy=false
  if page!="lobby":return
  var old=JSON.stringify(lobby)
  lobby=p.lobby
  if old!=JSON.stringify(lobby) or not status.is_empty():status="";lobby_ui()
 elif p.has("mark"):
  for mark in order_marks:
   if mark.serial==int(p.mark):
    for slot in p.slots:mark.points.append(Vector2(slot[0],slot[1]))
    break
 elif p.has("check"):
  if p.check==place and p.get("start",0)==pipe_start and Vector2(p.x,p.y)==checked:check=p
 elif p.has("preview"):
  if page=="setup":show_preview(p)
 elif p.has("init"):
  session=p
  deck.reset()
  formation="unit"
  intent=""
  motion.reset(p.online)
  waiting_fx.clear()
  order_marks.clear()
  choosing_rally=false
  page="game"
  clear()
  state={}
  units.clear()
  last_seen.clear()
  scouted_buildings.clear()
  survey=0
  selected.clear()
  groups.clear()
  effects.clear()
  attack=false
  place=""
  if not p.online or not chatting:
   chatting=false
   match_msg=""
  showing_menu=false
  vis.battlefield(p)
  index_resources(p.nodes)
  focus=Vector2(p.center[0],p.center[1])+Vector2(1.8,1.8)
  zoom=FIELD_ZOOM
  move_camera()
  ui_tag=""
  sampled=-1
  elapsed=0.
  update_scene=true
 elif p.has("tick") and page=="game":
  if p.has("correction"):reconcile_replay(p.correction)
  if p.get("alerts",[])!=state.get("alerts",[]) and p.get("alerts",[]):tone(320,.45)
  var ending_god=state.get("god",false) and not p.god
  if p.god and not state.get("god",false):
   # Save both old sightings and buildings still visible on entry.
   scouted_buildings=last_seen.duplicate()
   for id in units:
    if enemy_building(units[id]):scouted_buildings[id]=units[id]
  if state.get("god",false)!=p.god:checked=Vector2(-1,-1)
  state=p
  var fresh={}
  for u in state.units:fresh[int(u[0])]=u
  for f in p.fx:
   if f.get("boom",false) and f.has("from"):vis.retire(f)
  vis.set_fog(state.fog,state.shade)
  update_intel(fresh,vis.visibility,ending_god)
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
   nodes.erase(int(id))
   vis.remove(int(id))
  # A cut tree, picked bush or mined heap changes its picture in place.
  for d in p.get("drain",[]):
   var nid=int(d[0])
   if not nodes.has(nid):continue
   var node=nodes[nid].duplicate()
   node.resize(7)
   node[6]=int(d[1])
   nodes[nid]=node
   if vis.objs.has(nid):
    vis.remove(nid)
    vis.plant(node)
  units=fresh
  deck.track_launches(p.get("strikes",[]),fresh,p.tick)
  deck.update_data()
  motion.push(p.tick,units)
  selected=selected.filter(func(id):return units.has(id))
  waiting_fx.append_array(p.fx)
  refresh()

func index_resources(source):
 resource_grid=preload("res://resource_grid.gd").new(source)
 # Stage changes replace node arrays, leaving the starting records intact.
 nodes=resource_grid.original.duplicate()

# Replaying remote orders corrects the existing match. Never rebuild the
# map or reset camera, chat and hotkeys as if the player had just joined.
func reconcile_replay(correction):
 if correction.restored:
  for id in correction.restored:
   var node=resource_grid.original.get(int(id))
   if node:nodes[int(id)]=node
  resource_grid.refresh=true
  update_scene=true
 if not correction.has("stable"):return
 # Only entities allocated before the changed order are guaranteed to
 # retain their IDs. Never attach an old selection or rig to a new unit.
 var stable=int(correction.stable)
 for registry in [units,last_seen]:
  for id in registry.keys():
   if id>stable:
    vis.remove(id)
    registry.erase(id)
 selected=selected.filter(func(id):return id<=stable)
 for key in groups:
  groups[key]=groups[key].filter(func(id):return id<=stable)
 for id in deck.launches.keys():
  if id>stable:deck.launches.erase(id)
 if hover>stable:hover=-1
 waiting_fx.clear()
 motion.reset(true)
 checked=Vector2(-1,-1)
 check={}

func enemy_building(u):
 return not friendly(u[2]) and db.types[u[1]].get("b",false)

# Keep only the last visible building pose, separate from selectable
# units and order targets. Scout the center tile to invalidate the record.
func update_intel(fresh,light,ending_god=false):
 for id in units:
  if fresh.has(id):continue
  var u=units[id]
  if not ending_god and enemy_building(u):
   last_seen[id]=u
  else:vis.remove(id)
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
 while waiting_fx and waiting_fx.front().t<=motion.cursor+.03:
  var f=waiting_fx.pop_front()
  # Keep the strategic strike even when the camera is elsewhere.
  if f.get("nuclear",false):
   vis.fx.detonate(Vector3(f.x,0.,f.y),f.t*.1,float(f.radius))
   continue
  if f.get("boom",false) and (f.k=="worker" or db.types[f.k].get("category","")=="Infantry"):continue
  # A worker's tool swing has no round to draw.
  if f.get("melee",false):continue
  if not on_screen(Vector2(f.x,f.y),90) and (not f.has("tx") or not on_screen(Vector2(f.tx,f.ty),90)):continue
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
   if f.get("sky",false):end.y=f.get("height",2.5)
   effects.append([pt,end,0.,kind,f.k,.17,2.6 if kind=="wreck" else 1.12,f.t])
   continue
  if session.stress and vis.fx.rounds.size()>=120:continue
  var start=vis.muzzle(f)
  var to_air=f.get("toAir",false)
  var end=Vector3(f.tx,f.get("height",2.8) if to_air else .52,f.ty)
  var opts={"seat":int(f.get("seat",0)),"to_air":to_air,"born":born,"tick":int(f.t),"launcher":vis.launcher_length(f)}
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
  if vis.fx.rounds.size()<5:tone(82 if f.get("k","")=="rifle" else 47,.19,true)

const VIEW_OFFSET=Vector3(1.,.81649658,1.)
func move_camera():
 var center=Vector3(focus.x,0.,focus.y)
 camera.size=size.y/(28.28427*zoom)
 camera.position=center+VIEW_OFFSET*190
 camera.look_at(center)
 if vis and vis.outlines:vis.outlines.sync(camera,size)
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

func adjust_view():
 var win=get_window()
 # Use physical pixels on wide displays. Keep the commands legible on smaller screens.
 var resolution=win.size.max(Vector2i(1280,720)) if win.size.x>=1280 and win.size.y>=720 else Vector2i(1280,720)
 if win.content_scale_size!=resolution:win.content_scale_size=resolution

func resize():
 size=get_viewport().get_visible_rect().size
 if page=="home":home()
 elif page=="setup":setup_ui()
 elif page=="options":options_ui()
 elif page=="lobby":lobby_ui()
 elif page=="game":
  move_camera()
  ui_tag=""
  refresh()
 elif page=="inspect":inspect()

func _process(dt):
 for i in range(order_marks.size()-1,-1,-1):
  order_marks[i].age+=dt
  if order_marks[i].age>=.66:order_marks.remove_at(i)
 network()
 timer+=dt
 elapsed+=dt
 if page=="loading" and Time.get_ticks_msec()-started>12000 and status=="":
  status="The local engine did not respond. Check the engine folder and restart."
  hud.queue_redraw()
 if page=="lobby":
  poll-=dt
  if poll<=0 and not busy:request("poll" if lobby.has("room") else "list")
 if page=="game" and state:
  var delta=Vector2.ZERO
  if not chatting and not showing_menu and not deck.tree_open:
   delta=Input.get_vector("ui_left","ui_right","ui_up","ui_down")
   delta+=Vector2(int(Input.is_key_pressed(KEY_D))-int(Input.is_key_pressed(KEY_A)),int(Input.is_key_pressed(KEY_S))-int(Input.is_key_pressed(KEY_W)))
   if delta!=Vector2.ZERO:
    focus=at(size*.5+delta.normalized()*580.*dt).clamp(Vector2.ZERO,Vector2.ONE*vis.mapn)
    move_camera()
  repeat_delete(dt)
  if not state.pause:visual_clock+=dt*state.speed
  if update_scene:
   if last_seen:draw_intel()
   resource_grid.sync(vis,nodes,screen(Vector2.ZERO),size,zoom)
   update_scene=false
  motion.advance(dt,state.speed,state.pause or state.win!=-1)
  # Let the last explosions play out after the clock has stopped.
  epilogue=epilogue+dt if state.win!=-1 else 0.
  vis.fx.set_clock(motion.cursor*.1+epilogue)
  vis.throttle=zoom<.81 or (units.size()>155 and zoom<1.6)
  for u in units.values():
   var id=int(u[0])
   if on_screen(Vector2(u[3],u[4]),170*zoom):
    var pose=motion.sample(u) if not db.types[u[1]].get("b",false) or u[1] in ["atGun","flak"] else u
    if u[1]=="silo" and u[14]>0:
     pose=u.duplicate()
     pose[14]=maxf(0.,u[14]+motion.cursor-state.tick)
    vis.update(pose,0. if state.pause else dt*state.speed,visual_clock)
   elif vis.objs.has(id):vis.remove(id)
  dispatch_effects()
  vis.advance_remains(motion.cursor+epilogue*10.)
  vis.update_strikes(state.get("strikes",[]),motion.cursor)
  vis.fx.advance()
  if place!="" and not showing_menu:
   preview_site(snap_pos(at(mouse)))
  if timer>.058:
   hover=pick(mouse) if mouse.y>=32 and mouse.y<size.y-panel_y else -1
   timer=0.
  hud.queue_redraw()
 if page=="inspect":
  visual_clock+=dt
  if not pan:spin+=dt*.19
  var k=inspect_keys[inspect_idx]
  var u=[0,k,0,0,0,spin,spin+sin(visual_clock*.86)*.84,1,1,0,visual_clock*1.6,1,false,true,0,"",inspect_firing,[],[1] if sin(visual_clock)>0 else [],[],0]
  if db.types[k].get("b",false):u[5]=0;u[6]=0
  if k=="silo":u[14]=fposmod(visual_clock*10.,96.)
  vis.update(u,dt,visual_clock)
  if demo_windup>0.:
   demo_windup=maxf(0.,demo_windup-dt)
   launch_demo(k,1.-smoothstep(0.,.36,demo_windup),demo_windup==0.)
  if db.types[k].get("b",false) and not db.catalog[k].get("flat",false):vis.objs[0].body.rotation.y=-spin
  vis.fx.advance(dt)
  hud.queue_redraw()
 if page in ["inspect","game"]:
  for j in range(effects.size()-1,-1,-1):
   var fx=effects[j]
   fx[2]=maxf(0.,(motion.cursor-fx[7])*.1) if page=="game" else fx[2]+dt
   if fx[2]>=fx[6]:effects.remove_at(j)
 if test!="":qa()

func clear():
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
const MODES=["Standard game","Conquest","City start","Frontline","Benchmark"]
const MODE_INFO=["Start in the 1970s with a headquarters, a few workers and a small guard.","Start in the 2000s with an established base, an army and large stockpiles.","Explore a developed base with current-day forces. Rivals start normally.","Two Conquest armies meet on Sapphire Coast. Press H for your base.","A paused four-army combat benchmark of 2,000 units."]
const MAP_INFO=["A wooded island with a wide sandy shore.","A sea inlet splits the island. Pine forests.","An island ring around a central bay.","Wide open sand with scattered oases, palm groves and steel outcrops.","Open desert around a great lake ringed with palms.","Endless dunes. Few oases and long marches between bases.","Each army holds its own island. Ports and landings decide it.","North against south with shared sight. Odd seats hold the north coast, even seats the south."]
const ONE_SIZE=["Islands","Team Islands"]
const SIZES=["Small","Medium","Large"]
const PLENTY=["Low","Standard","High","Very high"]
const POPS=[75,100,150,200,250,300,400,500,750,1000,1500,2000]
const VICTORY=["Conquest","Headquarters","Time limit"]
const VICTORY_KEYS=["conquest","hq","time"]
const MINUTES=[15,30,45,60,90]
const REVEAL=["Normal","Explored","All visible"]
const SPEEDS=["Normal","Fast"]
const LEVELS=["Peaceful","Standard","Veteran"]
const COLOR_NAMES=["Blue","Red","Green","Yellow","Purple","Cyan","Orange","Grey","Pink","Brown","Lime","Maroon"]
# Up to twelve seats. Team 0 is free for all; teams 1-6 are alliances.
const MAX_SEATS=12
const TEAM_NAMES=["None","Team 1","Team 2","Team 3","Team 4","Team 5","Team 6"]
const HOST_TEAMS=["Free for all","2 teams","3 teams","4 teams","6 teams","Setup screen teams"]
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
 sound=bool(cfg.get_value("options","sound",sound))
func save_profile():
 if test!="":return
 var cfg=ConfigFile.new()
 for k in profile:cfg.set_value("setup",k,profile[k])
 cfg.set_value("options","sound",sound)
 cfg.set_value("options","pops",POPS.size())
 cfg.save("user://setup.cfg")
func ensure_seats():
 var seats=profile.seats if profile.seats is Array else []
 while seats.size()<MAX_SEATS:
  var i=seats.size()
  # A new seat takes the first colour no other seat uses.
  var used=seats.map(func(s):return int(s.color))
  var c=i
  for k in COLOR_NAMES.size():
   if not k in used:
    c=k
    break
  seats.append({"civ":(profile.civ+i)%db.nations.size(),"color":c,"team":0})
 for seat in seats:
  if not seat.has("team"):seat.team=0
 profile.seats=seats
 profile.seats[0].civ=profile.civ
 profile.map=clampi(profile.map,0,db.maps.size()-1)

func home():
 chatting=false
 match_msg=""
 page="home"
 status=""
 lobby={}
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
 var items=[]
 heading("Model Library" if menu_mode=="models" else "Main Menu",x,y-62,w,24,HORIZONTAL_ALIGNMENT_CENTER)
 if menu_mode=="models":
  items=[["3D Unit Study",inspect,"Turn, zoom and fire every unit and building model."],["All Models",library.open,"Every 3D model in the repository with its ID, and the units and buildings that use it."],["Back",func():menu_mode="main";home(),""]]
 else:
  items=[["Single Player",setup_ui,"Set up a match against computer opponents."],["Multiplayer",open_lobby,"Host or join a game through the lobby service."],["Model Library",func():menu_mode="models";home(),"Inspect every unit and building model."],["Options",options_ui,"Sound and display."],["Quit",func():get_tree().quit(),"Exit to the desktop."]]
 for item in items:
  menu_button(item[0],x,y,w,56,item[1],item[2])
  y+=70
 label(build_id,18,size.y-34,300,24,13,FADE)
 var keys=label("F11   Fullscreen",size.x-318,size.y-34,300,24,13,FADE)
 keys.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
func title_x():
 return (banner_x()+banner_w()+size.x)*.5
func banner_x():
 return maxf(70.,size.x*.09)
func banner_w():
 return 420.

func options_ui():
 page="options"
 clear()
 var w=560.
 var x=size.x*.5-w*.5
 var y=size.y*.5-200
 heading("Options",x,y,w,34,HORIZONTAL_ALIGNMENT_CENTER)
 y+=80
 label("Sound effects",x+40,y,220,38,17,LIGHT)
 choice(["On","Off"],0 if sound else 1,x+280,y,220,func(i):sound=i==0;save_profile())
 y+=56
 label("Display",x+40,y,220,38,17,LIGHT)
 choice(["Window","Fullscreen"],1 if get_window().mode==Window.MODE_FULLSCREEN else 0,x+280,y,220,func(i):get_window().mode=Window.MODE_FULLSCREEN if i==1 else Window.MODE_WINDOWED)
 y+=56
 label("Commander name",x+40,y,220,38,17,LIGHT)
 var name_box=edit(profile.name,x+280,y,220,18)
 name_box.text_changed.connect(func(t):profile.name=t.strip_edges() if t.strip_edges()!="" else "Commander")
 y+=56
 label("Match setup",x+40,y,220,38,17,LIGHT)
 button("Restore defaults",x+280,y,220,38,func():
  for k in ["mode","size","resources","era","pop","victory","minutes","reveal","speed","god","level"]:profile[k]=DEFAULTS[k]
  profile.seats=[]
  save_profile()
  options_ui())
 menu_button("Back",x+w*.5-120,y+86,240,50,func():save_profile();home())

func setup_ui():
 page="setup"
 from_setup=true
 ensure_seats()
 clear()
 var r=setup_rect()
 var x=r.position.x
 var y=r.position.y
 var w=r.size.x
 var mode=int(profile.mode)
 var fixed_map=mode in [3,4]
 # Conquest always opens in the 2000s; a later start is still possible.
 var floor_era=1 if mode==1 else 0
 heading("Single Player   ·   "+MODES[mode],x+26,y+12,w*.62,28)
 label(MODE_INFO[mode],x+28,y+52,w*.62,22,14,FADE)
 # Players: slot, nation, colour.
 var lx=x+26
 var lw=w*.5-40
 heading("Players",lx,y+92,200,20)
 var cols=[lx+34,lx+34+lw*.31,lx+34+lw*.57,lx+34+lw*.79]
 var cw=[lw*.30,lw*.25,lw*.21,lw*.21-34]
 for c in 4:label(["Commander","Nation","Colour","Team"][c],cols[c],y+128,cw[c],20,13,FADE)
 var count=seat_count()
 var shown=seat_rows()
 var rh=row_height()
 var fixed_teams=mode in [3,4] or team_map()
 for i in shown:
  var yy=y+150+i*rh
  var ch=rh-6.
  var open=i<count
  if i==0:
   var name_box=edit(profile.name,cols[0],yy,cw[0],18,ch)
   name_box.text_changed.connect(func(t):profile.name=t.strip_edges() if t.strip_edges()!="" else "Commander")
  else:
   var slot=choice(["Computer","Closed"],0 if open else 1,cols[0],yy,cw[0],set_slot.bind(i),ch)
   slot.disabled=mode in [3,4] or i==1
  var nation=choice(db.nations.map(func(n):return n[0]),int(profile.seats[i].civ),cols[1],yy,cw[1],set_civ.bind(i),ch)
  nation.disabled=not open or mode==4
  var tint=choice(COLOR_NAMES,int(profile.seats[i].color),cols[2],yy,cw[2],set_color.bind(i),ch)
  for c in COLOR_NAMES.size():tint.set_item_icon(c,swatch(c))
  tint.disabled=not open or mode==4
  # Team Islands is always north against south.
  var names=["North","South"] if team_map() else TEAM_NAMES
  var pick=i%2 if team_map() else int(profile.seats[i].get("team",0)) if not fixed_teams else 0
  var team=choice(names,pick,cols[3],yy,cw[3],set_team.bind(i),ch)
  team.disabled=not open or fixed_teams
  team.tooltip_text="Allies share sight, never fire on each other and win together. None plays free for all."
 # Map preview below the players.
 var py=y+150+shown*rh+8
 heading(db.maps[profile.map],lx,py,lw,20)
 label(MAP_INFO[profile.map] if profile.map<MAP_INFO.size() else "",lx,py+32,lw,22,13,FADE)
 request_preview()
 # Settings: two columns of labelled toggles.
 var sx=x+w*.5+10
 var sw=(w*.5-46)*.5
 heading("Game Settings",sx,y+92,300,20)
 var rows=[
  ["Game mode",MODES,mode,func(i):profile.mode=i;setup_ui(),false],
  ["Map",db.maps,int(profile.map),func(i):profile.map=i;setup_ui(),fixed_map],
  ["Map size",SIZES,int(profile.size),func(i):profile.size=i;setup_ui(),fixed_map or db.maps[int(profile.map)] in ONE_SIZE],
  ["Difficulty",LEVELS,int(profile.level),func(i):profile.level=i,mode==4],
  ["Resources",PLENTY,int(profile.resources),func(i):profile.resources=i,fixed_map],
  ["Starting era",db.ages.slice(floor_era),maxi(int(profile.era),floor_era)-floor_era,func(i):profile.era=i+floor_era,fixed_map],
  ["Population limit",POPS.map(func(n):return str(n)),int(profile.pop),func(i):profile.pop=i,fixed_map],
  ["Victory",VICTORY,int(profile.victory),func(i):profile.victory=i;setup_ui(),fixed_map],
  ["Time limit",MINUTES.map(func(n):return "%d minutes"%n),int(profile.minutes),func(i):profile.minutes=i,fixed_map or int(profile.victory)!=2],
  ["Reveal map",REVEAL,int(profile.reveal),func(i):profile.reveal=i,fixed_map],
  ["Game speed",SPEEDS,int(profile.speed),func(i):profile.speed=i,fixed_map],
  ["God mode",["Off","On"],1 if profile.god else 0,func(i):profile.god=i==1,fixed_map],
 ]
 var tips=["Standard, Conquest, City start, Frontline or the 2,000-unit benchmark.","The battlefield. Desert maps are large, open and dry.","Small and Medium maps shrink the island and move the starts closer. The two island maps have one size.","Computer opponents: Peaceful never attacks, Veteran attacks early and often.","Starting stockpiles: half, normal, double or four times.","Begin in a later era with its upgrades already researched.","The most population any player can house.","Conquest: destroy every unit producer. Headquarters: lose your HQ and every town center and you lose. Time limit: the largest standing force and economy wins when time runs out.","Length of a Time limit match.","Explored shows the terrain. All visible removes the fog of war.","Fast runs the simulation at double speed.","Infinite resources, instant construction and training, full vision and maximum population. Solo only. Type /god in chat to toggle."]
 var per=6
 for j in rows.size():
  var row=rows[j]
  var cx=sx+(sw+20)*int(j/per)
  var cy=y+128+(j%per)*62
  label(row[0],cx,cy,sw,20,13,FADE)
  var opt=choice(row[1],row[2],cx,cy+20,sw,row[3])
  opt.disabled=row[4]
  opt.tooltip_text=tips[j]
 # Bottom bar.
 var by=y+r.size.y-70
 menu_button("Start Game",x+w-300,by,270,52,start_setup,"Begin the match with these settings.")
 menu_button("Back",x+w-470,by,150,52,func():save_profile();home())
 label("Hover over a setting for details.   Esc   Back",x+28,by+12,w-520,28,13,FADE)

# Frontline is a duel and the benchmark always fills four seats.
func team_map():
 return int(profile.mode)<3 and db.maps[int(profile.map)]=="Team Islands"
func seat_count():
 return 2 if int(profile.mode)==3 else 4 if int(profile.mode)==4 else clampi(int(profile.count),2,MAX_SEATS)
# The open seats and one closed seat below them, at least four rows.
func seat_rows():
 return clampi(seat_count()+1,4,MAX_SEATS)
# Rows shrink to leave room for the map preview.
func row_height():
 var r=setup_rect()
 return clampf((r.size.y-150-90-170)/seat_rows(),28.,46.)
# Team per seat as the match engine reads it: 0 free for all, 1-6 a team.
func seat_teams():
 var out=[]
 for i in seat_count():
  out.append(i%2+1 if team_map() else 0 if int(profile.mode) in [3,4] else int(profile.seats[i].get("team",0)))
 return out

func setup_rect():
 var w=minf(size.x-60,1320.)
 var h=minf(size.y-50,800.)
 return Rect2(floor((size.x-w)*.5),floor((size.y-h)*.5),w,h)
func set_slot(i,v):
 # Slots fill from the top. Closing a slot closes those below it.
 profile.count=clampi(i if v==1 else i+1,2,MAX_SEATS)
 setup_ui()
func set_team(i,v):
 profile.seats[i].team=v
 setup_ui()
func set_civ(i,v):
 profile.seats[i].civ=v
 if i==0:profile.civ=v
func set_color(i,v):
 # Keep colours unique: trade with the seat that had it.
 for j in profile.seats.size():
  if j!=i and int(profile.seats[j].color)==v:profile.seats[j].color=profile.seats[i].color
 profile.seats[i].color=v
 setup_ui()
func swatch(c):
 while swatches.size()<=c:
  var img=Image.create_empty(18,18,false,Image.FORMAT_RGBA8)
  img.fill(Color("111111"))
  img.fill_rect(Rect2i(2,2,14,14),vis.base_palette[swatches.size()%vis.base_palette.size()])
  swatches.append(ImageTexture.create_from_image(img))
 return swatches[c]
func start_setup():
 save_profile()
 match int(profile.mode):
  0:play(false,false)
  1:play(false,false,true)
  2:play(true,false)
  3:play(false,false,true,true)
  4:play(false,true)
func request_preview():
 var mode=int(profile.mode)
 var map=0 if mode==3 else int(profile.map)
 var map_size=2 if mode in [3,4] else int(profile.size)
 var count=seat_count()
 var teams=seat_teams()
 var key="%d/%d/%d/%s"%[map,map_size,count,str(teams)]
 if key==preview_key:return
 preview_key=key
 send({"op":"preview","map":map,"size":map_size,"count":count,"teams":teams})
func show_preview(p):
 var raw=Marshalls.base64_to_raw(p.preview)
 var dry=p.get("biome","")=="desert"
 preview_n=int(p.n)
 var img=Image.create_empty(preview_n,preview_n,false,Image.FORMAT_RGBA8)
 for i in raw.size():
  var t=raw[i]
  var c=Color("0b2f49") if t<=75 else Color("15506a") if t<128 else (Color("d2b77a") if dry else Color("b4a562")) if t<=150 else (Color("c9a866") if dry else Color("4a6a3a"))
  img.set_pixel(i%preview_n,i/preview_n,c)
 preview_tex=ImageTexture.create_from_image(img)
 preview_bases=p.bases
 hud.queue_redraw()
func draw_setup():
 var r=setup_rect()
 box(0,0,size.x,size.y,Color("050b12b8"))
 box(r.position.x,r.position.y,r.size.x,r.size.y,Color("101b22f4"))
 for k in 2:
  var e=r.grow(-2-k*5)
  hud.draw_rect(e,GOLD if k==0 else Color("8a7249"),false,1.)
 box(r.position.x+20,r.position.y+86,r.size.x-40,1,Color("8a7249"))
 box(r.position.x+r.size.x*.5-6,r.position.y+100,1,r.size.y-190,Color("8a724988"))
 box(r.position.x+20,r.end.y-86,r.size.x-40,1,Color("8a7249"))
 # Seat numbers in player colours, AOE style.
 var count=seat_count()
 var rh=row_height()
 for i in seat_rows():
  var yy=r.position.y+150+i*rh
  var c=vis.base_palette[int(profile.seats[i].color)%vis.base_palette.size()] if i<count else Color("3a4246")
  box(r.position.x+26,yy+1,28,rh-4,Color("0a0f12"))
  box(r.position.x+28,yy+3,24,rh-8,c)
  hud.draw_string(SERIF,Vector2(r.position.x+(29 if i>=9 else 33),yy+rh*.5+6),str(i+1),HORIZONTAL_ALIGNMENT_LEFT,-1,15 if i>=9 else 18 if rh<40 else 20,Color("0c1014"))
 # Map preview in the battlefield's 2:1 projection.
 if preview_tex:
  var py=r.position.y+150+seat_rows()*rh+64
  var room=r.end.y-90-py
  var half=minf(room-12,r.size.x*.25-40)
  var c=Vector2(r.position.x+r.size.x*.25-4,py+room*.5)
  var sx=half/preview_n
  var sy=half*.5/preview_n
  var top=c-Vector2(0,half*.5)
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
   var col=vis.base_palette[int(profile.seats[i].color)%vis.base_palette.size()] if i<profile.seats.size() else LIGHT
   hud.draw_circle(pt,9.,Color("0a0f12"))
   hud.draw_circle(pt,7.,col)
   hud.draw_string(SERIF,pt+Vector2(-4,5),str(i+1),HORIZONTAL_ALIGNMENT_LEFT,-1,13,Color("0c1014"))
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

func play(city,stress,conquest=false,front=false):
 clear()
 page="loading"
 started=Time.get_ticks_msec()
 status=""
 ensure_seats()
 var options={"name":profile.name,"civ":profile.civ,"map":profile.map,"count":profile.count,"level":profile.level,
  "size":profile.size,"resources":profile.resources,"era":profile.era,"pop":POPS[clampi(profile.pop,0,POPS.size()-1)],
  "victory":VICTORY_KEYS[clampi(profile.victory,0,2)],"minutes":MINUTES[clampi(profile.minutes,0,MINUTES.size()-1)],
  "reveal":profile.reveal,"speed":profile.speed+1,"god":bool(profile.god)}
 # Seat nations and colours come only from the setup screen.
 if from_setup:options.seats=profile.seats.slice(0,seat_count())
 options.merge({"op":"solo","front":front,"conquest":conquest,"city":city,"stress":stress})
 send(options)

func inspect():
 demo_windup=0.
 page="inspect"
 clear()
 vis.reset()
 vis.roster=[{"civ":1}]
 vis.fog.set_image(vis.clear_sky())
 effects.clear()
 var k=inspect_keys[inspect_idx]
 var b=db.types[k].get("b",false)
 zoom=clampf(10.5/(db.types[k].size if b else (2.85 if k=="ship" else 1.7 if k=="apache" else .53 if k in ["worker","rifle","rocket"] else 1.)),2.,25.)
 focus=Vector2.ONE*(-1.15 if b else -.61)
 var model=db.catalog[k]
 var styles=model.get("skins",[])
 if styles:model=styles[vis.study_skin]
 if model.get("kit",false):zoom=clampf(22./model.span,1.6,22.)
 if k=="airport":zoom=2.55
 spin=.1
 move_camera()
 var ids=library.ids_for(k,vis.study_skin if styles else -1)
 label("UNIT STUDY     /     SHARED MODELS"+("     /     "+", ".join(PackedStringArray(ids)) if ids else ""),36,25,650,25,14,GOLD)
 label(model.name,34,48,size.x-510,48,30)
 choice(inspect_keys.map(func(key):return db.types[key].name),inspect_idx,size.x-433,33,270,study)
 button("Back",size.x-141,32,110,40,home)
 button("Previous",size.x/2-215,size.y-77,133,44,cycle.bind(-1))
 if styles:
  button("Style %d / %d"%[vis.study_skin+1,styles.size()],size.x/2-68,size.y-77,136,44,next_style,true)
 else:
  button("Fire",size.x/2-68,size.y-77,136,44,fire_demo,true).disabled=b or not model.tip or not db.types[k].get("damage",0)
 button("Next",size.x/2+82,size.y-77,133,44,cycle.bind(1))
 button("All models",size.x-201,size.y-77,170,44,library.open)
 label("Wheel to zoom" if model.get("flat",false) else "Drag to rotate    /    Wheel to zoom",32,size.y-69,345,28,14,FADE)
func next_style():
 vis.study_skin=(vis.study_skin+1)%db.catalog[inspect_keys[inspect_idx]].skins.size()
 inspect()
func study(index):
 inspect_idx=index
 vis.study_skin=0
 inspect()
func cycle(j):
 study(posmod(inspect_idx+j,inspect_keys.size()))
func fire_demo():
 if not vis.objs.has(0) or demo_windup>0.:return
 var k=inspect_keys[inspect_idx]
 if not db.catalog[k].tip or db.types[k].get("b",false):return
 if k in vis.WINDUP:
  demo_windup=.36
 else:launch_demo(k,1.)

func launch_demo(k,amount,release=true):
 var rig=vis.objs[0]
 var a=rig.gun if rig.model.turret else rig.yaw
 var shot={"x":0,"y":0,"k":k,"from":0,"angle":a,"seat":0,"t":inspect_firing}
 if k in vis.WINDUP:vis.aim_launch(shot,amount)
 if not release:return
 var start=vis.muzzle(shot)
 var target=start+Vector3(cos(a),0,sin(a))*4
 var now=vis.fx.clock
 if k in ["arty","mlrs","mortar","bomber"]:
  target.y=.14
  vis.fx.fire(start,target,k,{"flight":.7,"born":now,"launcher":vis.launcher_length(shot)})
  vis.fx.blast(target,k,now+.7)
 else:vis.fx.fire(start,target,k,{"born":now,"launcher":vis.launcher_length(shot)})
 inspect_firing+=1
 tone(49,.33,true)

func tone(freq,seconds,noise=false):
 if not sound or DisplayServer.get_name()=="headless":return
 var player=AudioStreamPlayer.new()
 add_child(player)
 var wav=AudioStreamWAV.new()
 var data=PackedByteArray()
 for j in int(seconds*16000):
  var t=j/16000.
  var a=sin(t*TAU*freq*(1.-.28*t/seconds))
  if noise:a=a*.65+randf_range(-.35,.35)
  data.append(int(a*exp(-t*5./seconds)*58)&255)
 wav.format=AudioStreamWAV.FORMAT_8_BITS
 wav.mix_rate=16000
 wav.data=data
 player.stream=wav
 player.finished.connect(player.queue_free)
 player.play()

func open_lobby():
 page="lobby"
 lobby={}
 busy=false
 status="Connecting…"
 lobby_ui()
 request("list")
func request(action,args={}):
 if busy:return
 poll=1.6
 busy=true
 send({"op":"room","action":action,"args":args,"name":profile.name,"civ":profile.civ})
func leave():
 send({"op":"reset"})
 showing_menu=false
 state={}
 session={}
 dragging=false
 pan=false
 minimoving=false
 home()
func lobby_ui():
 clear()
 var x=size.x/2-395
 var y=size.y/2-267
 button("Back",x+684,y,106,37,leave)
 if not lobby.has("room"):
  label("Open games",x,y-4,540,44,30,GOLD)
  label(profile.name+"    /    "+db.nations[profile.civ][0],x,y+47,470,30,17)
  var list=lobby.get("rooms",[])
  if list.is_empty():label("No games listed. Host a room to invite friends.",x,y+157,700,32,17,FADE)
  var line=0
  for r in list.slice(0,6):
   var yy=y+90+line*44
   label(r.name,x,yy,310,36)
   label(("Conquest" if r.conquest else "Skirmish")+"  /  "+db.maps[int(r.map)],x+290,yy,265,36,14,FADE)
   label(str(r.players.size())+" / "+str(int(r.cap)),x+560,yy,100,36)
   button("Join",x+682,yy,108,35,request.bind("join",{"code":r.code})).disabled=r.players.size()>=r.cap
   line+=1
  var code=edit("",x,y+419,139,6)
  code.placeholder_text="Room code"
  button("Join by code",x+149,y+419,134,38,func():request("join",{"code":code.text.strip_edges().to_upper()}))
  choice(["Conquest","Skirmish"],host_mode,x+310,y+419,148,func(i):host_mode=i)
  choice(db.maps,profile.map,x+467,y+419,146,func(i):profile.map=i;lobby_ui())
  # Seats and teams for a hosted room. Team Islands is always north against south.
  label("Host:",x+310,y+371,60,38,15,FADE)
  var seats=[]
  for n in range(2,MAX_SEATS+1):seats.append("%d players"%n)
  choice(seats,clampi(host_seats,2,MAX_SEATS)-2,x+367,y+371,135,func(i):host_seats=i+2)
  var teams=choice(HOST_TEAMS,host_teams,x+510,y+371,280,func(i):host_teams=i)
  teams.disabled=db.maps[int(profile.map)]=="Team Islands"
  teams.tooltip_text="Seats join in order. Setup screen teams uses the team picked for each seat on the single player setup screen."
  button("Host game",x+621,y+419,169,38,func():request("create",{"conquest":host_mode==0,"map":profile.map,"cap":host_seats,"teams":host_team_list(),"title":profile.name+"'s game"}),true)
 else:
  var r=lobby.room
  var id=int(lobby.seat)
  label(r.name,x,y,620,42,26,GOLD)
  label(("Conquest" if r.conquest else "Skirmish")+"   /   "+db.maps[int(r.map)]+"     /     Room "+r.code,x,y+50,650,28,17,FADE)
  var i=0
  # More than four members use two columns of smaller rows.
  var wide=r.players.size()<=4
  var teams=r.get("teams",[])
  for member in r.players:
   var col=0 if wide or i<6 else 1
   var line=y+95+(36*i if wide else 24*(i%6))
   var cx=x+col*400
   var fs=18 if wide else 14
   var team=("North" if i%2==0 else "South") if db.maps[int(r.map)]=="Team Islands" else TEAM_NAMES[int(teams[i])] if i<teams.size() and int(teams[i])>0 else "No team"
   label(member.name,cx,line,(250 if wide else 150),32 if wide else 22,fs,vis.palette[i%vis.palette.size()])
   label(db.nations[int(member.civ)][0],cx+(260 if wide else 155),line,(170 if wide else 95),32 if wide else 22,fs-2)
   label(team,cx+(440 if wide else 252),line,(110 if wide else 70),32 if wide else 22,fs-2,FADE)
   label("Host" if i==0 else "Ready" if member.ready else "Waiting",cx+(660 if wide else 325),line,(128 if wide else 70),32 if wide else 22,fs-2)
   i+=1
  label("\n".join(r.chat.slice(-5)),x,y+247,780,135,15,FADE)
  var box=edit(msg,x,y+403,430,90)
  box.placeholder_text="Message the room"
  box.text_changed.connect(func(t):msg=t)
  var talk=func():
   if not busy and box.text.strip_edges()!="":
    request("chat",{"msg":box.text})
    box.clear()
    msg=""
  box.text_submitted.connect(func(_t):talk.call())
  button("Send",x+440,y+403,85,38,talk)
  if id==0:
   var required=2
   button("Launch match",x+592,y+403,198,38,request.bind("start"),true).disabled=r.players.size()<required or not r.players.all(func(m):return m.ready)
  else:
   var rdy=r.players[id].ready
   button("Cancel ready" if rdy else "Ready up",x+592,y+403,198,38,request.bind("ready",{"ready":not rdy}),true)
 label(status,x,y+483,788,36,15,GOLD)

# Team per hosted seat from the lobby preset: 0 free for all, 1-6 a team.
# Presets alternate teams so seats fill them evenly as players join.
func host_team_list():
 var out=[]
 for i in host_seats:
  match host_teams:
   0:out.append(0)
   5:out.append(int(profile.seats[i].get("team",0)) if i<profile.seats.size() else 0)
   _:out.append(i%[2,3,4,6][host_teams-1]+1)
 return out
func own(u):
 return u[2]==session.seat
# Allies share an alliance key with this seat. Resources (-1) never do.
func friendly(seat):
 if seat==session.seat:return true
 var allies=session.get("allies",[])
 return seat>=0 and int(seat)<allies.size() and int(session.seat)<allies.size() and allies[int(seat)]==allies[int(session.seat)]
func unit_name(u):
 return db.types[u[1]].names[int(session.players[int(u[2])].civ)]
func one():
 return units.get(selected[0]) if selected else null
func give(kind,what="",point=Vector2.ZERO,target=0,mark=0):
 send({"op":"command","mark":mark,"data":{"kind":kind,"what":what,"ids":selected,"x":roundi(point.x*100),"y":roundi(point.y*100),"target":maxi(0,target),"queue":Input.is_key_pressed(KEY_SHIFT),"attack":attack}})
 tone(460,.08)

# Delete removes one of your selected units or buildings per press, the
# last one selected first. Holding it repeats, faster the longer it is held.
var delete_held=-1.
var delete_wait=0.
func delete_one():
 var mine=selected.filter(func(id):return units.has(id) and own(units[id]))
 if mine.is_empty():
  delete_held=-1.
  return false
 var id=mine.back()
 send({"op":"command","data":{"kind":"delete","what":"","ids":[id],"x":0,"y":0,"target":0,"queue":false,"attack":false}})
 selected.erase(id)
 tone(150,.07,true)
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
func open_chat():
 if chatting or showing_menu or over() or Time.get_ticks_msec()<chat_ready:return
 if deck.tree_open:deck.toggle_tree()
 dragging=false
 minimoving=false
 pan=false
 pipe_start=0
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
 if text!="":send({"op":"command","data":{"kind":"chat","what":text,"ids":[],"x":0,"y":0,"target":0}})
 close_chat()

func speed(s,paused):
 if not session.online:send({"op":"speed","speed":s,"pause":paused})
func flip():
 speed(state.speed,not state.pause)
func end_match():
 if session.online and not state.dead and state.win==-1:send({"op":"resign"})
 leave()
func menu():
 showing_menu=not showing_menu
 if not session.online:
  if showing_menu:sampled=int(state.pause)
  speed(state.speed,showing_menu or sampled==1)
 ui_tag=""
 refresh()
func preview_site(s):
 # Recheck a stationary cursor as scouts move or a remembered site clears.
 if s==checked and state.tick-checked_tick<4:return
 if s!=checked:check={}
 checked=s
 checked_tick=state.tick
 send({"op":"check","start":pipe_start,"k":place,"x":s.x,"y":s.y,"turn":place_turn})

func snap_pos(v):
 if place=="oil":
  for a in state.deposits:
   if a[2]<=0:continue
   var s=Vector2(a[0],a[1])
   if maxf(absf(v.x-s.x),absf(v.y-s.y))<1.5:return s
 var d=db.types[place]
 var h=Vector2(d.get("span",d.size),d.size)*.5
 if can_turn(place) and place_turn%2:h=Vector2(h.y,h.x)
 return (v-h+Vector2.ONE*.5).floor()+h
# Quarter turns clockwise for the next airfield. R turns it.
var place_turn=0
func can_turn(k):return k=="airport"
func turn_place():
 place_turn=(place_turn+1)%4
 checked=Vector2(-1,-1)
 check={}
func set_place(k):
 intent=""
 choosing_rally=false
 pipe_start=0
 place=k
 attack=false
 checked=Vector2(-1,-1)
 check={}
# Control groups, AOE2 style: Ctrl+number stores the selection (Ctrl+Shift
# adds to the group), the number selects the group, Shift+number adds it to
# the selection, and pressing the number twice quickly centres the camera.
var last_group_key=-1
var last_group_at=-1000
func control_group(key,assign,add):
 var n=key-KEY_0
 if assign:
  var list=groups.get(key,[]).duplicate() if add else []
  for id in selected:
   if not list.has(id) and units.has(id) and own(units[id]):list.append(id)
  if list:groups[key]=list
  else:groups.erase(key)
  deck.flash("Group %d: %d selected"%[n,list.size()] if list else "Group %d cleared"%n)
  last_group_key=-1
  return
 var members=groups.get(key,[]).filter(func(id):return units.has(id))
 if not members:return
 var now=Time.get_ticks_msec()
 var again=key==last_group_key and now-last_group_at<450 and not add
 last_group_key=-1 if add or again else key
 last_group_at=now
 set_place("")
 survey=0
 if add:
  for id in members:
   if not selected.has(id):selected.append(id)
 else:selected=members.duplicate()
 if again:
  var sum=Vector2.ZERO
  for id in members:sum+=Vector2(units[id][3],units[id][4])
  center_at(sum/members.size())
 refresh()
func select_all(mode):
 selected=[]
 for u in units.values():
  if u[1]=="fpv" or not own(u) or db.types[u[1]].get("b",false):continue
  if mode=="army" and db.types[u[1]].category!="Civil" or mode=="workers" and u[1]=="worker":selected.append(int(u[0]))
  if mode=="idle" and u[1]=="worker" and u[15]=="idle":
   selected=[int(u[0])]
   center_on(u)
   break
 set_place("")
 refresh()
func center_on(u):
 center_at(Vector2(u[3],u[4]))
func center_at(pt):
 focus=pt+Vector2.ONE*(panel_y-32)/(40.*zoom)
 move_camera()
func headquarters():
 var fallback=[]
 for u in units.values():
  if not own(u):continue
  if u[1]=="hq":
   deck.focus_id(int(u[0]))
   return
  if not u[9] and db.types[u[1]].get("producer",false):fallback.append(u)
 if fallback:
  deck.focus_id(deck.choose_next(fallback,selected.front() if selected else 0))
  deck.flash("Rebuild HQ with a worker under Military.")
# A slim banner under the top bar, so the battlefield stays in view.
func result_rect():
 var w=minf(size.x-24.,660.)
 return Rect2((size.x-w)*.5,44,w,86)
func result_title():
 if state.win==-1:return "Eliminated"
 return "Draw" if state.win==-2 else "Victory" if friendly(state.win) else "Defeat"
func result_note():
 if state.win!=-1:return "The whole map is open. Look around as long as you like."
 return "Your teammate is still fighting." if session.get("teams",false) else "The others are still fighting. You can keep watching."
func refresh():
 if not state:return
 if selected:survey=0
 var u=one()
 var finished=over()
 if finished:chatting=false
 var tag="chat" if chatting else str([selected.size(),selected.front() if selected else -1,state.era,state.pause,state.speed,showing_menu,finished,state.win,u[17] if u else [],u[18].size() if u else 0,sound,chatting])
 if not selected and (attack or choosing_rally or place or intent):set_place("")
 if tag==ui_tag:return
 ui_tag=tag
 clear()
 if showing_menu:
  var x=size.x/2-154
  var y=size.y/2-110
  label("Command menu",x,y,318,46,27,GOLD)
  button("Resume" if not finished else "Look around",x,y+62,308,43,menu,true)
  button("Sound   "+("On" if sound else "Off"),x,y+114,308,40,func():sound=not sound;refresh())
  button("Return to menu" if finished or not session.online else "Resign match",x,y+168,308,41,end_match)
  return
 if finished:
  set_place("")
  var r=result_rect()
  label(result_title(),r.position.x+22,r.position.y+8,220,40,27,GOLD)
  label(result_note(),r.position.x+22,r.position.y+48,r.size.x-230,26,15,FADE)
  button("Leave match",r.end.x-184,r.position.y+21,164,43,end_match,true)
  return
 if chatting:
  var chat=edit(match_msg,12,size.y-panel_y-47,minf(520,size.x-24),120)
  chat.placeholder_text="Message the match   ·   Enter to send, Esc to cancel" if session.online else "Solo chat   ·   /god toggles resources and vision"
  chat.caret_column=match_msg.length()
  chat.text_changed.connect(func(text):match_msg=text)
  chat.text_submitted.connect(func(_text):
   # Leave the box after this key press has been dealt with.
   chat.accept_event()
   submit_chat.call_deferred())
  chat.grab_focus()

func mini_click(p):
 return deck.mini_click(p)
func band(u):
 var d=db.types[u[1]]
 var rig=vis.objs.get(int(u[0]))
 var p=proj(rig.root.position+Vector3.UP*rig.body.position.y) if rig!=null else screen(Vector2(u[3],u[4]),2.5 if d.get("air",false) and not u[13] else 0.)
 var h=1.05 if d.get("armor",false) or d.get("sea",false) else .86
 if d.get("b",false):
  var model=vis.lot(db.catalog.get(u[1],{}),u[3],u[4])
  if model.get("flat",false):
   h=model.span*(model.anchor-.03)*1.1547
  else:h=d.size*.88
 return [p,h*24.49*zoom]
func footprint(u):
 if u[1]=="gate":return Vector2(6,1) if int(u[14])%2 else Vector2(1,6)
 var d=db.types[u[1]]
 if u[1]=="airport" and vis.facing(u)%2:return Vector2(d.size,d.span)
 return Vector2(d.get("span",d.size),d.size)

func hit(p,u):
 var pos=Vector2(u[3],u[4])
 var d=db.types[u[1]]
 if d.get("b",false):
  var rel=(at(p)-pos).abs()
  var extent=footprint(u)*.5
  if rel.x>extent.x or rel.y>extent.y:return INF
  return (499. if u[1]=="gate" else 500.)+rel.length()
 var shape=band(u)
 var r=(p-shape[0]+Vector2(0,shape[1]*.4)).length()
 return r if r<maxf(11.,zoom*(21 if vis.lengths.has(u[1]) or d.get("armor",false) else 12)) else INF
func visible_resource(id):
 if not nodes.has(id) or not vis.objs.has(id):return false
 var n=nodes[id]
 return not vis.visibility or vis.visibility.get_pixel(int(n[1]),int(n[2])).r>=.9

func pick(p):
 var best=-1
 var score=INF
 for u in units.values():
  if not vis.objs.has(int(u[0])):continue
  if u[1]=="fpv" and own(u):continue
  var f=hit(p,u)
  if f<score:best=int(u[0]);score=f
 if best==-1 and resource_grid:
  var depth=-INF
  var highest=-INF
  var tile=at(p)
  var ray_origin=Vector3(tile.x,0.,tile.y)+VIEW_OFFSET*6.
  for id in resource_grid.nearby((p-screen(Vector2.ZERO))/zoom):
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
func choose(p,double=false):
 var id=pick(p)
 var add=Input.is_key_pressed(KEY_SHIFT)
 if not add:selected=[]
 survey=0
 if not selected and not units.has(id):
  if nodes.has(id):survey=id
  else:
   for a in state.deposits:
    var delta=(at(p)-Vector2(a[0],a[1])).abs()
    if maxf(delta.x,delta.y)<1.5:
     survey=-floori(a[0])-vis.mapn*floori(a[1])
     break
  if survey:send({"op":"inspect","id":survey})
 if units.has(id):
  var u=units[id]
  if double and own(u):
   for o in units.values():
    if own(o) and o[1]==u[1] and on_screen(Vector2(o[3],o[4]),0):selected.append(int(o[0]))
  elif selected.has(id):selected.erase(id)
  elif not add or own(u):
   if add and selected and (not own(one()) or db.types[one()[1]].get("b",false)!=db.types[u[1]].get("b",false) or db.types[u[1]].get("b",false) and u[1]!=one()[1]):selected=[]
   selected.append(id)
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

func field_order(pt,id,spread=false):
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
 order(pt,id)

func gathering_selection():
 return selected.all(func(i):return units.has(i) and own(units[i]) and units[i][1] in ["worker","hq"])

func order(pt,id):
 if not selected:return
 choosing_rally=false
 if intent in ["follow","guard"] and (not units.has(id) or not own(units[id])):
  deck.flash("Select a friendly unit to "+intent+".")
  return
 if not one() or not own(one()):return
 # A point on the canopy projects onto ground several tiles behind the
 # trunk. Anchor gathering and HQ rallies, leaving movement orders alone.
 if nodes.has(id) and not intent and not attack and gathering_selection():
  pt=Vector2(nodes[id][1],nodes[id][2])
 var target=units.get(id)
 var hostile=target!=null and not friendly(target[2]) and intent!="bombard"
 order_serial+=1
 if not Input.is_key_pressed(KEY_SHIFT):order_marks.clear()
 if order_marks.size()>=4:order_marks.pop_front()
 order_marks.append({"serial":order_serial,"point":pt,"age":0.,"points":PackedVector2Array(),
  "target":id if hostile else 0,"red":hostile or attack or intent=="bombard" or intent.begins_with("sortie")})
 give("go",formation+" "+intent,pt,id,order_serial if id<=0 else 0)
 intent=""
 attack=false
func _unhandled_input(e):
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode==KEY_F11:
   get_window().mode=Window.MODE_WINDOWED if get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
  if page=="inspect":
   if e.keycode==KEY_ESCAPE:home()
   elif e.keycode==KEY_SPACE:fire_demo()
   elif e.keycode==KEY_LEFT:cycle(-1)
   elif e.keycode==KEY_RIGHT:cycle(1)
   return
  if page=="lobby" and e.keycode==KEY_ESCAPE:leave();return
  if page in ["setup","options"] and e.keycode==KEY_ESCAPE:save_profile();home();return
  if page=="home" and menu_mode!="main" and e.keycode==KEY_ESCAPE:menu_mode="main";home();return
  if page!="game" or not state:return
  if chatting:return
  if not showing_menu and not state.dead and state.win==-1:
   if e.keycode in [KEY_ENTER,KEY_KP_ENTER]:open_chat();return
   if e.keycode==KEY_F2:deck.toggle_tree();return
   if deck.tree_open:
    if e.keycode==KEY_ESCAPE:deck.toggle_tree()
    return
  if e.keycode==KEY_ESCAPE:
   if place or attack or choosing_rally or intent:set_place("")
   elif (selected or survey) and not showing_menu:selected=[];survey=0;refresh()
   else:menu()
   return
  if e.keycode==KEY_H and over() and not showing_menu:headquarters();return
  if showing_menu or over():return
  if can_turn(place) and e.keycode==KEY_R:turn_place();return
  if deck.hotkey(e):return
  match e.keycode:
   KEY_SPACE,KEY_P:flip()
   KEY_H:headquarters()
   KEY_X:set_place("");attack=true
   KEY_I:select_all("idle")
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
 if page not in ["game","inspect"] or showing_menu or chatting:return
 if e is InputEventMouseMotion:
  mouse=e.position
  if pan:
   if page=="inspect":spin+=e.relative.x*.009
   else:focus=at(size*.5-e.relative).clamp(Vector2.ZERO,Vector2.ONE*vis.mapn);move_camera()
  if minimoving:focus=mini_click(mouse);move_camera()
 if not e is InputEventMouseButton:return
 mouse=e.position
 if page=="game" and deck.tree_open:
  if e.pressed:deck.press(e)
  return
 if e.button_index==MOUSE_BUTTON_MIDDLE or page=="inspect" and e.button_index==MOUSE_BUTTON_LEFT:pan=e.pressed
 if page=="game" and state and e.pressed and (mouse.y>=size.y-panel_y or mouse.y<32):
  if not over() or deck.map_area.has_point(mouse) and e.button_index==MOUSE_BUTTON_LEFT:deck.press(e)
  return
 if e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP]:
  if page=="inspect":
   zoom=clampf(zoom*(1.135 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .881),.45,32.)
   move_camera()
  return
 if page!="game" or not state:return
 if not e.pressed and e.button_index==MOUSE_BUTTON_LEFT:
  minimoving=false
  if pipe_start:
   if mouse.y>=32 and mouse.y<size.y-panel_y:give("build",place,snap_pos(at(mouse)),pipe_start)
   set_place(place if e.shift_pressed else "")
   return
  if dragging:
   dragging=false
   if mouse.distance_to(origin)<5:choose(mouse)
   else:
    var rect=Rect2(origin,mouse-origin).abs()
    survey=0
    if not e.shift_pressed:selected=[]
    for u in units.values():
     if own(u) and u[1]!="fpv" and not db.types[u[1]].get("b",false) and rect.has_point(band(u)[0]) and not selected.has(int(u[0])):selected.append(int(u[0]))
    refresh()
  return
 if not e.pressed:return
 if mouse.y<32 or state.dead or state.win!=-1:return
 if e.button_index==MOUSE_BUTTON_RIGHT:
  # An airfield launch button waits for a right-click on the destination.
  if intent.begins_with("sortie"):order(at(mouse),pick(mouse))
  elif place or attack or choosing_rally or intent:set_place("")
  else:field_order(at(mouse),pick(mouse),e.ctrl_pressed)
 if e.button_index==MOUSE_BUTTON_LEFT:
  if place:
   if place in ["wall","reinforced","gate","pipe","road"]:
    var v=at(mouse)
    pipe_start=floori(v.x)+vis.mapn*floori(v.y)
    checked=Vector2(-1,-1)
    return
   give("build",place,snap_pos(at(mouse)),place_turn if can_turn(place) else 0)
   checked=Vector2(-1,-1)
   if not e.shift_pressed:set_place("")
  elif choosing_rally or attack or intent:order(at(mouse),pick(mouse))
  elif e.double_click:choose(mouse,true)
  else:dragging=true;origin=mouse
func _input(e):
 if chatting and page=="game" and e is InputEventKey and e.pressed and e.keycode==KEY_ESCAPE:
  close_chat()
  get_viewport().set_input_as_handled()
  return
 if e is InputEventMouseButton and not e.pressed:
  if e.button_index==MOUSE_BUTTON_MIDDLE or page=="inspect":pan=false
  if e.button_index==MOUSE_BUTTON_LEFT:
   minimoving=false
   if get_viewport().gui_get_hovered_control()!=null:dragging=false;pipe_start=0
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

func caption(txt,p,fs=16,c=LIGHT,width=-1):
 hud.draw_string(ThemeDB.fallback_font,p,txt,HORIZONTAL_ALIGNMENT_LEFT,width,fs,c)
func box(x,y,w,h,c):
 hud.draw_rect(Rect2(x,y,w,h),c)
func diamond(a,dim,color):
 var corners=[]
 for v in [Vector2(-1,-1),Vector2(1,-1),Vector2(1,1),Vector2(-1,1)]:corners.append(screen(a+dim*v*.5))
 hud.draw_colored_polygon(corners,Color(color,.18))
 corners.append(corners[0])
 hud.draw_polyline(corners,color,1.25,true)
# World anchors survive camera pans. Use the rendered pose for a moving
# target. Drop the tracking flash immediately if it leaves visibility.
func draw_order_mark(mark):
 var t=mark.age/.66
 var alpha=smoothstep(0.,.07,t)*(1.-smoothstep(.33,1.,t))
 var light=Color("ff6751") if mark.red else Color("a4ffaf")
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
  var dot=(3.4+1.3*(1.-t))*zoom
  for point in mark.points:
   var q=screen(point)
   if q.x< -10 or q.x>size.x+10 or q.y< -10 or q.y>size.y+10:continue
   q.y*=2.
   hud.draw_circle(q,dot+1.6,rim,true,-1.,true)
   hud.draw_circle(q,dot,tint,true,-1.,true)
  hud.draw_circle(center,3.4*zoom,Color("ffffdf",alpha),true,-1.,true)
 hud.draw_set_transform(Vector2.ZERO)

func paint():
 if not db:return
 if page in ["home","lobby","loading","setup","options"]:
  var r=maxf(size.x/1672.,size.y/941.)
  var extent=Vector2(1672,941)*r
  hud.draw_texture_rect(vis.textures.cover,Rect2((size-extent)*.5,extent),false)
  box(0,0,size.x,size.y,Color("09162535"))
  if page=="home":
   for j in 24:box(0,j*6,size.x,6,Color(0,0,0,.42*(1.-j/24.)))
   draw_home()
  elif page=="setup":draw_setup()
  elif page=="options":
   box(0,0,size.x,size.y,Color("050b12a8"))
   var o=Rect2(size.x*.5-300,size.y*.5-230,600,460)
   box(o.position.x,o.position.y,o.size.x,o.size.y,Color("101b22f4"))
   hud.draw_rect(o.grow(-2),GOLD,false,1.)
   hud.draw_rect(o.grow(-7),Color("8a7249"),false,1.)
  elif page=="lobby":
   box(0,0,size.x,size.y,Color("061321a0"))
   box(size.x/2-430,size.y/2-295,860,590,INK)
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
 var team=int(session.seat)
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
  caption(str(int(a[2])) if a[2]>0 else "Dry",pt+Vector2(-9,5),13,GOLD if a[2]>0 else Color("ff9675"))
 var repair_gap=[]
 var over_field=mouse.y>=32 and mouse.y<size.y-panel_y and not showing_menu and not deck.tree_open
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
 for id in vis.objs:
  if not units.has(id):continue
  var u=units[id]
  var sel=id in selected
  if not sel and id!=hover and u[7]>=u[8] and u[9]==0:continue
  var d=db.types[u[1]]
  var pp=band(u)
  var p=pp[0]
  var b=d.get("b",false)
  if b and not u[9] and u[7]<u[8]*.65 and not d.get("surface",false) and u[1]!="field":
   building_damage(u,vis.objs[id],d.size)
  if sel and selected.size()==1 and own(u) and show_vision:
   var anchor=screen(Vector2(u[3],u[4]))
   hud.draw_set_transform(anchor,0,Vector2(1,.5))
   hud.draw_arc(Vector2.ZERO,28.284*zoom*u[27],0,TAU,128,Color("ecf4e696"),1.35,true)
   if d.get("range",0)>0:hud.draw_arc(Vector2.ZERO,28.284*zoom*d.range,0,TAU,100,Color("ffcf7396"),1.45,true)
   hud.draw_set_transform(Vector2.ZERO)
   for v in u[30]:
    var to=screen(Vector2(v[0],v[1]))
    hud.draw_dashed_line(anchor,to,GOLD,1.2,7.)
    hud.draw_circle(to,4,GOLD)
    anchor=to
  if sel or id==hover:
   if b:
    diamond(Vector2(u[3],u[4]),footprint(u),Color("f5efd995"))
   else:
    hud.draw_set_transform(p,0,Vector2(1,.5))
    hud.draw_arc(Vector2.ZERO,zoom*(23 if d.get("armor",false) or d.get("sea",false) else 10),0,TAU,32,Color("fffff3e0"),1.32,true)
    hud.draw_set_transform(Vector2.ZERO)
  var w=clampf((23 if not b else d.size*14)*zoom,19,97)
  var t=(p-Vector2(w*.5,pp[1]+4)).round()
  box(t.x-1,t.y-1,w+2,4,Color("131814"))
  box(t.x,t.y,w,2,Color("cb3b33"))
  # Every bar reads the same: green health over the red that is lost.
  # Another seat's colour shows as a small tab at the bar's left end.
  box(t.x,t.y,w*u[7]/u[8],2,Color("59d34d"))
  if not own(u):box(t.x-4,t.y-1,3,4,vis.palette[clampi(int(u[2]),0,vis.palette.size()-1)])
  if sel and u[19]:
   var end=screen(Vector2(u[19][0],u[19][1]))
   hud.draw_dashed_line(p,end,GOLD,1.,6.)
   hud.draw_circle(end,5,GOLD)
 show_fx()
 for mark in order_marks:draw_order_mark(mark)
 if dragging:hud.draw_rect(Rect2(origin,mouse-origin).abs(),LIGHT,false,1.)
 if place and mouse.y>=32 and mouse.y<size.y-panel_y:
  var d=db.types[place]
  var s=snap_pos(at(mouse))
  var ok=check.get("valid",false) and s==Vector2(check.x,check.y)
  var estimate=ok and check.get("uncertain",false)
  var tint=GOLD if estimate else (Color("71f890") if ok else Color("ff6550"))
  if place!="gate" or not check.get("route",[]):diamond(s,Vector2(d.size,d.span) if can_turn(place) and place_turn%2 else Vector2(d.get("span",d.size),d.size),tint)
  if place in ["wall","reinforced","gate","pipe","road"]:
   for j in check.get("route",[]):
    diamond(Vector2(int(j)%vis.mapn+.5,floori(j/float(vis.mapn))+.5),Vector2.ONE,tint)
  else:deck.ghost(s,ok,estimate)
 var note="Reconnecting…" if state.reconnecting else ("Place "+db.types[place].name+("    /    R to turn it" if can_turn(place) else "")+"    /    Shift to repeat" if place else "Choose rally point" if choosing_rally else deck.name_for(intent)+"   /   Right-click a destination" if intent.begins_with("sortie") else intent.capitalize()+"   /   Choose a target" if intent else "Choose attack destination" if attack else "Paused    /    Space to resume" if state.pause else state.note)
 if not state.reconnecting and place in ["wall","reinforced","gate","pipe","road"]:
  note="Drag from pump to refinery   /   Click to repair a gap" if place=="pipe" else "Click a wall or drag to align a six-tile gate" if place=="gate" else "Drag a road   /   Shift to add bends   /   Connect warehouse edges" if place=="road" else "Drag a wall line   /   Shift to repeat"
 if place and not state.reconnecting:
  if pipe_start or check.has("pipeline"):note=line_price(check)
  elif check.get("uncertain",false) and check.get("valid",false):note="Estimate in fog   ·   Scout to confirm placement"
 if repair_gap:
  var cost=db.types.pipe.prices[int(session.players[session.seat].civ)]
  var n=repair_gap.size()
  var action="Right-click to repair" if state.stock[1]>=n*cost[1] and state.stock[2]>=n*cost[2] else "Need supplies"
  note="%s   ·   %d pipe%s   ·   %d Timber   %d Steel"%[action,n,"s" if n!=1 else "",n*cost[1],n*cost[2]]
 var forecast=pipeline_caption(check) if place=="pipe" and not state.reconnecting else ""
 var extra=22 if forecast else 0
 if note:
  box(12,42,470,34+extra,INK)
  caption(note,Vector2(23,65),15,GOLD,450)
  if forecast:caption(forecast,Vector2(23,86),14,LIGHT,450)
 if state.get("god",false):
  box(12,78+extra,205,24,INK)
  caption("GOD MODE   ·   Solo",Vector2(22,95+extra),14,GOLD)
 if state.get("chat",[]):draw_chat(105+extra)
 draw_strategic()
 deck.draw_panel()
 if showing_menu:
  box(0,0,size.x,size.y,Color("07151b90"))
  box(size.x/2-189,size.y/2-135,378,270,INK)
 elif over():
  var r=result_rect()
  box(r.position.x,r.position.y,r.size.x,r.size.y,INK)
  hud.draw_rect(r,GOLD,false,1.5)

func draw_chat(top=105):
 # Newest messages stay closest to the editor. Reopen it to recall older lines.
 var y=size.y-panel_y-55.
 var font=ThemeDB.fallback_font
 var wrap=TextServer.BREAK_MANDATORY|TextServer.BREAK_WORD_BOUND|TextServer.BREAK_ADAPTIVE
 for j in range(state.chat.size()-1,-1,-1):
  var entry=state.chat[j]
  if not chatting and state.tick-entry[2]>120:break
  var sender=int(entry[0])
  var text=session.players[sender].name+" · "+entry[1]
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
func burst(pt,s,i,opacity=1.):
 hud.draw_texture_rect_region(vis.textures.effects,Rect2(pt-Vector2.ONE*s/2,Vector2.ONE*s),Rect2(192*(i%4),192*int(i/4),192,192),Color(1,1,1,opacity))

func qa():
 if page=="loading":return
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
   if not state.deadline or not state.strikes or door.position.x<rig.model.travel-.01 or not rocket.visible or rocket.position.y<0:
    printerr("Launch animation or public countdown missing")
    get_tree().quit(31)
    return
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
 # Riflemen told to board the infantry fighting vehicle: it drives to meet
 # them, takes six, and lights its cabin windows. The rest stay out.
 if test=="board":
  if not state:return
  var carrier=units.values().filter(func(u):return own(u) and u[1]=="bradley")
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
    refresh()
   2:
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
   get_tree().quit(0 if test_stage==104 else 8)
   return
  var k=keys[test_stage]
  var d=db.types[k]
  var id=50000+test_stage
  var u=[id,k,session.seat,focus.x,focus.y,.8,.3,d.hp,d.hp,0,0.,1,false,false,0,"idle",-100,d.get("train",[]).filter(func(t):return db.types[t].get("tier",1)<2),[],[],350,0,-1,0,[],0,-1,d.vision,"aggressive",0,[],""]
  if test_stage>0:
   vis.remove(id-1)
   units.erase(id-1)
  units[id]=u
  selected=[id]
  vis.update(u,.016,2.,true)
  deck.art(k,1)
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
    print("Command panel and Delete verified")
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
    for k in ["tank","lightTank","bradley","heavyTank"]:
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
    if one()[18][1][0]!="bradley":get_tree().quit(5);return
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
   if test=="tree":deck.toggle_tree()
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
func snap_qa(kind):
 if DisplayServer.get_name()!="headless":
  get_viewport().get_texture().get_image().save_png(OS.get_environment("IT_CAPTURE")+"/"+test+"-"+kind+".png")


func draw_strategic():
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
 for j in mini(8,banners.size()):
  box(size.x*.5-307,77+29*j,614,28,Color("381714eb"))
  caption(banners[j],Vector2(size.x*.5-296,97+29*j),15,Color("ffdda3"),594)
