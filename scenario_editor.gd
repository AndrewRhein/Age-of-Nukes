extends Control
# Native authoring screen. All world/relay authority stays in the match
# service; local drafts are bounded data and explicitly validated before use.
const Draft=preload("res://scenario_draft.gd")
const Canvas=preload("res://scenario_canvas.gd")
const Players=preload("res://scenario_players.gd")
const Library=preload("res://scenario_library.gd")
const GOLD=Color("edc889")
const LIGHT=Color("e4edea")
const MUTED=Color("a2b7bf")
const GOOD=Color("9cda98")
const WARN=Color("f1ae70")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const TAB_NAMES=["Paint","Players","Rules","Rooms"]
const BRUSHES=["land","water","deep-water","food","timber","steel","erase"]
const BRUSH_NAMES=["Land","Shallow water","Deep water","Food node","Timber node","Steel node","Erase edits"]
var g
var model=Draft.new()
var brush="land"
var brush_size=3
var stock=1000
var fill_mode=false
var tab=0
var play_seat=0
var map_canvas
var viewport_size=Vector2.ZERO
var header:Label
var name_box:LineEdit
var back:Button
var validation_badge:Button
var tabs=[]
var side:Panel
var sidebar_guard:Panel
var sidebar_guard_label:Label
var last_locked=false
var sidebar:ScrollContainer
var sidebar_items:VBoxContainer
var player_panel:Control
var player_selected=0
var play_seat_picker:OptionButton
var canvas_bar:Panel
var canvas_hint:Label
var plus:Button
var minus:Button
var fit_button:Button
var grid_button:CheckButton
var mask_button:CheckButton
var brush_size_picker:OptionButton
var brush_notice=""
var status_box:Label
var footer=[]
var validate_button:Button
var save_button:Button
var export_button:Button
var play_button:Button
var watch_button:Button
var host_button:Button
var import_button:Button
var library_button:Button
var library:Control
var undo_button:Button
var redo_button:Button
var fill_button:CheckButton
var stock_spin:SpinBox
var brush_buttons=[]
var file_dialog:FileDialog
var confirmation:ConfirmationDialog
var notice="Choose a template, then paint the terrain and add resource nodes."
var notice_color=MUTED
var validated={}
var saved_hash=""
var requested_geometry=[]
var preview_geometry=[]
var preview_due=.1
var latest_preview=0
var pending={}
var room_pending=0
var import_pending=0
var launch_pending=0
# Explicit local Playtest/Watch intent survives an early acknowledgement
# until the matching init packet, rather than any unrelated game start.
var playtest_hash=""
var playtest_watch=false
var playtest_seat=0
var playtest_expires=0
var lobby={}
var room_poll=1.6
var room_panel:Panel
var room_content:VBoxContainer
var room_list:ItemList
var room_codes=[]
var room_code:LineEdit
var room_message=""
var room_list_selection=-1
var typed_room_code=""
var stopped=false

func _init(game):
 g=game
 mouse_filter=Control.MOUSE_FILTER_STOP
func _ready():
 header=make_label(self,"Map & scenario builder",26,GOLD,TITLE)
 name_box=LineEdit.new();add_child(name_box)
 name_box.text=model.config.name;name_box.max_length=96;name_box.placeholder_text="Scenario name"
 name_box.tooltip_text="Name included in the portable scenario file."
 name_box.text_changed.connect(func(t):var c=model.config.duplicate(true);c.name=t;change_config(c,false))
 validation_badge=make_button(self,"Draft",func():if is_valid():DisplayServer.clipboard_set(validated.hash);set_notice("Exact scenario SHA-256 copied: "+validated.hash,GOOD));validation_badge.tooltip_text="Validate before copying the exact scenario digest."
 back=make_button(self,"Back",request_back);back.tooltip_text="Leave the editor. Unsaved changes require confirmation."
 for i in TAB_NAMES.size():
  var b=make_button(self,TAB_NAMES[i],select_tab.bind(i));tabs.append(b)
  b.toggle_mode=true
 side=Panel.new();add_child(side);side.add_theme_stylebox_override("panel",g.skin(Color("142732"),Color("526370")))
 sidebar=ScrollContainer.new();side.add_child(sidebar);sidebar.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 sidebar_items=VBoxContainer.new();sidebar_items.size_flags_horizontal=Control.SIZE_EXPAND_FILL;sidebar_items.add_theme_constant_override("separation",7);sidebar.add_child(sidebar_items)
 sidebar_guard=Panel.new();sidebar_guard.mouse_filter=Control.MOUSE_FILTER_STOP;sidebar_guard.add_theme_stylebox_override("panel",g.skin(Color("12202de9"),Color("526370")));side.add_child(sidebar_guard);sidebar_guard.hide()
 sidebar_guard_label=make_label(sidebar_guard,"Waiting for match service…",14,GOLD);sidebar_guard_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 canvas_bar=Panel.new();add_child(canvas_bar);canvas_bar.add_theme_stylebox_override("panel",g.skin(Color("162630"),Color("526370")))
 minus=make_button(canvas_bar,"−",func():map_canvas.zoom_by(.8,map_canvas.size*.5));minus.tooltip_text="Zoom out. Mouse wheel also zooms."
 plus=make_button(canvas_bar,"+",func():map_canvas.zoom_by(1.25,map_canvas.size*.5));plus.tooltip_text="Zoom in around the map."
 fit_button=make_button(canvas_bar,"Fit",func():map_canvas.fit());fit_button.tooltip_text="Fit the entire generated map in view."
 grid_button=CheckButton.new();canvas_bar.add_child(grid_button);grid_button.text="Grid";grid_button.button_pressed=true;grid_button.tooltip_text="Show individual tiles when zoomed in."
 grid_button.toggled.connect(func(v):map_canvas.grid=v;map_canvas.queue_redraw())
 undo_button=make_button(canvas_bar,"Undo",undo);undo_button.tooltip_text="Ctrl+Z. Undo an entire brush gesture or setting change."
 redo_button=make_button(canvas_bar,"Redo",redo);redo_button.tooltip_text="Ctrl+Y or Ctrl+Shift+Z. Redo an entire gesture."
 mask_button=CheckButton.new();canvas_bar.add_child(mask_button);mask_button.text="Mask";mask_button.button_pressed=true;mask_button.tooltip_text="Red shading is the last validated protected/unavailable tile mask for the current brush."
 mask_button.toggled.connect(func(v):map_canvas.show_mask=v;map_canvas.queue_redraw())
 canvas_hint=make_label(canvas_bar,"",13,MUTED)
 map_canvas=Canvas.new(self);add_child(map_canvas)
 room_panel=Panel.new();add_child(room_panel);room_panel.add_theme_stylebox_override("panel",g.skin(Color("11242f"),GOLD));room_panel.hide()
 status_box=make_label(self,notice,14,MUTED);status_box.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;status_box.clip_text=true
 save_button=make_button(self,"Save locally",save_local);save_button.tooltip_text="Save the exact validated JSON into your scenario library."
 library_button=make_button(self,"Library",open_library);library_button.tooltip_text="Browse verified local saved scenario files; opening still requires match-service validation."
 import_button=make_button(self,"Import JSON",open_import);import_button.tooltip_text="Choose a portable scenario JSON file; validate before replacing the current draft."
 export_button=make_button(self,"Export JSON",open_export);export_button.tooltip_text="Choose where to save the exact validated portable JSON."
 validate_button=make_button(self,"Validate",validate_now,true);validate_button.tooltip_text="Ask the match service for authoritative terrain and scenario validation."
 play_button=make_button(self,"Playtest",playtest.bind(false),true);play_button.tooltip_text="Play the exact validated scenario locally as the selected human seat."
 watch_button=make_button(self,"Watch test",playtest.bind(true));watch_button.tooltip_text="Watch all seats as computer players using the exact validated scenario."
 host_button=make_button(self,"Host scenario",host_room,true);host_button.tooltip_text="Create an online scenario room using the exact validated file. At least two human seats are required."
 footer=[save_button,library_button,import_button,export_button,validate_button,play_button,watch_button,host_button]
 file_dialog=FileDialog.new();file_dialog.access=FileDialog.ACCESS_FILESYSTEM;file_dialog.filters=PackedStringArray(["*.json ; Scenario JSON"]);file_dialog.file_selected.connect(file_selected);add_child(file_dialog)
 confirmation=ConfirmationDialog.new();add_child(confirmation)
 arrange();build_sidebar();refresh_controls();cursor_feedback(Vector2i(-1,-1))
