extends Node3D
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
var profile={"name":"Commander","civ":1,"map":0,"count":2,"level":1}
var session={}
var state={}
var units={}
var nodes={}
var survey=0
var last_seen={}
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
var origin
var pipe_start=0
var place=""
var attack=false
var order_marks=[]
var order_serial=0
var check={}
var checked=Vector2(-1,-1)
var effects=[]
var timer=0.
var ui_tag=""
var showing_menu=false
var lobby={}
var busy=false
var poll=0.
var test=""
var test_stage=0
var elapsed=0.
var test_doors=0.
var visual_clock=0.
var inspect_keys=["tank","bradley","arty","humvee","apache","jet","ship","worker","rifle","rocket","hq","home","flats","office","market","farm","mill","airport","port","lab"]
var inspect_idx=0
var spin=0.
var inspect_firing=0
var sampled=-1
var sound=true
var panel_y=176
var deck
var library
var motion=preload("res://motion.gd").new()
var waiting_fx=[]
var choosing_rally=false
var intent=""
var formation="line"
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
    if test in ["city","solo","stress","foreign","controls","panel","wide","roster","conquest","tree","branches","front","runway","dive","orders","strategy","lineup"]:
     if test=="strategy":profile.civ=1
     if test=="foreign":profile.civ=2
     play(test in ["strategy","city","panel","wide","runway","dive"],test in ["stress","orders"],test in ["conquest","tree"],test=="front")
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
  if p.check==place:check=p
 elif p.has("init"):
  session=p
  deck.reset()
  formation="line"
  intent=""
  motion.reset(p.online)
  waiting_fx.clear()
  order_marks.clear()
  choosing_rally=false
  page="game"
  clear()
  state={}
  units.clear()
  nodes.clear()
  last_seen.clear()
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
  for o in p.nodes:nodes[int(o[0])]=o
  focus=Vector2(p.center[0],p.center[1])+Vector2(1.8,1.8)
  zoom=FIELD_ZOOM
  move_camera()
  ui_tag=""
  sampled=-1
  elapsed=0.
  update_scene=true
 elif p.has("tick") and page=="game":
  if p.get("alerts",[])!=state.get("alerts",[]) and p.get("alerts",[]):tone(320,.45)
  var ending_god=state.get("god",false) and not p.god
  state=p
  var fresh={}
  for u in state.units:fresh[int(u[0])]=u
  for f in p.fx:
   if f.get("boom",false) and f.has("from"):vis.retire(f)
  vis.set_fog(state.fog,state.shade)
  update_intel(fresh,vis.visibility,ending_god)
  for id in p.lost:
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

# Keep only the last visible building pose, separate from selectable
# units and order targets. Scout the center tile to invalidate the record.
func update_intel(fresh,light,ending_god=false):
 for id in units:
  if fresh.has(id):continue
  var u=units[id]
  if not ending_god and not own(u) and db.types[u[1]].get("b",false):
   last_seen[id]=u
  else:vis.remove(id)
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
 while waiting_fx and waiting_fx.front().t<=motion.cursor+.03:
  var f=waiting_fx.pop_front()
  if f.get("boom",false) and (f.k=="worker" or db.types[f.k].get("category","")=="Infantry"):continue
  if not on_screen(Vector2(f.x,f.y),90) and (not f.has("tx") or not on_screen(Vector2(f.tx,f.ty),90)):continue
  var born=f.t*.1
  if f.get("impact",false):
   vis.fx.blast(Vector3(f.x,0.,f.y),f.k,born)
   continue
  if f.get("boom",false):
   if effects.size()>=(94 if session.stress else 256):continue
   var pt=Vector3(f.x,.4,f.y)
   var end=pt
   var kind="wreck" if f.k in vis.ARMOR else "blast"
   if f.get("sky",false):end.y=f.get("height",2.5)
   effects.append([pt,end,0.,kind,f.k,.17,2.6 if kind=="wreck" else .58,f.t])
   continue
  if session.stress and vis.fx.rounds.size()>=120:continue
  var start=vis.muzzle(f)
  var to_air=f.get("toAir",false)
  var end=Vector3(f.tx,f.get("height",2.8) if to_air else .52,f.ty)
  var opts={"seat":int(f.get("seat",0)),"to_air":to_air,"born":born,"tick":int(f.t)}
  if f.get("bomb",false):
   opts.style="bomb"
   opts.flight=.1*f.flight
   end.y=.14
  elif f.has("flight"):
   opts.flight=.1*f.flight
   end.y=.14
  elif not to_air:
   # Direct fire strikes the face toward the gun, not the target's center.
   var flat=Vector3(end.x-start.x,0.,end.z-start.z)
   if flat.length()>1.:end-=flat.normalized()*.35
  vis.fx.fire(start,end,f.k,opts)
  if vis.fx.rounds.size()<5:tone(82 if f.get("k","")=="rifle" else 47,.19,true)

