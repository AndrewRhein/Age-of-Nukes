extends Control
# Standalone V2 draft component. A future scenario host supplies the actual
# canonical Node validation adapter; this does not open/save/play any map.
const Form=preload("res://scenario_trigger_form.gd")
const RegionPicker=preload("res://scenario_region_picker.gd")
const FONT=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const DARK=Color("101f2a")
const CARD=Color("172f3a")
const EDGE=Color("3b5863")
const GOLD=Color("f0ca84")
const TEXT=Color("edf5f7")
const DIM=Color("a9c1c9")
const GREEN=Color("91dac0")
const RED=Color("ffab8f")
const HISTORY_MAX=32
const ENTRY_TITLES={"start":"Match starts","timer":"Timer","stock":"Resource stock","completedSite":"Completed site","objectiveComplete":"Objective completed","civilianRegion":"Civilian area dwell","message":"Show message","complete":"Complete objective","grant":"Grant supplies","victory":"Scenario victory","setTriggerEnabled":"Named trigger activation","counterCompare":"Counter comparison","setCounter":"Set counter","addCounter":"Add to counter","showCue":"Tutorial cue"}

signal changed(data:Dictionary)
signal validation_changed(errors:Array)
signal close_requested
signal validate_requested(json_text:String,seat_count:int,request:int)

var seat_count=2
var outer_version=2
var map_edge=0
var map_context={}
var regional_button:Button
var flow_button:Button
var workbench_caption:Label
var region_picker:Control
var world_mode_button:Button
var map_scope_guard=Callable()
var region_fields={}
# All selection state is editor-only; no row IDs are added to the document.
var entry_section=""
var entry_index=-1
var entry_panel:VBoxContainer
var entry_list:ItemList
var add_condition_button:Button
var add_effect_button:Button
var duplicate_button:Button
var entry_delete_button:Button
var entry_up_button:Button
var entry_down_button:Button
var workspace:VBoxContainer
var map_state:Label
var area_set:Button
var area_go:Button
var area_cancel:Button
var area_arm={}
var area_notice=""
var map_identity=""
var document=Form.blank()
var blocked_source={}
var category=0 # Objective / Trigger
var selected=-1
var undo_stack=[]
var redo_stack=[]
var revision=0
var validator_available=false
var validated_hash=""
var request_serial=0
var pending_request=0
var pending_revision=-1
var pending_text=""
var backend_notice=""
var local_errors=[]
var json_mode=false
var _sync_json=false
var _json_dirty=false
var detail_generation=0
var detail_heading:Label
var built=false
var _frame:PanelContainer
var tabs:TabBar
var list:ItemList
var add_button:Button
var remove_button:Button
var up_button:Button
var down_button:Button
var undo_button:Button
var redo_button:Button
var json_button:Button
var status:RichTextLabel
var detail_scroll:ScrollContainer
var detail:VBoxContainer
var json_pane:VBoxContainer
var json_edit:TextEdit
var json_send:Button
var json_notice:Label
var summaries={}

func _ready():
 _ensure_ui()
 _refresh_all()

func setup(data:Dictionary={},seats:int=2,scenario_version:int=2,geometry:Dictionary={}):
 seat_count=clampi(seats,2,12)
 outer_version=scenario_version;map_context=geometry.duplicate(true);map_edge=int(map_context.get("edge",0))
 document=Form.blank(outer_version>=5,outer_version>=7)
 blocked_source={}
 backend_notice=""
 if not data.is_empty():
  var errors=Form.validate(data,seat_count,outer_version>=5,map_edge,outer_version>=7)
  if errors.is_empty() or data==Form.blank() or outer_version>=5 and data==Form.blank(true) or outer_version>=7 and data==Form.blank(true,true):document=data.duplicate(true)
  # A previously canonical scenario can become invalid when a last player
  # slot is removed. Keep the existing bounded form rows, including the
  # now-missing seat values, so authors can explicitly repair references.
  elif Form.validate(data,12,outer_version>=5,map_edge,outer_version>=7).is_empty():
   document=data.duplicate(true)
   backend_notice="Existing objectives and triggers retained. Repair missing player references before applying, or restore the removed player slots."
  # A verified current map may be smaller than a previously canonical
  # rectangle. 448 is the format ceiling, not an estimate of current n.
  elif outer_version>=5 and map_edge>=184 and map_edge<=448 and map_edge%8==0 and Form.validate(data,12,true,448,outer_version>=7).is_empty():
   document=data.duplicate(true)
   backend_notice="Existing objectives and regions retained. Repair out-of-bounds rectangles on the verified current map, and any missing player references, before applying."
  else:
   # Unknown structural damage cannot safely populate the typed form.
   # Keep the actual source available to copy; never replace it with a
   # new empty document or allow applying from this read-only fallback.
   blocked_source=data.duplicate(true)
   backend_notice="Existing objectives and triggers retained read-only. Restore the previous scenario settings or undo the change before editing."
 category=0;selected=0 if not document.objectives.is_empty() else -1;entry_section="";entry_index=-1
 undo_stack.clear();redo_stack.clear();revision+=1;validated_hash="";pending_request=0;json_mode=not blocked_source.is_empty();_json_dirty=false
 _ensure_ui()
 _setup_map()
 if json_mode:_reset_json()
 _refresh_all()

func get_document()->Dictionary:return (document if blocked_source.is_empty() else blocked_source).duplicate(true)
func get_json()->String:return JSON.stringify(document if blocked_source.is_empty() else blocked_source,"\t",false)
func get_validation_errors()->Array:return local_errors.duplicate()
func is_locally_valid()->bool:return local_errors.is_empty()
func get_validated_hash()->String:return validated_hash

func set_validator_available(on:bool):
 validator_available=on and blocked_source.is_empty();pending_request=0
 if built:_refresh_status();_refresh_json_controls()

func request_validation()->int:
 if not blocked_source.is_empty():return 0
 _cancel_area()
 if not validator_available or not json_mode or not is_instance_valid(json_edit):return 0
 var raw=json_edit.text
 if raw.to_utf8_buffer().size()>Form.MAX_BYTES:
  backend_notice="JSON exceeds the 64 KiB engine limit.";_refresh_status();return 0
 request_serial+=1;pending_request=request_serial;pending_revision=revision;pending_text=raw
 backend_notice="Waiting for engine canonical trigger validation…";_refresh_status();_refresh_json_controls()
 var requested=pending_request
 validate_requested.emit(raw,seat_count,requested)
 return requested

# Host must call only after its trusted Node canonicalTriggers succeeds.
# A request token guards asynchronous stale replies; this component cannot
# verify the hash or install a scenario by itself.
func apply_validated_document(data:Dictionary,request:int,hash_value:String)->bool:
 if not blocked_source.is_empty():return false
 if not validator_available or not is_visible_in_tree() or request<=0 or request!=pending_request or pending_revision!=revision or not json_mode or json_edit.text!=pending_text:return false
 if RegEx.create_from_string("^[0-9a-f]{64}\\z").search(hash_value)==null or not Form.validate(data,seat_count,outer_version>=5,map_edge,outer_version>=7).is_empty():
  reject_validation(request,"The host returned an invalid canonical response.");return false
 var before=_snapshot();document=data.duplicate(true);category=0;selected=0 if not document.objectives.is_empty() else -1;entry_section="";entry_index=-1
 json_mode=false;_json_dirty=false
 if before.data==document:_refresh_all()
 else:_commit(before,true)
 validated_hash=hash_value;backend_notice="Engine canonical trigger validation succeeded.";pending_request=0;_refresh_status();_refresh_json_controls()
 return true

func reject_validation(request:int,message:String):
 if not blocked_source.is_empty():return
 if request!=pending_request or request<=0:return
 pending_request=0;backend_notice="Engine rejected trigger JSON: "+message.substr(0,300);_refresh_status();_refresh_json_controls()

func _style(bg:Color,border=EDGE,radius=5)->StyleBoxFlat:
 var s=StyleBoxFlat.new();s.bg_color=bg;s.border_color=border;s.set_border_width_all(1);s.set_corner_radius_all(radius)
 s.content_margin_left=9;s.content_margin_right=9;s.content_margin_top=6;s.content_margin_bottom=6
 return s

func _theme()->Theme:
 var t=Theme.new();t.default_font=FONT;t.default_font_size=14
 for type in ["Label","Button","OptionButton","ItemList","LineEdit","TextEdit","TabBar"]:t.set_color("font_color",type,TEXT)
 t.set_stylebox("panel","PanelContainer",_style(DARK))
 for type in ["Button","OptionButton"]:
  t.set_stylebox("normal",type,_style(CARD));t.set_stylebox("hover",type,_style(Color("284957"),GOLD));t.set_stylebox("pressed",type,_style(Color("31565c"),GOLD));t.set_stylebox("disabled",type,_style(Color("24333b"),Color("31424b")))
  t.set_color("font_disabled_color",type,Color("80949d"));t.set_stylebox("focus",type,_style(Color.TRANSPARENT,GOLD))
 for type in ["LineEdit","TextEdit"]:
  t.set_stylebox("normal",type,_style(Color("10232c")));t.set_stylebox("focus",type,_style(Color("142c35"),GOLD))
 t.set_stylebox("panel","ItemList",_style(Color("10232c")))
 t.set_stylebox("selected","ItemList",_style(Color("294957"),GOLD));t.set_stylebox("selected_focus","ItemList",_style(Color("294957"),GOLD))
 return t

