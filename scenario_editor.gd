extends Control
# Native authoring screen. All world/relay authority stays in the match
# service; local drafts are bounded data and explicitly validated before use.
const Draft=preload("res://scenario_draft.gd")
const Shapes=preload("res://scenario_shapes.gd")
const Canvas=preload("res://scenario_canvas.gd")
const Players=preload("res://scenario_players.gd")
const Teams=preload("res://scenario_teams.gd")
const Library=preload("res://scenario_library.gd")
const FileWriter=preload("res://scenario_file_write.gd")
const MapSetup=preload("res://scenario_map_setup.gd")
const Triggers=preload("res://scenario_triggers_editor.gd")
const Objects=preload("res://scenario_objects.gd")
const Batch=preload("res://scenario_batch.gd")
const Templates=preload("res://scenario_templates.gd")
const Region=preload("res://scenario_region.gd")
const Playability=preload("res://scenario_playability.gd")
const Compare=preload("res://scenario_compare_panel.gd")
const Navigation=preload("res://scenario_navigation.gd")
const GOLD=Color("edc889")
const LIGHT=Color("e4edea")
const MUTED=Color("a2b7bf")
const GOOD=Color("9cda98")
const WARN=Color("f1ae70")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const TAB_NAMES=["Terrain","Players","Match rules","Rooms"]
const WORKSPACE_NAMES=["Map","Terrain","Players","Teams","Objects","Match rules","Tools","Objectives & triggers","Rooms"]
const BRUSHES=["land","water","deep-water","food","timber","steel","erase","oil","remove"]
const BRUSH_NAMES=["Land","Shallow water","Deep water","Food node","Timber node","Steel node","Erase edits","Oil reserve","Remove generated"]
const SurfaceTerrain=preload("res://terrain.gd")
var g
const Relocate=preload("res://scenario_object_move.gd")
var model=Draft.new()
var brush="land"
var brush_size=3
var stock=1000
var fill_mode=false
var navigation_open=true
var navigation:Panel
var navigation_button:Button
var shape_tool="freehand"
var shape_picker:OptionButton
var shape_hint:Label
var tab=0
var paint_mode=0 # 0 terrain/resources; 1 authored civilian placements (V2)
var erase_layer="erase"
var asset_layer="site"
var asset_kind="home"
var asset_seat=0
var asset_erase=false
var asset_count_label:Label
var object_panel:Control
var catalog_scope=[]
var catalog_entries=[]
var catalog_request=0
var catalog_limits=[]
var catalog_notice=""
var object_active={}
# Explicit map object selection is distinct from the placement palette.
var move_mode=""
var move_facing=-2 # -2 ordinary move, -1 default initial heading, 0..3 V7 worker.
var move_selection={}
var move_inspected={}
var move_request=0
var move_destination=Vector2i(-1,-1)
var move_notice=""
var v2_move_bar:HBoxContainer
var v2_select_button:Button
var v2_move_button:Button
var v2_rotate_button:Button
var v2_cancel_button:Button
var v2_move_details:Label
var v2_place_button:Button
var v2_place_armed=true

var object_recent=[]
var asset_count=1
var asset_turn=0
var start_placing=[]
var start_notice=""
var fairness_report={}
var preview_raster_key=[]
var map_setup_panel:Control
var trigger_panel:Control
var trigger_scope={}
var batch_panel:Control
var template_panel:Control
var compare_panel:Control
var compare_open_button:Button
var lint_overlay:ColorRect
var lint_shell:Panel
var lint_panel:Control
var lint_close:Button
var lint_title:Label
var lint_request=0
var lint_revision=-1
var lint_hash=""
var lint_report={}
var lint_error=""
var lint_strict=false
var batch_candidate={}
var template_candidate={}
var region_panel:Control
var region_pick_mode=""
var region_candidate={}
var region_stats_key=[]
var region_stats={}
var version_button:Button
var version_menu:PopupMenu
var play_seat=0
var map_canvas
var viewport_size=Vector2.ZERO
var header:Label
var name_box:LineEdit
var back:Button
var validation_badge:Button
var tabs=[]
var workspace_buttons=[]
var map_button:Button
var objects_button:Button
var teams_button:Button
var teams_panel:VBoxContainer
var tools_button:Button
var trigger_button:Button
var config_section="rules"
var object_dock:Control
var inspector:Panel
var object_inspector:Control
var context_label:Label
var object_icons={}
var object_icon_scope=[]
var object_icon_rows={}
# Object palette facility metadata is derived only from a current validated
# draft. Its revision changes on each committed edit, import and history step.
var facility_cache_key=[]
var facility_cache_rows=[]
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
var surface_edge_picker:OptionButton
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
# Keep the current rejected draft's authority reason separate from transient
# navigation/brush notices. Never associate discarded imports or stale replies.
var preview_error=""
var preview_error_revision=-1
var validated={}
var saved_hash=""
var saved_canonical=""
var save_warning=""
var requested_geometry=[]
var preview_geometry=[]
var preview_due=.1
var latest_preview=0
var pending={}
var room_pending=0
# Existing native reset cancels a membership request; a bounded ordinary
# room-list check waits for the bridge's prior handler to drain.
var room_canceling=false
var room_cancel_due=0.
var room_cancel_until=0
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
var typed_room_code=""
var room_details:Label
var room_join_button:Button
var room_import_button:Button
var room_browser_state=[]
# File dialogs carry the exact room digest, never a remembered row index.
var dialog_import_hash=""
var dialog_export_hash=""
var dialog_room_code=""
var stopped=false

func _init(game):
 g=game
 mouse_filter=Control.MOUSE_FILTER_STOP
func _ready():
 header=make_label(self,"Scenario builder",26,GOLD,TITLE)
 version_button=make_button(self,"V1 ▾",open_version_menu);version_button.tooltip_text="Choose explicit new scenario format or upgrade the current V1 draft."
 version_menu=PopupMenu.new();add_child(version_menu);version_menu.id_pressed.connect(version_action)
 name_box=LineEdit.new();add_child(name_box)
 name_box.text=model.config.name;name_box.max_length=96;name_box.placeholder_text="Scenario name"
 name_box.tooltip_text="Name included in the portable scenario file."
 name_box.text_changed.connect(func(t):var c=model.config.duplicate(true);c.name=t;change_config(c,false))
 validation_badge=make_button(self,"Draft",func():if is_valid():DisplayServer.clipboard_set(validated.hash);set_notice("Exact scenario SHA-256 copied: "+validated.hash,GOOD));validation_badge.tooltip_text="Validate before copying the exact scenario digest."
 back=make_button(self,"Back",request_back);back.tooltip_text="Leave the editor. Unsaved changes require confirmation."
 for i in TAB_NAMES.size():
  var b=make_button(self,TAB_NAMES[i],select_workspace.bind(["terrain","players","rules","rooms"][i]));tabs.append(b)
  b.toggle_mode=true
 map_button=make_button(self,"Map",select_workspace.bind("map"));map_button.toggle_mode=true
 objects_button=make_button(self,"Objects",select_workspace.bind("objects"));objects_button.toggle_mode=true
 tools_button=make_button(self,"Tools",select_workspace.bind("tools"));tools_button.toggle_mode=true
 trigger_button=make_button(self,"Objectives & triggers",open_triggers)
 teams_button=make_button(self,"Teams",select_workspace.bind("teams"));teams_button.toggle_mode=true
 teams_button.tooltip_text="See and edit existing fixed team assignments for every player; no dynamic diplomacy."
 workspace_buttons=[map_button,tabs[0],tabs[1],teams_button,objects_button,tabs[2],tools_button,trigger_button,tabs[3]]
 for b in workspace_buttons:b.add_theme_font_size_override("font_size",13)
 map_button.tooltip_text="Generated map, seed, description and balance."
 objects_button.tooltip_text="Search the actual owner roster and place existing authored objects."
 tools_button.tooltip_text="Templates, batches, region transforms and validation review."
 trigger_button.tooltip_text="Open the actual objectives and triggers workbench."
 side=Panel.new();add_child(side);side.add_theme_stylebox_override("panel",g.skin(Color("142732"),Color("526370")))
 sidebar=ScrollContainer.new();side.add_child(sidebar);sidebar.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 sidebar_items=VBoxContainer.new();sidebar_items.size_flags_horizontal=Control.SIZE_EXPAND_FILL;sidebar_items.add_theme_constant_override("separation",7);sidebar.add_child(sidebar_items)
 object_dock=Control.new();side.add_child(object_dock);object_dock.hide()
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
 inspector=Panel.new();add_child(inspector);inspector.add_theme_stylebox_override("panel",g.skin(Color("142732"),Color("526370")))
 object_inspector=Control.new();inspector.add_child(object_inspector);object_inspector.hide()
 context_label=make_label(inspector,"",15,LIGHT);context_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 v2_move_bar=HBoxContainer.new();inspector.add_child(v2_move_bar);v2_move_bar.add_theme_constant_override("separation",8)
 var move_actions=VBoxContainer.new();v2_move_bar.add_child(move_actions)
 var select_row=HBoxContainer.new();move_actions.add_child(select_row)
 v2_select_button=make_button(select_row,"Select",begin_relocation_select);v2_select_button.toggle_mode=true
 v2_move_button=make_button(select_row,"Move",begin_relocation_move)
 var cancel_row=HBoxContainer.new();move_actions.add_child(cancel_row)
 v2_rotate_button=make_button(cancel_row,"Rotate",func():pass);v2_rotate_button.disabled=true
 v2_rotate_button.tooltip_text="Civilian sites and workers have no supported saved scenario rotation."
 v2_cancel_button=make_button(cancel_row,"Cancel",cancel_relocation_user)
 v2_move_details=make_label(v2_move_bar,"",13,LIGHT);v2_move_details.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;v2_move_details.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 v2_move_bar.hide()
 status_box=make_label(self,notice,13,MUTED);status_box.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;status_box.clip_text=true
 save_button=make_button(self,"Save locally",save_local);save_button.tooltip_text="Save the exact validated JSON into your scenario library."
 library_button=make_button(self,"Library",open_library);library_button.tooltip_text="Browse verified local saved scenario files; opening still requires match-service validation."
 import_button=make_button(self,"Import JSON",open_import);import_button.tooltip_text="Choose a portable scenario JSON file; validate before replacing the current draft."
 export_button=make_button(self,"Export JSON",open_export);export_button.tooltip_text="Choose where to save the exact validated portable JSON."
 validate_button=make_button(self,"Validate",validate_now,true);validate_button.tooltip_text="Ask the match service for authoritative terrain and scenario validation."
 play_button=make_button(self,"Playtest",playtest.bind(false),true);play_button.tooltip_text="Play the exact validated scenario locally as any selected seat, including one designated AI. Multiplayer seat roles stay unchanged."
 watch_button=make_button(self,"Watch test",playtest.bind(true));watch_button.tooltip_text="Watch all seats as computer players using the exact validated scenario."
 host_button=make_button(self,"Host scenario",host_room,true);host_button.tooltip_text="Create an online scenario room using the exact validated file. At least two human seats are required."
 footer=[save_button,library_button,import_button,export_button,validate_button,play_button,watch_button,host_button]
 for b in footer:b.add_theme_font_size_override("font_size",13)
 navigation_button=make_button(canvas_bar,"Nav (M)",toggle_navigation);navigation_button.toggle_mode=true;navigation_button.tooltip_text="Toggle the read-only map overview and exact coordinate jump."
 navigation=Navigation.new(self);add_child(navigation);navigation.hide()
 file_dialog=FileDialog.new();file_dialog.access=FileDialog.ACCESS_FILESYSTEM;file_dialog.filters=PackedStringArray(["*.json ; Scenario JSON"]);file_dialog.file_selected.connect(file_selected);file_dialog.canceled.connect(func():dialog_import_hash="";dialog_export_hash="";dialog_room_code="");add_child(file_dialog)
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
 var compact=w<1550.
 var sw=clampf(w*.23,292.,340.)
 var mx=sw+30.;var mw=w-mx-14.
 var dock_h=clampf(h*.17,154.,184.)
 # Give the rotating object inspector a readable desktop preview while
 # preserving the original narrow/short layout and the main map workspace.
 if object_workspace_active() and w>=1550. and h>=800.:dock_h=clampf(h*.22,184.,224.)
 if current_workspace()=="teams":dock_h=clampf(h*.34,190.,345.)
 var dock_y=h-dock_h
 var nav_w=clampf(w*.17,238.,300.)
 var content_w=w-42.-nav_w
 put(header,16,4,225,36);put(version_button,247,6,76,32);put(name_box,333,6,minf(360.,w-640.),32);put(validation_badge,w-282,6,158,32);put(back,w-112,6,96,32)
 var widths=[88.,105.,105.,88.,105.,124.,88.,175.,105.]
 var total=0.
 for v in widths:total+=v
 var x=16.
 var available=w-32.-(workspace_buttons.size()-1)*6.
 for i in workspace_buttons.size():
  var tw=available*widths[i]/total
  put(workspace_buttons[i],x,44,tw,32);x+=tw+6.
 var actions_w=w-32. if compact else minf(850.,w-580.)
 var bw=(actions_w-(footer.size()-1)*5.)/footer.size()
 for i in footer.size():put(footer[i],16+i*(bw+5.),82,bw,31)
 var side_top=120.
 var bar_controls=[minus,plus,fit_button,grid_button,undo_button,redo_button,mask_button,navigation_button]
 var desired_widths=[37.,37.,55.,74.,63.,63.,82.,78.]
 var bar_h=33.
 for control in bar_controls:bar_h=maxf(bar_h,control.get_combined_minimum_size().y+4.)
 var bar_y=120. if compact else 82.
 var canvas_top=maxf(side_top,bar_y+bar_h+4.)
 var bar_x=mx if compact else actions_w+25.
 var bar_width=w-bar_x-14.
 put(canvas_bar,bar_x,bar_y,bar_width,bar_h)
 var tool_x=4.
 for i in bar_controls.size():
  var control=bar_controls[i]
  var tool_w=maxf(desired_widths[i],control.get_combined_minimum_size().x)
  put(control,tool_x,2,tool_w,bar_h-4.);tool_x+=tool_w+4.
 put(canvas_hint,tool_x,2,maxf(0.,bar_width-tool_x-4.),bar_h-4.)
 var side_h=(h-56. if tab==3 else dock_y-6.)-side_top
 put(side,14,side_top,sw,side_h)
 put(sidebar,8,8,sw-16,side_h-16.)
 put(object_dock,8,8,sw-16,side_h-16.)
 if is_instance_valid(object_panel):put(object_panel,0,0,object_dock.size.x,object_dock.size.y)
 put(sidebar_guard,0,0,sw,side_h)
 put(sidebar_guard_label,14,12,sw-28,75)
 put(map_canvas,mx,canvas_top,mw,dock_y-canvas_top-6.)
 put(room_panel,mx,side_top,mw,h-side_top-56.)
 if is_instance_valid(room_content):put(room_content,14,10,mw-28,room_panel.size.y-20.)
 put(inspector,14,dock_y,content_w,dock_h-8.)
 put(object_inspector,8,6,content_w-16.,dock_h-62.)
 put(context_label,14,8,content_w-28.,dock_h-62.)
 arrange_teams_matrix()
 put(v2_move_bar,8,6,content_w-16.,dock_h-62.)
 put(status_box,26,h-54,w-52. if tab==3 else content_w-24.,46)
 if is_instance_valid(navigation):navigation.place_docked(Rect2(w-nav_w-14.,dock_y,nav_w,dock_h-8.))
 arrange_playability()
 queue_redraw();map_canvas.queue_redraw()