func move_camera():
 var center=Vector3(focus.x,0.,focus.y)
 camera.size=size.y/(28.28427*zoom)
 camera.position=center+Vector3(1.,.81649658,1.)*190
 camera.look_at(center)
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
    focus=at(size*.5+delta.normalized()*580.*dt).clamp(Vector2.ZERO,Vector2(208,208))
    move_camera()
  if not state.pause:visual_clock+=dt*state.speed
  if update_scene:
   if last_seen:draw_intel()
   for o in nodes.values():
    var id=int(o[0])
    if on_screen(Vector2(o[1],o[2]),100*zoom):vis.plant(o)
    elif vis.objs.has(id):vis.remove(id)
   update_scene=false
  motion.advance(dt,state.speed,state.pause or state.win!=-1)
  vis.fx.set_clock(motion.cursor*.1)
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
  vis.advance_remains(motion.cursor)
  vis.update_strikes(state.get("strikes",[]),motion.cursor)
  vis.fx.advance()
  if place!="" and not showing_menu:
   var s=snap_pos(at(mouse))
   if s!=checked:
    checked=s
    send({"op":"check","start":pipe_start,"k":place,"x":s.x,"y":s.y})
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
func choice(arr,index,x,y,w,cb):
 var b=mount(OptionButton.new(),x,y,w,38)
 for i in arr:b.add_item(i)
 b.select(index)
 b.add_theme_stylebox_override("normal",skin(Color("192e3d"),Color("415766")))
 b.item_selected.connect(cb)
 return b
func edit(txt,x,y,w,limit):
 var n=mount(LineEdit.new(),x,y,w,38)
 n.focus_mode=Control.FOCUS_ALL
 n.text=txt
 n.max_length=limit
 return n
func home():
 chatting=false
 match_msg=""
 page="home"
 status=""
 lobby={}
 vis.reset()
 clear()
 var x=72
 var y=(size.y-620)*.5
 label("AGE OF NUKES",x,y,455,74,47,GOLD)
 var build_path=OS.get_executable_path().get_base_dir().path_join("version.txt")
 var build_id=FileAccess.get_file_as_string(build_path).strip_edges().left(22) if FileAccess.file_exists(build_path) else "PC"
 label("F I E L D   C O M M A N D    /    "+build_id,x+2,y+70,430,22,14,FADE)
 label("Commander",x,y+119,190,27,15,FADE)
 label("Nation",x+208,y+119,205,27,15,FADE)
 var name_box=edit(profile.name,x,y+149,198,18)
 name_box.text_changed.connect(func(t):profile.name=t.strip_edges() if t.strip_edges()!="" else "Commander")
 choice(db.nations.map(func(n):return n[0]),profile.civ,x+208,y+149,204,func(i):profile.civ=i)
 label("Battlefield",x,y+206,200,26,15,FADE)
 label("Armies",x+208,y+206,86,26,15,FADE)
 label("Computer",x+302,y+206,115,26,15,FADE)
 choice(db.maps,profile.map,x,y+235,198,func(i):profile.map=i)
 choice(["2","3","4"],profile.count-2,x+208,y+235,84,func(i):profile.count=i+2)
 choice(["Peaceful","Standard","Veteran"],profile.level,x+302,y+235,110,func(i):profile.level=i)
 button("Conquest",x,y+299,412,49,play.bind(false,false,true),true).tooltip_text="Start in the 2000s with a city, troops and large stockpiles. Destroy every enemy unit producer."
 label("2000s    /    Established base    /    500 population",x+9,y+349,406,22,13,GOLD)
 button("Skirmish",x,y+380,201,44,play.bind(false,false)).tooltip_text="Start in the 1970s with a small base."
 button("City start",x+211,y+380,201,44,play.bind(true,false)).tooltip_text="Explore a developed base with current-day forces."
 button("Multiplayer",x,y+434,201,44,open_lobby)
 button("3D viewer",x+211,y+434,98,44,inspect)
 button("All models",x+314,y+434,98,44,library.open).tooltip_text="Every 3D model in the repository with its ID, and the units and buildings that use it."
 button("2,000-unit test",x,y+488,201,44,play.bind(false,true)).tooltip_text="Start a paused four-army combat benchmark."
 button("Frontline",x+211,y+488,201,44,play.bind(false,false,true,true)).tooltip_text="Two Conquest armies meet on Sapphire Coast. Press H for your base."
 button("Exit",x+331,y+550,81,38,func():get_tree().quit())
 label("F11   Fullscreen    /    Solo modes run offline",x,y+559,326,24,13,FADE)