func make_label(parent,text,n=14,color=LIGHT,font=FACE):
 var node=Label.new();node.text=text;node.add_theme_font_override("font",font);node.add_theme_font_size_override("font_size",n);node.add_theme_color_override("font_color",color);node.vertical_alignment=VERTICAL_ALIGNMENT_CENTER;node.clip_text=true;parent.add_child(node);return node
func make_button(parent,text,fn,gold=false):
 var node=Button.new();node.text=text;node.clip_text=true;node.focus_mode=Control.FOCUS_NONE;node.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND;node.add_theme_font_override("font",FACE);node.add_theme_font_size_override("font_size",14)
 node.add_theme_color_override("font_color",Color("14212a") if gold else LIGHT);node.add_theme_color_override("font_hover_color",Color.WHITE)
 node.add_theme_stylebox_override("normal",g.skin(GOLD if gold else Color("203542"),GOLD if gold else Color("516473")))
 node.add_theme_stylebox_override("hover",g.skin(Color("385468"),GOLD));node.add_theme_stylebox_override("pressed",g.skin(Color("304b45"),GOLD));node.add_theme_stylebox_override("disabled",g.skin(Color("182631"),Color("3c4b55")))
 parent.add_child(node);node.pressed.connect(fn);return node
func put(n,x,y,w,h):n.position=Vector2(x,y);n.size=Vector2(w,h)
func arrange():
 viewport_size=g.size;size=g.size
 var w=size.x;var h=size.y
 var sw=clampf(w*.28,300.,340.)
 var mx=sw+30.;var mw=w-mx-14.
 put(header,16,7,345,42);put(name_box,370,12,minf(360.,w-660.),34);put(validation_badge,w-282,12,158,34);put(back,w-112,12,96,34)
 var tab_w=(sw-10.)/tabs.size()
 for i in tabs.size():put(tabs[i],16+i*tab_w,54,tab_w-4.,33)
 put(side,14,94,sw,h-202.)
 put(sidebar,8,8,sw-16,h-218.)
 put(sidebar_guard,0,0,sw,h-202.)
 put(sidebar_guard_label,14,12,sw-28,75)
 put(canvas_bar,mx,54,mw,33)
 put(minus,4,2,37,29);put(plus,45,2,37,29);put(fit_button,86,2,55,29);put(grid_button,149,2,74,29)
 put(undo_button,229,2,63,29);put(redo_button,296,2,63,29)
 put(mask_button,365,2,72,29)
 put(canvas_hint,442,2,mw-451,29)
 put(map_canvas,mx,94,mw,h-202.)
 put(room_panel,mx,94,mw,h-202.)
 if is_instance_valid(room_content):put(room_content,14,10,mw-28,h-222.)
 put(status_box,16,h-102,w-32,46)
 var bw=(w-32-(footer.size()-1)*7.)/footer.size()
 for i in footer.size():put(footer[i],16+i*(bw+7.),h-48,bw,38)
 queue_redraw();map_canvas.queue_redraw()