func _draw():draw_rect(Rect2(Vector2.ZERO,size),Color("0b1822"))
func _process(dt):
 if stopped:return
 if viewport_size!=g.size:arrange()
 # A modal snapshot can be invalidated by a delayed import/Undo or
 # programmatic caller. Never continue drawing or picking stale geometry.
 if is_instance_valid(trigger_panel) and not trigger_panel.map_identity.is_empty() and not trigger_scope_current():
  map_canvas.release_world();trigger_panel.invalidate_map_scope()
 if preview_due>=0.:
  preview_due-=dt
  if preview_due<=0.:preview_due=-1.;request_preview()
 if in_room():
  room_poll-=dt
  if room_poll<=0. and not room_pending:room_poll=1.6;room_request("poll")
 var now=Time.get_ticks_msec()
 if room_canceling:
  if now>=room_cancel_until:
   if room_pending and pending.get(room_pending,{}).get("kind","")=="room_cancel_check":pending.erase(room_pending);room_pending=0
   room_canceling=false
   set_notice("Room cancellation requested; lobby cleanup could not be confirmed. Draft unchanged. Refresh rooms before joining again.",WARN)
  elif not room_pending:
   room_cancel_due-=dt
   if room_cancel_due<=0.:
    room_pending=send_packet("scenario_room","room_cancel_check",{"action":"list","name":g.profile.name},model.revision)
 for id in pending.keys():
  var req=pending[id]
  if now-int(req.at)>20000:
   pending.erase(id)
   if id==move_request and req.kind=="object_move":
    move_request=0;move_mode="select" if move_facing!=-2 else "target";move_notice="Facing timed out. Source unchanged." if move_facing!=-2 else "Move timed out. Source unchanged; choose a destination again.";move_facing=-2;set_notice(move_notice,WARN);refresh_controls()
   if id==latest_preview and req.kind=="preview":set_notice("Preview timed out. Select Validate to retry. Your edits are still here.",WARN)
   if id==import_pending:import_pending=0;set_notice("Import timed out. Current draft unchanged.",WARN)
   if id==room_pending:
    if req.kind=="room_cancel_check":room_pending=0;room_cancel_due=.6
    elif membership_request(req) and not in_room():cancel_room_membership(id,req,true)
    else:room_pending=0;set_notice("Scenario room request timed out. Try again.",WARN)
   if id==catalog_request:catalog_request=0;catalog_notice="Catalog timed out. Retry the object palette.";refresh_object_panel()
   if id==launch_pending:clear_playtest_request();set_notice("Playtest did not start. Retry after checking validation.",WARN)
   if req.kind=="region_preview" and region_active() and region_panel.get_instance_id()==int(req.get("panel_id",-1)):region_panel.reject(int(req.local_revision),"Region preview timed out. Draft unchanged.")
   if req.kind=="lint" and id==lint_request and is_instance_valid(lint_panel) and lint_panel.get_instance_id()==int(req.get("panel_id",-1)):
    lint_request=0;lint_error="Playability Check timed out. Refresh to retry.";lint_strict=false;refresh_playability()
   if req.kind=="batch_preview" and is_instance_valid(batch_panel) and batch_panel.get_instance_id()==int(req.get("panel_id",-1)):batch_panel.reject(int(req.local_revision),"Preview timed out. Current draft unchanged.")
   if req.kind=="templates" and is_instance_valid(template_panel) and template_panel.get_instance_id()==int(req.get("panel_id",-1)):template_panel.set_notice("Template catalog timed out. Reopen to retry.",WARN)
   if req.kind=="revision_compare" and is_instance_valid(compare_panel) and compare_panel.get_instance_id()==int(req.get("panel_id",-1)):compare_panel.reject(int(req.local_revision),"Comparison timed out. Current draft unchanged.")
   if req.kind=="template_options" and is_instance_valid(template_panel) and template_panel.get_instance_id()==int(req.get("panel_id",-1)):template_panel.reject_options(str(req.template_id),int(req.local_revision),"Settings request timed out. Current draft unchanged.")
   if req.kind in ["template_preview","template_configure"] and is_instance_valid(template_panel) and template_panel.get_instance_id()==int(req.get("panel_id",-1)):template_panel.reject(str(req.template_id),int(req.local_revision),"Preview timed out. Current draft unchanged.")
   if req.kind=="trigger_geometry" and is_instance_valid(trigger_panel) and trigger_panel.get_instance_id()==int(req.get("panel_id",-1)):trigger_geometry_notice("Current map verification timed out. Original objectives and regions are retained read-only; close and reopen to retry.")
   if req.kind=="trigger_validate" and is_instance_valid(trigger_panel) and trigger_panel.get_instance_id()==int(req.get("panel_id",-1)):trigger_panel.reject_validation(int(req.trigger_local),"Validation timed out. Retry the exact JSON.")
 if playtest_hash!="" and now>playtest_expires:
  clear_playtest_request()
  set_notice("Playtest did not start. Retry after checking validation.",WARN)
 refresh_controls()
func clear_preview_error():
 preview_error="";preview_error_revision=-1
func current_preview_error():
 if preview_error_revision!=model.revision or is_valid():return ""
 if model.painting or import_pending or pending.has(latest_preview):return ""
 return preview_error
func refresh_status_notice():
 if preview_error_revision!=model.revision or is_valid():clear_preview_error()
 if not is_instance_valid(status_box):return
 var error=current_preview_error()
 var text=error+"\n"+notice if not error.is_empty() and error!=notice else notice
 var color=WARN if not error.is_empty() else notice_color
 if status_box.text!=text:status_box.text=text
 if status_box.tooltip_text!=text:status_box.tooltip_text=text
 if status_box.get_theme_color("font_color")!=color:status_box.add_theme_color_override("font_color",color)
func set_notice(text,color=MUTED):
 notice=str(text);notice_color=color
 refresh_status_notice()
func current_workspace()->String:
 if tab==3:return "rooms"
 if tab==1:return "players"
 if tab==2:return config_section
 return "objects" if paint_mode==1 else "tools" if paint_mode==2 else "terrain"
func select_workspace(mode,refresh_rooms=true):
 if in_room() and mode!="rooms" or not in_room() and draft_locked():return
 if mode=="objects" and not model.v2():return
 if tab==0 and paint_mode==1 and mode!="objects":cancel_object()
 match mode:
  "map","rules","tools","teams":
   config_section=mode;select_tab(2,refresh_rooms)
  "terrain","objects":
   paint_mode=1 if mode=="objects" else 0;fill_mode=false;select_tab(0,refresh_rooms)
  "players":select_tab(1,refresh_rooms)
  "rooms":select_tab(3,refresh_rooms)
func select_tab(i,refresh_rooms=true):
 map_canvas.finish_gesture()
 var next=3 if in_room() else clampi(int(i),0,TAB_NAMES.size()-1)
 if tab==0 and paint_mode==1 and next!=0:cancel_object()
 if next!=1 and not start_placing.is_empty():start_placing.clear();start_notice=""
 tab=next
 room_panel.visible=tab==3
 map_canvas.visible=tab!=3
 canvas_bar.visible=tab!=3
 inspector.visible=tab!=3
 arrange()
 build_sidebar()
 if tab==3:
  build_rooms()
  if refresh_rooms and not in_room() and not room_pending:room_request("list")
 refresh_controls()
func refresh_workspace():
 var active=current_workspace()
 var modes=["map","terrain","players","teams","objects","rules","tools","triggers","rooms"]
 for i in workspace_buttons.size():
  var b=workspace_buttons[i]
  if b.toggle_mode:b.set_pressed_no_signal(modes[i]==active)
  b.disabled=in_room() and modes[i]!="rooms" or not in_room() and draft_locked() or modes[i] in ["objects","triggers"] and not model.v2()
 if is_instance_valid(context_label):
  context_label.visible=active!="teams" and not object_inspector.visible and not v2_move_bar.visible
  context_label.text=WORKSPACE_NAMES[modes.find(active)]+" workspace\nUse the current verified map overview to navigate."
func clean_sidebar():
 if is_instance_valid(teams_panel):
  if is_instance_valid(teams_panel.matrix):inspector.remove_child(teams_panel.matrix);teams_panel.matrix.queue_free()
  teams_panel=null
 if is_instance_valid(player_panel):player_selected=player_panel.selected_seat
 for child in sidebar_items.get_children():sidebar_items.remove_child(child);child.queue_free()
 player_panel=null;compare_open_button=null;play_seat_picker=null;fill_button=null;stock_spin=null;brush_size_picker=null;surface_edge_picker=null;shape_picker=null;shape_hint=null;brush_buttons=[];map_setup_panel=null;asset_count_label=null;region_panel=null;region_pick_mode="";region_candidate={};region_stats_key=[]
 sidebar.show();object_dock.hide();object_inspector.hide();v2_move_bar.hide();v2_place_button=null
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
   if not model.v2() and paint_mode==1:paint_mode=0
   if paint_mode==2:
    side_button("Back to terrain paint",set_paint_mode.bind(0))
    build_region_tools();return
   side_button("Region copy & transform…",set_paint_mode.bind(2))
   if paint_mode==1:build_asset_tools();return
   subsection("Draw shape")
   shape_picker=OptionButton.new();shape_picker.name="TerrainShapePicker";shape_picker.fit_to_longest_item=false;shape_picker.custom_minimum_size.y=31;sidebar_items.add_child(shape_picker)
   for label_text in ["Freehand (B)","Straight line (L)","Filled rectangle (R)","Rectangle outline (O)"]:shape_picker.add_item(label_text)
   shape_picker.select(Shapes.MODES.find(shape_tool));shape_picker.item_selected.connect(func(i):set_shape(Shapes.MODES[i]))
   shape_picker.tooltip_text="Terrain only: drag an exact shape; release applies one undoable edit. Esc cancels. For V2+ shape erasing choose the Terrain-only erase layer."
   shape_hint=make_label(sidebar_items,"Freehand: continuous terrain/resource strokes.",12,MUTED);shape_hint.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;shape_hint.clip_text=false
   subsection("Terrain brush")
   brush_row([0]);brush_row([1,2])
   if model.v6():
    subsection("Ground appearance (visual only)")
    body("Paint existing grass, dry grass, sand or snow. Water hides painted appearance until land returns. Erase restores the map/local default.")
    surface_edge_picker=side_choice("Painted edges (local)",SurfaceTerrain.EDGE_NAMES,SurfaceTerrain.EDGE_STYLES,g.terrain_edges,choose_local_surface_edges)
    surface_edge_picker.tooltip_text="Your rendered V6 surface seams only. Smooth blends narrow edges; Crisp retains exact tile borders. Saved locally, not part of the scenario or other players’ settings."
    for i in range(0,5,2):
     var row=HBoxContainer.new();sidebar_items.add_child(row)
     for j in range(i,mini(i+2,5)):
      var kind=Draft.SURFACE_BRUSHES[j]
      var b=make_button(row,["Grass","Dry grass","Desert sand","Snow","Erase appearance"][j],set_brush.bind(kind));b.custom_minimum_size.y=31;b.size_flags_horizontal=Control.SIZE_EXPAND_FILL;b.toggle_mode=true;b.tooltip_text="Visual appearance only; terrain and placement rules remain unchanged."
      brush_buttons.append([b,kind])
   subsection("Resource additions")
   brush_row([3,4]);brush_row([5,6])
   if model.v2():
    brush_row([7,8])
    var names=["All layers","Terrain","Resource additions","Removal edits","Sites","Units"];var keys=["erase","erase-terrain","erase-resource","erase-removal","erase-site","erase-unit"]
    if model.v4():names.append("Facility berths");keys.append("erase-berth")
    if model.v6():names.append("Ground appearance");keys.append("erase-surface")
    side_choice("Erase authored layers",names,keys,erase_layer,func(v):erase_layer=v;set_brush("erase"))
   subsection("Brush size")
   brush_size_picker=OptionButton.new();brush_size_picker.fit_to_longest_item=false;sidebar_items.add_child(brush_size_picker)
   for n in [1,3,5,7,9,11]:brush_size_picker.add_item("%d × %d tiles"%[n,n])
   brush_size_picker.select([1,3,5,7,9,11].find(brush_size));brush_size_picker.item_selected.connect(func(i):map_canvas.cancel_shape();brush_size=[1,3,5,7,9,11][i];map_canvas.queue_redraw())
   fill_button=CheckButton.new();fill_button.text="Fill connected terrain";sidebar_items.add_child(fill_button);fill_button.set_pressed_no_signal(fill_mode);fill_button.tooltip_text="Fill only the connected terrain class from a validated current preview. Bounded to the current file format’s terrain limit."
   fill_button.toggled.connect(func(v):
    if v:set_shape("freehand")
    fill_mode=v;refresh_brushes();map_canvas.queue_redraw())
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
   player_panel.setup(model.config.seats.duplicate(true),nation_names(),nation_keys(),g.COLOR_NAMES,player_context())
   player_panel.changed.connect(func(seats):
    var c=model.config.duplicate(true);c.seats=seats.duplicate(true);change_config(c,true);refresh_play_seats())
   player_panel.place_start_requested.connect(begin_start)
   player_panel.cancel_start_requested.connect(cancel_start)
   player_panel.selection_changed.connect(func(i,color):if not start_placing.is_empty() and start_placing!=[i,color]:cancel_start())
   subsection("Local playtest seat")
   play_seat_picker=OptionButton.new();play_seat_picker.fit_to_longest_item=false;play_seat_picker.custom_minimum_size.y=31;sidebar_items.add_child(play_seat_picker)
   play_seat_picker.tooltip_text="Local testing can use any seat; AI/Human settings designate online roles. Watch runs every seat as AI."
   play_seat_picker.item_selected.connect(func(i):play_seat=play_seat_picker.get_item_id(i))
   refresh_play_seats()
   body("At least two human seats are required for an online scenario room. "+("Select Place on map to author a start; existing terrain/spacing and opening constraints are verified." if model.v2() else "Starts are generated, not placed manually in v1."))
  2:
   if config_section=="teams":
    teams_panel=Teams.new();sidebar_items.add_child(teams_panel);teams_panel.size_flags_horizontal=Control.SIZE_EXPAND_FILL
    teams_panel.attach_matrix(inspector)
    teams_panel.team_requested.connect(change_team_assignment.bind(teams_panel))
    refresh_teams();arrange_teams_matrix()
   elif config_section=="tools":
    side_button("Quick-start templates…",open_templates)
    side_button("Apply edit batch…",open_batch)
    var check_button=side_button("Playability Check…",open_playability)
    check_button.tooltip_text="Check the real opening for optional advice. Strict validation remains separate."
    compare_open_button=side_button("Compare revisions…",open_compare)
    compare_open_button.tooltip_text="Read-only exact review of the current validated draft against a user-selected baseline; no file or draft changes."
    side_button("Region copy & transform…",func():fill_mode=false;paint_mode=2;select_tab(0,false))
   elif config_section=="map":
    if model.v2():
     map_setup_panel=MapSetup.new();sidebar_items.add_child(map_setup_panel);map_setup_panel.custom_minimum_size=Vector2(270,390);map_setup_panel.size_flags_horizontal=Control.SIZE_EXPAND_FILL
     map_setup_panel.setup(model.config.duplicate(true),map_context())
     map_setup_panel.changed.connect(func(patch):
      var c=model.config.duplicate(true)
      for k in ["template","description","tags"]:
       if patch.has(k):c[k]=patch[k].duplicate(true) if patch[k] is Dictionary or patch[k] is Array else patch[k]
      change_config(c,true))
    else:
     subsection("Generated template")
     side_choice("Map",Draft.MAP_KEYS.map(func(s):return s.replace("-"," ").capitalize()),Draft.MAP_KEYS,model.config.template.map,set_template.bind("map"))
     side_choice("Size",Draft.SIZE_KEYS.map(func(s):return s.capitalize()),Draft.SIZE_KEYS,model.config.template.size,set_template.bind("size"))
     subsection("Repeatable seed")
     var seed=SpinBox.new();seed.min_value=0;seed.max_value=2147483646;seed.step=1;seed.value=model.config.template.seed;seed.custom_minimum_size.y=31;sidebar_items.add_child(seed);seed.value_changed.connect(func(v):set_template(int(v),"seed"))
     side_button("New random seed",func():seed.value=randi_range(0,2147483646))
     body("Changing the template keeps your authored coordinates; validation flags out-of-bounds or incompatible edits.")
   else:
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
 refresh_workspace()
func open_version_menu():
 if draft_locked():return
 version_menu.clear()
 version_menu.add_item("Quick-start templates…",8)
 version_menu.add_separator()
 if not model.v2():version_menu.add_item("Upgrade current draft to V2",2)
 if not model.v3():version_menu.add_item("Upgrade current draft to V3",4)
 if not model.v4():version_menu.add_item("Upgrade current draft to V4",6)
 if not model.v5():version_menu.add_item("Upgrade current draft to V5",9)
 if not model.v6():version_menu.add_item("Upgrade current draft to V6",11)
 if not model.v7():version_menu.add_item("Upgrade current draft to V7",13)
 version_menu.add_item("New V7 scenario",14)
 version_menu.add_item("New V6 scenario",12)
 version_menu.add_item("New V5 scenario",10)
 version_menu.add_item("New V4 scenario",7)
 version_menu.add_item("New V3 scenario",5)
 version_menu.add_item("New V2 scenario",3)
 version_menu.add_item("New V1 scenario",1)
 version_menu.position=Vector2i(version_button.global_position+Vector2(0,version_button.size.y));version_menu.popup()
func version_action(id):
 if is_instance_valid(version_menu):version_menu.hide()
 if draft_locked():return
 if id==8:open_templates();return
 if id in [2,4,6,9,11,13]:
  var version=7 if id==13 else 6 if id==11 else 5 if id==9 else 4 if id==6 else 3 if id==4 else 2
  ask("Upgrade this portable draft to V%d? Current authored content and settings are retained. The upgrade is undoable; older clients cannot open the new version."%version,func():if model.upgrade(version):after_history())
 else:
  var version=7 if id==14 else 6 if id==12 else 5 if id==10 else 4 if id==7 else 3 if id==5 else 2 if id==3 else 1
  if is_dirty() and model.revision>1:ask("Create a new V%d scenario? Unsaved current edits will be replaced."%version,func():new_draft(version))
  else:new_draft(version)