func _label(parent:Control,text:String,color=TEXT,font_size=14)->Label:
 var l=Label.new();l.text=text;l.add_theme_color_override("font_color",color);l.add_theme_font_size_override("font_size",font_size)
 l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 parent.add_child(l);return l

func _button(parent:Control,text:String,callback:Callable,name_value:String="",width:float=0)->Button:
 var b=Button.new();b.text=text;b.custom_minimum_size=Vector2(width,32);if not name_value.is_empty():b.name=name_value
 b.pressed.connect(callback);parent.add_child(b);return b

func _v(parent:Control,gap=7)->VBoxContainer:
 var v=VBoxContainer.new();v.add_theme_constant_override("separation",gap);v.size_flags_horizontal=Control.SIZE_EXPAND_FILL;v.size_flags_vertical=Control.SIZE_EXPAND_FILL
 parent.add_child(v);return v

func _h(parent:Control,gap=7)->HBoxContainer:
 var h=HBoxContainer.new();h.add_theme_constant_override("separation",gap);h.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 parent.add_child(h);return h

func _ensure_ui():
 if built:return
 built=true;focus_mode=Control.FOCUS_ALL
 _frame=PanelContainer.new();_frame.name="TriggerEditorFrame";_frame.theme=_theme();add_child(_frame);_frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var margin=MarginContainer.new();for side in ["left","right","top","bottom"]:margin.add_theme_constant_override("margin_"+side,10)
 _frame.add_child(margin)
 var root=_v(margin,5)
 var head=_h(root,5)
 var title=_label(head,"Scenario Objectives & Triggers",GOLD,23);title.add_theme_font_override("font",TITLE)
 undo_button=_button(head,"Undo",undo,"UndoDraft",60);redo_button=_button(head,"Redo",redo,"RedoDraft",60)
 regional_button=_button(head,"Enable named regions",enable_regions,"EnableRegions",144);regional_button.visible=false
 flow_button=_button(head,"Enable trigger flow",enable_flow,"EnableFlow",130);flow_button.visible=false
 json_button=_button(head,"JSON",toggle_json,"JsonToggle",68);_button(head,"Close",_close_workbench,"CloseEditor",68)
 workbench_caption=_label(root,"TRIGGER WORKBENCH   •   One-shot conditions and ordered effects   •   Exact shared scenario file",DIM,12)
 var body=_h(root,8);body.size_flags_vertical=Control.SIZE_EXPAND_FILL
 var left=PanelContainer.new();left.name="TriggerWorkbenchLists";left.custom_minimum_size=Vector2(276,0);left.add_theme_stylebox_override("panel",_style(Color("122731")));body.add_child(left)
 var column=_v(left,4)
 tabs=TabBar.new();tabs.name="TriggerTabs";tabs.add_tab("Objectives");tabs.add_tab("Triggers");tabs.tab_changed.connect(_tab_changed);column.add_child(tabs)
 list=ItemList.new();list.name="AuthoringList";list.size_flags_vertical=Control.SIZE_EXPAND_FILL;list.custom_minimum_size.y=56;list.item_selected.connect(_selection_changed);list.auto_height=false;list.auto_width=false;column.add_child(list)
 var actions=_h(column,3)
 add_button=_button(actions,"New",add_item,"AddItem",52);remove_button=_button(actions,"Delete",delete_item,"DeleteItem",57)
 up_button=_button(actions,"↑",func():move_item(-1),"MoveItemUp",30);down_button=_button(actions,"↓",func():move_item(1),"MoveItemDown",30)
 entry_panel=_v(column,4);entry_panel.visible=false;entry_panel.size_flags_stretch_ratio=2.
 _label(entry_panel,"CONDITIONS & EFFECTS",GOLD,13)
 entry_list=ItemList.new();entry_list.name="ConditionsEffectsList";entry_list.auto_width=false;entry_list.auto_height=false;entry_list.custom_minimum_size.y=82;entry_list.size_flags_vertical=Control.SIZE_EXPAND_FILL
 entry_list.item_selected.connect(_entry_selection_changed);entry_panel.add_child(entry_list)
 var new_row=_h(entry_panel,3)
 add_condition_button=_button(new_row,"New condition",func():add_entry("when"),"AddCondition",0);add_condition_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 add_effect_button=_button(new_row,"New effect",func():add_entry("effects"),"AddEffect",0);add_effect_button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 var edit_row=_h(entry_panel,3)
 duplicate_button=_button(edit_row,"Copy",duplicate_entry,"DuplicateEntry",50);entry_delete_button=_button(edit_row,"Delete",_delete_selected_entry,"RemoveEntry",57)
 entry_up_button=_button(edit_row,"↑",func():_move_selected_entry(-1),"EntryUp",30);entry_down_button=_button(edit_row,"↓",func():_move_selected_entry(1),"EntryDown",30)
 _label(column,"Stable references · ordered effects",DIM,11)
 var right=_v(body,4)
 workspace=_v(right,4);workspace.name="TriggerWorkbench"
 var map_shell=PanelContainer.new();map_shell.name="TriggerMapShell";map_shell.add_theme_stylebox_override("panel",_style(Color("122731")));map_shell.size_flags_vertical=Control.SIZE_EXPAND_FILL;map_shell.size_flags_stretch_ratio=1.5;workspace.add_child(map_shell)
 var map_box=_v(map_shell,3);var map_head=_h(map_box,4)
 _label(map_head,"MAP PREVIEW",GOLD,13)
 world_mode_button=_button(map_head,"Overhead",_toggle_world_mode,"TriggerWorldMode",94);world_mode_button.hide()
 _button(map_head,"Fit",func():if is_instance_valid(region_picker):region_picker.fit(),"RegionFit",45)
 area_go=_button(map_head,"Go to area",go_to_area,"RegionFocus",92)
 area_set=_button(map_head,"Set area",arm_area,"SetArea",79)
 area_cancel=_button(map_head,"Cancel",func():_cancel_area("Area selection canceled."),"CancelArea",70)
 map_state=_label(map_box,"",DIM,12);map_state.clip_text=true;map_state.autowrap_mode=TextServer.AUTOWRAP_OFF
 region_picker=RegionPicker.new();region_picker.name="TriggerAreaMap";map_box.add_child(region_picker)
 region_picker.size_flags_vertical=Control.SIZE_EXPAND_FILL;region_picker.custom_minimum_size=Vector2(200,136);region_picker.set_pick_enabled(false)
 region_picker.selection_changed.connect(_area_selected);region_picker.selection_rejected.connect(_area_rejected)
 region_picker.scope_guard=map_scope_guard
 var inspector=PanelContainer.new();inspector.name="TriggerInspector";inspector.add_theme_stylebox_override("panel",_style(Color("122731")));inspector.size_flags_vertical=Control.SIZE_EXPAND_FILL;inspector.size_flags_stretch_ratio=1.;workspace.add_child(inspector)
 var inspect_box=_v(inspector,3);_label(inspect_box,"SELECTED PROPERTIES",GOLD,12)
 detail_scroll=ScrollContainer.new();detail_scroll.name="TriggerDetailsScroll";detail_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;detail_scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;detail_scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL;detail_scroll.custom_minimum_size.y=126;inspect_box.add_child(detail_scroll)
 detail=_v(detail_scroll,5);detail.name="TriggerDetails";detail.size_flags_vertical=Control.SIZE_SHRINK_BEGIN
 json_pane=_v(right,5);json_pane.name="TriggerJsonPane"
 json_notice=_label(json_pane,"",DIM,13)
 json_edit=TextEdit.new();json_edit.name="TriggerJsonText";json_edit.size_flags_vertical=Control.SIZE_EXPAND_FILL;json_edit.wrap_mode=TextEdit.LINE_WRAPPING_NONE;json_edit.text_changed.connect(_json_changed);json_pane.add_child(json_edit)
 var json_actions=_h(json_pane)
 _button(json_actions,"Copy JSON",func():DisplayServer.clipboard_set(json_edit.text),"CopyTriggerJson",100)
 _button(json_actions,"Refresh from forms",_reset_json,"ResetTriggerJson",150)
 json_send=_button(json_actions,"Validate & import",request_validation,"ValidateTriggerJson",160)
 status=RichTextLabel.new();status.name="TriggerDiagnostics";status.custom_minimum_size=Vector2(0,54);status.fit_content=false;status.scroll_active=true;status.bbcode_enabled=false;status.add_theme_font_override("normal_font",FONT);status.add_theme_font_size_override("normal_font_size",12);root.add_child(status)

func _close_workbench():
 _cancel_area();close_requested.emit()

func set_map_scope_guard(guard:Callable):
 map_scope_guard=guard
 if is_instance_valid(region_picker):region_picker.scope_guard=guard
func map_scope_current()->bool:return not map_scope_guard.is_valid() or bool(map_scope_guard.call())
func invalidate_map_scope():
 # The original form remains available to copy/close. Neither stale
 # projection nor fallback raster is eligible for a new selection.
 map_identity="";_cancel_area("Scenario changed; close and reopen for a current map.")
 region_picker.set_locked(true);region_picker.queue_redraw()
 world_mode_button.hide()