func _draw():draw_rect(Rect2(Vector2.ZERO,size),Color("0b1822"))
func _process(dt):
 if stopped:return
 if viewport_size!=g.size:arrange()
 if preview_due>=0.:
  preview_due-=dt
  if preview_due<=0.:preview_due=-1.;request_preview()
 if in_room():
  room_poll-=dt
  if room_poll<=0. and not room_pending:room_poll=1.6;room_request("poll")
 var now=Time.get_ticks_msec()
 for id in pending.keys():
  var req=pending[id]
  if now-int(req.at)>20000:
   pending.erase(id)
   if id==latest_preview and req.kind=="preview":set_notice("Preview timed out. Select Validate to retry. Your edits are still here.",WARN)
   if id==import_pending:import_pending=0;set_notice("Import timed out. Current draft unchanged.",WARN)
   if id==room_pending:room_pending=0;set_notice("Scenario room request timed out. Try again.",WARN)
   if id==launch_pending:clear_playtest_request();set_notice("Playtest did not start. Retry after checking validation.",WARN)
 if playtest_hash!="" and now>playtest_expires:
  clear_playtest_request()
  set_notice("Playtest did not start. Retry after checking validation.",WARN)
 refresh_controls()
func set_notice(text,color=MUTED):
 notice=str(text);notice_color=color
 if is_instance_valid(status_box):status_box.text=notice;status_box.tooltip_text=notice;status_box.add_theme_color_override("font_color",color)
func select_tab(i,refresh_rooms=true):
 map_canvas.finish_gesture()
 tab=3 if in_room() else clampi(int(i),0,TAB_NAMES.size()-1)
 for j in tabs.size():tabs[j].set_pressed_no_signal(j==tab)
 room_panel.visible=tab==3
 map_canvas.visible=tab!=3
 canvas_bar.visible=tab!=3
 build_sidebar()
 if tab==3:
  build_rooms()
  if refresh_rooms and not in_room() and not room_pending:room_request("list")
 refresh_controls()
func clean_sidebar():
 if is_instance_valid(player_panel):player_selected=player_panel.selected_seat
 for child in sidebar_items.get_children():sidebar_items.remove_child(child);child.queue_free()
 player_panel=null;play_seat_picker=null;fill_button=null;stock_spin=null;brush_size_picker=null;brush_buttons=[]
func subsection(text):
 var l=make_label(sidebar_items,text,15,GOLD,TITLE);l.custom_minimum_size.y=23;return l
func body(text):
 var l=make_label(sidebar_items,text,13,MUTED);l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.clip_text=false;return l
func side_button(text,fn):
 var b=make_button(sidebar_items,text,fn);b.custom_minimum_size.y=31;return b
func side_choice(text,labels,keys,value,fn):
 subsection(text)
 var node=OptionButton.new();node.fit_to_longest_item=false;node.clip_text=true;node.custom_minimum_size.y=31;sidebar_items.add_child(node)
 for i in labels.size():node.add_item(str(labels[i]))
 node.select(maxi(0,keys.find(value)));node.item_selected.connect(func(i):fn.call(keys[i]));node.tooltip_text=text+" — applies to the current scenario draft."
 return node
func brush_row(ids):
 var h=HBoxContainer.new();h.add_theme_constant_override("separation",5);sidebar_items.add_child(h)
 for i in ids:
  var b=make_button(h,BRUSH_NAMES[i],set_brush.bind(BRUSHES[i]));b.custom_minimum_size.y=31;b.size_flags_horizontal=Control.SIZE_EXPAND_FILL;b.toggle_mode=true;b.tooltip_text="Paint "+BRUSH_NAMES[i].to_lower()+" on the template."
  brush_buttons.append([b,BRUSHES[i]])
 return h