func new_draft(version):
 if draft_locked():return
 clear_preview_error()
 reset_object_mode()
 model.load_canonical(Draft.blank(version),0);validated={};saved_hash="";saved_canonical="";preview_geometry=[];preview_raster_key=[];fairness_report={};brush_notice="";start_placing.clear();start_notice="";paint_mode=0;brush="land";fill_mode=false;shape_tool="freehand"
 map_canvas.base_texture=null;map_canvas.edit_texture=null;map_canvas.raw.clear();map_canvas.bases.clear();map_canvas.authored_sites.clear();map_canvas.authored_units.clear();map_canvas.authored_berths.clear();map_canvas.authored_regions.clear();map_canvas.actual_sites.clear();map_canvas.actual_units.clear();map_canvas.oil_fields.clear();map_canvas.fit()
 name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
 select_tab(0,false);schedule_preview()
func set_paint_mode(i):
 if draft_locked():return
 map_canvas.finish_gesture()
 if paint_mode==1 and int(i)!=1:cancel_object()
 paint_mode=clampi(int(i),0,2);fill_mode=false;start_placing.clear()
 if paint_mode==1 and not model.v2():paint_mode=0
 build_sidebar();refresh_workspace();map_canvas.queue_redraw()
func region_active():return tab==0 and paint_mode==2 and is_instance_valid(region_panel)
func region_busy():return region_active() and (region_panel.pending==region_panel.revision or region_panel.accepted==region_panel.revision)
func region_can_pick():return region_active() and not draft_locked() and not region_pick_mode.is_empty() and model.n>0 and preview_geometry==geometry()
func build_region_tools():
 region_stats_key=[];region_stats={}
 region_panel=Region.new();sidebar_items.add_child(region_panel)
 region_panel.pick_requested.connect(region_begin_pick)
 region_panel.changed.connect(region_changed)
 region_panel.preview_requested.connect(region_preview)
 region_panel.apply_requested.connect(region_apply)
 region_panel.repeat_requested.connect(region_apply.bind(true))
 refresh_region_panel()
func region_begin_pick(mode):
 if not region_active() or draft_locked() or model.n<1 or preview_geometry!=geometry():return
 region_pick_mode=mode
 set_notice("Drag on the map to set the source rectangle." if mode=="source" else "Click the top-left destination tile. The guide shows transformed extents.",GOLD)
 map_canvas.queue_redraw()
func region_select_source(a,b):
 if not region_can_pick() or region_pick_mode!="source":return
 region_pick_mode="";region_panel.choose_source(a,b);map_canvas.queue_redraw()
func region_select_target(p):
 if not region_can_pick() or region_pick_mode!="destination":return
 region_pick_mode="";region_panel.choose_target(p);map_canvas.queue_redraw()
func region_changed():
 region_candidate={};region_stats_key=[]
 refresh_region_panel();refresh_controls();map_canvas.queue_redraw()
func region_counts():
 var key=[model.revision,region_panel.has_source,region_panel.source,region_panel.active_layers()]
 if key==region_stats_key:return region_stats
 region_stats_key=key
 var counts={"terrain":0,"resources":0,"sites":0,"units":0,"surfaces":0};var owners={}
 if region_panel.has_source:
  var rect=region_panel.source
  for p in model.terrain:
   if rect.has_point(p):counts.terrain+=1
  if model.v6():
   for p in model.surfaces:
    if rect.has_point(p):counts.surfaces+=1
  for p in model.resources:
   if rect.has_point(p):counts.resources+=1
  for p in model.sites:
   if rect.has_point(p) and model.sites[p][1] in Draft.CIVILIAN_SITES:
    counts.sites+=1
    if region_panel.layers["civilian-sites"]:owners[int(model.sites[p][0])]=true
  for p in model.units:
   if rect.has_point(p) and model.units[p][1] in Draft.CIVILIAN_UNITS:
    counts.units+=1
    if region_panel.layers["civilian-units"]:owners[int(model.units[p][0])]=true
 var list=owners.keys();list.sort()
 region_stats={"counts":counts,"owners":list}
 return region_stats
func refresh_region_panel():
 if not region_active():return
 var stats=region_counts()
 var names=[]
 for seat in model.config.seats:names.append(g.COLOR_NAMES[int(seat.color)])
 region_panel.setup({"edge":model.n,"version":int(model.config.version),"hash":validated.get("hash","") if is_valid() else "","valid":is_valid(),"locked":draft_locked(),"seat_names":names,"owners":stats.owners,"counts":stats.counts})
func region_preview(op,local_revision):
 if not region_active() or draft_locked() or not is_valid():return
 region_candidate={}
 var id=send_packet("scenario_apply","region_preview",{"scenario":validated.canonical,"expectedHash":validated.hash,"operations":[op],"preview":true},model.revision)
 pending[id].panel_id=region_panel.get_instance_id();pending[id].local_revision=local_revision;pending[id].base_hash=validated.hash;pending[id].base_preview=batch_preview_snapshot()
 refresh_controls()
func region_apply(local_revision,repeat=false):
 if not region_active() or draft_locked() or not is_valid() or region_candidate.is_empty() or region_candidate.local_revision!=local_revision or region_panel.revision!=local_revision or region_candidate.base_hash!=validated.hash or region_candidate.rev!=model.revision:return
 var repeat_state=region_panel.repeat_intent() if repeat else {}
 if repeat and repeat_state.is_empty():return
 var candidate=region_candidate
 region_candidate={}
 if candidate.packet.hash==validated.hash:set_paint_mode(0);set_notice("Region copy produced no change.",GOOD);return
 adopt_authoritative(candidate.packet,candidate.result,"Applied validated region copy",repeat_state)
func build_asset_tools():
 if model.v3():build_object_tools();return
 v2_move_bar.show()
 subsection("Authored civilian placements")
 side_choice("Placement layer",["Completed civilian site","Civilian unit"],["site","unit"],asset_layer,func(v):clear_relocation(false);v2_place_armed=true;asset_layer=v;asset_kind=(Draft.CIVILIAN_SITES if v=="site" else Draft.CIVILIAN_UNITS)[0];asset_erase=false;build_sidebar();map_canvas.queue_redraw())
 var choices=Draft.CIVILIAN_SITES if asset_layer=="site" else Draft.CIVILIAN_UNITS
 if not asset_kind in choices:asset_kind=choices[0]
 side_choice("Civilian type",choices.map(func(k):return str(g.db.types.get(k,{}).get("name",k))),choices,asset_kind,func(k):clear_relocation(false);v2_place_armed=true;asset_kind=k;asset_erase=false;map_canvas.queue_redraw())
 asset_seat=clampi(asset_seat,0,model.config.seats.size()-1)
 var indices=range(model.config.seats.size())
 side_choice("Owner",indices.map(func(i):return "Seat %d · %s"%[i+1,g.COLOR_NAMES[int(model.config.seats[i].color)]]),indices,asset_seat,func(i):clear_relocation(false);v2_place_armed=true;asset_seat=i;map_canvas.queue_redraw())
 v2_place_button=side_button("Place selected" if asset_erase or relocation_active() or not v2_place_armed else "Placement tool active",func():clear_relocation(false);v2_place_armed=true;asset_erase=false;build_sidebar();refresh_controls();map_canvas.queue_redraw())
 side_button("Erase authored "+("site" if asset_layer=="site" else "unit")+" (active)" if asset_erase else "Erase authored "+("site" if asset_layer=="site" else "unit"),func():clear_relocation(false);asset_erase=true;build_sidebar();refresh_controls();map_canvas.queue_redraw())
 body("Click one tile to author a civilian placement. The match service snaps footprints and checks terrain, era, prerequisites, ownership and population; a red error remains editable. Undo or erase the placement to correct it. No armed placements in V2.")
 asset_count_label=body("Authored sites: %d / %d · units: %d / %d"%[model.sites.size(),Draft.MAX_SITES,model.units.size(),Draft.MAX_UNITS])
func reset_object_mode():
 clear_relocation(false);v2_place_armed=true
 object_active={};catalog_scope=[];catalog_entries=[];catalog_request=0;catalog_limits=[];catalog_notice="";asset_count=1;asset_turn=0;asset_seat=0;asset_erase=false;object_icon_scope=[];object_icon_rows={}
func current_catalog_scope():
 if not model.v3() or model.config.seats.is_empty():return []
 asset_seat=clampi(asset_seat,0,model.config.seats.size()-1)
 var seat=model.config.seats[asset_seat]
 return [int(model.config.version),asset_seat,int(seat.color),str(seat.civ),int(model.config.rules.era if seat.era==null else seat.era)]
func catalog_current():return not catalog_scope.is_empty() and catalog_scope==current_catalog_scope()
func object_workspace_active()->bool:return tab==0 and paint_mode==1 and model.v3()
func request_catalog():
 if not object_workspace_active():return
 var scope=current_catalog_scope()
 if scope.is_empty() or draft_locked():return
 if catalog_current() or catalog_request and pending.get(catalog_request,{}).get("scope",[])==scope:return
 object_active={};catalog_notice="Loading selected owner roster…"
 catalog_request=send_packet("scenario_palette","palette",{"version":scope[0],"civ":scope[3],"era":scope[4]})
 pending[catalog_request].scope=scope
 refresh_object_panel()
func build_object_tools():
 sidebar.hide();object_dock.show();object_inspector.show()
 if not is_instance_valid(object_panel):
  object_panel=Objects.new();object_dock.add_child(object_panel)
  object_panel.owner_changed.connect(catalog_owner)
  object_panel.placement_requested.connect(object_place_mode)
  object_panel.site_placement_requested.connect(object_site_mode)
  object_panel.berth_requested.connect(object_berth_mode)
  object_panel.erase_requested.connect(object_erase_mode)
  object_panel.cancel_requested.connect(cancel_object)
  object_panel.relocation_select_requested.connect(begin_relocation_select)
  object_panel.relocation_move_requested.connect(begin_relocation_move)
  object_panel.relocation_facing_requested.connect(begin_relocation_facing)
  object_panel.catalog_item_chosen.connect(func():if relocation_active():clear_relocation())
  object_panel.recent_changed.connect(func(keys):object_recent=keys.duplicate())
  object_panel.refresh_requested.connect(func():catalog_scope=[];request_catalog())
  object_panel.dock_inspector(object_inspector)
 put(object_panel,0,0,object_dock.size.x,object_dock.size.y)
 refresh_object_panel();request_catalog()
func catalog_icons()->Dictionary:
 if object_icon_scope==catalog_scope:return object_icon_rows
 var out={}
 var art=g.deck.get("illustrations") if g.deck else null
 if not art is Dictionary:return out
 for row in catalog_entries:
  if not row is Dictionary:continue
  var id=str(row.get("id",""));var key=str(row.get("layer",""))+":"+id
  if not object_icons.has(key):
   var line=str(g.db.types.get(id,{}).get("line",id))
   var entry=art.get(line)
   if entry is Array and entry.size()==2 and entry[0] is Texture2D and entry[1] is Rect2:
    var icon=AtlasTexture.new();icon.atlas=entry[0];icon.region=entry[1];object_icons[key]=icon
  if object_icons.has(key):out[key]=object_icons[key]
 object_icon_scope=catalog_scope.duplicate();object_icon_rows=out
 return out
func object_preview_covered()->bool:
 return (is_instance_valid(trigger_panel) and trigger_panel.visible) or (is_instance_valid(confirmation) and confirmation.visible) or (is_instance_valid(file_dialog) and file_dialog.visible) or (is_instance_valid(library) and library.visible)
func refresh_object_panel():
 if not is_instance_valid(object_panel):return
 object_panel.set_preview_paused(object_preview_covered())
 if not object_workspace_active():return
 var scope=current_catalog_scope()
 var valid=catalog_current()
 if not valid and not object_active.is_empty():object_active={}
 var context={"version":int(model.config.version),"owner":asset_seat,"global_era":int(model.config.rules.era),"current":valid,"locked":draft_locked(),"color_names":g.COLOR_NAMES,"limitations":catalog_limits if valid else [],"active":object_active,"notice":catalog_notice,"recent":object_recent,"relocate":relocation_context()}
 if valid:
  context.catalog_version=scope[0];context.catalog_seat=scope[1];context.catalog_color=scope[2];context.catalog_civ=scope[3];context.catalog_era=scope[4]
  context.icons=catalog_icons()
 if model.v4():
  context.facilities_current=is_valid()
  context.facilities=facility_rows() if is_valid() else []
 object_panel.configure_preview(g.vis,nation_keys(),self)
 object_panel.setup(catalog_entries if valid else [],model.config.seats,context)
func facility_rows():
 # UI refresh runs every frame, but authored sites/berths/seat colors in a
 # validated revision do not change. The palette duplicates its scope before
 # retaining it, so it never writes through this read-only cache reference.
 var key=[model.get_instance_id(),model.revision,validated.get("hash","")] if is_valid() else []
 if not key.is_empty() and key==facility_cache_key:return facility_cache_rows
 var rows=[]
 for p in model.sites:
  var value=model.sites[p]
  if value[1] not in ["airport","heliport"] or value[0]>=model.config.seats.size():continue
  var seat=int(value[0]);var capacity=12 if value[1]=="airport" else 1
  rows.append({"kind":value[1],"seat":seat,"color":int(model.config.seats[seat].color),"anchor":[p.x,p.y],"occupied":model.berths.get(p,[]).size(),"capacity":capacity,"complete":true})
 # Guard the borrowed cache against callers mutating nested descriptors.
 if not key.is_empty():
  for row in rows:
   row.anchor.make_read_only();row.make_read_only()
  rows.make_read_only()
 facility_cache_key=key
 facility_cache_rows=rows if not key.is_empty() else []
 return rows
func catalog_owner(seat,color):
 if draft_locked() or not model.v3() or seat<0 or seat>=model.config.seats.size() or int(model.config.seats[seat].color)!=color:return
 clear_relocation(false);asset_seat=seat;object_active={};request_catalog();refresh_object_panel();map_canvas.queue_redraw()
func catalog_entry(kind,layer):
 if not catalog_current():return {}
 for row in catalog_entries:
  if row.id==kind and row.layer==layer:return row
 return {}
func object_place_mode(kind,layer,seat,color,count):
 if draft_locked() or not catalog_current() or seat!=asset_seat or color!=catalog_scope[2]:return
 var row=catalog_entry(kind,layer)
 if row.is_empty() or not row.available or count<1 or count>(int(row.get("squadSize",1)) if row.get("requiresGroup",false) else 1):return
 clear_relocation(false);asset_kind=kind;asset_layer=layer;asset_count=count;asset_turn=0;asset_erase=false
 object_active={"mode":"place","kind":kind,"layer":layer,"name":row.name,"count":count,"scope":catalog_scope.duplicate()}
 catalog_notice="Click a tile to place. Esc cancels."
 refresh_object_panel();map_canvas.queue_redraw()
func object_site_mode(kind,seat,color,turn):
 if not model.v4():return
 var row=catalog_entry(kind,"site")
 if row.is_empty() or turn<0 or turn>3 or turn!=0 and not row.get("turnAllowed",false):return
 object_place_mode(kind,"site",seat,color,1)
 if object_active.get("kind","")==kind and object_active.get("scope",[])==current_catalog_scope():
  asset_turn=turn;object_active.turn=turn;refresh_object_panel();map_canvas.queue_redraw()
func object_berth_mode(kind,facility,seat,color):
 if not model.v4() or draft_locked() or not catalog_current() or seat!=asset_seat or color!=catalog_scope[2]:return
 var row=catalog_entry(kind,"berth")
 if row.is_empty() or not row.available or row.facility!=facility:return
 clear_relocation(false);asset_kind=kind;asset_layer="berth";asset_count=1;asset_turn=0;asset_erase=false
 object_active={"mode":"place","kind":kind,"layer":"berth","name":row.name,"count":1,"scope":catalog_scope.duplicate()}
 catalog_notice="Choose a validated owned "+facility+" with a free berth."
 refresh_object_panel();map_canvas.queue_redraw()
func object_erase_mode(layer,seat,color):
 if draft_locked() or not model.v3() or seat!=asset_seat or seat<0 or seat>=model.config.seats.size() or int(model.config.seats[seat].color)!=color:return
 clear_relocation(false);asset_layer=layer;asset_erase=true;asset_count=1;asset_turn=0
 object_active={"mode":"erase","layer":layer,"kind":"","count":1,"scope":current_catalog_scope()}
 catalog_notice="Choose an owned facility to erase one berth. Esc cancels." if layer=="berth" else "Choose an authored item belonging to this owner. Esc cancels."
 refresh_object_panel();map_canvas.queue_redraw()
func cancel_object():
 if relocation_active():cancel_relocation_user()
 object_active={};catalog_notice="";asset_count=1;asset_turn=0;asset_erase=false
 refresh_object_panel();map_canvas.queue_redraw()
func object_mode_ready():
 return not object_active.is_empty() and object_active.get("scope",[])==current_catalog_scope() and (object_active.mode=="erase" or catalog_current())
func raster_key():
 var t=model.config.template
 return [t.map,t.size,t.seed,t.get("kind","generated"),t.get("opening","standard"),model.config.seats.size()]