func refresh_world_mode():
 if not is_instance_valid(world_mode_button):return
 world_mode_button.visible=blocked_source.is_empty() and region_picker.has_world() and map_scope_current()
 world_mode_button.text="Overhead" if region_picker.is_rendered() else "World view"
 _refresh_map()
func _toggle_world_mode():
 _cancel_area()
 region_picker.set_rendered(not region_picker.is_rendered())
 refresh_world_mode()

func _setup_map():
 area_arm={};area_notice=""
 map_identity=str(map_context.get("hash",""))
 var raw=map_context.get("raw",PackedByteArray())
 # Host supplies a validated geometry snapshot, or no raster at all. This
 # component does not guess a terrain image or infer validation from size.
 if not raw is PackedByteArray or RegEx.create_from_string("^[0-9a-f]{64}\\z").search(map_identity)==null or raw.size()!=map_edge*map_edge:raw=PackedByteArray();map_identity=""
 # Actual terrain/objects are immutable in this local trigger edit session.
 # Draw named rectangles only from the current local document; otherwise
 # a changed rectangle would leave its older snapshot outline painted in.
 var packet=map_context.get("packet",{}).duplicate(true);packet.erase("authoredRegions")
 region_picker.setup(raw,map_edge,Rect2i(),packet,map_context.get("document",{}),map_context.get("palette",[]),map_identity)
 region_picker.set_pick_enabled(false)
 region_picker.set_locked(not blocked_source.is_empty())

func _map_ready()->bool:
 return blocked_source.is_empty() and not map_identity.is_empty() and is_instance_valid(region_picker) and region_picker.validated_ready() and map_edge>0 and region_picker.edge==map_edge and region_picker.source_key==map_identity

func _region_by_id(key:String)->Dictionary:
 if key.is_empty() or not regional():return {}
 for row in document.get("regions",[]):
  if row.get("id")==key:return row
 return {}

func _focused_region_id()->String:
 if not regional():return ""
 if category==2 and selected>=0 and selected<_rows().size():return str(_rows()[selected].id)
 var tr=_trigger()
 if entry_section=="when" and not tr.is_empty() and entry_index>=0 and entry_index<tr.when.size() and tr.when[entry_index].kind=="civilianRegion":
  return str(tr.when[entry_index].region)
 return ""

func _region_rect(row:Dictionary)->Rect2i:
 if row.is_empty():return Rect2i()
 return Rect2i(int(row.x),int(row.y),int(row.width),int(row.height))

func _area_scope()->Array:
 return [category,selected,str(_rows()[selected].id) if selected>=0 and selected<_rows().size() else "",entry_section,entry_index,_focused_region_id(),revision,map_identity]

func _refresh_map():
 if not built or not is_instance_valid(region_picker):return
 var key=_focused_region_id();var row=_region_by_id(key);var rect=_region_rect(row)
 if not area_arm.is_empty() and (not _map_ready() or area_arm.get("scope")!=_area_scope()):area_arm={}
 var other=[]
 if regional():
  for o in document.regions:
   if o.id!=key:other.append({"name":o.name,"rect":_region_rect(o)})
 region_picker.set_other_regions(other)
 region_picker.set_selection(rect)
 var can_draw=_map_ready() and not row.is_empty() and not json_mode
 var can_go=can_draw and region_picker.valid_rect(rect)
 area_set.disabled=not can_draw or not area_arm.is_empty()
 area_go.disabled=not can_go
 area_cancel.disabled=area_arm.is_empty()
 region_picker.set_pick_enabled(can_draw and not area_arm.is_empty())
 var info=("Rendered world" if region_picker.is_rendered() else "Precise overhead")+" · Validated "+map_identity.left(12) if _map_ready() else "No current validated map preview. Validate the scenario first; numeric fields are still available."
 if can_draw:info+=" · "+str(row.name)+" ["+key+"] · "+str(rect.position.x)+","+str(rect.position.y)+" · "+str(rect.size.x)+" × "+str(rect.size.y)
 if can_draw and not can_go:info+=" · Original area outside this map; draw a replacement."
 if not area_arm.is_empty():info="DRAW AREA · Drag a rectangle for "+str(row.name)+" · Esc cancels."
 elif not area_notice.is_empty():info=area_notice+" · "+info
 map_state.text=info;map_state.tooltip_text=info
 area_set.tooltip_text="Draw a rectangle for the selected named region." if can_draw else "Select a named region (V5), with a current validated map snapshot."
 area_go.tooltip_text="Center the preview on the selected named region." if can_go else "The original area must be within the verified map before focusing."

func go_to_area():
 if not _map_ready() or json_mode:return
 var row=_region_by_id(_focused_region_id());var rect=_region_rect(row)
 if row.is_empty() or not region_picker.valid_rect(rect):return
 _cancel_area();region_picker.focus_rect(rect)

func arm_area():
 if not _map_ready() or json_mode or not area_arm.is_empty():return
 var key=_focused_region_id();var row=_region_by_id(key)
 if row.is_empty():return
 area_notice="";area_arm={"scope":_area_scope(),"id":key};_refresh_map()

func _cancel_area(message:String=""):
 area_arm={};area_notice=message
 if is_instance_valid(region_picker):region_picker.set_pick_enabled(false)
 if built:_refresh_map()

func _area_selected(rect:Rect2i):
 if not blocked_source.is_empty():return
 var pending=area_arm.duplicate(true)
 if pending.is_empty():_refresh_map();return
 if pending.get("scope")!=_area_scope() or not _map_ready() or not region_picker.valid_rect(rect):
  _cancel_area("Area selection no longer applies.");return
 var key=str(pending.id);area_arm={};region_picker.set_pick_enabled(false)
 if _set_region_rect(key,rect):area_notice="Named region updated."
 else:area_notice="Area unchanged."
 _refresh_map();refresh_region_fields()

func _area_rejected(message:String):
 if not blocked_source.is_empty():return
 _cancel_area(message)

func flow()->bool:return outer_version>=7 and document.get("version")==Form.FLOW_VERSION
func regional()->bool:return outer_version>=5 and document.get("version")==Form.REGIONAL_VERSION or flow()
func enable_flow():
 if not blocked_source.is_empty() or outer_version<7 or flow():return
 if _json_dirty or pending_request:backend_notice="Validate or discard the JSON scratchpad before enabling trigger flow.";_refresh_status();return
 var before=_snapshot();document.version=Form.FLOW_VERSION
 if not document.has("regions"):document.regions=[]
 for tr in document.triggers:tr.initiallyEnabled=true;tr.maxFires=1;tr.cooldownTicks=0
 category=1;selected=0 if not document.triggers.is_empty() else -1;entry_section="";entry_index=-1;json_mode=false;_json_dirty=false;_commit(before,true)
func enable_regions():
 if not blocked_source.is_empty() or outer_version<5 or regional():return
 if _json_dirty or pending_request:backend_notice="Validate or discard the JSON scratchpad before enabling named regions.";_refresh_status();return
 var before=_snapshot();document.version=Form.REGIONAL_VERSION;document.regions=[];category=2;selected=-1;entry_section="";entry_index=-1;json_mode=false;_json_dirty=false;_commit(before,true)
func _rows()->Array:return document.objectives if category==0 else document.triggers if category==1 else document.get("regions",[]) if category==2 else document.get("counters",[])
func _first_region()->String:return "" if not regional() or document.regions.is_empty() else str(document.regions[0].id)
func row_limit():return Form.MAX_OBJECTIVES if category==0 else Form.MAX_TRIGGERS if category==1 else Form.MAX_REGIONS if category==2 else Form.MAX_COUNTERS
func _first_counter()->String:return "" if document.get("counters",[]).is_empty() else str(document.counters[0].id)
func _sort_counters(key:String):
 document.counters.sort_custom(func(a,b):return str(a.id)<str(b.id));selected=document.counters.find_custom(func(c):return c.id==key)
func _first_objective()->String:return "" if document.objectives.is_empty() else str(document.objectives[0].id)
func _first_trigger()->String:
 for tr in document.triggers:
  if tr.id!=_trigger().get("id"):return str(tr.id)
 return str(_trigger().get("id",""))
func _snapshot()->Dictionary:return {"data":document.duplicate(true),"category":category,"selected":selected,"entry_section":entry_section,"entry_index":entry_index}

func _invalidate():
 revision+=1;validated_hash="";pending_request=0;backend_notice="";area_arm={};area_notice="";if is_instance_valid(region_picker):region_picker.set_pick_enabled(false)

func _commit(before:Dictionary,rebuild=false):
 if not blocked_source.is_empty():return
 if before.data==document:return
 undo_stack.append(before);if undo_stack.size()>HISTORY_MAX:undo_stack.pop_front()
 redo_stack.clear();_invalidate()
 if rebuild:_refresh_all()
 else:_update_list_text();_refresh_summaries();_refresh_entry_list();_refresh_map();_refresh_status();_refresh_buttons()
 changed.emit(get_document())