func build_sidebar():
 clean_sidebar()
 match tab:
  0:
   subsection("Terrain brush")
   brush_row([0]);brush_row([1,2]);subsection("Resource additions")
   brush_row([3,4]);brush_row([5,6])
   subsection("Brush size")
   brush_size_picker=OptionButton.new();brush_size_picker.fit_to_longest_item=false;sidebar_items.add_child(brush_size_picker)
   for n in [1,3,5,7,9,11]:brush_size_picker.add_item("%d × %d tiles"%[n,n])
   brush_size_picker.select([1,3,5,7,9,11].find(brush_size));brush_size_picker.item_selected.connect(func(i):brush_size=[1,3,5,7,9,11][i];map_canvas.queue_redraw())
   fill_button=CheckButton.new();fill_button.text="Fill connected terrain";sidebar_items.add_child(fill_button);fill_button.set_pressed_no_signal(fill_mode);fill_button.tooltip_text="Fill only the connected terrain class from a validated current preview. Bounded to 65,536 authored cells."
   fill_button.toggled.connect(func(v):fill_mode=v;map_canvas.queue_redraw())
   subsection("Resource stock per node")
   stock_spin=SpinBox.new();stock_spin.min_value=1;stock_spin.max_value=20000;stock_spin.step=1;stock_spin.value=stock;stock_spin.custom_minimum_size.y=30;stock_spin.value_changed.connect(func(v):stock=int(v));sidebar_items.add_child(stock_spin)
   side_button("Clear authored edits",confirm_clear)
   body("Left drag paints. Wheel zooms; right/middle drag pans. Red mask shows unavailable tiles; protected cells are skipped. Erase removes authored changes only. Numbered starts are generated by the template.")
   refresh_brushes()
  1:
   subsection("Scenario players")
   player_panel=Players.new();sidebar_items.add_child(player_panel)
   player_panel.custom_minimum_size=Vector2(230,390)
   player_panel.size_flags_horizontal=Control.SIZE_EXPAND_FILL
   player_panel.selected_seat=player_selected
   player_panel.setup(model.config.seats.duplicate(true),nation_names(),nation_keys(),g.COLOR_NAMES)
   player_panel.changed.connect(func(seats):
    var c=model.config.duplicate(true);c.seats=seats.duplicate(true);change_config(c,true);refresh_play_seats())
   subsection("Local playtest seat")
   play_seat_picker=OptionButton.new();play_seat_picker.fit_to_longest_item=false;play_seat_picker.custom_minimum_size.y=31;sidebar_items.add_child(play_seat_picker)
   play_seat_picker.item_selected.connect(func(i):play_seat=play_seat_picker.get_item_id(i))
   refresh_play_seats()
   body("At least two human seats are required for an online scenario room. Starts are generated, not placed manually in v1.")
  2:
   subsection("Generated template")
   side_choice("Map",Draft.MAP_KEYS.map(func(s):return s.replace("-"," ").capitalize()),Draft.MAP_KEYS,model.config.template.map,set_template.bind("map"))
   side_choice("Size",Draft.SIZE_KEYS.map(func(s):return s.capitalize()),Draft.SIZE_KEYS,model.config.template.size,set_template.bind("size"))
   subsection("Repeatable seed")
   var seed=SpinBox.new();seed.min_value=0;seed.max_value=2147483646;seed.step=1;seed.value=model.config.template.seed;seed.custom_minimum_size.y=31;sidebar_items.add_child(seed);seed.value_changed.connect(func(v):set_template(int(v),"seed"))
   side_button("New random seed",func():seed.value=randi_range(0,2147483646))
   body("Changing the template keeps your authored coordinates; validation flags out-of-bounds or incompatible edits.")
   subsection("Match rules")
   var r=model.config.rules
   side_choice("Difficulty",g.LEVELS,[0,1,2],r.level,set_rule.bind("level"))
   side_choice("Starting supplies",g.PLENTY,[0,1,2,3],r.resources,set_rule.bind("resources"))
   side_choice("Epoch",g.ERAS,[0,1,2,3],r.era,set_rule.bind("era"))
   side_choice("Population cap",Draft.POPS.map(str),Draft.POPS,r.pop,set_rule.bind("pop"))
   side_choice("Victory",g.VICTORY,Draft.VICTORIES,r.victory,func(v):set_rule(v,"victory");build_sidebar())
   side_choice("Prosperity goal" if r.victory=="prosperity" else "Time limit",g.PROSPERITY_GOALS if r.victory=="prosperity" else Draft.MINUTES.map(func(v):return "%d minutes"%v),Draft.MINUTES,r.minutes,set_rule.bind("minutes"))
   side_choice("Map visibility",g.REVEAL,[0,1,2],r.reveal,set_rule.bind("reveal"))
   side_choice("Speed",g.SPEEDS,[1,2],r.speed,set_rule.bind("speed"))
  3:
   subsection("Scenario multiplayer")
   body("Every participant must import the exact same scenario JSON before entering its locked room. Share the exported file and the room code separately.")
   if in_room():side_button("Leave room",func():room_request("leave"))
   else:
    side_button("Refresh rooms",func():room_request("list"))
    side_button("Import matching file",open_import)
   body("Normal multiplayer games remain available from the main menu. Scenario rooms use fixed authored rules and seats.")
 sidebar.scroll_vertical=0
func nation_names():return g.db.nations.map(func(item):return str(item[0]))
func nation_keys():
 var ids=[];var custom=g.db.get("civ_keys",{})
 for i in g.db.nations.size():
  ids.append("custom:"+str(custom[i]) if custom.has(i) else "builtin:"+Draft.BUILTINS[i] if i<Draft.BUILTINS.size() else "missing:"+str(i))
 return ids
func seat_color(i):
 var palette=g.db.get("colors",[])
 var index=int(model.config.seats[i].color) if i<model.config.seats.size() else i
 if index<palette.size():
  var raw=palette[index]
  if raw is String:return Color(raw)
  if raw is Array and raw.size()>=3:return Color(float(raw[0]),float(raw[1]),float(raw[2]))
 return GOLD
func refresh_play_seats():
 if not is_instance_valid(play_seat_picker):return
 # Local playtest may control any scenario seat; multiplayer still uses the human prefix.
 play_seat=clampi(play_seat,0,model.config.seats.size()-1)
 play_seat_picker.clear()
 for i in model.config.seats.size():play_seat_picker.add_item("Seat %d (%s)"%[i+1,"AI" if model.config.seats[i].bot else "Human"],i)
 play_seat_picker.select(play_seat)
func human_count():return model.config.seats.filter(func(s):return not s.bot).size()
func set_template(value,key):var c=model.config.duplicate(true);c.template[key]=value;change_config(c,true)
func set_rule(value,key):var c=model.config.duplicate(true);c.rules[key]=value;change_config(c,false)
func geometry():return [model.config.template.duplicate(true),model.config.seats.map(func(s):return int(s.team))]
func draft_locked():return in_room() or import_pending!=0 or launch_pending!=0 or room_pending!=0 or playtest_hash!=""
func change_config(c,_geometry=false):
 if draft_locked():
  # A native signal can arrive during an async transition. Reject it and
  # restore the visible controls from the unchanged authoritative draft.
  name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
  build_sidebar.call_deferred()
  return
 if model.config_change(c):brush_notice="";schedule_preview();refresh_controls()
func set_brush(k):
 brush=k
 if not k in Draft.TERRAIN:fill_mode=false
 refresh_brushes();map_canvas.queue_redraw()
func refresh_brushes():
 for item in brush_buttons:item[0].set_pressed_no_signal(item[1]==brush)
 if is_instance_valid(fill_button):fill_button.disabled=not brush in Draft.TERRAIN or not is_valid();fill_button.set_pressed_no_signal(fill_mode and not fill_button.disabled)
 if is_instance_valid(stock_spin):stock_spin.editable=brush in Draft.RESOURCES