func player_context():
 if not model.v2():return {"map":model.config.template.map}
 return {"map":model.config.template.map,"version":int(model.config.version),"edge":model.n if preview_raster_key==raster_key() else 0,"bases":map_canvas.bases.duplicate(true) if is_valid() else [],"placing":start_placing.duplicate(),"notice":start_notice,"locked":draft_locked() or preview_raster_key!=raster_key()}
func map_context():
 return {"current":is_valid(),"ok":is_valid(),"n":model.n,"fairness":fairness_report.duplicate(true) if is_valid() else {},"error":notice if not is_valid() else "","placed":model.sites.size()+model.units.size()+model.resources.size(),"removed":model.removals.size(),"locked":draft_locked()}
func refresh_v2_panels():
 refresh_teams()
 if is_instance_valid(player_panel):player_panel.setup(model.config.seats.duplicate(true),nation_names(),nation_keys(),g.COLOR_NAMES,player_context())
 if not model.v2():return
 if is_instance_valid(map_setup_panel):map_setup_panel.setup(model.config.duplicate(true),map_context())
func arrange_teams_matrix():
 if is_instance_valid(teams_panel) and is_instance_valid(teams_panel.matrix):
  put(teams_panel.matrix,10,6,maxf(0.,inspector.size.x-20.),maxf(0.,inspector.size.y-54.))
func refresh_teams():
 if not is_instance_valid(teams_panel):return
 var civ_names=[];var keys=nation_keys();var labels=nation_names()
 for seat in model.config.seats:
  var i=keys.find(seat.civ);civ_names.append(labels[i] if i>=0 and i<labels.size() else str(seat.civ))
 teams_panel.setup(model.config.seats,model.config.template.map,model.revision,draft_locked(),civ_names,g.COLOR_NAMES)
func change_team_assignment(rev:int,seat:int,color:int,team:int,source:Control):
 if not is_instance_valid(source) or source!=teams_panel or current_workspace()!="teams" or draft_locked() or model.revision!=rev or model.config.template.map=="team-islands" or seat<0 or seat>=model.config.seats.size() or int(model.config.seats[seat].color)!=color or team<0 or team>6:return
 if int(model.config.seats[seat].team)==team:return
 var c=model.config.duplicate(true);c.seats[seat].team=team;change_config(c,true)
func begin_start(seat,color):
 if not model.v2() or draft_locked() or preview_raster_key!=raster_key():return
 start_placing=[int(seat),int(color)];start_notice="Click a map tile for Seat %d. Esc cancels."%(seat+1)
 set_notice(start_notice,GOLD);refresh_v2_panels();map_canvas.queue_redraw()
func cancel_start():
 start_placing.clear();start_notice="";refresh_v2_panels();map_canvas.queue_redraw()
func model_preview_open()->bool:return is_instance_valid(object_panel) and object_panel.preview_open()
func relocation_eligible(layer:String,kind:String)->bool:return Relocate.eligible(layer,kind)
func relocation_active()->bool:return not move_mode.is_empty()
func relocation_workspace()->bool:
 return tab==0 and paint_mode==1 and model.v2() and not stopped and not setup_locked() and not authoring_open() and not (is_instance_valid(trigger_panel) and trigger_panel.visible) and not (is_instance_valid(library) and library.visible) and not (is_instance_valid(file_dialog) and file_dialog.visible) and not (is_instance_valid(confirmation) and confirmation.visible)
func relocation_token_current()->bool:
 return not move_selection.is_empty() and is_valid() and move_selection.get("rev",-1)==model.revision and move_selection.get("hash","")==validated.get("hash","")
func relocation_source_current()->bool:
 return relocation_token_current() and Relocate.current(validated.scenario,move_selection,model.revision,validated.hash)
func relocation_can_select()->bool:
 return relocation_workspace() and not draft_locked() and is_valid() and preview_geometry==geometry() and not pending.has(latest_preview)
func relocation_context()->Dictionary:
 var editable=relocation_token_current()
 var face_supported=editable and move_inspected.is_empty() and Relocate.can_face(validated.scenario,move_selection)
 var facing=Relocate.heading(move_selection) if face_supported else -1
 var has_object=editable or not move_inspected.is_empty()
 var details="Select a currently validated authored civilian site or worker."
 if editable:
  var row=move_selection.row;var seat=int(row[0])
  details="%s · Seat %d\nAuthored anchor %d,%d · Owner unchanged\n%s"%[str(g.db.types.get(str(row[1]),{}).get("name",row[1])),seat+1,int(row[2]),int(row[3]),"Initial facing: "+["Default","East","South","West","North"][facing+1] if face_supported else "Rotation: unavailable for this authored item."]
 elif not move_inspected.is_empty():
  details="%s · Seat %d\nGenerated opening · read-only\nMove the player start in Players."%[str(g.db.types.get(move_inspected.kind,{}).get("name",move_inspected.kind)),int(move_inspected.owner)+1]
 # Display-only identity: use the exact selected canonical authored row,
 # never the unrelated placement palette owner or an inferred generated ID.
 # The selected canonical row may be last in thousands of authored rows.
 # Reuse the exact synchronous checks only within this display context.
 var selectable=relocation_can_select()
 var source_current=selectable and move_mode=="select" and move_inspected.is_empty() and (model.v3() or face_supported) and relocation_source_current()
 var preview={}
 if model.v3() and source_current:
  var row=move_selection.row;var seat=int(row[0]);var owners=validated.scenario.get("seats",[])
  if seat>=0 and seat<owners.size():
   var owner=owners[seat];var role=str(row[1]);var civ=nation_keys().find(str(owner.civ));var color=int(owner.color)
   if civ>=0 and color>=0 and color<12:
    preview={"identity":move_selection.duplicate(true),"seat":seat,"role":role,"civ":civ,"color":color,"title":str(g.db.types.get(role,{}).get("name",role)),"icon_key":str(move_selection.layer)+":"+role}
 return {"mode":move_mode,"can_select":selectable,"can_move":move_mode=="select" and editable and selectable,"has_object":has_object,"details":details,"notice":move_notice,"rotate_reason":"Generated opening is read-only." if not move_inspected.is_empty() else "Civilian sites and workers have no supported saved scenario rotation.","model_preview":preview,"face_supported":face_supported,"can_face":face_supported and source_current,"facing":facing}
func refresh_v2_relocation():
 if not is_instance_valid(v2_move_bar) or not v2_move_bar.visible:return
 var state=relocation_context()
 v2_select_button.disabled=not state.can_select;v2_select_button.set_pressed_no_signal(relocation_active())
 v2_move_button.disabled=not state.can_move;v2_cancel_button.disabled=not relocation_active()
 v2_move_button.text="Checking…" if move_mode=="pending" else "Destination" if move_mode=="target" else "Move"
 v2_rotate_button.disabled=true;v2_rotate_button.tooltip_text=state.rotate_reason
 v2_move_details.text=state.details+("\n"+move_notice if move_notice!="" else "")
 v2_move_details.tooltip_text=v2_move_details.text+"\nV2 has text-only authored inspection; rotating selected models use the V3–V5 Objects catalog."
 if is_instance_valid(v2_place_button):v2_place_button.text="Place selected" if asset_erase or relocation_active() or not v2_place_armed else "Placement tool active"
func clear_relocation(refresh=true):
 if is_instance_valid(object_panel):object_panel.clear_authored_preview()
 if relocation_active() and model.v2() and not model.v3():v2_place_armed=false
 if move_request:pending.erase(move_request)
 move_request=0;move_mode="";move_selection={};move_inspected={};move_destination=Vector2i(-1,-1);move_notice="";move_facing=-2
 if refresh and is_instance_valid(map_canvas):
  refresh_controls();map_canvas.queue_redraw()
func cancel_relocation_user():
 if not relocation_active():return
 clear_relocation(false);set_notice("Selection/move canceled. Draft unchanged.",MUTED);refresh_controls();map_canvas.queue_redraw()
func begin_relocation_select():
 if model_preview_open():return
 if not relocation_can_select():return
 clear_relocation(false);object_active={};catalog_notice="";asset_erase=false
 if not model.v3():v2_place_armed=false
 move_mode="select";move_notice="Click an authored civilian site or worker to select it."
 set_notice(move_notice,GOLD);refresh_controls();map_canvas.queue_redraw()
func begin_relocation_move():
 if model_preview_open():return
 if move_mode!="select" or not relocation_can_select() or not relocation_source_current():return
 move_mode="target";move_notice="Choose a destination tile. The match service checks the exact move."
 set_notice(move_notice,GOLD);refresh_controls();map_canvas.queue_redraw()
func begin_relocation_facing(heading:int):
 if model_preview_open() or not heading in [-1,0,1,2,3] or move_mode!="select" or not relocation_can_select() or not relocation_source_current() or not Relocate.can_face(validated.scenario,move_selection):return
 if Relocate.heading(move_selection)==heading:
  move_notice="Initial facing unchanged.";set_notice(move_notice,GOOD);refresh_controls();return
 var token=move_selection.duplicate(true);move_facing=heading;move_destination=token.anchor;move_mode="pending";preview_due=-1.
 move_request=send_packet("scenario_apply","object_move",{"scenario":validated.canonical,"expectedHash":validated.hash,"operations":Relocate.operations(token,move_destination,heading),"preview":true},model.revision)
 pending[move_request].token=token;pending[move_request].destination=move_destination;pending[move_request].base_hash=validated.hash;pending[move_request].facing=heading
 move_notice="Checking exact initial facing… Esc cancels.";set_notice(move_notice,GOLD);refresh_controls();map_canvas.queue_redraw()
func relocation_click(tile:Vector2i):
 if model_preview_open():return
 if not relocation_can_select() or not model.in_bounds(tile):return
 if move_mode=="select":
  move_selection={};move_inspected={}
  var hit=map_canvas.relocation_pick(tile)
  if hit.get("generated",false):
   move_inspected=hit.duplicate(true);move_notice="Generated opening: inspect only. Change its start in Players."
  elif not hit.is_empty():
   move_selection=Relocate.make_token(validated.scenario,hit.layer,hit.anchor,model.revision,validated.hash)
   move_notice="Selected authored item. Choose Move to relocate it." if not move_selection.is_empty() else "No eligible authored civilian item."
  else:move_notice="No authored civilian site or worker here. Generated openings are read-only."
  set_notice(move_notice,GOLD);refresh_controls();map_canvas.queue_redraw();return
 if move_mode!="target" or not relocation_source_current():return
 if tile==move_selection.anchor:
  move_mode="select";move_destination=Vector2i(-1,-1);move_notice="Already at that authored anchor. Nothing changed."
  set_notice(move_notice,GOOD);refresh_controls();map_canvas.queue_redraw();return
 move_mode="pending";move_destination=tile;move_facing=-2;preview_due=-1.
 var token=move_selection.duplicate(true)
 move_request=send_packet("scenario_apply","object_move",{"scenario":validated.canonical,"expectedHash":validated.hash,"operations":Relocate.operations(token,tile),"preview":true},model.revision)
 pending[move_request].token=token;pending[move_request].destination=tile;pending[move_request].base_hash=validated.hash
 move_notice="Checking exact destination… Esc cancels."
 set_notice(move_notice,GOLD);refresh_controls();map_canvas.queue_redraw()
func receive_relocation(p,req,id):
 if id!=move_request:return
 move_request=0
 if move_mode!="pending" or req.get("token",{})!=move_selection or req.get("destination")!=move_destination or req.get("facing",-2)!=move_facing or req.rev!=model.revision or not relocation_workspace() or not relocation_source_current() or req.base_hash!=validated.hash:
  clear_relocation(false);set_notice("Scenario or selection changed. Move discarded.",WARN);refresh_controls();map_canvas.queue_redraw();return
 var result=validated_packet(p)
 if result.is_empty() or p.get("action")!="apply" or p.get("baseHash")!=req.base_hash or p.get("operationCount")!=2 or int(p.n)!=model.n or not Relocate.matches(validated.scenario,result.scenario,move_selection,move_destination,move_facing):
  move_mode="select" if move_facing!=-2 else "target";move_notice=str(p.get("error","Candidate did not match the exact selected item. Draft unchanged."));move_facing=-2
  set_notice(move_notice,WARN);refresh_controls();map_canvas.queue_redraw();return
 if p.hash==validated.hash:
  move_mode="select";move_notice="Same authored placement; nothing changed.";move_facing=-2
  set_notice(move_notice,GOOD);refresh_controls();map_canvas.queue_redraw();return
 var facing_change=move_facing!=-2
 var keep={"layer":move_selection.layer,"anchor":move_destination,"palette_owner":asset_seat,"notice":"Initial facing set. Ordinary movement determines later direction." if facing_change else "Moved. Select another item or Move again."}
 adopt_authoritative(p,result,"Set authored civilian worker initial facing" if facing_change else "Moved authored civilian item",{},keep)
 map_canvas.queue_redraw()
func relocation_guide(tile:Vector2i)->Dictionary:
 if not relocation_active() or not is_valid():return {}
 if not move_inspected.is_empty():
  return {"kind":move_inspected.kind,"layer":move_inspected.layer,"center":move_inspected.center,"generated":true}
 if not relocation_token_current():return {}
 var row=move_selection.row;var key=move_selection.anchor;var layer=move_selection.layer
 var values=model.sites if layer=="site" else model.units
 if not values.has(key):return {}
 var center=map_canvas.actual_point(key,values[key],layer,true)
 var out={"kind":row[1],"layer":layer,"center":center}
 if Relocate.can_face(validated.scenario,move_selection) and Relocate.heading(move_selection)>=0:out.heading=Relocate.heading(move_selection)
 if move_mode in ["target","pending"] and move_facing==-2:
  var target=move_destination if move_mode=="pending" else tile
  if model.in_bounds(target):
   out.destination=Vector2(target)+center-Vector2(key)
   out.occupied=target!=key and (model.sites.has(target) or model.units.has(target) or model.resources.has(target) or target.x<1 or target.y<1 or target.x>=model.n-1 or target.y>=model.n-1)
   out.pending=move_mode=="pending"
 return out
func can_click_map():
 if model_preview_open():return false
 if relocation_active():return move_mode in ["select","target"] and relocation_can_select()
 return not authoring_open() and model.v2() and not draft_locked() and model.n>0 and (tab==1 and not start_placing.is_empty() and preview_raster_key==raster_key() or tab==0 and paint_mode==1 and preview_geometry==geometry() and (not model.v3() and (v2_place_armed or asset_erase) or model.v3() and object_mode_ready()))
func map_click(p):
 if model_preview_open():return
 if relocation_active():relocation_click(p);return
 if not can_click_map() or not model.in_bounds(p):return
 if not start_placing.is_empty():
  if model.place_start(p,start_placing[0],start_placing[1]):cancel_start();schedule_preview();refresh_v2_panels()
  else:start_notice=model.error;set_notice(model.error,WARN);refresh_v2_panels()
 elif paint_mode==1:
  var changed=false
  if model.v3():
   if model.v4() and asset_layer=="berth":
    var anchor=map_canvas.authored_at(p,"site",asset_seat)
    if asset_erase:changed=model.erase_berth(anchor,asset_seat)
    elif not is_valid():model.error="Validate the current authored facility before placing a berth."
    else:changed=model.place_berth(anchor,catalog_entry(asset_kind,"berth"),asset_seat)
   elif asset_erase:changed=model.erase_catalog(map_canvas.authored_at(p,asset_layer,asset_seat),asset_layer,asset_seat)
   else:changed=model.place_catalog(p,catalog_entry(asset_kind,asset_layer),asset_seat,asset_count,asset_turn)
  elif asset_erase:
   var at=map_canvas.authored_at(p,asset_layer);model.begin_stroke();model.stamp(at,"erase-"+asset_layer);changed=model.finish_stroke()
  else:changed=model.place_asset(p,asset_kind,asset_seat,asset_layer)
  stroke_complete(changed)
  map_canvas.dirty_overlay=true;map_canvas.update_overlay()
 map_canvas.queue_redraw()
func active_brush():return erase_layer if model.v2() and brush=="erase" else brush
func navigation_visible()->bool:
 return navigation_open and tab!=3 and not draft_locked() and (not is_instance_valid(confirmation) or not confirmation.visible) and (not is_instance_valid(file_dialog) or not file_dialog.visible) and not (is_instance_valid(library) and library.visible) and not (is_instance_valid(trigger_panel) and trigger_panel.visible) and is_instance_valid(navigation) and navigation.size.x>=180. and navigation.size.y>=110.
func navigation_blocks(point:Vector2)->bool:
 return is_instance_valid(navigation) and navigation.visible and navigation.get_global_rect().has_point(point)
func navigation_allowed()->bool:
 return navigation_visible() and is_valid() and preview_geometry==geometry() and map_canvas.base_texture!=null and model.n>0 and map_canvas.raw.size()==model.n*model.n and not map_canvas.dragging and not map_canvas.shape_dragging and not map_canvas.region_dragging and not model.painting