func _restore(s:Dictionary):
 if not blocked_source.is_empty():return
 document=s.data.duplicate(true);category=s.category;selected=s.selected;entry_section=s.get("entry_section","");entry_index=s.get("entry_index",-1);json_mode=false;_invalidate();_refresh_all();changed.emit(get_document())

func undo():
 if not blocked_source.is_empty():return
 if undo_stack.is_empty():return
 redo_stack.append(_snapshot());_restore(undo_stack.pop_back())

func redo():
 if not blocked_source.is_empty():return
 if redo_stack.is_empty():return
 undo_stack.append(_snapshot());_restore(redo_stack.pop_back())

func _unhandled_key_input(event):
 if not is_visible_in_tree() or not event is InputEventKey or not event.pressed or event.echo:return
 # Native LineEdit/TextEdit get their own keyboard editing before this stage.
 if event.ctrl_pressed and event.keycode==KEY_Z:
  if event.shift_pressed:redo()
  else:undo()
  get_viewport().set_input_as_handled()
 elif event.ctrl_pressed and event.keycode==KEY_Y:
  redo();get_viewport().set_input_as_handled()
 elif event.keycode==KEY_ESCAPE:
  if not area_arm.is_empty():_cancel_area("Area selection canceled.")
  elif json_mode and blocked_source.is_empty():toggle_json()
  else:_close_workbench()
  get_viewport().set_input_as_handled()

func _tab_changed(index:int):
 if not blocked_source.is_empty() or index==category:return
 _cancel_area();category=index;selected=0 if not _rows().is_empty() else -1;entry_section="";entry_index=-1;json_mode=false;pending_request=0;_refresh_all()

func _selection_changed(index:int):
 if not blocked_source.is_empty():return
 _cancel_area();selected=index;entry_section="";entry_index=-1;json_mode=false;pending_request=0;_refresh_entry_list();_refresh_details();_refresh_buttons();_refresh_map();_update_panes()

func add_item():
 if not blocked_source.is_empty():return
 var rows=_rows();if rows.size()>=row_limit() or (category==1 and (_effect_total()>=Form.MAX_EFFECTS or flow() and _executed_effect_total()>=Form.MAX_EXECUTED_EFFECTS)) or (category==2 and map_edge<1):return
 var before=_snapshot()
 if category==0:
  var k=Form.next_id(rows,"objective");rows.append({"id":k,"audience":"all","title":"New objective","description":""})
 elif category==1:
  var k=Form.next_id(rows,"trigger");var row={"id":k,"name":"New trigger","when":[Form.condition("start")],"effects":[Form.effect("message")]}
  if flow():row.initiallyEnabled=true;row.maxFires=1;row.cooldownTicks=0
  rows.append(row)
 elif category==2:
  var k=Form.next_id(rows,"region");rows.append({"id":k,"name":"New region","x":0,"y":0,"width":mini(8,map_edge),"height":mini(8,map_edge)})
 elif flow():
  var k=Form.next_id(rows,"counter");rows.append({"id":k,"name":"New counter","initial":0});document.counters=rows;_sort_counters(k)
 else:return
 if category!=3:selected=rows.size()-1
 entry_section="when" if category==1 else "";entry_index=0 if category==1 else -1;json_mode=false;_commit(before,true)

func region_referenced(key:String)->bool:
 for tr in document.triggers:
  for entry in tr.when:
   if entry.get("kind")=="civilianRegion" and entry.get("region")==key:return true
  for entry in tr.effects:
   if entry.get("kind")=="showCue" and entry.get("region")==key:return true
 return false
func trigger_referenced(key:String)->bool:
 if not flow():return false
 for tr in document.triggers:
  if tr.id==key:continue
  for entry in tr.effects:
   if entry.get("kind")=="setTriggerEnabled" and entry.get("trigger")==key:return true
 return false
func counter_referenced(key:String)->bool:
 if not flow():return false
 for tr in document.triggers:
  for c in tr.when:
   if c.get("kind")=="counterCompare" and c.get("counter")==key:return true
  for e in tr.effects:
   if e.get("kind") in Form.COUNTER_WRITES and e.get("counter")==key:return true
 return false
func delete_item():
 if not blocked_source.is_empty():return
 var rows=_rows();if selected<0 or selected>=rows.size():return
 if category==2 and region_referenced(str(rows[selected].id)):
  backend_notice="Remove or change every condition or tutorial cue referencing this region before deleting it." if flow() else "Remove or change every condition referencing this region before deleting it.";_refresh_status();return
 if category==1 and trigger_referenced(str(rows[selected].id)):
  backend_notice="Remove or change every activation effect referencing this trigger before deleting it.";_refresh_status();return
 if category==3 and counter_referenced(str(rows[selected].id)):
  backend_notice="Remove or change every condition and effect referencing this counter before deleting it.";_refresh_status();return
 var before=_snapshot();rows.remove_at(selected)
 if category==3 and rows.is_empty():document.erase("counters")
 selected=mini(selected,rows.size()-1);entry_section="";entry_index=-1;_commit(before,true)

func move_item(delta:int):
 if not blocked_source.is_empty():return
 if category in [2,3]:return # canonical named regions and counters are sorted by stable ID
 var rows=_rows();var to=selected+delta
 if selected<0 or to<0 or to>=rows.size():return
 var before=_snapshot();var row=rows.pop_at(selected);rows.insert(to,row);selected=to;_commit(before,true)

func edit_item(field:String,value):
 if not blocked_source.is_empty():return
 var rows=_rows();if selected<0 or selected>=rows.size():return
 var allowed=["id","title","description","audience"] if category==0 else ["id","name"]
 if category==1 and flow():allowed.append_array(["initiallyEnabled","maxFires","cooldownTicks"])
 if category==3 and flow():allowed.append("initial")
 if not field in allowed:return
 var before=_snapshot();var row=rows[selected];var old=row.get(field)
 if (category in [0,2,3] or category==1 and flow()) and field=="id" and value!=old:
  if not Form.valid_id(value) or rows.any(func(r):return r.id==value):
   backend_notice=("Objective" if category==0 else "Region" if category==2 else "Counter" if category==3 else "Trigger")+" ID must be valid and unique; existing references were not changed.";_refresh_details();_refresh_status();return
 if category==1 and flow():
  if field=="initiallyEnabled" and (not value is bool or not value and row.when.any(func(c):return c.kind=="start")):return
  if field=="maxFires":
   if not (value is int or value is float) or value!=floor(value) or value<1 or value>Form.MAX_FIRES:return
   if value>1 and not _repeat_allowed(row):return
   if _executed_effect_total()+(int(value)-int(row.maxFires))*row.effects.size()>Form.MAX_EXECUTED_EFFECTS:backend_notice="Potential executed effect limit reached.";_refresh_details();_refresh_status();return
  if field=="cooldownTicks" and (not (value is int or value is float) or value!=floor(value) or value<(Form.MIN_COOLDOWN if row.maxFires>1 else 0) or value>(Form.MAX_TICKS if row.maxFires>1 else 0)):return
 if category==3 and field=="initial":
  if not (value is int or value is float) or value!=floor(value) or absi(int(value))>Form.COUNTER_MAGNITUDE:_refresh_details();return
  if int(old)==int(value):return
 if category==1 and flow() and field in ["maxFires","cooldownTicks"] and int(old)==int(value):return
 if typeof(old)==typeof(value) and old==value:return
 row[field]=value
 if category==1 and flow() and field=="maxFires":row.cooldownTicks=0 if int(value)==1 else maxi(Form.MIN_COOLDOWN,int(row.cooldownTicks))
 # A valid unique rename updates all objective references as one undoable edit.
 if category==0 and field=="id" and Form.valid_id(value):
  var count=0
  for obj in rows:
   if obj.id==value:count+=1
  var prior_count=0
  for obj in before.data.objectives:
   if obj.id==old:prior_count+=1
  if count==1 and prior_count==1:
   for tr in document.triggers:
    for entry in tr.when:
     if entry.get("kind")=="objectiveComplete" and entry.get("objective")==old:entry.objective=value
    for entry in tr.effects:
     if entry.get("kind")=="complete" and entry.get("objective")==old:entry.objective=value
 if category==2 and field=="id":
  for tr in document.triggers:
   for entry in tr.when:
    if entry.get("kind")=="civilianRegion" and entry.get("region")==old:entry.region=value
   for entry in tr.effects:
    if entry.get("kind")=="showCue" and entry.get("region")==old:entry.region=value
 if category==1 and flow() and field=="id":
  for tr in document.triggers:
   for entry in tr.effects:
    if entry.get("kind")=="setTriggerEnabled" and entry.get("trigger")==old:entry.trigger=value
 if category==3 and field=="id":
  for tr in document.triggers:
   for c in tr.when:
    if c.get("kind")=="counterCompare" and c.get("counter")==old:c.counter=value
   for e in tr.effects:
    if e.get("kind") in Form.COUNTER_WRITES and e.get("counter")==old:e.counter=value
  _sort_counters(str(value))
 _commit(before,field in ["id","maxFires","initiallyEnabled"])

func edit_region_rect(rect:Rect2i):
 if not blocked_source.is_empty() or category!=2 or selected<0 or selected>=document.get("regions",[]).size():return
 _set_region_rect(str(document.regions[selected].id),rect);refresh_region_fields()