func can_paint():return tab==0 and model.n>0 and preview_geometry==geometry() and not draft_locked() and (not fill_mode or is_valid())
func stroke_started():brush_notice="";refresh_controls()
func stroke_complete(changed):
 if not model.error.is_empty():set_notice(model.error,WARN)
 elif changed:schedule_preview()
 if not model.blocked_points.is_empty():
  brush_notice="%d protected tile%s skipped"%[model.blocked_points.size(),"" if model.blocked_points.size()==1 else "s"]
  set_notice(brush_notice+(" · refreshing validation" if changed else " · nothing changed"),WARN)
 refresh_controls()
func cursor_feedback(p):
 if not is_instance_valid(canvas_hint):return
 var label_text="%d × %d tiles"%[model.n,model.n] if model.n else "Awaiting template"
 if model.in_bounds(p):label_text+=" · %d,%d"%[p.x,p.y]
 label_text+=" · %d%%"%roundi(map_canvas.zoom*100.)
 canvas_hint.text=label_text
 var tip="Generated starts shown as numbered circles. Wheel zoom; right/middle drag pan. Red mask is the last validated restriction map."
 if model.in_bounds(p):
  tip+="\nTile %d,%d — %s · %s"%[p.x,p.y,model.effective(p,map_canvas.raw).capitalize(),"Editable" if model.paint_allowed(p,brush) else "Protected/unavailable"]
  if model.resources.has(p):tip+="\nAuthored %s: %d stock"%model.resources[p]
 canvas_hint.tooltip_text=tip
func confirm_clear():
 if draft_locked():return
 ask("Clear every authored terrain edit and resource addition? The generated template stays. You can undo this.",func():if not draft_locked() and model.clear_edits():schedule_preview();map_canvas.dirty_overlay=true;map_canvas.update_overlay();map_canvas.queue_redraw())
func undo():
 if draft_locked():return
 map_canvas.finish_gesture()
 if model.undo():after_history()
func redo():
 if draft_locked():return
 map_canvas.finish_gesture()
 if model.redo():after_history()
func after_history():
 brush_notice=""
 name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
 build_sidebar();schedule_preview();map_canvas.dirty_overlay=true;map_canvas.update_overlay();map_canvas.queue_redraw()
func ask(text,fn):
 for connection in confirmation.confirmed.get_connections():confirmation.confirmed.disconnect(connection.callable)
 confirmation.dialog_text=text;confirmation.confirmed.connect(fn,CONNECT_ONE_SHOT);confirmation.popup_centered(Vector2i(470,170))
func is_valid():return not model.painting and not validated.is_empty() and int(validated.rev)==model.revision and not import_pending
func schedule_preview():
 preview_due=.25
 set_notice("Draft changed — refreshing preview and validation…",MUTED)
 refresh_controls()
func next_id():g.scenario_serial+=1;return g.scenario_serial
func send_packet(op,kind,args,rev=-1):
 var id=next_id();var packet=args.duplicate(true);packet.op=op;packet.requestId=id
 pending[id]={"kind":kind,"rev":rev,"at":Time.get_ticks_msec()}
 g.send(packet);return id
func request_preview(candidate=null,importing=false,expected_hash=""):
 if in_room() or stopped:return
 if model.painting and not importing:preview_due=.2;return
 var raw=model.serialized() if candidate==null else candidate
 if (raw if raw is String else JSON.stringify(raw)).to_utf8_buffer().size()>Draft.MAX_BYTES:set_notice("Scenario exceeds 512 KiB. Undo or remove some edits.",WARN);return
 var id=send_packet("scenario_preview","import_preview" if importing else "preview",{"scenario":raw},model.revision)
 if importing:import_pending=id;pending[id].expected_hash=expected_hash
 else:latest_preview=id;requested_geometry=geometry()
 set_notice("Validating imported file…" if importing else "Checking generated terrain, resources and playable rules…",MUTED)
 refresh_controls()
func validate_now():
 map_canvas.finish_gesture();preview_due=-1.;request_preview()
func good_hash(value):
 return value is String and value.length()==64 and value.to_lower()==value and value.is_valid_hex_number()
func validated_packet(p):
 if not p.get("ok",false) or not p.get("canonical") is String or not good_hash(p.get("hash")):return {}
 if p.canonical.sha256_text()!=p.hash:return {}
 var parsed=Draft.parse_text(p.canonical)
 if not parsed.ok:return {}
 var edge=int(p.get("n",0));var encoded=p.get("preview","")
 if edge<1 or edge>512 or not encoded is String or encoded.length()>ceili(edge*edge*4./3.)+4:return {}
 var raw=Marshalls.base64_to_raw(encoded)
 if raw.size()!=edge*edge:return {}
 var masks=[]
 for key in ["editMask","resourceMask"]:
  var value=p.get(key,"")
  if not value is String or value.length()>ceili(edge*edge*4./3.)+4:return {}
  var mask=Marshalls.base64_to_raw(value)
  if mask.size()!=edge*edge:return {}
  for byte in mask:
   if byte>1:return {}
  masks.append(mask)
 return {"scenario":parsed.scenario,"raw":raw,"edit":masks[0],"resource":masks[1]}