func play(city,stress,conquest=false,front=false):
 clear()
 page="loading"
 started=Time.get_ticks_msec()
 status=""
 var options=profile.duplicate()
 options.merge({"op":"solo","front":front,"conquest":conquest,"city":city,"stress":stress})
 send(options)

func inspect():
 page="inspect"
 clear()
 vis.reset()
 vis.roster=[{"civ":1}]
 var white=Image.create_empty(208,208,false,Image.FORMAT_L8)
 white.fill(Color.WHITE)
 white.generate_mipmaps()
 vis.fog.update(white)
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
 if not vis.objs.has(0):return
 var k=inspect_keys[inspect_idx]
 if not db.catalog[k].tip or db.types[k].get("b",false):return
 var start=vis.muzzle({"x":0,"y":0,"k":k,"from":0})
 var rig=vis.objs[0]
 var a=rig.gun if rig.model.turret else rig.yaw
 var target=start+Vector3(cos(a),0,sin(a))*4
 var now=vis.fx.clock
 if k in ["arty","mlrs","mortar"]:
  target.y=.14
  vis.fx.fire(start,target,k,{"flight":.7,"born":now})
  vis.fx.blast(target,k,now+.7)
 else:vis.fx.fire(start,target,k,{"born":now})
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
  for r in list.slice(0,7):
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
  label(db.maps[profile.map]+"  /  "+str(profile.count),x+467,y+419,150,38,13)
  button("Host game",x+621,y+419,169,38,func():request("create",{"conquest":host_mode==0,"map":profile.map,"cap":profile.count,"title":profile.name+"'s game"}),true)
 else:
  var r=lobby.room
  var id=int(lobby.seat)
  label(r.name,x,y,620,42,26,GOLD)
  label(("Conquest" if r.conquest else "Skirmish")+"   /   "+db.maps[int(r.map)]+"     /     Room "+r.code,x,y+50,650,28,17,FADE)
  var i=0
  for member in r.players:
   var line=y+95+36*i
   label(member.name,x,line,325,32,18,vis.palette[i])
   label(db.nations[int(member.civ)][0],x+339,line,233,32)
   label("Host" if i==0 else "Ready" if member.ready else "Waiting",x+660,line,128,32)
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
   button("Launch match",x+592,y+403,198,38,request.bind("start"),true).disabled=r.players.size()<2 or not r.players.all(func(m):return m.ready)
  else:
   var rdy=r.players[id].ready
   button("Cancel ready" if rdy else "Ready up",x+592,y+403,198,38,request.bind("ready",{"ready":not rdy}),true)
 label(status,x,y+483,788,36,15,GOLD)

func own(u):
 return u[2]==session.seat
func unit_name(u):
 return db.types[u[1]].names[int(session.players[int(u[2])].civ)]
func one():
 return units.get(selected[0]) if selected else null