func _set_region_rect(key:String,rect:Rect2i)->bool:
 if not blocked_source.is_empty():return false
 var row=_region_by_id(key)
 if row.is_empty() or rect.size.x<=0 or rect.size.y<=0 or not Rect2i(0,0,map_edge,map_edge).encloses(rect) or rect==_region_rect(row):return false
 var before=_snapshot()
 var was_invalid=not Rect2i(0,0,map_edge,map_edge).encloses(_region_rect(row))
 row.x=rect.position.x;row.y=rect.position.y;row.width=rect.size.x;row.height=rect.size.y
 _commit(before,was_invalid)
 return true

func edit_region_value(field,value):
 if not blocked_source.is_empty():return
 if category!=2 or selected<0 or selected>=document.get("regions",[]).size():return
 var row=document.regions[selected].duplicate(true)
 if not Rect2i(0,0,map_edge,map_edge).encloses(_region_rect(row)):return
 row[field]=int(value)
 edit_region_rect(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)))
func refresh_region_fields():
 if category!=2 or selected<0 or selected>=document.get("regions",[]).size():return
 var row=document.regions[selected]
 var outside=not Rect2i(0,0,map_edge,map_edge).encloses(_region_rect(row))
 for key in region_fields:
  var box=region_fields[key]
  if is_instance_valid(box):
   box.set_block_signals(true)
   var hi=maxi(int(box.min_value),map_edge-int(row.width) if key=="x" else map_edge-int(row.height) if key=="y" else map_edge-int(row.x) if key=="width" else map_edge-int(row.y))
   box.max_value=maxi(hi,int(row[key])) if outside else hi
   box.editable=not outside
   box.set_value_no_signal(row[key]);box.set_block_signals(false)
 _refresh_map()

func _trigger()->Dictionary:
 if not blocked_source.is_empty():return {}
 return document.triggers[selected] if category==1 and selected>=0 and selected<document.triggers.size() else {}

func _counter_related(tr:Dictionary)->bool:return tr.when.any(func(c):return c.kind=="counterCompare") or tr.effects.any(func(e):return e.kind in Form.COUNTER_WRITES)
func _counter_allowed(tr:Dictionary,except_effect=-1)->bool:
 if not flow() or _first_counter().is_empty():return false
 for i in tr.effects.size():
  if i!=except_effect and tr.effects[i].kind in ["grant","victory"]:return false
 return true
func _repeat_allowed(tr:Dictionary)->bool:
 return not tr.when.any(func(c):return c.kind=="start") and not tr.effects.any(func(e):return e.kind in ["grant","victory"])
func _executed_effect_total()->int:
 var count=0
 for tr in document.triggers:count+=tr.effects.size()*int(tr.get("maxFires",1))
 return count
func _effect_total()->int:
 var count=0
 for tr in document.triggers:count+=tr.effects.size()
 return count

func _can_add_entry(section:String)->bool:
 if not blocked_source.is_empty():return false
 var tr=_trigger()
 if json_mode or tr.is_empty() or not section in ["when","effects"]:return false
 var rows=tr[section]
 return rows.size()<Form.MAX_ROWS and not (section=="when" and rows.any(func(r):return r.kind=="start")) and not (section=="effects" and (_effect_total()>=Form.MAX_EFFECTS or flow() and _executed_effect_total()+int(tr.maxFires)>Form.MAX_EXECUTED_EFFECTS))

func add_entry(section:String):
 if not blocked_source.is_empty():return
 if not _can_add_entry(section):return
 var tr=_trigger();var before=_snapshot()
 tr[section].append(Form.condition("timer") if section=="when" else Form.effect("message"))
 entry_section=section;entry_index=tr[section].size()-1;_commit(before,true)

func remove_entry(section:String,index:int):
 if not blocked_source.is_empty():return
 var tr=_trigger();if json_mode or tr.is_empty() or not section in ["when","effects"] or index<0 or index>=tr[section].size():return
 var before=_snapshot();tr[section].remove_at(index)
 if entry_section==section:
  if entry_index==index:entry_index=mini(index,tr[section].size()-1)
  elif entry_index>index:entry_index-=1
  if entry_index<0:entry_section=""
 _commit(before,true)

func move_entry(section:String,index:int,delta:int):
 if not blocked_source.is_empty():return
 var tr=_trigger();if json_mode or tr.is_empty() or not section in ["when","effects"]:return
 var rows=tr[section];var to=index+delta
 if index<0 or index>=rows.size() or to<0 or to>=rows.size() or absi(delta)!=1:return
 var before=_snapshot();var entry=rows.pop_at(index);rows.insert(to,entry)
 if entry_section==section:
  if entry_index==index:entry_index=to
  elif entry_index==to:entry_index=index
 _commit(before,true)

func _selected_entry()->Dictionary:
 var tr=_trigger()
 if tr.is_empty() or not entry_section in ["when","effects"] or entry_index<0 or entry_index>=tr[entry_section].size():return {}
 return tr[entry_section][entry_index]

func _can_duplicate_entry()->bool:
 if not blocked_source.is_empty():return false
 var e=_selected_entry()
 if e.is_empty() or not _can_add_entry(entry_section):return false
 if e.kind=="grant":
  var total=0
  for tr in document.triggers:
   for candidate in tr.effects:
    if candidate.kind=="grant" and candidate.seat==e.seat:total+=int(candidate.amount)
  if total+int(e.amount)>Form.MAX_SEAT_GRANTS:return false
 var trial=document.duplicate(true);trial.triggers[selected][entry_section].insert(entry_index+1,e.duplicate(true))
 return JSON.stringify(trial).to_utf8_buffer().size()<=Form.MAX_BYTES

func duplicate_entry():
 if not blocked_source.is_empty():return
 if not _can_duplicate_entry():return
 var before=_snapshot();var row=_selected_entry().duplicate(true)
 _trigger()[entry_section].insert(entry_index+1,row);entry_index+=1;_commit(before,true)

func _delete_selected_entry():
 if not _selected_entry().is_empty():remove_entry(entry_section,entry_index)

func _move_selected_entry(delta:int):
 if not _selected_entry().is_empty():move_entry(entry_section,entry_index,delta)

func _entry_selection_changed(index:int):
 if not blocked_source.is_empty():return
 if category!=1 or json_mode or index<0 or index>=entry_list.item_count:return
 var meta=entry_list.get_item_metadata(index)
 if not meta is Dictionary:return
 _cancel_area();entry_section=str(meta.get("section",""));entry_index=int(meta.get("index",-1))
 _refresh_details();_refresh_buttons();_refresh_map()

func _refresh_entry_list():
 if not built:return
 entry_panel.visible=category==1 and not _trigger().is_empty() and not json_mode
 entry_list.set_block_signals(true);entry_list.clear()
 var tr=_trigger()
 if not tr.is_empty():
  if _selected_entry().is_empty():entry_section="";entry_index=-1
  entry_list.add_item("Trigger properties");entry_list.set_item_metadata(0,{"section":"","index":-1})
  var selected_row=0
  for section in ["when","effects"]:
   for i in tr[section].size():
    var row=tr[section][i];var summary=Form.summary(row,document);var label=("C%d" if section=="when" else "E%d")%(i+1)+"  ·  "+str(ENTRY_TITLES.get(row.kind,"Unknown entry"))
    var pos=entry_list.add_item(label);entry_list.set_item_metadata(pos,{"section":section,"index":i});entry_list.set_item_tooltip(pos,label+"\n"+summary)
    entry_list.set_item_custom_fg_color(pos,Color("b6d8d9") if section=="when" else Color("f0ca84"))
    if entry_section==section and entry_index==i:selected_row=pos
  entry_list.select(selected_row)
 entry_list.set_block_signals(false)

func edit_entry(section:String,index:int,field:String,value):
 if not blocked_source.is_empty():return
 var tr=_trigger();if json_mode or tr.is_empty() or not section in ["when","effects"] or index<0 or index>=tr[section].size():return
 var entry=tr[section][index];var before=_snapshot()
 if field=="kind":
  if entry.kind==value:return
  if flow() and section=="when" and value=="start" and (tr.maxFires>1 or not tr.initiallyEnabled):return
  if section=="when" and (value in Form.CONDITIONS or regional() and value=="civilianRegion" or value=="counterCompare" and _counter_allowed(tr)):tr[section][index]=Form.condition(value,_first_objective(),_first_region(),_first_counter())
  elif section=="effects" and (value in Form.EFFECTS or flow() and value in ["setTriggerEnabled","showCue"] or value in Form.COUNTER_WRITES and _counter_allowed(tr,index)):
   if flow() and (tr.maxFires>1 or _counter_related(tr)) and value in ["grant","victory"]:return
   tr[section][index]=Form.effect(value,_first_objective(),_first_trigger(),_first_counter())
  else:return
  _commit(before,true)
 elif entry.has(field) and (typeof(entry[field])!=typeof(value) or entry[field]!=value):
  if entry.kind=="counterCompare" or entry.kind in Form.COUNTER_WRITES:
   if field=="counter" and not document.get("counters",[]).any(func(c):return c.id==value):return
   if field=="operator" and not value in Form.COUNTER_OPERATORS:return
   if field in ["value","delta"] and (not (value is int or value is float) or value!=floor(value) or absi(int(value))>Form.COUNTER_MAGNITUDE):return
  entry[field]=value;_commit(before)