func receive(p):
 var id=int(p.get("requestId",-1))
 if not pending.has(id):return
 var req=pending[id];pending.erase(id)
 match req.kind:
  "preview","import_preview":
   var importing=req.kind=="import_preview"
   if importing:
    if id!=import_pending:return
    import_pending=0
    if int(req.rev)!=model.revision:set_notice("Import response was stale; current draft unchanged.",WARN);refresh_controls();return
    if req.get("expected_hash","")!="" and p.get("hash")!=req.expected_hash:set_notice("Saved-file digest mismatch; current draft unchanged.",WARN);refresh_controls();return
   elif id!=latest_preview or int(req.rev)!=model.revision or model.painting or import_pending:return
   var result=validated_packet(p)
   if result.is_empty():
    if not importing:validated={}
    set_notice(str(p.get("error","Invalid scenario preview from match service. Try Validate.")),WARN);refresh_controls();return
   if importing:
    model.load_canonical(result.scenario,int(p.n));saved_hash=p.hash;brush_notice=""
    name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
    preview_due=-1.;map_canvas.fit();build_sidebar()
   else:model.n=int(p.n)
   preview_geometry=geometry()
   model.set_masks(result.edit,result.resource)
   validated={"rev":model.revision,"canonical":p.canonical,"hash":p.hash,"scenario":result.scenario}
   map_canvas.load_preview(p,result.raw)
   set_notice(("Imported and validated" if importing else "Validated")+" · "+str(model.n)+" × "+str(model.n)+" · "+str(model.terrain.size())+" terrain cells · "+str(model.resources.size())+" resource additions · "+str(p.hash).left(12)+( " · "+brush_notice if brush_notice else ""),GOOD)
   cursor_feedback(Vector2i(-1,-1))
  "play":
   if id!=launch_pending:return
   launch_pending=0
   if not p.get("ok",false) or p.get("hash","")!=playtest_hash:
    clear_playtest_request()
    set_notice(p.get("error","Playtest response did not match the validated file."),WARN)
   else:set_notice("Starting validated scenario…",GOOD)
  "cache_join":
   if id!=room_pending:return
   room_pending=0
   if not p.get("ok",false) or p.get("hash")!=validated.get("hash") or int(req.rev)!=model.revision:
    set_notice(p.get("error","Exact scenario import did not match the current validated file."),WARN)
   else:room_request("join",{"code":req.code})
  "room":
   if id!=room_pending:return
   room_pending=0
   if not p.get("ok",false):set_notice(str(p.get("error","Scenario room request failed.")),WARN)
   else:
    var previous=lobby
    var was_room=in_room()
    lobby=p.get("lobby",{})
    set_notice("Scenario room locked to "+str(lobby.get("room",{}).get("hash",validated.get("hash",""))).left(12) if in_room() else "Scenario rooms refreshed.",GOOD)
    if tab==3 and (previous!=lobby or not is_instance_valid(room_content)):build_rooms()
    if was_room!=in_room():build_sidebar()
    if in_room() and tab!=3:select_tab(3,false)
 refresh_controls()
func is_dirty():return not is_valid() or validated.hash!=saved_hash
func request_back():
 if playtest_hash!="":set_notice("Playtest starting; return to this editor from the match menu.",WARN);return
 if launch_pending:set_notice("Playtest is starting. Wait for the match service.",WARN);return
 if in_room():set_notice("Leave the scenario room before closing the editor.",WARN);select_tab(3);return
 if is_dirty() and (model.revision>1 or not model.terrain.is_empty() or not model.resources.is_empty()):ask("Leave without saving this scenario draft?",close)
 else:close()
func close():stopped=true;g.close_scenario_editor()
func refresh_controls():
 if not is_instance_valid(save_button):return
 var good=is_valid() and not draft_locked()
 validation_badge.disabled=not is_valid()
 validation_badge.text="Copy digest" if is_valid() else "Checking…" if model.painting or pending.has(latest_preview) or import_pending else "Not validated"
 validation_badge.tooltip_text="SHA-256: "+str(validated.hash)+"\nClick to copy the exact canonical scenario digest." if is_valid() else notice
 save_button.disabled=not good;export_button.disabled=not good;play_button.disabled=not good;watch_button.disabled=not good;host_button.disabled=not good or human_count()<2
 import_button.disabled=draft_locked()
 library_button.disabled=draft_locked()
 validate_button.disabled=draft_locked() or model.painting
 name_box.editable=not draft_locked()
 for i in tabs.size():tabs[i].disabled=in_room() and i!=3 or not in_room() and draft_locked()
 var lock_side=draft_locked() and tab!=3
 sidebar_guard.visible=lock_side
 if lock_side and not last_locked:
  var focus=get_viewport().gui_get_focus_owner()
  if is_instance_valid(focus) and sidebar.is_ancestor_of(focus):focus.release_focus()
 last_locked=lock_side
 if is_instance_valid(undo_button):undo_button.disabled=model.past.is_empty() or draft_locked()
 if is_instance_valid(redo_button):redo_button.disabled=model.future.is_empty() or draft_locked()
 refresh_brushes()
func safe_name():
 var result=""
 for ch in str(model.config.name).to_lower():
  if ch in "abcdefghijklmnopqrstuvwxyz0123456789":result+=ch
  elif ch in " -_" and not result.ends_with("-"):result+="-"
 return result.strip_edges().trim_suffix("-").left(48) if result.strip_edges().trim_suffix("-")!="" else "scenario"
func write_file(path):
 if playtest_hash!="":return false
 if not is_valid():set_notice("Validate the current draft before saving.",WARN);return false
 var f=FileAccess.open(path,FileAccess.WRITE)
 if not f:set_notice("Could not save scenario file: "+error_string(FileAccess.get_open_error()),WARN);return false
 f.store_string(validated.canonical);var result=f.get_error();f.close()
 if result!=OK or FileAccess.get_file_as_string(path)!=validated.canonical:set_notice("Scenario write failed verification.",WARN);return false
 saved_hash=validated.hash;set_notice("Saved exact validated scenario: "+path,GOOD);return true