func toggle_navigation():
 if draft_locked() or tab==3 or confirmation.visible or file_dialog.visible:return
 if not navigation_open:map_canvas.finish_gesture()
 navigation_open=not navigation_open;refresh_navigation()
func refresh_navigation():
 if not is_instance_valid(navigation) or not is_instance_valid(navigation_button):return
 var available=navigation.size.x>=180. and navigation.size.y>=110.
 navigation_button.disabled=not available or draft_locked()
 navigation_button.set_pressed_no_signal(navigation_open)
 navigation.visible=navigation_visible()
 if not navigation.visible:navigation.cancel_pointer()
 navigation.refresh()
func authoring_open():return is_instance_valid(batch_panel) or is_instance_valid(template_panel) or is_instance_valid(lint_overlay) or is_instance_valid(compare_panel)
func open_compare():
 if draft_locked() or region_busy() or confirmation.visible or file_dialog.visible:return
 if is_instance_valid(library) and library.visible or is_instance_valid(trigger_panel) and trigger_panel.visible:return
 map_canvas.finish_gesture()
 if not is_valid():set_notice("Validate the current draft before comparing revisions.",WARN);return
 compare_panel=Compare.new();add_child(compare_panel);compare_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 if not compare_panel.setup(map_canvas.raw,model.n,validated.hash,saved_canonical,saved_hash,map_canvas.accepted_surface):close_compare();set_notice("Current validated terrain is unavailable. Validate again.",WARN);return
 compare_panel.compare_requested.connect(request_compare)
 compare_panel.closed.connect(close_compare)
 compare_panel.close_button.grab_focus();refresh_controls()
func close_compare():
 if is_instance_valid(compare_panel):
  var panel_id=compare_panel.get_instance_id()
  for id in pending.keys():
   if pending[id].kind=="revision_compare" and int(pending[id].get("panel_id",-1))==panel_id:pending.erase(id)
  compare_panel.hide();compare_panel.queue_free()
 compare_panel=null;refresh_controls()
func request_compare(raw,expected,local_revision):
 if not is_instance_valid(compare_panel) or setup_locked() or not is_valid() or local_revision!=compare_panel.revision or compare_panel.pending!=local_revision or compare_panel.baseline!=raw or compare_panel.expected_before!=expected or raw.to_utf8_buffer().size()>Draft.MAX_BYTES:return
 if compare_panel.current_hash!=validated.hash:compare_panel.reject(local_revision,"Current validated revision changed. Close and reopen comparison.");return
 var args={"before":raw,"after":validated.canonical,"expectedAfterHash":validated.hash,"detailLimit":16}
 if expected!="":args.expectedBeforeHash=expected
 var id=send_packet("scenario_compare","revision_compare",args,model.revision)
 pending[id].panel_id=compare_panel.get_instance_id();pending[id].local_revision=local_revision;pending[id].after_hash=validated.hash;pending[id].before_hash=expected
func receive_compare(p,req):
 if not is_instance_valid(compare_panel) or compare_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
 var local=int(req.local_revision)
 if local!=compare_panel.revision or compare_panel.pending!=local:return
 if not is_valid() or req.rev!=model.revision or req.after_hash!=validated.hash or compare_panel.current_hash!=validated.hash:
  compare_panel.reject(local,"Current validated revision changed. Close and reopen comparison.");return
 if p.get("action")!="compare" or not p.get("ok",false):
  compare_panel.reject(local,str(p.get("stage","Comparison")).capitalize()+": "+str(p.get("error","Invalid revision response. Current draft unchanged.")));return
 if not good_hash(p.get("beforeHash")) or p.get("afterHash")!=req.after_hash or (req.before_hash!="" and p.beforeHash!=req.before_hash) or not p.get("report") is Dictionary:
  compare_panel.reject(local,"Comparison response did not match the exact requested revisions.");return
 compare_panel.show_result(local,p.beforeHash,p.afterHash,p.report)
func arrange_playability():
 if not is_instance_valid(lint_shell):return
 var fit=Vector2(minf(size.x-36.,780.),minf(size.y-32.,710.))
 lint_shell.position=(size-fit)*.5;lint_shell.size=fit
 put(lint_title,14,10,fit.x-130,32)
 put(lint_close,fit.x-104,10,90,32)
 put(lint_panel,14,51,fit.x-28,fit.y-65)
func open_playability():
 if draft_locked() or authoring_open() or confirmation.visible or file_dialog.visible:return
 if is_instance_valid(library) and library.visible or is_instance_valid(trigger_panel) and trigger_panel.visible:return
 map_canvas.finish_gesture()
 lint_overlay=ColorRect.new();lint_overlay.color=Color(0.02,0.05,0.08,.87);lint_overlay.mouse_filter=Control.MOUSE_FILTER_STOP
 add_child(lint_overlay);lint_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 lint_shell=Panel.new();lint_shell.mouse_filter=Control.MOUSE_FILTER_STOP;lint_overlay.add_child(lint_shell)
 lint_shell.add_theme_stylebox_override("panel",g.skin(Color("122731"),GOLD))
 lint_title=make_label(lint_shell,"Opening diagnostics",18,GOLD,TITLE)
 lint_close=make_button(lint_shell,"Close",close_playability)
 lint_close.tooltip_text="Close without making any edits. Esc also closes."
 lint_close.focus_mode=Control.FOCUS_ALL
 lint_panel=Playability.new();lint_shell.add_child(lint_panel)
 lint_panel.refresh_requested.connect(request_playability)
 lint_panel.focus_requested.connect(focus_playability)
 arrange_playability();refresh_controls()
 lint_close.grab_focus();request_playability()
func close_playability():
 if lint_request:pending.erase(lint_request)
 lint_request=0;lint_revision=-1;lint_hash="";lint_report={};lint_error="";lint_strict=false
 if is_instance_valid(lint_overlay):lint_overlay.hide();lint_overlay.queue_free()
 lint_overlay=null;lint_shell=null;lint_panel=null;lint_close=null;lint_title=null
 refresh_controls()
func request_playability():
 if not is_instance_valid(lint_panel) or setup_locked() or lint_request:return
 lint_revision=model.revision;lint_hash="";lint_report={};lint_error="";lint_strict=false
 var snapshot=model.serialized()
 var raw=validated.canonical if is_valid() else JSON.stringify(snapshot)
 if raw.to_utf8_buffer().size()>Draft.MAX_BYTES:
  lint_error="Scenario exceeds 512 KiB. Remove some edits and try again.";lint_strict=true;refresh_playability();return
 lint_request=send_packet("scenario_lint","lint",{"scenario":raw},model.revision)
 pending[lint_request].panel_id=lint_panel.get_instance_id()
 pending[lint_request].snapshot=snapshot.duplicate(true)
 pending[lint_request].expected_hash=validated.hash if is_valid() else ""
 refresh_playability()
func receive_playability(p,req,id):
 if id!=lint_request or not is_instance_valid(lint_panel) or lint_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
 lint_request=0
 if req.rev!=model.revision or req.snapshot!=model.serialized() or model.painting:
  lint_revision=-1;lint_error="Draft changed. Refresh to check the current revision.";refresh_playability();return
 if p.get("action")!="lint":
  lint_error="Unexpected Playability Check response. Refresh to retry.";refresh_playability();return
 if not p.get("ok",false):
  lint_error=str(p.get("error","Playability Check did not return diagnostics."))
  lint_strict=p.get("error") is String and not lint_error.begins_with("Leave the current match")
  refresh_playability();return
 var hash=p.get("hash","")
 if not good_hash(hash) or not p.get("canonical") is String or p.canonical.sha256_text()!=hash or not Draft.parse_text(p.canonical).ok or not p.get("report") is Dictionary or p.report.get("version")!=1 or not p.report.get("issues") is Array or not p.report.get("seats") is Array or req.expected_hash!="" and hash!=req.expected_hash or is_valid() and validated.hash!=hash:
  lint_error="Playability Check response did not match the exact current revision. Refresh to retry.";refresh_playability();return
 lint_hash=hash;lint_report=p.report.duplicate(true)
 # The report does not contain a second map raster. The normal validated
 # preview must match this exact hash before a camera link can be used.
 if not is_valid() and preview_due<0. and not pending.has(latest_preview):request_preview()
 refresh_playability()
func refresh_playability():
 if not is_instance_valid(lint_panel):return
 var same=lint_revision==model.revision and not model.painting and (not is_valid() or lint_hash=="" or validated.hash==lint_hash)
 var names=[];var keys=nation_keys();var civ_labels=nation_names()
 for seat in model.config.seats:
  var index=keys.find(seat.civ);names.append(civ_labels[index] if index>=0 else str(seat.civ))
 lint_panel.setup(lint_report,{"current_hash":lint_hash if same else "","report_hash":lint_hash,"pending":lint_request!=0,"error":lint_error if same or lint_revision==-1 else "","strict_error":lint_strict and same,"map_size":model.n if same and is_valid() and validated.hash==lint_hash else 0,"seat_names":names})
func focus_playability(seat:int,tile:Vector2i):
 if not is_instance_valid(lint_panel) or lint_revision!=model.revision or not is_valid() or validated.hash!=lint_hash or lint_request or seat<0 or seat>=model.config.seats.size() or tile.x<0 or tile.y<0 or tile.x>=model.n or tile.y>=model.n:return
 close_playability()
 if tab==3:select_tab(2,false)
 if map_canvas.is_rendered():map_canvas.center_on_tile(tile)
 else:
  map_canvas.zoom=clampf(maxf(map_canvas.zoom,float(model.n)/38.),1.,20.)
  map_canvas.pan=Vector2.ZERO
  map_canvas.pan=map_canvas.size*.5-map_canvas.point_at(tile)
  map_canvas.clamp_pan();map_canvas.queue_redraw()
 set_notice("Playability: focused Seat %d at tile (%d, %d). No edits made."%[seat+1,tile.x,tile.y],GOOD)
# Capture the already validated real canvas raster/markers, not guesses from
# draft coordinates. This is a private local comparison snapshot only.
func batch_preview_snapshot():
 # Canvas packet rows are immutable values, replaced as arrays on each
 # accepted preview. Shallow copies avoid duplicating thousands of generated
 # rows while the modal has exclusive control of the draft.
 var snapshot={"edge":model.n,"raw":map_canvas.raw.duplicate(),"document":validated.scenario.duplicate(true),"packet":{"bases":map_canvas.bases.duplicate(),"nodes":map_canvas.nodes.duplicate(),"oilFields":map_canvas.oil_fields.duplicate(),"authoredSites":map_canvas.authored_sites.duplicate(),"authoredUnits":map_canvas.authored_units.duplicate(),"authoredBerths":map_canvas.authored_berths.duplicate(),"authoredRegions":map_canvas.authored_regions.duplicate()}}
 if not map_canvas.accepted_surface.is_empty():snapshot.packet.surfaceMask=Marshalls.raw_to_base64(map_canvas.accepted_surface)
 return snapshot
func open_batch():
 if draft_locked() or authoring_open():return
 map_canvas.finish_gesture()
 if not is_valid():set_notice("Validate the current draft before applying an edit batch.",WARN);return
 batch_candidate={}
 batch_panel=Batch.new();add_child(batch_panel);batch_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 batch_panel.setup(validated.hash,int(model.config.version),batch_preview_snapshot());batch_panel.operations.grab_focus()
 batch_panel.preview_requested.connect(batch_preview)
 batch_panel.apply_requested.connect(apply_batch)
 batch_panel.closed.connect(func():
  if not batch_panel.operations.text.is_empty():ask("Discard the unapplied edit batch? Your current scenario remains unchanged.",close_batch)
  else:close_batch())
 refresh_controls()
func close_batch():
 if is_instance_valid(batch_panel):batch_panel.queue_free()
 batch_panel=null;batch_candidate={};refresh_controls()
func batch_preview(raw,local_revision):
 if not is_instance_valid(batch_panel):return
 if setup_locked() or not is_valid() or batch_panel.base_hash!=validated.hash:batch_panel.reject(local_revision,"Current draft is no longer the validated base. Reopen the batch editor.");return
 batch_candidate={}
 var id=send_packet("scenario_apply","batch_preview",{"scenario":validated.canonical,"expectedHash":validated.hash,"operations":raw,"preview":true},model.revision)
 pending[id].panel_id=batch_panel.get_instance_id();pending[id].local_revision=local_revision;pending[id].base_hash=validated.hash
func apply_batch(local_revision):
 if not is_instance_valid(batch_panel):return
 if setup_locked() or not is_valid() or batch_candidate.is_empty() or batch_candidate.local_revision!=local_revision or batch_panel.revision!=local_revision or batch_candidate.base_hash!=validated.hash or int(batch_candidate.rev)!=model.revision:batch_panel.reject(local_revision,"The validated batch or its base changed. Preview again.");return
 var candidate=batch_candidate
 close_batch()
 adopt_authoritative(candidate.packet,candidate.result,"Applied validated edit batch")
func open_templates():
 if draft_locked() or authoring_open():return
 map_canvas.finish_gesture()
 template_candidate={}
 template_panel=Templates.new();add_child(template_panel);template_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);template_panel.search.grab_focus()
 template_panel.preview_requested.connect(template_preview)
 template_panel.options_requested.connect(template_options)
 template_panel.configured_preview_requested.connect(template_configure)
 template_panel.use_requested.connect(use_template)
 template_panel.closed.connect(close_templates)
 var id=send_packet("scenario_templates","templates",{},model.revision)
 pending[id].panel_id=template_panel.get_instance_id();refresh_controls()
func close_templates():
 if is_instance_valid(template_panel):template_panel.queue_free()
 template_panel=null;template_candidate={};refresh_controls()
func template_preview(id,local_revision):
 if not is_instance_valid(template_panel) or setup_locked():return
 template_candidate={}
 var request=send_packet("scenario_template","template_preview",{"id":id},model.revision)
 pending[request].panel_id=template_panel.get_instance_id();pending[request].template_id=id;pending[request].local_revision=local_revision
func template_options(id,local_revision):
 if not is_instance_valid(template_panel) or setup_locked():return
 template_candidate={}
 var request=send_packet("scenario_template_options","template_options",{"id":id},model.revision)
 pending[request].panel_id=template_panel.get_instance_id();pending[request].template_id=id;pending[request].local_revision=local_revision
func template_configure(id,local_revision,parameters):
 if not is_instance_valid(template_panel) or setup_locked() or not template_panel.settings_mode or not template_panel.parameter_panel.valid() or parameters!=template_panel.parameter_panel.parameters():return
 template_candidate={}
 var request=send_packet("scenario_template_configure","template_configure",{"id":id,"parameters":parameters},model.revision)
 pending[request].panel_id=template_panel.get_instance_id();pending[request].template_id=id;pending[request].local_revision=local_revision;pending[request].parameters=parameters.duplicate(true)
func use_template(id,local_revision):
 if not is_instance_valid(template_panel) or setup_locked() or template_candidate.is_empty() or template_candidate.template_id!=id or template_candidate.local_revision!=local_revision or template_panel.revision!=local_revision or template_candidate.rev!=model.revision:return
 var candidate=template_candidate
 if is_dirty() and model.revision>1:ask("Replace your unsaved current draft with this validated template? This is one undoable edit.",func():commit_template(candidate))
 else:commit_template(candidate)
func commit_template(candidate):
 if not is_instance_valid(template_panel) or setup_locked() or candidate.rev!=model.revision or candidate.local_revision!=template_panel.revision or candidate!=template_candidate:return
 close_templates()
 adopt_authoritative(candidate.packet,candidate.result,"Opened validated quick-start template")
func adopt_authoritative(packet,result,message,repeat_region={},keep_object={}):
 if is_valid() and packet.hash==validated.hash:set_notice(message+" · same draft",GOOD);return
 var previous=geometry()
 var previous_revision=model.revision
 model.replace_document(result.scenario,int(packet.n))
 preview_due=-1.;latest_preview=0
 reset_object_mode();start_placing.clear();start_notice="";brush_notice="";paint_mode=1 if not keep_object.is_empty() else 2 if not repeat_region.is_empty() else 0;fill_mode=false;shape_tool="freehand";brush="land";erase_layer="erase"
 preview_geometry=geometry();preview_raster_key=raster_key()
 fairness_report=packet.get("fairness",{}).duplicate(true) if model.v2() else {}
 model.set_masks(result.edit,result.resource,result.removal)
 validated={"rev":model.revision,"canonical":packet.canonical,"hash":packet.hash,"scenario":result.scenario}
 if previous!=preview_geometry:map_canvas.fit()
 name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
 map_canvas.load_preview(packet,result.raw)
 if not keep_object.is_empty():
  asset_seat=clampi(int(keep_object.palette_owner),0,model.config.seats.size()-1)
  move_selection=Relocate.make_token(validated.scenario,str(keep_object.layer),keep_object.anchor,model.revision,validated.hash)
  if not move_selection.is_empty():
   move_mode="select";move_notice=str(keep_object.get("notice","Moved. Select another item or Move again."))
   if not model.v3():v2_place_armed=false
 build_sidebar()
 var repeating=not repeat_region.is_empty() and is_instance_valid(region_panel) and region_panel.restore_repeat(repeat_region)
 if not repeat_region.is_empty() and not repeating:set_paint_mode(0)
 refresh_v2_panels();refresh_controls()
 set_notice(message+(" · source kept; pick next destination" if repeating else "")+(" · undo restores the previous draft" if model.revision!=previous_revision else " · same draft")+" · "+str(packet.hash).left(12),GOOD)