func _refresh_all():
 if not built:return
 tabs.set_block_signals(true)
 if not flow() and tabs.tab_count>3:tabs.remove_tab(3);category=mini(category,2)
 if regional() and tabs.tab_count==2:tabs.add_tab("Regions")
 if flow() and tabs.tab_count==3:tabs.add_tab("Counters")
 if flow():
  tabs.add_theme_font_size_override("font_size",12)
  for key in ["tab_selected","tab_unselected","tab_hovered","tab_disabled"]:
   if not tabs.has_theme_stylebox_override(key):
    var compact=tabs.get_theme_stylebox(key).duplicate();compact.set_content_margin(SIDE_LEFT,6.);compact.set_content_margin(SIDE_RIGHT,6.);tabs.add_theme_stylebox_override(key,compact)
 else:
  tabs.remove_theme_font_size_override("font_size")
  for key in ["tab_selected","tab_unselected","tab_hovered","tab_disabled"]:tabs.remove_theme_stylebox_override(key)
 if not regional() and tabs.tab_count>2:tabs.remove_tab(2);category=mini(category,1)
 regional_button.visible=blocked_source.is_empty() and outer_version>=5 and not regional()
 flow_button.visible=blocked_source.is_empty() and outer_version>=7 and not flow()
 workbench_caption.text="TRIGGER WORKBENCH   •   Named activation · bounded repeats · counters   •   Exact scenario file" if flow() else "TRIGGER WORKBENCH   •   One-shot conditions and ordered effects   •   Exact shared scenario file"
 tabs.visible=blocked_source.is_empty();list.visible=blocked_source.is_empty();json_button.disabled=not blocked_source.is_empty()
 tabs.current_tab=category;tabs.set_block_signals(false)
 list.clear();var rows=_rows()
 if selected>=rows.size():selected=rows.size()-1
 for row in rows:list.add_item("")
 _update_list_text()
 if selected>=0:list.select(selected)
 _refresh_entry_list();_refresh_details();_refresh_buttons();_refresh_map();_refresh_status();_update_panes()

func _update_list_text():
 var rows=_rows()
 for i in mini(rows.size(),list.item_count):
  var item=rows[i];var label=str(item.get("title","")) if category==0 else str(item.get("name",""))
  if label.is_empty():label="(Untitled)"
  var state=" · "+("Starts on" if item.initiallyEnabled else "Starts off")+" · ×"+str(int(item.maxFires)) if category==1 and flow() else " · "+str(int(item.initial)) if category==3 else ""
  list.set_item_text(i,label+"  ["+str(item.id)+"]"+state)
  list.set_item_tooltip(i,label+" — ID: "+str(item.id)+state)
  if i==selected and is_instance_valid(detail_heading) and (category!=1 or entry_section.is_empty()):detail_heading.text=("Objective  /  " if category==0 else "Trigger  /  " if category==1 else "Region  /  " if category==2 else "Counter  /  ")+label

func _refresh_buttons():
 var rows=_rows();var exists=blocked_source.is_empty() and selected>=0 and selected<rows.size()
 add_button.disabled=not blocked_source.is_empty() or rows.size()>=row_limit() or (category==1 and (_effect_total()>=Form.MAX_EFFECTS or flow() and _executed_effect_total()>=Form.MAX_EXECUTED_EFFECTS)) or (category==2 and map_edge<1)
 add_button.tooltip_text="Potential executed effect budget is full." if flow() and category==1 and _executed_effect_total()>=Form.MAX_EXECUTED_EFFECTS else ""
 var used=exists and category==2 and region_referenced(str(rows[selected].id))
 var activation_used=exists and category==1 and trigger_referenced(str(rows[selected].id))
 var counter_used=exists and category==3 and counter_referenced(str(rows[selected].id))
 remove_button.disabled=not exists or used or activation_used or counter_used;remove_button.tooltip_text="Remove dependent conditions and effects first" if counter_used else "Remove dependent activation effects first" if activation_used else ("Remove dependent conditions or cue links first" if flow() else "Remove dependent conditions first") if used else ""
 up_button.disabled=category in [2,3] or not exists or selected==0;down_button.disabled=category in [2,3] or not exists or selected==rows.size()-1
 undo_button.disabled=not blocked_source.is_empty() or undo_stack.is_empty();redo_button.disabled=not blocked_source.is_empty() or redo_stack.is_empty()
 var e=_selected_entry();var tr=_trigger()
 add_condition_button.disabled=not _can_add_entry("when");add_effect_button.disabled=not _can_add_entry("effects")
 add_condition_button.tooltip_text="Match starts must stand alone." if not tr.is_empty() and tr.when.any(func(r):return r.kind=="start") else "Add a typed condition."
 add_effect_button.tooltip_text="Potential executed effect budget is full." if flow() and not tr.is_empty() and _executed_effect_total()+int(tr.maxFires)>Form.MAX_EXECUTED_EFFECTS else "Add a typed effect."
 duplicate_button.disabled=not _can_duplicate_entry();duplicate_button.tooltip_text="Copies only a selected row within current document limits."
 entry_delete_button.disabled=e.is_empty();entry_up_button.disabled=e.is_empty() or entry_index==0;entry_down_button.disabled=e.is_empty() or entry_index>=tr.get(entry_section,[]).size()-1

func _refresh_status():
 local_errors=Form.validate(document if blocked_source.is_empty() else blocked_source,seat_count,outer_version>=5,map_edge,outer_version>=7)
 if not blocked_source.is_empty():local_errors.append("Existing document cannot safely populate forms; close without applying.")
 var lines=[]
 if local_errors.is_empty():lines.append("STRUCTURE VALID  •  "+("Engine validated current draft." if not validated_hash.is_empty() else "Canonical engine validation required before use."))
 else:
  lines.append("%d STRUCTURAL ERROR%s  •  Fix before engine validation."%[local_errors.size(),"" if local_errors.size()==1 else "S"])
  lines.append_array(local_errors)
 if not backend_notice.is_empty():lines.append(backend_notice)
 status.text="\n".join(lines);status.add_theme_color_override("default_color",GREEN if local_errors.is_empty() else RED)
 validation_changed.emit(get_validation_errors())

func _update_panes():
 workspace.visible=blocked_source.is_empty() and not json_mode;detail_scroll.visible=blocked_source.is_empty() and not json_mode;json_pane.visible=json_mode;json_button.text="Forms" if json_mode else "JSON";_refresh_entry_list();_refresh_buttons();_refresh_map();_refresh_json_controls()

func toggle_json():
 if not blocked_source.is_empty():return
 _cancel_area();json_mode=not json_mode;pending_request=0
 if json_mode and not _json_dirty:_reset_json()
 _update_panes()

func _reset_json():
 if not built:return
 _sync_json=true;json_edit.text=get_json();_sync_json=false;_json_dirty=false;pending_request=0;_refresh_json_controls()

func _json_changed():
 if _sync_json or not blocked_source.is_empty():return
 _json_dirty=true;pending_request=0;backend_notice="";_refresh_status();_refresh_json_controls()

func _refresh_json_controls():
 if not built:return
 json_send.disabled=not blocked_source.is_empty() or not validator_available or pending_request>0
 json_edit.editable=blocked_source.is_empty()
 if not blocked_source.is_empty():json_notice.text="Read-only original JSON. Close without applying, then undo or restore valid scenario settings.";return
 json_notice.text=("Scratch has unsent edits. " if _json_dirty else "")+(("Edit JSON in this scratchpad; forms change only after trusted canonical engine validation." if validator_available else "Editable JSON scratchpad only. Canonical import adapter is not connected; forms remain unchanged.") if flow() else ("Edit JSON in this scratchpad; forms change only after trusted V2 engine validation." if validator_available else "Editable JSON scratchpad only. V2 canonical import adapter is not connected; forms remain unchanged."))

func _clear_detail():
 region_fields={}
 detail_generation+=1
 detail_heading=null
 for child in detail.get_children():detail.remove_child(child);child.queue_free()
 summaries.clear()

func _grid(parent:Control,paired=false)->GridContainer:
 var grid=GridContainer.new();grid.columns=4 if paired else 2;grid.add_theme_constant_override("h_separation",10);grid.add_theme_constant_override("v_separation",6);grid.size_flags_horizontal=Control.SIZE_EXPAND_FILL;parent.add_child(grid);return grid

func _field_label(grid:GridContainer,text:String):
 var l=Label.new();l.text=text;l.custom_minimum_size.x=114 if grid.columns==4 else 145;l.add_theme_color_override("font_color",DIM)
 if grid.columns==4:l.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 grid.add_child(l)

func _line(grid:GridContainer,label:String,value:String,max_len:int,callback:Callable,key:String)->LineEdit:
 _field_label(grid,label)
 var e=LineEdit.new();e.name=key;e.text=value;e.max_length=max_len;e.custom_minimum_size.y=31;e.size_flags_horizontal=Control.SIZE_EXPAND_FILL;grid.add_child(e)
 var generation=detail_generation
 e.text_submitted.connect(func(v):
  if generation==detail_generation:callback.call(v))
 e.focus_exited.connect(func():
  if generation==detail_generation:callback.call(e.text))
 return e