func save_local():
 if playtest_hash!="" or not is_valid():return
 var folder="user://scenarios"
 if DirAccess.make_dir_recursive_absolute(folder)!=OK:set_notice("Could not create local scenario library.",WARN);return
 var path=folder+"/"+safe_name()+"-"+validated.hash.left(16)+".json"
 if FileAccess.file_exists(path) and FileAccess.get_file_as_string(path)!=validated.canonical:path=folder+"/"+safe_name()+"-"+validated.hash+".json"
 if FileAccess.file_exists(path) and FileAccess.get_file_as_string(path)!=validated.canonical:set_notice("File name conflict; use Export JSON to choose a new file.",WARN);return
 write_file(path)
func open_library():
 if draft_locked() or is_instance_valid(library):return
 library=Library.new();add_child(library);library.setup()
 library.closed.connect(func():
  if is_instance_valid(library):library.queue_free();library=null)
 library.open_requested.connect(func(text,hash):
  if is_dirty() and model.revision>1:ask("Open a saved scenario? Unsaved edits will be replaced only if its exact file validates.",func():import_text(text,hash))
  else:import_text(text,hash))
func open_import():
 if draft_locked():return
 if is_dirty() and model.revision>1:ask("Import a different scenario? Unsaved edits will be replaced only if the imported file validates.",choose_import_file)
 else:choose_import_file()
func choose_import_file():
 file_dialog.file_mode=FileDialog.FILE_MODE_OPEN_FILE;file_dialog.title="Import scenario JSON";file_dialog.popup_centered_ratio(.75)
func open_export():
 if playtest_hash!="" or not is_valid():return
 file_dialog.file_mode=FileDialog.FILE_MODE_SAVE_FILE;file_dialog.title="Export exact scenario JSON";file_dialog.current_file=safe_name()+".json";file_dialog.popup_centered_ratio(.75)
func file_selected(path):
 if file_dialog.file_mode==FileDialog.FILE_MODE_SAVE_FILE:write_file(path);return
 import_path(path)
func import_path(path):
 var f=FileAccess.open(path,FileAccess.READ)
 if not f:set_notice("Cannot read scenario file.",WARN);return
 if f.get_length()>Draft.MAX_BYTES:f.close();set_notice("Scenario file exceeds the 512 KiB limit.",WARN);return
 var text=f.get_as_text();f.close();import_text(text)
func import_text(text,expected_hash=""):
 if draft_locked():return
 if expected_hash!="" and (not good_hash(expected_hash) or text.sha256_text()!=expected_hash):set_notice("Saved-file digest mismatch; current draft unchanged.",WARN);return
 var parsed=Draft.parse_text(text)
 if not parsed.ok:set_notice(parsed.error,WARN);return
 preview_due=-1.;request_preview(text,true,expected_hash)
func playtest(viewing):
 if not is_valid() or draft_locked():return
 playtest_hash=validated.hash
 playtest_watch=bool(viewing)
 playtest_seat=play_seat
 playtest_expires=Time.get_ticks_msec()+20000
 preview_due=-1.
 launch_pending=send_packet("scenario_play","play",{"scenario":validated.canonical,"watch":playtest_watch,"seat":playtest_seat,"name":g.profile.name},model.revision)
 set_notice("Starting exact validated scenario…",GOLD);refresh_controls()

func clear_playtest_request():
 pending.erase(launch_pending)
 launch_pending=0
 playtest_hash=""
 playtest_expires=0

func matches_playtest(packet):
 return playtest_hash!="" and Time.get_ticks_msec()<=playtest_expires and not packet.get("online",true) and not packet.get("stress",false) and packet.get("scenarioHash","")==playtest_hash and bool(packet.get("watch",false))==playtest_watch and (playtest_watch or int(packet.get("seat",-1))==playtest_seat) and validated.get("hash","")==playtest_hash and validated.get("rev",-1)==model.revision

func park_for_playtest():
 # Keep the actual editor node and its bounded draft/history/preview in
 # memory. Main owns it outside the cleared game UI; no file/profile writes.
 clear_playtest_request()
 pending.clear()
 preview_due=-1.
 latest_preview=0
 stopped=true
 confirmation.hide()
 file_dialog.hide()
 hide()
 process_mode=Node.PROCESS_MODE_DISABLED

func resume_after_playtest():
 stopped=false
 process_mode=Node.PROCESS_MODE_INHERIT
 show()
 arrange()
 refresh_controls()
 set_notice("Back from playtest · draft and undo history preserved.",GOOD)
func in_room():return lobby.get("room",{}) is Dictionary and not lobby.get("room",{}).is_empty()
func host_room():
 if not is_valid() or human_count()<2 or in_room() or room_pending:return
 select_tab(3,false)
 room_request("create",{"scenario":validated.canonical})
func room_request(action,args={}):
 if room_pending or stopped:return
 var raw={"action":action,"name":g.profile.name,"args":args.duplicate(true)}
 for k in args:raw[k]=args[k]
 room_pending=send_packet("scenario_room","room",raw,model.revision)
 room_poll=1.6
 if action!="poll":set_notice("Scenario room: "+action+"…",MUTED)
 refresh_controls()
func join_code(code):
 code=str(code).strip_edges().to_upper()
 if code=="" or room_pending:return
 if not is_valid():set_notice("Import and validate the exact matching scenario JSON before joining a scenario room.",WARN);return
 for listed in lobby.get("rooms",[]):
  if str(listed.get("code",""))!=code:continue
  if listed.get("digestPending",false):set_notice("Host has not announced the full digest yet. Refresh rooms and retry.",WARN);return
  if good_hash(listed.get("hash","")) and listed.hash!=validated.hash:
   set_notice("This room requires a different exact scenario ("+str(listed.hash).left(12)+"). Import its file before joining.",WARN);return
 room_pending=send_packet("scenario_import","cache_join",{"scenario":validated.canonical},model.revision)
 pending[room_pending].code=code
 set_notice("Importing exact scenario digest before joining…",MUTED);refresh_controls()