func give(kind,what="",point=Vector2.ZERO,target=0,mark=0):
 send({"op":"command","mark":mark,"data":{"kind":kind,"what":what,"ids":selected,"x":roundi(point.x*100),"y":roundi(point.y*100),"target":maxi(0,target),"queue":Input.is_key_pressed(KEY_SHIFT),"attack":attack}})
 tone(460,.08)

func open_chat():
 if chatting or showing_menu or state.dead or state.win!=-1:return
 if deck.tree_open:deck.toggle_tree()
 dragging=false
 minimoving=false
 pan=false
 pipe_start=0
 chatting=true
 ui_tag=""
 refresh()

func close_chat():
 chatting=false
 match_msg=""
 ui_tag=""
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
func snap_pos(v):
 if place=="oil":
  for a in state.deposits:
   var s=Vector2(a[0],a[1])
   if maxf(absf(v.x-s.x),absf(v.y-s.y))<1.5:return s
 var d=db.types[place]
 var h=Vector2(d.get("span",d.size),d.size)*.5
 return (v-h+Vector2.ONE*.5).floor()+h
func set_place(k):
 intent=""
 choosing_rally=false
 pipe_start=0
 place=k
 attack=false
 checked=Vector2(-1,-1)
 check={}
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
func refresh():
 if not state:return
 if selected:survey=0
 var u=one()
 var finished=state.win!=-1 or state.dead
 if finished:chatting=false
 var tag="chat" if chatting else str([selected.size(),selected.front() if selected else -1,state.era,state.pause,state.speed,showing_menu,finished,u[17] if u else [],u[18].size() if u else 0,sound,chatting])
 if not selected and (attack or choosing_rally or place or intent):set_place("")
 if tag==ui_tag:return
 ui_tag=tag
 clear()
 if finished or showing_menu:
  var x=size.x/2-154
  var y=size.y/2-110
  label(("Draw" if state.win==-2 else "Victory" if state.win==session.seat else "Defeat") if finished else "Command menu",x,y,318,46,27,GOLD)
  if not finished:
   button("Resume",x,y+62,308,43,menu,true)
   button("Sound   "+("On" if sound else "Off"),x,y+114,308,40,func():sound=not sound;refresh())
  button("Return to menu" if finished or not session.online else "Resign match",x,y+168,308,41,end_match)
  return
 if chatting:
  var chat=edit(match_msg,12,size.y-panel_y-47,minf(520,size.x-24),120)
  chat.placeholder_text="Message the match   ·   Enter to send, Esc to cancel" if session.online else "Solo chat   ·   /god toggles resources and vision"
  chat.caret_column=match_msg.length()
  chat.text_changed.connect(func(text):match_msg=text)
  chat.text_submitted.connect(func(_text):submit_chat())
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
func hit(p,u):
 var pos=Vector2(u[3],u[4])
 var d=db.types[u[1]]
 if d.get("b",false):
  var rel=(at(p)-pos).abs()
  if u[1]=="gate":
   var extent=Vector2(2.,.5) if int(u[14])%2 else Vector2(.5,2.)
   return 499.+rel.length() if rel.x<=extent.x and rel.y<=extent.y else INF
  if rel.x<=d.get("span",d.size)/2. and rel.y<=d.size/2.:return 500.+pos.distance_to(at(p))
  if u[1]=="office":
   var from_base=p-screen(pos)
   if absf(from_base.x)<26*zoom and from_base.y<0 and from_base.y>-band(u)[1]:return 525.
  if u[1]!="field" and (p-screen(pos,d.size*.38)).length()<d.size*10*zoom:return 800.
  return INF
 var shape=band(u)
 var r=(p-shape[0]+Vector2(0,shape[1]*.4)).length()
 return r if r<maxf(11.,zoom*(21 if vis.lengths.has(u[1]) or d.get("armor",false) else 12)) else INF