func _choice(grid:GridContainer,label:String,values:Array,labels:Array,current,callback:Callable,key:String)->OptionButton:
 _field_label(grid,label);var b=OptionButton.new();b.name=key;b.size_flags_horizontal=Control.SIZE_EXPAND_FILL;b.custom_minimum_size.y=31;b.fit_to_longest_item=false;b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
 for i in values.size():b.add_item(str(labels[i]));b.set_item_metadata(i,values[i])
 var index=-1
 for i in values.size():
  var value=values[i]
  var equal=typeof(value)==typeof(current) and value==current
  if (value is int or value is float) and (current is int or current is float):equal=float(value)==float(current)
  if equal:index=i;break
 if index<0:b.add_item("Missing: "+str(current));b.set_item_metadata(b.item_count-1,current);index=b.item_count-1
 b.select(index);b.tooltip_text=b.get_item_text(index);grid.add_child(b)
 var generation=detail_generation
 b.item_selected.connect(func(i):
  if generation==detail_generation:
   b.tooltip_text=b.get_item_text(i);callback.call(b.get_item_metadata(i)))
 return b

func _number(grid:GridContainer,label:String,value:int,lo:int,hi:int,callback:Callable,key:String)->SpinBox:
 _field_label(grid,label);var n=SpinBox.new();n.name=key;n.min_value=lo;n.max_value=hi;n.step=1;n.allow_greater=false;n.allow_lesser=false;n.value=clampi(value,lo,hi);n.custom_minimum_size.y=32;n.size_flags_horizontal=Control.SIZE_EXPAND_FILL;grid.add_child(n)
 var generation=detail_generation
 n.value_changed.connect(func(v):
  if generation==detail_generation:callback.call(int(v)))
 return n

func _seats_values(include_all=false)->Array:
 var values=["all"] if include_all else []
 for i in seat_count:values.append(i)
 return values

func _audience(grid:GridContainer,label:String,value,callback:Callable,key:String,include_all=false):
 var values=_seats_values(include_all);var labels=values.map(func(v):return Form.human_audience(v));_choice(grid,label,values,labels,value,callback,key)

func _objectives_choice(grid:GridContainer,value,callback:Callable,key:String):
 var values=[""];var labels=["Choose an objective"]
 for obj in document.objectives:values.append(obj.id);labels.append(Form.objective_label(document,obj.id))
 _choice(grid,"Objective",values,labels,value,callback,key)
func _triggers_choice(grid:GridContainer,value,callback:Callable,key:String):
 var values=[""];var labels=["Choose a named trigger"]
 for tr in document.triggers:values.append(tr.id);labels.append(Form.trigger_label(document,tr.id))
 _choice(grid,"Named trigger",values,labels,value,callback,key)

func _counters_choice(grid:GridContainer,value,callback:Callable,key:String):
 var values=[];var labels=[]
 for c in document.get("counters",[]):values.append(c.id);labels.append(Form.counter_label(document,c.id))
 _choice(grid,"Named counter",values,labels,value,callback,key)

func _refresh_details():
 _clear_detail()
 if selected<0 or selected>=_rows().size():
  _label(detail,"No "+("objective" if category==0 else "trigger" if category==1 else "named region" if category==2 else "counter")+" selected",GOLD,22)
  _label(detail,"Add a named rectangle and reference it in a civilian dwell condition. Validate the current map first if no dimensions are available." if category==2 else "Create a named integer counter. Use 0/1 as a flag or track bounded scenario progress." if category==3 else "Create a named objective or a bounded event-flow trigger." if flow() else "Create a named objective to track progress, or a one-shot trigger to define when something happens.",DIM,14);return
 if category==0:
  var o=document.objectives[selected];detail_heading=_label(detail,"Objective  /  "+str(o.title),GOLD,22)
  _label(detail,"Objectives are visible to the chosen audience. A trigger effect marks them complete; naming one alone does not create a win condition.",DIM,13)
  var g=_grid(detail);_line(g,"Stable ID",o.id,32,func(v):edit_item("id",v),"ObjectiveId");_line(g,"Title",o.title,80,func(v):edit_item("title",v),"ObjectiveTitle")
  _line(g,"Description",str(o.get("description","")),180,func(v):edit_item("description",v),"ObjectiveDescription");_audience(g,"Audience",o.audience,func(v):edit_item("audience",v),"ObjectiveAudience",true)
  return
 if category==2:
  var row=document.regions[selected];detail_heading=_label(detail,"Region  /  "+str(row.name),GOLD,22)
  _label(detail,"A named rectangular tile area used by civilian-arrival conditions. Disabled or cooling triggers reset their dwell." if flow() else "A named rectangular tile area used only by V5 civilian-arrival conditions. Overlap is allowed; coordinates must stay within the actual map.",DIM,13)
  var outside=not Rect2i(0,0,map_edge,map_edge).encloses(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)))
  if outside:_label(detail,"Original rectangle: (%d, %d), %d × %d tiles. Outside verified %d × %d map. Draw a replacement rectangle on the map above; fields stay unchanged until then."%[int(row.x),int(row.y),int(row.width),int(row.height),map_edge,map_edge],RED,13)
  var g=_grid(detail);_line(g,"Stable ID",row.id,32,func(v):edit_item("id",v),"RegionId");_line(g,"Name",row.name,80,func(v):edit_item("name",v),"RegionName")
  region_fields={}
  var labels={"x":"Left tile X","y":"Top tile Y","width":"Width (tiles)","height":"Height (tiles)"}
  for key in ["x","y","width","height"]:
   var lo=0 if key in ["x","y"] else 1
   var hi=maxi(lo,map_edge-int(row.width) if key=="x" else map_edge-int(row.height) if key=="y" else map_edge-int(row.x) if key=="width" else map_edge-int(row.y))
   # Invalid old coordinates are displayed exactly, never visually
   # clamped. A deliberate map drag replaces all four fields atomically.
   if outside:hi=maxi(hi,int(row[key]))
   region_fields[key]=_number(g,labels[key],int(row[key]),lo,hi,func(v):edit_region_value(key,v),"Region"+key.capitalize())
   region_fields[key].editable=not outside
  _label(detail,"Set area arms a map rectangle; Go to area centers the preview. "+("Repair the original rectangle using the validated map." if outside else "Exact tile fields remain editable."),DIM,12)
  return
 if category==3:
  var row=document.counters[selected];detail_heading=_label(detail,"Counter  /  "+str(row.name),GOLD,22)
  _label(detail,"Shared deterministic scenario state. Conditions read the previous tick; ordered effects set or add. Values are bounded; no automatic player HUD disclosure.",DIM,13)
  var g=_grid(detail);_line(g,"Stable ID",row.id,32,func(v):edit_item("id",v),"CounterId");_line(g,"Name",row.name,80,func(v):edit_item("name",v),"CounterName")
  _number(g,"Initial value",row.initial,-Form.COUNTER_MAGNITUDE,Form.COUNTER_MAGNITUDE,func(v):edit_item("initial",v),"CounterInitial")
  _label(detail,"%d / %d named counters · Range −1,000,000 to +1,000,000. Use 0 or 1 for a flag."%[document.counters.size(),Form.MAX_COUNTERS],DIM,12)
  return
 var tr=_trigger();var selected_row=_selected_entry()
 if selected_row.is_empty():
  detail_heading=_label(detail,"Trigger  /  "+str(tr.name),GOLD,19)
  _label(detail,"BOUNDED EVENT FLOW  •  All ready triggers evaluate before effects. Activation changes apply next tick; enabling never resets a fire count." if flow() else "ONE SHOT  •  Every condition must be true. All ready triggers are evaluated before effects; dependent objectives wait until the next game tick.",DIM,12)
  var g=_grid(detail);_line(g,"Stable ID",tr.id,32,func(v):edit_item("id",v),"TriggerId");_line(g,"Name",tr.name,80,func(v):edit_item("name",v),"TriggerName")
  if flow():
   var starts=tr.when.any(func(c):return c.kind=="start")
   var initial=_choice(g,"Starting state",[true,false],["Enabled","Disabled"],tr.initiallyEnabled,func(v):edit_item("initiallyEnabled",v),"TriggerInitiallyEnabled");initial.disabled=starts;initial.tooltip_text="Match starts must be initially enabled." if starts else "Named activation can change eligibility from the next tick."
   var repeat_ok=_repeat_allowed(tr)
   var fires=_number(g,"Maximum fires",tr.maxFires,1,Form.MAX_FIRES if repeat_ok else 1,func(v):edit_item("maxFires",v),"TriggerMaxFires");fires.editable=repeat_ok;fires.tooltip_text="Starts and grant/victory effects are one-shot." if not repeat_ok else "Finite number of executions. Re-enabling never resets this cap."
   if tr.maxFires>1:_number(g,"Cooldown ticks (10/sec)",tr.cooldownTicks,Form.MIN_COOLDOWN,Form.MAX_TICKS,func(v):edit_item("cooldownTicks",v),"TriggerCooldown")
   _label(detail,"Conditions must be true again after cooldown. Disabled/cooling civilian dwell resets. %d / %d potential document effects."%[_executed_effect_total(),Form.MAX_EXECUTED_EFFECTS],DIM,12)
  _label(detail,"%d / 4 conditions · %d / 4 ordered effects. Select a row on the left to edit its properties."%[tr.when.size(),tr.effects.size()],DIM,12)
 else:
  detail_heading=_label(detail,("Condition %d" if entry_section=="when" else "Effect %d")%(entry_index+1)+"  /  "+str(tr.name),GOLD,19)
  _entry_card(entry_section,entry_index,selected_row,tr[entry_section].size())