func build_rooms():
 if not is_instance_valid(room_panel):return
 if is_instance_valid(room_code):typed_room_code=room_code.text
 if is_instance_valid(room_content):room_panel.remove_child(room_content);room_content.queue_free()
 room_code=null;room_list=null
 room_content=VBoxContainer.new();room_content.add_theme_constant_override("separation",8);room_panel.add_child(room_content);put(room_content,14,10,room_panel.size.x-28,room_panel.size.y-20)
 var title=make_label(room_content,"Locked scenario room" if in_room() else "Scenario rooms",22,GOLD,TITLE);title.custom_minimum_size.y=34
 if in_room():
  var r=lobby.room;var id=int(lobby.get("seat",0));var members=r.get("players",[])
  make_label(room_content,str(r.get("name",model.config.name))+" · Code "+str(r.get("code","")),16)
  var hash_label=make_label(room_content,"Exact digest: "+str(r.get("hash",validated.get("hash",""))).left(20),13,MUTED);hash_label.tooltip_text=str(r.get("hash",validated.get("hash","")))
  var people=ItemList.new();people.size_flags_vertical=Control.SIZE_EXPAND_FILL;room_content.add_child(people)
  for m in members:people.add_item(str(m.get("name","Player"))+" · "+("Ready" if m.get("ready",false) else "Waiting"))
  var actions=HBoxContainer.new();room_content.add_child(actions)
  var copy=make_button(actions,"Copy code",func():DisplayServer.clipboard_set(str(r.get("code",""))));copy.tooltip_text="Share the room code and exact exported JSON with participants."
  var ready=id<members.size() and members[id].get("ready",false)
  make_button(actions,"Cancel ready" if ready else "Ready",func():room_request("ready",{"ready":not ready}))
  if id==0:
   var start=make_button(actions,"Start scenario",func():room_request("start"),true);start.disabled=members.size()<human_count() or not members.all(func(m):return m.get("ready",false))
  make_button(actions,"Leave",func():room_request("leave"))
  var chat=LineEdit.new();chat.placeholder_text="Message room";chat.max_length=90;chat.text=room_message;chat.text_changed.connect(func(t):room_message=t);room_content.add_child(chat)
  chat.text_submitted.connect(func(t):if t.strip_edges()!="":room_request("chat",{"msg":t});chat.clear();room_message="")
  var log=make_label(room_content,"\n".join(r.get("chat",[]).slice(-3).map(str)),13,MUTED);log.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;log.custom_minimum_size.y=45
 else:
  var codebar=HBoxContainer.new();room_content.add_child(codebar)
  room_code=LineEdit.new();room_code.placeholder_text="Room code";room_code.max_length=128;room_code.text=typed_room_code;room_code.size_flags_horizontal=Control.SIZE_EXPAND_FILL;codebar.add_child(room_code)
  make_button(codebar,"Join by code",func():join_code(room_code.text));make_button(codebar,"Refresh",func():room_request("list"))
  room_list=ItemList.new();room_list.size_flags_vertical=Control.SIZE_EXPAND_FILL;room_content.add_child(room_list);room_codes=[]
  for r in lobby.get("rooms",[]):
   var code=str(r.get("code",""));var digest=str(r.get("hash",""));var exact=is_valid() and digest==validated.hash
   room_codes.append(code)
   var idx=room_list.add_item(str(r.get("name","Scenario"))+" · "+code+" · "+("Matching file" if exact else "Import matching file"))
   room_list.set_item_tooltip(idx,"Exact scenario digest: "+digest)
  room_list.item_selected.connect(func(i):room_list_selection=i;room_code.text=room_codes[i])
  if room_list_selection>=0 and room_list_selection<room_codes.size():room_list.select(room_list_selection);room_code.text=room_codes[room_list_selection]
  var hint=make_label(room_content,"Import the exact exported JSON first. A matching room code alone is not enough.",13,MUTED);hint.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;hint.custom_minimum_size.y=42
func key(e):
 if is_instance_valid(library) and library.visible:return
 if confirmation.visible or file_dialog.visible:return
 if not e is InputEventKey or not e.pressed or e.echo:return
 if e.keycode==KEY_ESCAPE:request_back();return
 if e.keycode==KEY_F11:g.get_window().mode=Window.MODE_WINDOWED if g.get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN;return
 if playtest_hash!="":return
 if e.ctrl_pressed and e.keycode==KEY_Z:
  if e.shift_pressed:redo()
  else:undo()
 elif e.ctrl_pressed and e.keycode==KEY_Y:redo()
 elif e.ctrl_pressed and e.keycode==KEY_S:save_local()
 elif e.keycode==KEY_HOME:map_canvas.fit()
 elif e.keycode in [KEY_BRACKETLEFT,KEY_BRACKETRIGHT] and tab==0:
  var sizes=[1,3,5,7,9,11];var i=clampi(sizes.find(brush_size)+(1 if e.keycode==KEY_BRACKETRIGHT else -1),0,sizes.size()-1);brush_size=sizes[i]
  if is_instance_valid(brush_size_picker):brush_size_picker.select(i)
  map_canvas.queue_redraw()
 elif e.keycode==KEY_G and tab!=3:grid_button.button_pressed=not grid_button.button_pressed
 elif e.keycode==KEY_F and tab==0 and brush in Draft.TERRAIN and is_valid():fill_mode=not fill_mode;refresh_brushes();map_canvas.queue_redraw()
 elif e.keycode in [KEY_EQUAL,KEY_PLUS] and tab!=3:map_canvas.zoom_by(1.25,map_canvas.size*.5)
 elif e.keycode==KEY_MINUS and tab!=3:map_canvas.zoom_by(.8,map_canvas.size*.5)
 elif e.keycode>=KEY_1 and e.keycode<=KEY_7 and tab==0:set_brush(BRUSHES[e.keycode-KEY_1])