func pick(p):
 var best=-1
 var score=INF
 for u in units.values():
  if not vis.objs.has(int(u[0])):continue
  if u[1]=="fpv" and own(u):continue
  var f=hit(p,u)
  if f<score:best=int(u[0]);score=f
 if best==-1:
  for id in vis.objs:
   if not nodes.has(id):continue
   var n=nodes[id]
   var dist=(screen(Vector2(n[1],n[2]),.78 if n[5]==1 else .35)-p).length()
   if dist<score and dist<zoom*21:score=dist;best=id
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
     survey=-floori(a[0])-208*floori(a[1])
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
 return Vector2(int(j)%208+.5,floori(j/208.)+.5)

# Only an explicit click on a break with builders can spend supplies.
# Minimap orders, attack orders and mixed army selections stay normal.
func pipe_gap(pt):
 if not state.breaks or place or attack or intent or choosing_rally or dragging or not selected:return []
 var j=floori(pt.x)+208*floori(pt.y)
 if pt.x<0 or pt.x>=208 or pt.y<0 or pt.y>=208:return []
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

func order(pt,id):
 if not selected:return
 choosing_rally=false
 if intent in ["follow","guard"] and (not units.has(id) or not own(units[id])):
  deck.flash("Select a friendly unit to "+intent+".")
  return
 if not one() or not own(one()):return
 var target=units.get(id)
 var hostile=target!=null and not own(target) and intent!="bombard"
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
   elif state.win!=-1 or state.dead:leave()
   elif (selected or survey) and not showing_menu:selected=[];survey=0;refresh()
   else:menu()
   return
  if showing_menu or state.dead or state.win!=-1:return
  if deck.hotkey(e):return
  match e.keycode:
   KEY_SPACE,KEY_P:flip()
   KEY_H:headquarters()
   KEY_X:set_place("");attack=true
   KEY_I:select_all("idle")
   KEY_O:show_vision=not show_vision
   KEY_B:select_all("workers")
   KEY_G:select_all("army")
   KEY_DELETE:give("stop")
  if e.keycode>=KEY_0 and e.keycode<=KEY_9:
   if e.ctrl_pressed:groups[e.keycode]=selected.duplicate()
   elif groups.has(e.keycode):
    set_place("")
    selected=groups[e.keycode].filter(func(id):return units.has(id))
    refresh()
 if page not in ["game","inspect"] or showing_menu or chatting:return
 if e is InputEventMouseMotion:
  mouse=e.position
  if pan:
   if page=="inspect":spin+=e.relative.x*.009
   else:focus=at(size*.5-e.relative).clamp(Vector2.ZERO,Vector2(208,208));move_camera()
  if minimoving:focus=mini_click(mouse);move_camera()
 if not e is InputEventMouseButton:return
 mouse=e.position
 if page=="game" and deck.tree_open:
  if e.pressed:deck.press(e)
  return
 if e.button_index==MOUSE_BUTTON_MIDDLE or page=="inspect" and e.button_index==MOUSE_BUTTON_LEFT:pan=e.pressed
 if page=="game" and state and e.pressed and (mouse.y>=size.y-panel_y or mouse.y<32):
  if not state.dead and state.win==-1:deck.press(e)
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
    pipe_start=floori(v.x)+208*floori(v.y)
    checked=Vector2(-1,-1)
    return
   give("build",place,snap_pos(at(mouse)))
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
   var dim=Vector2(d.get("span",d.size),d.size)
   if target[1]=="gate":dim=Vector2(4,1) if int(target[14])%2 else Vector2(1,4)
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
 if page in ["home","lobby","loading"]:
  var r=maxf(size.x/1672.,size.y/941.)
  var extent=Vector2(1672,941)*r
  hud.draw_texture_rect(vis.textures.cover,Rect2((size-extent)*.5,extent),false)
  box(0,0,size.x,size.y,Color("09162535"))
  if page=="home":
   box(0,0,546,size.y,Color("091625ee"))
   box(545,0,1,size.y,Color("b89b69aa"))
   box(72,size.y/2+177,412,1,Color("50606c"))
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
  diamond(Vector2(info[4],info[5]),Vector2.ONE*(3. if survey<0 else 1.),Color("ffe7a0"))
 for a in state.deposits:
  var v=Vector2(a[0],a[1])
  if not on_screen(v,60):continue
  var pt=screen(v)+Vector2(0,-30*zoom)
  # The field itself is drawn on the ground; this tag only carries the reserve.
  box(pt.x-34,pt.y-12,68,24,INK)
  deck.symbol(3,Rect2(pt.x-32,pt.y-10,20,20))
  caption(str(int(a[2])),pt+Vector2(-9,5),13,GOLD)
 var repair_gap=[]
 if state.breaks and mouse.y>=32 and mouse.y<size.y-panel_y and not showing_menu and not deck.tree_open:
  if not units.has(hover) or own(units[hover]):repair_gap=pipe_gap(at(mouse))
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
    var dim=Vector2(d.get("span",d.size),d.size)
    if u[1]=="gate":dim=Vector2(4,1) if int(u[14])%2 else Vector2(1,4)
    diamond(Vector2(u[3],u[4]),dim,Color("f5efd995"))
   else:
    hud.draw_set_transform(p,0,Vector2(1,.5))
    hud.draw_arc(Vector2.ZERO,zoom*(23 if d.get("armor",false) or d.get("sea",false) else 10),0,TAU,32,Color("fffff3e0"),1.32,true)
    hud.draw_set_transform(Vector2.ZERO)
  var w=clampf((23 if not b else d.size*14)*zoom,19,97)
  var t=(p-Vector2(w*.5,pp[1]+4)).round()
  box(t.x-1,t.y-1,w+2,4,Color("131814"))
  box(t.x,t.y,w,2,Color("cb3b33"))
  box(t.x,t.y,w*u[7]/u[8],2,Color("59d34d") if own(u) else Color("ee5542"))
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
  if place!="gate" or not check.get("route",[]):diamond(s,Vector2(d.get("span",d.size),d.size),Color("71f890") if ok else Color("ff6550"))
  if place in ["wall","reinforced","gate","pipe","road"]:
   for j in check.get("route",[]):
    diamond(Vector2(int(j)%208+.5,floori(j/208.)+.5),Vector2.ONE,Color("75ffa4") if ok else Color("ff6550"))
  else:deck.ghost(s,ok)
 var note="Reconnecting…" if state.reconnecting else ("Place "+db.types[place].name+"    /    Shift to repeat" if place else "Choose rally point" if choosing_rally else deck.name_for(intent)+"   /   Right-click a destination" if intent.begins_with("sortie") else intent.capitalize()+"   /   Choose a target" if intent else "Choose attack destination" if attack else "Paused    /    Space to resume" if state.pause else state.note)
 if place in ["wall","reinforced","gate","pipe","road"]:
  note="Drag from pump to refinery   /   Click to repair a gap" if place=="pipe" else "Click a wall or drag to align a four-tile gate" if place=="gate" else "Drag a road   /   Shift to add bends   /   Connect warehouse edges" if place=="road" else "Drag a wall line   /   Shift to repeat"
  if pipe_start:
   note="No clear route" if not check.get("route",[]) else "%d sections   /   %d timber   /   %d steel"%[check.route.size(),check.cost[1],check.cost[2]]
 if repair_gap:
  var cost=db.types.pipe.prices[int(session.players[session.seat].civ)]
  var n=repair_gap.size()
  var action="Right-click to repair" if state.stock[1]>=n*cost[1] and state.stock[2]>=n*cost[2] else "Need supplies"
  note="%s   ·   %d pipe%s   ·   %d Timber   %d Steel"%[action,n,"s" if n!=1 else "",n*cost[1],n*cost[2]]
 if note:
  box(12,42,470,34,INK)
  caption(note,Vector2(23,65),15,GOLD,450)
 if state.get("god",false):
  box(12,78,205,24,INK)
  caption("GOD MODE   ·   Solo",Vector2(22,95),14,GOLD)
 if state.get("chat",[]):draw_chat()
 draw_strategic()
 deck.draw_panel()
 if showing_menu or state.dead or state.win!=-1:
  box(0,0,size.x,size.y,Color("07151b90"))
  box(size.x/2-189,size.y/2-135,378,270,INK)