func _entry_card(section:String,index:int,entry:Dictionary,count:int):
 var card=PanelContainer.new();card.name=("Condition" if section=="when" else "Effect")+str(index);card.add_theme_stylebox_override("panel",_style(CARD));card.size_flags_horizontal=Control.SIZE_EXPAND_FILL;detail.add_child(card)
 var content=_v(card,5);var head=_h(content,4)
 var kinds=(Form.CONDITIONS.duplicate() if section=="when" else Form.EFFECTS.duplicate());var labels=(Form.CONDITION_LABELS.duplicate() if section=="when" else Form.EFFECT_LABELS.duplicate())
 if section=="when" and regional():kinds.append("civilianRegion");labels.append("Civilian arrival / dwell in region")
 if flow():
  var tr=_trigger()
  if section=="when" and (tr.maxFires>1 or not tr.initiallyEnabled):
   var at=kinds.find("start");if at>=0:kinds.remove_at(at);labels.remove_at(at)
  if section=="when" and _counter_allowed(tr):kinds.append("counterCompare");labels.append("Named counter comparison")
  if section=="effects":
   kinds.append_array(["setTriggerEnabled","showCue"]);labels.append_array(["Enable / disable named trigger","Show tutorial cue"])
   if _counter_allowed(tr,index):kinds.append_array(Form.COUNTER_WRITES);labels.append_array(["Set named counter","Add to named counter"])
   if tr.maxFires>1 or _counter_related(tr):
    for forbidden in ["grant","victory"]:
     var at=kinds.find(forbidden);if at>=0:kinds.remove_at(at);labels.remove_at(at)
 var pick=OptionButton.new();pick.name="EntryKind";pick.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 for i in kinds.size():pick.add_item(labels[i]);pick.set_item_metadata(i,kinds[i])
 pick.select(kinds.find(entry.kind));head.add_child(pick)
 var generation=detail_generation
 pick.item_selected.connect(func(i):if generation==detail_generation:edit_entry(section,index,"kind",pick.get_item_metadata(i)))
 var summary_label=_label(content,Form.summary(entry,document),GREEN,13);summaries[section+":"+str(index)]=summary_label
 var grid=_grid(content,true)
 match entry.kind:
  "timer":_number(grid,"Game ticks (10/sec)",entry.ticks,1,Form.MAX_TICKS,func(v):edit_entry(section,index,"ticks",v),"TimerTicks")
  "stock":
   _audience(grid,"Player",entry.seat,func(v):edit_entry(section,index,"seat",v),"ConditionSeat")
   _choice(grid,"Resource",Form.RESOURCES,Form.RESOURCES.map(func(v):return v.capitalize()),entry.resource,func(v):edit_entry(section,index,"resource",v),"StockResource")
   _number(grid,"At least",entry.atLeast,1,Form.MAX_STOCK,func(v):edit_entry(section,index,"atLeast",v),"StockThreshold")
  "completedSite":
   _audience(grid,"Player",entry.seat,func(v):edit_entry(section,index,"seat",v),"ConditionSeat")
   _choice(grid,"Civilian site",Form.SITES,Form.SITE_LABELS,entry.site,func(v):edit_entry(section,index,"site",v),"ConditionSite")
   _number(grid,"Completed count",entry.atLeast,1,Form.MAX_SITES,func(v):edit_entry(section,index,"atLeast",v),"SiteThreshold")
  "civilianRegion":
   _audience(grid,"Player",entry.seat,func(v):edit_entry(section,index,"seat",v),"ConditionSeat")
   var keys=[""];var names=["Choose a named region"]
   for r in document.get("regions",[]):keys.append(r.id);names.append(Form.region_label(document,r.id))
   _choice(grid,"Named region",keys,names,entry.region,func(v):edit_entry(section,index,"region",v),"ConditionRegion")
   _choice(grid,"Civilian unit",Form.REGION_UNITS,Form.REGION_UNIT_LABELS,entry.unit,func(v):edit_entry(section,index,"unit",v),"RegionUnit")
   _number(grid,"At least",entry.atLeast,1,Form.MAX_REGION_UNITS,func(v):edit_entry(section,index,"atLeast",v),"RegionThreshold")
   _number(grid,"Continuous ticks (10/sec)",entry.holdTicks,1,Form.MAX_TICKS,func(v):edit_entry(section,index,"holdTicks",v),"RegionDwellTicks")
   _label(content,"Count includes only eligible own live civilian objects. Dwell resets when disabled, cooling, or any condition fails." if flow() else "Count includes only eligible own live civilian objects. Dwell resets whenever the count or other trigger conditions fail.",DIM,12)
  "objectiveComplete","complete":_objectives_choice(grid,entry.objective,func(v):edit_entry(section,index,"objective",v),"ObjectiveReference")
  "showCue":
   _audience(grid,"Audience",entry.audience,func(v):edit_entry(section,index,"audience",v),"CueAudience",true)
   _line(grid,"Title",entry.title,48,func(v):edit_entry(section,index,"title",v),"CueTitle");_line(grid,"Message",entry.text,160,func(v):edit_entry(section,index,"text",v),"CueText")
   _number(grid,"Duration ticks (10/sec)",entry.durationTicks,Form.MIN_CUE_TICKS,Form.MAX_CUE_TICKS,func(v):edit_entry(section,index,"durationTicks",v),"CueDuration")
   var keys=[null];var names=["No camera link"]
   for r in document.get("regions",[]):keys.append(r.id);names.append(Form.region_label(document,r.id))
   _choice(grid,"Optional region",keys,names,entry.region,func(v):edit_entry(section,index,"region",v),"CueRegion")
   _label(content,"Nonmodal presentation only. View area is optional and appears only when the region center is currently visible; never forces camera movement.",DIM,12)
  "message":
   _audience(grid,"Audience",entry.audience,func(v):edit_entry(section,index,"audience",v),"MessageAudience",true)
   _line(grid,"Title",entry.title,48,func(v):edit_entry(section,index,"title",v),"MessageTitle");_line(grid,"Message",entry.text,160,func(v):edit_entry(section,index,"text",v),"MessageText")
  "grant":
   _audience(grid,"Player",entry.seat,func(v):edit_entry(section,index,"seat",v),"GrantSeat")
   _choice(grid,"Resource",Form.RESOURCES,Form.RESOURCES.map(func(v):return v.capitalize()),entry.resource,func(v):edit_entry(section,index,"resource",v),"GrantResource")
   _number(grid,"Amount (gift)",entry.amount,1,Form.MAX_GRANT,func(v):edit_entry(section,index,"amount",v),"GrantAmount")
  "victory":_audience(grid,"Winning player",entry.seat,func(v):edit_entry(section,index,"seat",v),"VictorySeat")
  "counterCompare":
   _counters_choice(grid,entry.counter,func(v):edit_entry(section,index,"counter",v),"CounterReference")
   _choice(grid,"Comparison",Form.COUNTER_OPERATORS,["Equals","At least","At most"],entry.operator,func(v):edit_entry(section,index,"operator",v),"CounterOperator")
   _number(grid,"Value",entry.value,-Form.COUNTER_MAGNITUDE,Form.COUNTER_MAGNITUDE,func(v):edit_entry(section,index,"value",v),"CounterValue")
   _label(content,"Uses the value before this tick’s effects. A newly written value is eligible next tick.",DIM,12)
  "setCounter","addCounter":
   _counters_choice(grid,entry.counter,func(v):edit_entry(section,index,"counter",v),"CounterReference")
   var key="value" if entry.kind=="setCounter" else "delta"
   _number(grid,"Set value" if key=="value" else "Add (signed)",entry[key],-Form.COUNTER_MAGNITUDE,Form.COUNTER_MAGNITUDE,func(v):edit_entry(section,index,key,v),"CounterValue")
   _label(content,"Writes run in authored order. Each add clamps to ±1,000,000; conditions see the result next tick.",DIM,12)
  "setTriggerEnabled":
   _triggers_choice(grid,entry.trigger,func(v):edit_entry(section,index,"trigger",v),"TriggerReference")
   _choice(grid,"Next-tick state",[true,false],["Enable","Disable"],entry.enabled,func(v):edit_entry(section,index,"enabled",v),"TriggerActivationState")
   _label(content,"All ready triggers are chosen before effects. Last ordered activation wins; exhausted triggers cannot restart.",DIM,12)

func _refresh_summaries():
 var tr=_trigger()
 if tr.is_empty():return
 for section in ["when","effects"]:
  for i in tr[section].size():
   var key=section+":"+str(i)
   if summaries.has(key) and is_instance_valid(summaries[key]):summaries[key].text=Form.summary(tr[section][i],document)