func trigger_scope_current():
 return is_instance_valid(trigger_panel) and not setup_locked() and trigger_scope.get("panel_id",-1)==trigger_panel.get_instance_id() and trigger_scope.get("rev",-1)==model.revision and trigger_scope.get("geometry",[])==geometry() and trigger_scope.get("raster",[])==raster_key()
func trigger_geometry_notice(message):
 if not is_instance_valid(trigger_panel):return
 trigger_panel.set_validator_available(false)
 trigger_panel.backend_notice=message
 trigger_panel._refresh_status()
func open_triggers():
 if not model.v2() or draft_locked() or is_instance_valid(trigger_panel):return
 # Pause the separate catalog turntable before the main world can be borrowed.
 if is_instance_valid(object_panel):object_panel.set_preview_paused(true)
 trigger_panel=Triggers.new();add_child(trigger_panel);trigger_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 map_canvas.set_trigger_modal(true)
 trigger_scope={"panel_id":trigger_panel.get_instance_id(),"rev":model.revision,"geometry":geometry().duplicate(true),"raster":raster_key().duplicate(true)}
 trigger_panel.set_map_scope_guard(trigger_scope_current)
 var current=model.config.get("triggers")
 # A rejected map/seat change can leave model.n and the raster from the
 # last successful draft. Never validate an existing regional document
 # against those stale dimensions; establish the exact current edge.
 var needs_geometry=model.v5() and current is Dictionary and (current.get("version")==3 or current.get("version")==4) and not is_valid()
 var region_geometry={"edge":0 if needs_geometry else model.n}
 if is_valid():
  var snapshot=batch_preview_snapshot()
  region_geometry.merge({"raw":snapshot.raw,"packet":snapshot.packet,"document":snapshot.document,"palette":g.db.get("colors",[]),"hash":validated.hash},true)
 trigger_panel.setup(current.duplicate(true) if current is Dictionary else {},model.config.seats.size(),int(model.config.version),region_geometry)
 trigger_panel.set_validator_available(not needs_geometry)
 if is_valid():borrow_trigger_world(map_canvas.latest_world_packet,map_canvas.latest_world_bytes)
 trigger_panel.validate_requested.connect(func(raw,seats,local_id):
  if not trigger_scope_current():
   trigger_panel.reject_validation(int(local_id),"Scenario changed; close and reopen Objectives & triggers.");return
  var id=send_packet("scenario_triggers_validate","trigger_validate",{"document":raw,"seatCount":seats,"scenarioVersion":int(model.config.version),"mapEdge":trigger_panel.map_edge},model.revision)
  pending[id].trigger_local=int(local_id);pending[id].panel_id=trigger_panel.get_instance_id())
 trigger_panel.close_requested.connect(close_triggers)
 if needs_geometry:
  # This is a local authoring preview only, not a candidate to adopt.
  # Removing triggers breaks the circular validation dependency and keeps
  # every other authored object/settings/rule exactly as supplied.
  var detached=model.serialized();detached.triggers=null
  var id=send_packet("scenario_preview","trigger_geometry",{"scenario":detached},model.revision)
  pending[id].panel_id=trigger_panel.get_instance_id()
  pending[id].scope=trigger_scope.duplicate(true)
  trigger_geometry_notice("Checking current map dimensions… Original objectives and regions are retained read-only.")
func borrow_trigger_world(packet:Dictionary,bytes:PackedByteArray):
 if not trigger_scope_current() or not trigger_panel._map_ready():return
 map_canvas.borrow_world(trigger_panel.region_picker,packet,bytes)
 trigger_panel.refresh_world_mode()
func receive_trigger_geometry(p,req):
 if not is_instance_valid(trigger_panel) or trigger_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
 if req.get("scope",{})!=trigger_scope or not trigger_scope_current():
  trigger_geometry_notice("Current scenario changed. Original objectives and regions are retained; close and reopen to verify dimensions.");return
 var result=validated_packet(p);var edge=int(p.get("n",0))
 if result.is_empty() or edge<184 or edge>448 or edge%8!=0 or float(edge)!=float(p.get("n",0)) or result.scenario.get("triggers","missing")!=null or result.scenario.template.map!=model.config.template.map or result.scenario.template.size!=model.config.template.size or result.scenario.seats.size()!=model.config.seats.size():
  trigger_geometry_notice("Current map dimensions could not be verified. Original objectives and regions are retained read-only; restore valid map settings and reopen. "+str(p.get("error","")).left(180));return
 var raster={}
 for key in ["bases","nodes","oilFields","authoredSites","authoredUnits","authoredBerths","authoredRegions"]:raster[key]=p.get(key,[])
 if p.has("surfaceMask"):raster.surfaceMask=p.surfaceMask
 # The verified dimensions/raster belong only to this panel. The original
 # model, history, validation digest and canvas are not adopted/modified.
 trigger_panel.setup(model.config.triggers.duplicate(true),model.config.seats.size(),int(model.config.version),{"edge":edge,"raw":result.raw,"packet":raster,"document":result.scenario,"palette":g.db.get("colors",[]),"hash":p.hash})
 trigger_panel.set_validator_available(true)
 borrow_trigger_world({"n":edge,"map":p.get("map",-1),"biome":p.get("biome",""),"hash":p.hash,"editorVisual":p.get("editorVisual"),"surfaceMask":p.get("surfaceMask","")},result.raw)
func close_triggers():
 if not is_instance_valid(trigger_panel):return
 if not trigger_panel.is_locally_valid():ask("Objectives/triggers still have errors. Discard these unsaved changes?",func():finish_triggers(false));return
 if trigger_panel._json_dirty:ask("Discard unvalidated scratch JSON? Valid form changes will be applied.",func():finish_triggers(true));return
 finish_triggers(true)
func finish_triggers(apply):
 if not is_instance_valid(trigger_panel):return
 map_canvas.release_world()
 if apply and (not trigger_scope_current() or not trigger_panel.is_locally_valid()):
  set_notice("Current scenario changed or objectives need repair. Original draft retained.",WARN);apply=false
 if apply:
  var doc=trigger_panel.get_document();var c=model.config.duplicate(true)
  c.triggers=null if doc.get("objectives",[]).is_empty() and doc.get("triggers",[]).is_empty() else doc
  change_config(c,false)
 trigger_panel.hide();trigger_panel.queue_free();trigger_panel=null;trigger_scope.clear();map_canvas.set_trigger_modal(false)
 if is_instance_valid(object_panel):object_panel.set_preview_paused(object_preview_covered())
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
func geometry():
 var t=model.config.template.duplicate(true);t.erase("fairStarts")
 return [t,model.config.seats.map(func(s):return [int(s.team),s.get("start")])]
func setup_locked():return in_room() or import_pending!=0 or launch_pending!=0 or room_pending!=0 or room_canceling or playtest_hash!=""
func draft_locked():return setup_locked() or authoring_open() or move_request!=0
func change_config(c,_geometry=false):
 if draft_locked() or authoring_open():
  # A native signal can arrive during an async transition. Reject it and
  # restore the visible controls from the unchanged authoritative draft.
  name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
  build_sidebar.call_deferred()
  return
 if model.config_change(c):
  brush_notice="";schedule_preview();refresh_controls();refresh_v2_panels()
  if is_instance_valid(object_panel):request_catalog();refresh_object_panel()
func choose_local_surface_edges(value):
 if not g.set_terrain_edges(value):
  apply_local_surface_edges(g.terrain_edges)
  set_notice("Could not save local painted edges. Previous choice kept.",WARN)
 else:
  set_notice("Local painted edges: "+g.terrain_edges.capitalize()+". Scenario unchanged.",GOOD)
func apply_local_surface_edges(value):
 if is_instance_valid(surface_edge_picker):surface_edge_picker.select(SurfaceTerrain.EDGE_STYLES.find(value))
 if is_instance_valid(map_canvas) and is_instance_valid(map_canvas.world_view):map_canvas.world_view.set_surface_edges(value)
func shape_brush():
 if brush in Draft.TERRAIN:return brush
 if model.surface_brush(active_brush()):return active_brush()
 if brush=="erase" and (not model.v2() or erase_layer=="erase-terrain"):return "erase-terrain"
 return ""
func set_shape(kind):
 if kind not in Shapes.MODES or draft_locked():return
 map_canvas.cancel_shape()
 shape_tool=kind if kind=="freehand" or not shape_brush().is_empty() else "freehand"
 fill_mode=false
 refresh_brushes();map_canvas.queue_redraw()
func can_shape():
 return shape_tool!="freehand" and can_paint() and is_valid() and model.edit_mask.size()==model.n*model.n
func set_brush(k):
 map_canvas.cancel_shape()
 brush=k if (k in BRUSHES and (model.v2() or k in BRUSHES.slice(0,7))) or model.surface_brush(k) else "land"
 if not brush in Draft.TERRAIN and not model.surface_brush(active_brush()):fill_mode=false
 if shape_brush().is_empty():shape_tool="freehand"
 refresh_brushes();map_canvas.queue_redraw()
func single_item_erase():return active_brush() in ["erase-site","erase-unit"]
func refresh_brushes():
 if is_instance_valid(brush_size_picker):
  brush_size_picker.disabled=single_item_erase()
  brush_size_picker.tooltip_text="Single-item erase ignores brush size; other brushes keep your selected size." if single_item_erase() else ""
 for item in brush_buttons:item[0].set_pressed_no_signal(item[1]==brush)
 if is_instance_valid(fill_button):
  fill_button.disabled=(not brush in Draft.TERRAIN and not model.surface_brush(active_brush())) or not is_valid();fill_button.set_pressed_no_signal(fill_mode and not fill_button.disabled)
  fill_button.text="Fill connected appearance" if model.surface_brush(active_brush()) else "Fill connected terrain"
  fill_button.tooltip_text="Fill a connected authored appearance, including hidden appearance under water." if model.surface_brush(active_brush()) else "Fill only the connected terrain class from a validated current preview."
 if is_instance_valid(stock_spin):stock_spin.editable=brush in (Draft.V2_RESOURCES if model.v2() else Draft.RESOURCES)
 if is_instance_valid(shape_picker):
  shape_picker.disabled=shape_brush().is_empty()
  if shape_picker.selected!=Shapes.MODES.find(shape_tool):shape_picker.select(Shapes.MODES.find(shape_tool))
 if is_instance_valid(shape_hint):
  if single_item_erase():shape_hint.text="Click one authored site or unit to erase it. Dragging does not erase more items."
  elif shape_brush().is_empty():shape_hint.text="Shapes require land/water or Terrain-only erasure."
  elif fill_mode:shape_hint.text="Connected fill is active. B returns to freehand."
  elif shape_tool=="freehand":shape_hint.text="Freehand: continuous strokes. Choose a shape for precise layouts."
  elif not is_valid():shape_hint.text="Validate this draft before drawing the next shape."
  elif shape_tool=="rectangle":shape_hint.text="Drag inclusive tile corners. Brush width does not affect filled rectangles."
  elif shape_tool=="outline":shape_hint.text="Drag inclusive corners. Brush size is the inward outline thickness."
  else:shape_hint.text="Drag a straight strip at the chosen brush width. Release to apply."

func can_paint():return not authoring_open() and tab==0 and paint_mode==0 and model.n>0 and preview_geometry==geometry() and not draft_locked() and (not fill_mode or is_valid()) and (shape_tool=="freehand" or not shape_brush().is_empty() and is_valid() and model.edit_mask.size()==model.n*model.n)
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
 label_text+=" · %d%%"%roundi(map_canvas.display_zoom()*100.)
 canvas_hint.text=label_text
 var tip="Generated starts shown as numbered circles. Wheel zoom; right/middle drag pan. Red mask is the last validated restriction map."
 if model.in_bounds(p):
  tip+="\nTile %d,%d — %s · %s"%[p.x,p.y,model.effective(p,map_canvas.raw).capitalize(),"Editable" if model.paint_allowed(p,active_brush()) else "Protected/unavailable"]
  if model.v6():tip+="\nGround appearance: "+str(model.surfaces.get(p,"Map/local default")).replace("_"," ").capitalize()+(" (hidden by water)" if model.effective(p,map_canvas.raw)!="land" else "")
  if model.resources.has(p):tip+="\nAuthored %s: %d stock"%model.resources[p]
  if model.v4() and model.berths.has(p):tip+="\nAuthored facility: %d occupied berth(s)"%model.berths[p].size()
  if model.v3() and model.units.has(p):
   var value=model.units[p]
   tip+="\nAuthored %s · Seat %d"%[str(g.db.types.get(value[1],{}).get("name",value[1])),int(value[0])+1]
   if value.size()>2 and value[2]!=null:tip+=" · Group %d"%int(value[2])
   if model.v7() and value.size()==4 and value[1]=="worker":tip+=" · Initial facing "+["East","South","West","North"][int(value[3])]
 canvas_hint.tooltip_text=tip
func confirm_clear():
 if draft_locked():return
 # The clear action removes every authored map layer, not just the paint tab's
 # terrain and resources. Tell the player exactly what this revision contains.
 map_canvas.finish_gesture()
 var revision=model.revision
 var counts="Terrain cells: %d  |  Resource additions: %d"%[model.terrain.size(),model.resources.size()]
 if model.v2():
  counts+="\nGenerated resource removals: %d  |  Sites: %d  |  Units: %d"%[model.removals.size(),model.sites.size(),model.units.size()]
  if model.v4():counts+="\nFacility berths: %d"%model.berth_count()
 if model.v6():counts+="\nSurface cells: %d"%model.surfaces.size()
 var keep="The template, player settings and rules stay."
 if model.v2():keep="The template, custom starts, player settings, rules and objectives/triggers stay."
 ask("Clear ALL authored map edits?\n"+counts+"\n\n"+keep+" One Undo restores the cleared edits.",func():
  if draft_locked() or model.revision!=revision or model.painting:return
  if model.clear_edits():schedule_preview();map_canvas.dirty_overlay=true;map_canvas.update_overlay();map_canvas.queue_redraw())
func undo():
 if draft_locked():return
 map_canvas.finish_gesture()
 if model.undo():after_history()
func redo():
 if draft_locked():return
 map_canvas.finish_gesture()
 if model.redo():after_history()
func after_history():
 cancel_object()
 if model.edit_mask.is_empty():preview_geometry=[];preview_raster_key=[]
 brush_notice="";start_placing.clear();start_notice=""
 if not model.v2():paint_mode=0;if not brush in BRUSHES.slice(0,7):brush="land"
 if not model.v4() and erase_layer=="erase-berth":erase_layer="erase"
 if not model.v6():
  if brush in Draft.SURFACE_BRUSHES:brush="land";shape_tool="freehand";fill_mode=false
  if erase_layer=="erase-surface":erase_layer="erase"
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
 if in_room() or stopped or move_request:return
 if model.painting and not importing:preview_due=.2;return
 var raw=model.serialized() if candidate==null else candidate
 if (raw if raw is String else JSON.stringify(raw)).to_utf8_buffer().size()>Draft.MAX_BYTES:set_notice("Scenario exceeds 512 KiB. Undo or remove some edits.",WARN);return
 var id=send_packet("scenario_preview","import_preview" if importing else "preview",{"scenario":raw},model.revision)
 if importing:import_pending=id;pending[id].expected_hash=expected_hash
 else:latest_preview=id;requested_geometry=geometry()
 set_notice("Validating imported file…" if importing else "Checking generated terrain, resources and playable rules…",MUTED)
 refresh_controls()
func validate_now():
 if move_request:return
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
  if mask.count(0)+mask.count(1)!=mask.size():return {}
  masks.append(mask)
 var removal=PackedByteArray()
 if int(parsed.scenario.version)>=Draft.VERSION2:
  var encoded_removal=p.get("removalMask","")
  if not encoded_removal is String or encoded_removal.length()>ceili(edge*edge*4./3.)+4:return {}
  removal=Marshalls.base64_to_raw(encoded_removal)
  if removal.size()!=edge*edge:return {}
  if removal.count(0)+removal.count(1)+removal.count(2)+removal.count(3)+removal.count(4)!=removal.size():return {}
  if not p.get("oilFields",[]) is Array or not p.get("authoredSites",[]) is Array or not p.get("authoredUnits",[]) is Array or not p.get("fairness",{}) is Dictionary:return {}
 if int(parsed.scenario.version)>=Draft.VERSION4 and not p.get("authoredBerths") is Array:return {}
 if int(parsed.scenario.version)>=Draft.VERSION5 and not p.get("authoredRegions") is Array:return {}
 if not SurfaceTerrain.valid_surface_packet(p,parsed.scenario,edge):return {}
 return {"scenario":parsed.scenario,"raw":raw,"edit":masks[0],"resource":masks[1],"removal":removal}