func draw_chat():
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
  if y-height<105:break
  y-=height
  box(12,y,430,height,Color("08151dd9"))
  box(12,y,3,height,vis.palette[sender])
  hud.draw_multiline_string(font,Vector2(21,y+4+font.get_ascent(14)),text,HORIZONTAL_ALIGNMENT_LEFT,414,14,-1,LIGHT,wrap)
  y-=2

func flight_point(a,b,t,height):
 return a.lerp(b,t)-Vector2(0.,height*4.*t*(1.-t))

# Draw from the interpolated match clock so pausing freezes every plume.
func building_damage(u,rig,tiles:float):
 var hp=float(u[7])/u[8]
 var width=tiles*zoom*21.
 var count=2 if hp<.25 and tiles>=3 else 1
 for j in count:
  var phase=motion.cursor*.1+int(u[0])*.73+j*2.13
  var seat=proj(vis.damage_point(rig,u[14],j))
  var scale_fx=clampf(width*.52,16*zoom,65*zoom)
  if hp<.42:
   for i in 3:
    var flicker=.82+.15*sin(phase*17.+i)+.1*cos(phase*28.+i*3.)
    var pt=seat+Vector2((i-1)*.18+.04*sin(phase*11.),-.14 if i==1 else .0)*scale_fx
    burst(pt,scale_fx*flicker*(.82 if i==1 else .57),1,.89)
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
  if fx[3]=="wreck":
   var wreck=fx[3]=="wreck"
   var scale_fx=clampf(zoom*(73. if wreck else 44. if fx[4]=="mortar" else 61.),22.,240.)
   if age<.48:
    burst(b+Vector2(0,scale_fx*.14),scale_fx*(.84+age),8+mini(3,int(age*9.)),.78*(1.-age/.48))
   if age<.6:
    burst(b-Vector2(0,scale_fx*age*.39),scale_fx*(.68+age),1 if age<.09 else 2 if age<.24 else 3,clampf(1.35-age*2.25,0.,1.))
   if not wreck and fx[4]=="arty" and age<.3:
    hud.draw_arc(b,scale_fx*(.12+age),0,TAU,24,Color(.94,.74,.46,.52*(1.-age/.3)),zoom*2.,true)
   if wreck and age>.19 and age<.6:burst(b+Vector2(-.21,.04)*scale_fx,scale_fx*.59,1 if age<.31 else 2,1.-(age-.19)*2.35)
   var smoke=age/(2.6 if wreck else .84)
   burst(b+Vector2(.42,-.84)*smoke*scale_fx,scale_fx*(.54+smoke),4+mini(3,int(smoke*4)),.84*(1.-smoke))
  else:
   var blast=fx[3]=="blast"
   var t=age if blast else age-.17
   burst(b,clampf(zoom*(28 if blast and fx[4]=="fpv" else 59 if blast else 12 if small else 24),9,190),1 if t<.09 else 2 if t<.18 else 3,clampf(1.-t*2.2,0.,1.))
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
    var k=kinds[i]
    var d=db.types[k]
    var x=hq[3]+4.+(i%6)*(float(OS.get_environment("IT_GAP")) if OS.get_environment("IT_GAP") else 2.2)
    var y=hq[4]+5.+int(i/6)*2.6
    units[60000+i]=[60000+i,k,session.seat,x,y,.8+i*.7,.3,d.hp,d.hp,0,i*.37,int(OS.get_environment("IT_ACTION")) if OS.get_environment("IT_ACTION") else 0,OS.get_environment("IT_CARRY")=="1",true,0,"idle",-100,[],[],[],350,0,-1,0,[],0,-1,d.vision,"aggressive",0,[],"",-1,0,null]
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
 if test=="roster":
  if not state or not deck.buttons:return
  if not state.pause:
   speed(1,true)
   return
  var keys=db.types.keys().filter(func(k):return not db.types[k].get("tech",false))
  if test_stage>=keys.size():
   print("Roster model and selection checks ",test_stage)
   get_tree().quit(0 if test_stage==100 else 8)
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
   deck.branch=int((test_stage-1)/2)
   deck.first_row=0 if test_stage%2 else deck.max_row
  else:
   deck.toggle_tree()
   print("Tree branch checks complete")
   get_tree().quit()
  test_stage+=1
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