func receive(p):
 var id=int(p.get("requestId",-1))
 if not pending.has(id):return
 var req=pending[id];pending.erase(id)
 match req.kind:
  "object_move":receive_relocation(p,req,id)
  "lint":
   receive_playability(p,req,id)
  "preview","import_preview":
   var importing=req.kind=="import_preview"
   if importing:
    if id!=import_pending:return
    import_pending=0
    if int(req.rev)!=model.revision:set_notice("Import response was stale; current draft unchanged.",WARN);refresh_controls();return
    if req.get("expected_hash","")!="" and p.get("hash")!=req.expected_hash:set_notice("File digest mismatch; current draft unchanged. Ask the host for the exact matching JSON." if tab==3 else "Saved-file digest mismatch; current draft unchanged.",WARN);refresh_controls();return
   elif id!=latest_preview or int(req.rev)!=model.revision or model.painting or import_pending:return
   var result=validated_packet(p)
   if result.is_empty():
    var error=str(p.get("error","Invalid scenario preview from match service. Try Validate."))
    if not importing:
     validated={};preview_error=error;preview_error_revision=int(req.rev)
    set_notice(error,WARN);start_notice=notice;refresh_controls();refresh_v2_panels();return
   clear_preview_error()
   if importing:
    reset_object_mode();model.load_canonical(result.scenario,int(p.n));saved_hash=p.hash;saved_canonical=p.canonical;brush_notice="";start_placing.clear();start_notice="";paint_mode=0;shape_tool="freehand";fill_mode=false
    if not brush in BRUSHES and not model.surface_brush(brush) or not model.v2() and not brush in BRUSHES.slice(0,7):brush="land"
    name_box.set_block_signals(true);name_box.text=model.config.name;name_box.set_block_signals(false)
    preview_due=-1.;map_canvas.fit();build_sidebar()
   else:model.n=int(p.n)
   preview_geometry=geometry();preview_raster_key=raster_key()
   fairness_report=p.get("fairness",{}).duplicate(true) if model.v2() else {}
   model.set_masks(result.edit,result.resource,result.removal)
   validated={"rev":model.revision,"canonical":p.canonical,"hash":p.hash,"scenario":result.scenario}
   map_canvas.load_preview(p,result.raw)
   set_notice(("Imported and validated" if importing else "Validated")+" · "+str(model.n)+" × "+str(model.n)+" · "+str(model.terrain.size())+" terrain cells · "+(str(model.surfaces.size())+" appearance cells · " if model.v6() else "")+str(model.resources.size())+" resource additions · "+str(p.hash).left(12)+( " · "+brush_notice if brush_notice else ""),GOOD)
   cursor_feedback(Vector2i(-1,-1));refresh_v2_panels()
  "palette":
   if id!=catalog_request:return
   catalog_request=0
   if req.get("scope",[])!=current_catalog_scope():return
   if not p.get("ok",false) or p.get("version")!=req.scope[0] or not p.get("sites") is Array or not p.get("units") is Array or (req.scope[0]>=4 and not p.get("berths") is Array) or p.sites.size()+p.units.size()+p.get("berths",[]).size()>128:
    catalog_scope=[];catalog_entries=[];catalog_notice=str(p.get("error","Invalid roster palette. Refresh roster to retry."));refresh_object_panel();return
   var entries=[]
   for layer in (["site","unit","berth"] if req.scope[0]>=4 else ["site","unit"]):
    for row in p.sites if layer=="site" else p.units if layer=="unit" else p.berths:
     if row is Dictionary:
      var entry=row.duplicate(true);entry.layer=layer
      if Objects._valid_entry(entry,req.scope[0]):entries.append(entry)
   catalog_entries=entries;catalog_scope=req.scope.duplicate();object_icon_scope=[];catalog_limits=p.get("limitations",[]) if p.get("limitations") is Array else [];catalog_notice=""
   refresh_object_panel()
  "region_preview":
   if not region_active() or region_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
   var local=int(req.local_revision)
   if req.rev!=model.revision or not is_valid() or req.base_hash!=validated.hash or local!=region_panel.revision:region_panel.reject(local,"Current draft or selection changed. Preview again.");return
   var result=validated_packet(p)
   if result.is_empty() or p.get("action")!="apply" or p.get("baseHash")!=req.base_hash or p.get("operationCount")!=1 or result.scenario.version!=model.config.version:
    region_panel.reject(local,str(p.get("error","Invalid region preview response.")));return
   var paint_count=0
   for run in result.scenario.terrain:paint_count+=int(run[2])
   var delta={"terrain":paint_count-model.terrain.size(),"resources":result.scenario.resources.size()-model.resources.size(),"sites":result.scenario.get("sites",[]).size()-model.sites.size(),"units":result.scenario.get("units",[]).size()-model.units.size()}
   if model.v6():
    var surface_count=0
    for run in result.scenario.surfaces:surface_count+=int(run[2])
    delta.surfaces=surface_count-model.surfaces.size()
   if region_panel.show_result(local,p.hash,result.raw,int(p.n),delta,p,result.scenario,g.db.get("colors",[]),req.base_preview):region_candidate={"packet":p.duplicate(true),"result":result,"base_hash":req.base_hash,"rev":req.rev,"local_revision":local}
  "batch_preview":
   if not is_instance_valid(batch_panel) or batch_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
   var local=int(req.local_revision)
   if req.rev!=model.revision or not is_valid() or req.base_hash!=validated.hash or local!=batch_panel.revision:batch_panel.reject(local,"Current draft changed. Preview again.");return
   var result=validated_packet(p)
   var count=p.get("operationCount",0)
   if result.is_empty() or p.get("action")!="apply" or p.get("baseHash")!=req.base_hash or result.scenario.version!=model.config.version or not (count is int or count is float) or not is_finite(count) or count!=floor(count) or count<1 or count>256:
    var stage=str(p.get("stage",""));var index=p.get("operationIndex")
    batch_panel.reject(local,("Operation %d: "%(int(index)+1) if index!=null else stage.capitalize()+": " if not stage.is_empty() else "")+str(p.get("error","Invalid authoritative batch response.")));return
   if batch_panel.show_result(local,p.hash,result.scenario,result.raw,int(p.n),int(p.get("operationCount",0)),p,g.db.get("colors",[])):
    batch_candidate={"packet":p.duplicate(true),"result":result,"base_hash":req.base_hash,"rev":req.rev,"local_revision":local}
  "templates":
   if not is_instance_valid(template_panel) or template_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
   if p.get("ok",false) and p.get("action")=="templates" and p.get("templates") is Array:template_panel.setup(p.templates)
   else:template_panel.set_notice(str(p.get("error","Could not load templates.")),WARN)
  "template_options":
   if not is_instance_valid(template_panel) or template_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
   var local=int(req.local_revision);var template_id=str(req.template_id)
   if req.rev!=model.revision or local!=template_panel.revision or template_id!=template_panel.choice:return
   if p.get("ok",false) and p.get("action")=="template_options" and p.get("id")==template_id:template_panel.show_options(template_id,local,p)
   else:template_panel.reject_options(template_id,local,str(p.get("error","Invalid template settings.")))
  "template_preview","template_configure":
   if not is_instance_valid(template_panel) or template_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
   var local=int(req.local_revision);var template_id=str(req.template_id)
   if req.rev!=model.revision or local!=template_panel.revision or template_id!=template_panel.choice:template_panel.reject(template_id,local,"Current draft changed. Preview again.");return
   var result=validated_packet(p)
   var configured=req.kind=="template_configure"
   if result.is_empty() or p.get("action")!=("template_configure" if configured else "template") or p.get("id")!=template_id:template_panel.reject(template_id,local,str(p.get("error","Invalid template preview.")));return
   if configured:
    var reply=p.get("parameters")
    var expected:Dictionary=req.parameters
    if not reply is Dictionary or reply.size()!=expected.size() or not good_hash(p.get("baseTemplateHash")) or not expected.keys().all(func(k):return reply.has(k) and template_panel.parameter_panel.same(reply[k],expected[k])):template_panel.reject(template_id,local,"Returned configured settings do not match the requested values.");return
   if template_panel.show_result(template_id,local,p.hash,result.scenario,result.raw,int(p.n),p.get("fairness",{}),p,g.db.get("colors",[])):
    template_candidate={"packet":p.duplicate(true),"result":result,"template_id":template_id,"rev":req.rev,"local_revision":local}
  "revision_compare":receive_compare(p,req)
  "trigger_geometry":receive_trigger_geometry(p,req)
  "trigger_validate":
   if not is_instance_valid(trigger_panel) or trigger_panel.get_instance_id()!=int(req.get("panel_id",-1)):return
   if not trigger_scope_current() or int(req.rev)!=model.revision:
    trigger_panel.reject_validation(int(req.trigger_local),"Scenario changed; close and reopen Objectives & triggers.");return
   var local_id=int(req.trigger_local)
   if p.get("ok",false) and p.get("document") is Dictionary and p.get("canonical") is String and good_hash(p.get("hash")) and p.canonical.sha256_text()==p.hash:trigger_panel.apply_validated_document(p.document,local_id,p.hash)
   else:trigger_panel.reject_validation(local_id,str(p.get("error","Invalid trigger validation reply")))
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
  "room_cancel_check":
   if id!=room_pending or not room_canceling:return
   room_pending=0
   var report=p.get("lobby",{})
   if p.get("ok",false) and report is Dictionary and report.has("rooms") and not report.has("room"):
    lobby=report;room_canceling=false
    set_notice("Room request canceled. Your draft and history are unchanged.",GOOD)
    if tab==3:build_rooms()
   else:room_cancel_due=.6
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
func membership_request(req):
 return req.get("kind","")=="cache_join" or req.get("kind","")=="room" and req.get("room_action","") in ["create","join"]
func cancel_room_membership(id,req={},timed_out=false):
 # A delayed confirmation must never leave an already known room or cancel
 # a different request. Only the original pending membership is eligible.
 if id!=room_pending or in_room():
  set_notice("Room request already finished. Use Leave if the room opened. Your draft stays here.",WARN)
  return
 var current=req if timed_out else pending.get(id,{})
 if not membership_request(current):return
 pending.erase(id);room_pending=0
 if current.kind=="cache_join":
  set_notice("Join preparation timed out. Draft unchanged." if timed_out else "Join preparation canceled. Draft unchanged.",WARN)
 else:
  # The existing bridge reset invalidates the generation and leaves a
  # known or late-created/joined lobby. Do not reset any known active room.
  g.send({"op":"reset"})
  room_canceling=true;room_cancel_due=.25;room_cancel_until=Time.get_ticks_msec()+20000
  set_notice("Room request timed out; canceling… Draft unchanged." if timed_out else "Canceling room request… Draft unchanged.",WARN)
 refresh_controls()
func request_back():
 if move_request:cancel_relocation_user();return
 if relocation_active():clear_relocation(false)
 if authoring_open():return
 if room_canceling:set_notice("Waiting for room cancellation. Your draft stays here.",WARN);return
 if room_pending and not in_room() and membership_request(pending.get(room_pending,{})):
  var id=room_pending
  ask("Cancel the pending scenario room request? The editor and unsaved draft stay open.",func():cancel_room_membership(id))
  return
 if playtest_hash!="":set_notice("Playtest starting; return to this editor from the match menu.",WARN);return
 if launch_pending:set_notice("Playtest is starting. Wait for the match service.",WARN);return
 if in_room():set_notice("Leave the scenario room before closing the editor.",WARN);select_tab(3);return
 if is_dirty() and (model.revision>1 or not model.terrain.is_empty() or not model.resources.is_empty()):ask("Leave without saving this scenario draft?",close)
 else:close()
func close():
 # An ordinary unsaved-draft confirmation must not close a room that
 # became known or a cancellation that began while the dialog was open.
 if in_room() or room_canceling or room_pending and membership_request(pending.get(room_pending,{})):request_back();return
 clear_relocation(false);stopped=true;g.close_scenario_editor()
func refresh_controls():
 if not is_instance_valid(save_button):return
 if is_instance_valid(map_canvas):map_canvas.clear_relocation_visual_if_stale()
 if relocation_active() and (not relocation_workspace() or not is_valid() or not move_selection.is_empty() and not relocation_token_current()):clear_relocation(false)
 refresh_status_notice()
 var good=is_valid() and not draft_locked() and not region_busy()
 version_button.text="V%d ▾"%int(model.config.version)
 version_button.disabled=draft_locked()
 back.disabled=authoring_open()
 back.tooltip_text="Cancel pending object move. Draft remains unchanged." if move_request else "Waiting for room cancellation. Draft stays open." if room_canceling else "Cancel the pending room request without closing this draft." if room_pending and not in_room() and membership_request(pending.get(room_pending,{})) else "Leave the editor. Unsaved changes require confirmation."
 validation_badge.disabled=not is_valid()
 validation_badge.text="Copy digest" if is_valid() else "Checking…" if model.painting or pending.has(latest_preview) or import_pending else "Not validated"
 validation_badge.tooltip_text="SHA-256: "+str(validated.hash)+"\nClick to copy the exact canonical scenario digest." if is_valid() else current_preview_error() if not current_preview_error().is_empty() else notice
 save_button.disabled=not good;export_button.disabled=not good;play_button.disabled=not good;watch_button.disabled=not good;host_button.disabled=not good or human_count()<2
 host_button.tooltip_text="Create an online scenario room using the exact validated file. At least two human seats are required."
 if is_instance_valid(compare_open_button):compare_open_button.disabled=not good
 import_button.disabled=draft_locked()
 library_button.disabled=draft_locked()
 validate_button.disabled=draft_locked() or model.painting
 name_box.editable=not draft_locked()
 refresh_workspace()
 if is_instance_valid(teams_panel) and (teams_panel.revision!=model.revision or teams_panel.locked!=draft_locked()):refresh_teams()
 var lock_side=draft_locked() and tab!=3
 sidebar_guard.visible=lock_side
 if lock_side and not last_locked:
  var focus=get_viewport().gui_get_focus_owner()
  if is_instance_valid(focus) and sidebar.is_ancestor_of(focus):focus.release_focus()
 last_locked=lock_side
 if is_instance_valid(undo_button):undo_button.disabled=model.past.is_empty() or draft_locked()
 if is_instance_valid(redo_button):redo_button.disabled=model.future.is_empty() or draft_locked()
 if is_instance_valid(asset_count_label):asset_count_label.text="Authored sites: %d / %d · units: %d / %d"%[model.sites.size(),Draft.MAX_SITES,model.units.size(),Draft.MAX_UNITS]
 refresh_brushes();refresh_object_panel();refresh_v2_relocation();refresh_room_browser();refresh_region_panel();refresh_playability();refresh_navigation()
func safe_name():
 var result=""
 for ch in str(model.config.name).to_lower():
  if ch in "abcdefghijklmnopqrstuvwxyz0123456789":result+=ch
  elif ch in " -_" and not result.ends_with("-"):result+="-"
 return result.strip_edges().trim_suffix("-").left(48) if result.strip_edges().trim_suffix("-")!="" else "scenario"
func write_file(path,replace_existing=true):
 save_warning=""
 if authoring_open() or region_busy() or move_request:return false
 if playtest_hash!="":return false
 if not is_valid():set_notice("Validate the current draft before saving.",WARN);return false
 var result=FileWriter.write_exact(path,validated.canonical,validated.hash,Draft.MAX_BYTES,replace_existing)
 if not result.ok:set_notice(str(result.error),WARN);return false
 saved_hash=validated.hash;saved_canonical=validated.canonical
 save_warning=str(result.get("warning",""))
 set_notice("Saved exact validated scenario: "+path+(" · "+save_warning if not save_warning.is_empty() else ""),WARN if not save_warning.is_empty() else GOOD);return true
func save_local():
 if draft_locked() or not is_valid() or region_busy():return
 var folder="user://scenarios"
 var local=DirAccess.open("user://")
 if local==null or local.is_link("scenarios"):set_notice("Local scenario library is unavailable or linked.",WARN);return
 if DirAccess.make_dir_recursive_absolute(folder)!=OK:set_notice("Could not create local scenario library.",WARN);return
 var path=folder+"/"+safe_name()+"-"+validated.hash.left(16)+".json"
 if not FileWriter.available_exact(path,validated.canonical,Draft.MAX_BYTES):path=folder+"/"+safe_name()+"-"+validated.hash+".json"
 if not FileWriter.available_exact(path,validated.canonical,Draft.MAX_BYTES):set_notice("File name conflict; use Export JSON to choose a new file.",WARN);return
 write_file(path,false)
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
func choose_import_file(expected_hash="",code=""):
 dialog_import_hash=expected_hash;dialog_export_hash="";dialog_room_code=code
 file_dialog.file_mode=FileDialog.FILE_MODE_OPEN_FILE;file_dialog.title="Import exact matching scenario JSON" if good_hash(expected_hash) else "Import scenario JSON";file_dialog.popup_centered_ratio(.75)
func open_export(expected_hash=""):
 if authoring_open() or region_busy() or move_request or setup_locked() and not in_room() or in_room() and expected_hash=="":return
 if playtest_hash!="" or not is_valid():return
 if expected_hash!="" and not matches_locked_room(expected_hash):set_notice("The locked scenario digest changed. Export canceled.",WARN);return
 dialog_export_hash=expected_hash;dialog_import_hash="";dialog_room_code=""
 file_dialog.file_mode=FileDialog.FILE_MODE_SAVE_FILE;file_dialog.title="Export exact scenario JSON";file_dialog.current_file=safe_name()+".json";file_dialog.popup_centered_ratio(.75)
func file_selected(path):
 var expected_import=dialog_import_hash;var expected_export=dialog_export_hash;var expected_code=dialog_room_code
 dialog_import_hash="";dialog_export_hash="";dialog_room_code=""
 if file_dialog.file_mode==FileDialog.FILE_MODE_SAVE_FILE:
  if expected_export!="" and not matches_locked_room(expected_export):set_notice("The locked scenario digest changed. Export canceled.",WARN);return
  if write_file(path) and expected_export!="":set_notice("Exported exact room JSON. Share this file and the room code with friends."+(" · "+save_warning if not save_warning.is_empty() else ""),WARN if not save_warning.is_empty() else GOOD)
  return
 if expected_code!="" and (draft_locked() or not is_instance_valid(room_code) or normalized_code(room_code.text)!=expected_code or room_digest(listed_room(expected_code))!=expected_import):set_notice("Room selection changed. Choose its exact file again.",WARN);return
 import_path(path,expected_import,expected_code=="")
func import_path(path,expected_hash="",require_raw_match=true):
 var f=FileAccess.open(path,FileAccess.READ)
 if not f:set_notice("Cannot read scenario file.",WARN);return
 if f.get_length()>Draft.MAX_BYTES:f.close();set_notice("Scenario file exceeds the 512 KiB limit.",WARN);return
 var text=f.get_as_text();f.close();import_text(text,expected_hash,require_raw_match)
func import_text(text,expected_hash="",require_raw_match=true):
 if draft_locked():return
 if expected_hash!="" and (not good_hash(expected_hash) or require_raw_match and text.sha256_text()!=expected_hash):set_notice("Saved-file digest mismatch; current draft unchanged.",WARN);return
 var parsed=Draft.parse_text(text)
 if not parsed.ok:set_notice(parsed.error,WARN);return
 preview_due=-1.;request_preview(text,true,expected_hash)
func playtest(viewing):
 if region_busy() or not is_valid() or draft_locked():return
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
 clear_relocation(false)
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
 apply_local_surface_edges(g.terrain_edges)
 refresh_controls()
 set_notice("Back from playtest · draft and undo history preserved.",GOOD)
func in_room():return lobby.get("room",{}) is Dictionary and not lobby.get("room",{}).is_empty()
func host_room():
 if region_busy() or draft_locked() or not is_valid() or human_count()<2 or in_room() or room_pending:return
 select_tab(3,false)
 room_request("create",{"scenario":validated.canonical})
func room_request(action,args={}):
 if room_pending or stopped or room_canceling or move_request:return
 var raw={"action":action,"name":g.profile.name,"args":args.duplicate(true)}
 for k in args:raw[k]=args[k]
 room_pending=send_packet("scenario_room","room",raw,model.revision)
 pending[room_pending].room_action=action
 room_poll=1.6
 if action!="poll":set_notice("Scenario room: "+action+"…",MUTED)
 refresh_controls()
func join_code(code):
 code=str(code).strip_edges().to_upper()
 if code=="" or room_pending or room_canceling:return
 if not is_valid():set_notice("Import and validate the exact matching scenario JSON before joining a scenario room.",WARN);return
 for listed in lobby.get("rooms",[]):
  if str(listed.get("code",""))!=code:continue
  if listed.get("digestPending",false):set_notice("Host has not announced the full digest yet. Refresh rooms and retry.",WARN);return
  if good_hash(listed.get("hash","")) and listed.hash!=validated.hash:
   set_notice("This room requires a different exact scenario ("+str(listed.hash).left(12)+"). Import its file before joining.",WARN);return
 room_pending=send_packet("scenario_import","cache_join",{"scenario":validated.canonical},model.revision)
 pending[room_pending].code=code
 set_notice("Importing exact scenario digest before joining…",MUTED);refresh_controls()
func normalized_code(value):return str(value).strip_edges().to_upper()
func listed_room(code):
 for r in lobby.get("rooms",[]):
  if normalized_code(r.get("code",""))==normalized_code(code):return r
 return {}
func room_digest(r):return str(r.get("hash",r.get("scenarioHash","")))
func matches_locked_room(expected_hash):
 return in_room() and is_valid() and good_hash(expected_hash) and validated.hash==expected_hash and room_digest(lobby.room)==expected_hash
func room_version(r):return int(r.get("scenarioVersion",1))
func room_file_status(r):
 if r.get("digestPending",false) or not good_hash(room_digest(r)):return "Awaiting host digest"
 if is_valid() and room_digest(r)==validated.hash:return "Matching file"
 return "Import exact file"
func set_room_code(value):
 if draft_locked():return
 typed_room_code=str(value)
 if is_instance_valid(room_code) and room_code.text!=typed_room_code:room_code.text=typed_room_code
 refresh_room_browser()
func refresh_room_browser():
 if tab!=3 or in_room() or not is_instance_valid(room_list) or not is_instance_valid(room_details) or not is_instance_valid(room_code):return
 var code=normalized_code(room_code.text);var valid_hash=str(validated.hash) if is_valid() else "";var locked=draft_locked()
 var state_key=[code,valid_hash,locked]
 if state_key==room_browser_state:return
 room_browser_state=state_key
 var r=listed_room(code);var required=room_digest(r);var exact=good_hash(required) and valid_hash==required
 room_code.editable=not locked
 for i in room_codes.size():room_list.set_item_selectable(i,not locked)
 # Keep the actual text unchanged on refresh; derive selection from its stable code.
 var index=room_codes.find(code)
 if index<0:room_list.deselect_all()
 elif not locked and not room_list.is_selected(index):room_list.select(index)
 for i in room_codes.size():
  var entry=listed_room(room_codes[i])
  if entry.is_empty():continue
  room_list.set_item_text(i,"%s · %s · V%d · %s"%[entry.get("name","Scenario"),room_codes[i],room_version(entry),room_file_status(entry)])
  room_list.set_item_tooltip(i,"Required SHA256: "+room_digest(entry) if good_hash(room_digest(entry)) else "Waiting for the host to announce the exact file digest.")
 room_join_button.disabled=locked or code.is_empty() or not is_valid() or (not r.is_empty() and not exact)
 room_join_button.tooltip_text="Join using the exact validated scenario and selected room code."
 room_import_button.disabled=locked or r.is_empty() or not good_hash(required) or exact
 if r.is_empty():
  room_details.text="Choose a room or enter its code. Import the JSON your host sent, then join explicitly. Refresh to find its exact digest."
 elif not good_hash(required):
  room_details.text="V%d · Waiting for host's full SHA256. Refresh rooms before importing or joining."%room_version(r)
 elif exact:
  room_details.text="V%d · Exact file matches. Select Join by code when ready.\nSHA256: %s"%[room_version(r),required]
 else:
  room_details.text="V%d · Import the host's exact file. A mismatched file will not replace your draft.\nSHA256: %s"%[room_version(r),required]
 room_details.tooltip_text=room_details.text
func open_matching_room_import():
 if draft_locked() or in_room() or not is_instance_valid(room_code):return
 var code=normalized_code(room_code.text);var r=listed_room(code);var required=room_digest(r)
 if not good_hash(required):set_notice("Select a room with an announced full SHA256 first.",WARN);return
 if is_valid() and validated.hash==required:set_notice("The exact file already matches. Join when ready.",GOOD);return
 var open=func():
  # A room refresh can replace the selected listing while the confirmation is open.
  # Keep the requested immutable hash, never silently substitute another room's file.
  if draft_locked() or not is_instance_valid(room_code) or code!=normalized_code(room_code.text) or room_digest(listed_room(code))!=required:set_notice("Room selection changed. Choose its exact file again.",WARN);return
  choose_import_file(required,code)
 if is_dirty() and model.revision>1:ask("Import the exact file for room %s? Your draft changes only if the complete SHA256 matches. It will not join automatically."%code,func():open.call_deferred())
 else:open.call()
func build_rooms():
 if not is_instance_valid(room_panel):return
 if is_instance_valid(room_code):typed_room_code=room_code.text
 if is_instance_valid(room_content):room_panel.remove_child(room_content);room_content.queue_free()
 room_code=null;room_list=null;room_details=null;room_join_button=null;room_import_button=null;room_browser_state=[]
 room_content=VBoxContainer.new();room_content.add_theme_constant_override("separation",7);room_panel.add_child(room_content);put(room_content,14,10,room_panel.size.x-28,room_panel.size.y-20)
 var title=make_label(room_content,"Locked scenario room" if in_room() else "Scenario rooms",22,GOLD,TITLE);title.custom_minimum_size.y=32
 if in_room():
  var r=lobby.room;var id=int(lobby.get("seat",0));var members=r.get("players",[]);var required=room_digest(r)
  var room_name=make_label(room_content,"%s · V%d · Code %s"%[r.get("name",model.config.name),room_version(r),r.get("code","")],16);room_name.tooltip_text=room_name.text
  var share=make_label(room_content,"1. Export the matching JSON and send it to friends.  2. Share the room code. Everyone imports the same file before joining.",13,MUTED);share.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;share.custom_minimum_size.y=35
  var hash_label=make_label(room_content,"SHA256: "+required,12,MUTED);hash_label.tooltip_text=required
  var share_actions=HBoxContainer.new();room_content.add_child(share_actions)
  var export_file=make_button(share_actions,"Export matching JSON",open_export.bind(required),true);export_file.disabled=not matches_locked_room(required);export_file.tooltip_text="Save the exact locked canonical JSON without leaving this room. No draft settings change."
  var copy=make_button(share_actions,"Copy code",func():DisplayServer.clipboard_set(str(r.get("code",""))));copy.tooltip_text="Share this room code separately from the JSON file."
  var copy_hash=make_button(share_actions,"Copy full SHA256",func():DisplayServer.clipboard_set(required));copy_hash.disabled=not good_hash(required);copy_hash.tooltip_text=required
  for item in share_actions.get_children():item.size_flags_horizontal=Control.SIZE_EXPAND_FILL;item.custom_minimum_size.y=30
  var people=ItemList.new();people.size_flags_vertical=Control.SIZE_EXPAND_FILL;room_content.add_child(people)
  for m in members:people.add_item(str(m.get("name","Player"))+" · "+("Ready" if m.get("ready",false) else "Waiting"))
  var actions=HBoxContainer.new();room_content.add_child(actions)
  var ready=id<members.size() and members[id].get("ready",false)
  make_button(actions,"Cancel ready" if ready else "Ready",func():room_request("ready",{"ready":not ready}))
  if id==0:
   var start=make_button(actions,"Start scenario",func():room_request("start"),true);start.disabled=members.size()<human_count() or not members.all(func(m):return m.get("ready",false))
  make_button(actions,"Leave",func():room_request("leave"))
  for item in actions.get_children():item.size_flags_horizontal=Control.SIZE_EXPAND_FILL;item.custom_minimum_size.y=30
  var chat=LineEdit.new();chat.placeholder_text="Message room";chat.max_length=90;chat.text=room_message;chat.text_changed.connect(func(t):room_message=t);room_content.add_child(chat)
  chat.text_submitted.connect(func(t):if t.strip_edges()!="" and not room_pending:room_request("chat",{"msg":t});chat.clear();room_message="")
  var log=make_label(room_content,"\n".join(r.get("chat",[]).slice(-3).map(str)),13,MUTED);log.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;log.custom_minimum_size.y=35
 else:
  var codebar=HBoxContainer.new();room_content.add_child(codebar)
  room_code=LineEdit.new();room_code.placeholder_text="Room code";room_code.max_length=128;room_code.text=typed_room_code;room_code.size_flags_horizontal=Control.SIZE_EXPAND_FILL;codebar.add_child(room_code)
  room_join_button=make_button(codebar,"Join by code",func():join_code(room_code.text),true);room_join_button.custom_minimum_size=Vector2(112,30)
  var refresh=make_button(codebar,"Refresh",func():room_request("list"));refresh.custom_minimum_size=Vector2(82,30)
  room_list=ItemList.new();room_list.size_flags_vertical=Control.SIZE_EXPAND_FILL;room_content.add_child(room_list);room_codes=[]
  for r in lobby.get("rooms",[]):
   var code=normalized_code(r.get("code",""));room_codes.append(code);room_list.add_item("")
  room_details=make_label(room_content,"",13,MUTED);room_details.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;room_details.custom_minimum_size.y=58
  room_import_button=make_button(room_content,"Import exact selected file",open_matching_room_import);room_import_button.custom_minimum_size.y=31
  room_list.item_selected.connect(func(i):if i>=0 and i<room_codes.size():set_room_code(room_codes[i]))
  room_code.text_changed.connect(func(value):typed_room_code=value;refresh_room_browser())
  refresh_room_browser()
func key(e):
 if model_preview_open():
  if e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_ESCAPE:object_panel.close_preview()
  return
 if authoring_open():
  if e is InputEventKey and e.pressed and e.keycode==KEY_ESCAPE and not confirmation.visible:
   if is_instance_valid(batch_panel) and not batch_panel.file_dialog.visible:batch_panel.closed.emit()
   elif is_instance_valid(template_panel):close_templates()
   elif is_instance_valid(lint_overlay):close_playability()
   elif is_instance_valid(compare_panel) and not compare_panel.dialog.visible:close_compare()
  return
 if is_instance_valid(library) and library.visible or is_instance_valid(trigger_panel) and trigger_panel.visible:return
 if confirmation.visible or file_dialog.visible:return
 if not e is InputEventKey or not e.pressed or e.echo:return
 if e.keycode==KEY_ESCAPE:
  if relocation_active():cancel_relocation_user();return
  if map_canvas.cancel_shape(true):return
  if region_active():
   if not region_pick_mode.is_empty():region_pick_mode="";map_canvas.finish_gesture();set_notice("Region selection canceled.",MUTED);map_canvas.queue_redraw()
   else:set_paint_mode(0)
  elif not start_placing.is_empty():cancel_start();set_notice("Start placement canceled.",MUTED)
  elif model.v3() and not object_active.is_empty():cancel_object();set_notice("Object placement canceled.",MUTED)
  else:request_back()
  return
 if e.keycode==KEY_F11:g.get_window().mode=Window.MODE_WINDOWED if g.get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN;return
 if playtest_hash!="":return
 if e.ctrl_pressed and e.keycode==KEY_Z:
  if e.shift_pressed:redo()
  else:undo()
 elif e.ctrl_pressed and e.keycode==KEY_Y:redo()
 elif e.ctrl_pressed and e.keycode==KEY_S:save_local()
 elif e.keycode==KEY_HOME:map_canvas.fit()
 elif e.keycode==KEY_M and not e.ctrl_pressed and not e.alt_pressed and not e.shift_pressed and tab!=3:toggle_navigation()
 elif e.keycode in [KEY_BRACKETLEFT,KEY_BRACKETRIGHT] and tab==0 and not single_item_erase():
  map_canvas.cancel_shape()
  var sizes=[1,3,5,7,9,11];var i=clampi(sizes.find(brush_size)+(1 if e.keycode==KEY_BRACKETRIGHT else -1),0,sizes.size()-1);brush_size=sizes[i]
  if is_instance_valid(brush_size_picker):brush_size_picker.select(i)
  map_canvas.queue_redraw()
 elif e.keycode==KEY_G and tab!=3:grid_button.button_pressed=not grid_button.button_pressed
 elif e.keycode==KEY_F and tab==0 and paint_mode==0 and (brush in Draft.TERRAIN or model.surface_brush(active_brush())) and is_valid():
  var next=not fill_mode;set_shape("freehand");fill_mode=next;refresh_brushes();map_canvas.queue_redraw()
 elif e.keycode in [KEY_B,KEY_L,KEY_R,KEY_O] and not e.ctrl_pressed and not e.alt_pressed and not e.shift_pressed and tab==0 and paint_mode==0 and not shape_brush().is_empty():
  set_shape(Shapes.MODES[[KEY_B,KEY_L,KEY_R,KEY_O].find(e.keycode)])
 elif e.keycode in [KEY_EQUAL,KEY_PLUS] and tab!=3:map_canvas.zoom_by(1.25,map_canvas.size*.5)
 elif e.keycode==KEY_MINUS and tab!=3:map_canvas.zoom_by(.8,map_canvas.size*.5)
 elif e.keycode>=KEY_1 and e.keycode<=(KEY_9 if model.v2() else KEY_7) and tab==0 and paint_mode==0:set_brush(BRUSHES[e.keycode-KEY_1])
