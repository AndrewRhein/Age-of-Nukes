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

signal changed(data:Dictionary)
signal validation_changed(errors:Array)
signal close_requested
signal validate_requested(json_text:String,seat_count:int,request:int)

var seat_count=2
var outer_version=2
var map_edge=0
var map_context={}
var regional_button:Button
var region_picker:Control
var region_fields={}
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
 document=Form.blank(outer_version>=5)
 blocked_source={}
 backend_notice=""
 if not data.is_empty():
  var errors=Form.validate(data,seat_count,outer_version>=5,map_edge)
  if errors.is_empty() or data==Form.blank() or outer_version>=5 and data==Form.blank(true):document=data.duplicate(true)
  # A previously canonical scenario can become invalid when a last player
  # slot is removed. Keep the existing bounded form rows, including the
  # now-missing seat values, so authors can explicitly repair references.
  elif Form.validate(data,12,outer_version>=5,map_edge).is_empty():
   document=data.duplicate(true)
   backend_notice="Existing objectives and triggers retained. Repair missing player references before applying, or restore the removed player slots."
  # A verified current map may be smaller than a previously canonical
  # rectangle. 448 is the format ceiling, not an estimate of current n.
  elif outer_version>=5 and map_edge>=184 and map_edge<=448 and map_edge%8==0 and Form.validate(data,12,true,448).is_empty():
   document=data.duplicate(true)
   backend_notice="Existing objectives and regions retained. Repair out-of-bounds rectangles on the verified current map, and any missing player references, before applying."
  else:
   # Unknown structural damage cannot safely populate the typed form.
   # Keep the actual source available to copy; never replace it with a
   # new empty document or allow applying from this read-only fallback.
   blocked_source=data.duplicate(true)
   backend_notice="Existing objectives and triggers retained read-only. Restore the previous scenario settings or undo the change before editing."
 category=0;selected=0 if not document.objectives.is_empty() else -1
 undo_stack.clear();redo_stack.clear();revision+=1;validated_hash="";pending_request=0;json_mode=not blocked_source.is_empty();_json_dirty=false
 _ensure_ui()
 if json_mode:_reset_json()
 _refresh_all()

func get_document()->Dictionary:return (document if blocked_source.is_empty() else blocked_source).duplicate(true)
func get_json()->String:return JSON.stringify(document if blocked_source.is_empty() else blocked_source,"\t",false)
func get_validation_errors()->Array:return local_errors.duplicate()
func is_locally_valid()->bool:return local_errors.is_empty()
func get_validated_hash()->String:return validated_hash

func set_validator_available(on:bool):
 validator_available=on;pending_request=0
 if built:_refresh_status();_refresh_json_controls()

func request_validation()->int:
 if not blocked_source.is_empty() or not validator_available or not json_mode or not is_instance_valid(json_edit):return 0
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
 if not validator_available or not is_visible_in_tree() or request<=0 or request!=pending_request or pending_revision!=revision or not json_mode or json_edit.text!=pending_text:return false
 if RegEx.create_from_string("^[0-9a-f]{64}\\z").search(hash_value)==null or not Form.validate(data,seat_count,outer_version>=5,map_edge).is_empty():
  reject_validation(request,"The host returned an invalid canonical response.");return false
 var before=_snapshot();document=data.duplicate(true);category=0;selected=0 if not document.objectives.is_empty() else -1
 json_mode=false;_json_dirty=false
 if before.data==document:_refresh_all()
 else:_commit(before,true)
 validated_hash=hash_value;backend_notice="Engine canonical trigger validation succeeded.";pending_request=0;_refresh_status();_refresh_json_controls()
 return true

func reject_validation(request:int,message:String):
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
 var root=_v(margin,8)
 var head=_h(root)
 var title=_label(head,"Scenario Objectives & Triggers",GOLD,24);title.add_theme_font_override("font",TITLE)
 undo_button=_button(head,"Undo",undo,"UndoDraft",68);redo_button=_button(head,"Redo",redo,"RedoDraft",68)
 regional_button=_button(head,"Enable named regions",enable_regions,"EnableRegions",150);regional_button.visible=false
 json_button=_button(head,"JSON",toggle_json,"JsonToggle",76);_button(head,"Close",func():close_requested.emit(),"CloseEditor",76)
 _label(root,"OBJECTIVES & TRIGGERS  •  One-shot conditions and effects. Rooms require the exact same file and compatible clients.",DIM,13)
 var body=_h(root,12);body.size_flags_vertical=Control.SIZE_EXPAND_FILL
 var left=PanelContainer.new();left.custom_minimum_size=Vector2(245,0);left.add_theme_stylebox_override("panel",_style(Color("122731")));body.add_child(left)
 var column=_v(left,7)
 tabs=TabBar.new();tabs.name="TriggerTabs";tabs.add_tab("Objectives");tabs.add_tab("Triggers");tabs.tab_changed.connect(_tab_changed);column.add_child(tabs)
 list=ItemList.new();list.name="AuthoringList";list.size_flags_vertical=Control.SIZE_EXPAND_FILL;list.item_selected.connect(_selection_changed);list.auto_height=false;list.auto_width=false;column.add_child(list)
 var actions=_h(column,4)
 add_button=_button(actions,"Add",add_item,"AddItem",56);remove_button=_button(actions,"Delete",delete_item,"DeleteItem",64)
 up_button=_button(actions,"↑",func():move_item(-1),"MoveItemUp",34);down_button=_button(actions,"↓",func():move_item(1),"MoveItemDown",34)
 _label(column,"ID references stay stable. Reorder triggers to change effect ordering.",DIM,12)
 var right=_v(body,4)
 detail_scroll=ScrollContainer.new();detail_scroll.name="TriggerDetailsScroll";detail_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED;detail_scroll.size_flags_vertical=Control.SIZE_EXPAND_FILL;detail_scroll.size_flags_horizontal=Control.SIZE_EXPAND_FILL;right.add_child(detail_scroll)
 detail=_v(detail_scroll,9);detail.name="TriggerDetails";detail.size_flags_vertical=Control.SIZE_SHRINK_BEGIN
 json_pane=_v(right,6);json_pane.name="TriggerJsonPane"
 json_notice=_label(json_pane,"",DIM,13)
 json_edit=TextEdit.new();json_edit.name="TriggerJsonText";json_edit.size_flags_vertical=Control.SIZE_EXPAND_FILL;json_edit.wrap_mode=TextEdit.LINE_WRAPPING_NONE;json_edit.text_changed.connect(_json_changed);json_pane.add_child(json_edit)
 var json_actions=_h(json_pane)
 _button(json_actions,"Copy JSON",func():DisplayServer.clipboard_set(json_edit.text),"CopyTriggerJson",100)
 _button(json_actions,"Refresh from forms",_reset_json,"ResetTriggerJson",150)
 json_send=_button(json_actions,"Validate & import",request_validation,"ValidateTriggerJson",160)
 status=RichTextLabel.new();status.name="TriggerDiagnostics";status.custom_minimum_size=Vector2(0,66);status.fit_content=false;status.scroll_active=true;status.bbcode_enabled=false;status.add_theme_font_override("normal_font",FONT);status.add_theme_font_size_override("normal_font_size",13);root.add_child(status)

func regional()->bool:return outer_version>=5 and document.get("version")==Form.REGIONAL_VERSION
func enable_regions():
 if not blocked_source.is_empty() or outer_version<5 or regional():return
 if _json_dirty or pending_request:backend_notice="Validate or discard the JSON scratchpad before enabling named regions.";_refresh_status();return
 var before=_snapshot();document.version=Form.REGIONAL_VERSION;document.regions=[];category=2;selected=-1;json_mode=false;_json_dirty=false;_commit(before,true)
func _rows()->Array:return document.objectives if category==0 else document.triggers if category==1 else document.get("regions",[])
func _first_region()->String:return "" if not regional() or document.regions.is_empty() else str(document.regions[0].id)
func row_limit():return Form.MAX_OBJECTIVES if category==0 else Form.MAX_TRIGGERS if category==1 else Form.MAX_REGIONS
func _first_objective()->String:return "" if document.objectives.is_empty() else str(document.objectives[0].id)
func _snapshot()->Dictionary:return {"data":document.duplicate(true),"category":category,"selected":selected}

func _invalidate():
 revision+=1;validated_hash="";pending_request=0;backend_notice=""

func _commit(before:Dictionary,rebuild=false):
 if before.data==document:return
 undo_stack.append(before);if undo_stack.size()>HISTORY_MAX:undo_stack.pop_front()
 redo_stack.clear();_invalidate()
 if rebuild:_refresh_all()
 else:_update_list_text();_refresh_summaries();_refresh_status();_refresh_buttons()
 changed.emit(get_document())

func _restore(s:Dictionary):
 document=s.data.duplicate(true);category=s.category;selected=s.selected;json_mode=false;_invalidate();_refresh_all();changed.emit(get_document())

func undo():
 if undo_stack.is_empty():return
 redo_stack.append(_snapshot());_restore(undo_stack.pop_back())

func redo():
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
  if json_mode and blocked_source.is_empty():toggle_json()
  else:close_requested.emit()
  get_viewport().set_input_as_handled()

func _tab_changed(index:int):
 if not blocked_source.is_empty() or index==category:return
 category=index;selected=0 if not _rows().is_empty() else -1;json_mode=false;pending_request=0;_refresh_all()

func _selection_changed(index:int):
 selected=index;json_mode=false;pending_request=0;_refresh_details();_refresh_buttons();_update_panes()

func add_item():
 if not blocked_source.is_empty():return
 var rows=_rows();if rows.size()>=row_limit() or (category==1 and _effect_total()>=Form.MAX_EFFECTS) or (category==2 and map_edge<1):return
 var before=_snapshot()
 if category==0:
  var k=Form.next_id(rows,"objective");rows.append({"id":k,"audience":"all","title":"New objective","description":""})
 elif category==1:
  var k=Form.next_id(rows,"trigger");rows.append({"id":k,"name":"New trigger","when":[Form.condition("start")],"effects":[Form.effect("message")]})
 else:
  var k=Form.next_id(rows,"region");rows.append({"id":k,"name":"New region","x":0,"y":0,"width":mini(8,map_edge),"height":mini(8,map_edge)})
 selected=rows.size()-1;json_mode=false;_commit(before,true)

func region_referenced(key:String)->bool:
 for tr in document.triggers:
  for entry in tr.when:
   if entry.get("kind")=="civilianRegion" and entry.get("region")==key:return true
 return false
func delete_item():
 var rows=_rows();if selected<0 or selected>=rows.size():return
 if category==2 and region_referenced(str(rows[selected].id)):
  backend_notice="Remove or change every condition referencing this region before deleting it.";_refresh_status();return
 var before=_snapshot();rows.remove_at(selected);selected=mini(selected,rows.size()-1);_commit(before,true)

func move_item(delta:int):
 if category==2:return # canonical named regions are sorted by stable ID
 var rows=_rows();var to=selected+delta
 if selected<0 or to<0 or to>=rows.size():return
 var before=_snapshot();var row=rows.pop_at(selected);rows.insert(to,row);selected=to;_commit(before,true)

func edit_item(field:String,value):
 var rows=_rows();if selected<0 or selected>=rows.size():return
 var allowed=["id","title","description","audience"] if category==0 else ["id","name"]
 if not field in allowed:return
 var before=_snapshot();var row=rows[selected];var old=row.get(field)
 if category in [0,2] and field=="id" and value!=old:
  if not Form.valid_id(value) or rows.any(func(r):return r.id==value):
   backend_notice=("Objective" if category==0 else "Region")+" ID must be valid and unique; existing references were not changed.";_refresh_details();_refresh_status();return
 if typeof(old)==typeof(value) and old==value:return
 row[field]=value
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
 _commit(before,field=="id")

func edit_region_rect(rect:Rect2i):
 if category!=2 or selected<0 or selected>=document.get("regions",[]).size() or rect.size.x<=0 or rect.size.y<=0 or not Rect2i(0,0,map_edge,map_edge).encloses(rect):return
 var before=_snapshot();var row=document.regions[selected]
 var was_invalid=not Rect2i(0,0,map_edge,map_edge).encloses(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)))
 row.x=rect.position.x;row.y=rect.position.y;row.width=rect.size.x;row.height=rect.size.y
 _commit(before,was_invalid)
 refresh_region_fields()
func edit_region_value(field,value):
 if category!=2 or selected<0 or selected>=document.get("regions",[]).size():return
 var row=document.regions[selected].duplicate(true);row[field]=int(value)
 edit_region_rect(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)))
func refresh_region_fields():
 if category!=2 or selected<0 or selected>=document.get("regions",[]).size():return
 var row=document.regions[selected]
 for key in region_fields:
  var box=region_fields[key]
  if is_instance_valid(box):
   box.set_block_signals(true)
   box.max_value=map_edge-int(row.width) if key=="x" else map_edge-int(row.height) if key=="y" else map_edge-int(row.x) if key=="width" else map_edge-int(row.y)
   box.set_value_no_signal(row[key]);box.set_block_signals(false)
 if is_instance_valid(region_picker):region_picker.set_selection(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)))

func _trigger()->Dictionary:
 return document.triggers[selected] if category==1 and selected>=0 and selected<document.triggers.size() else {}

func _effect_total()->int:
 var count=0
 for tr in document.triggers:count+=tr.effects.size()
 return count

func add_entry(section:String):
 var tr=_trigger();if tr.is_empty() or not section in ["when","effects"]:return
 var rows=tr[section];if rows.size()>=Form.MAX_ROWS:return
 if section=="when" and rows.any(func(r):return r.kind=="start"):return
 if section=="effects" and _effect_total()>=Form.MAX_EFFECTS:return
 var before=_snapshot();rows.append(Form.condition("timer") if section=="when" else Form.effect("message"));_commit(before,true)

func remove_entry(section:String,index:int):
 var tr=_trigger();if tr.is_empty() or not section in ["when","effects"] or index<0 or index>=tr[section].size():return
 var before=_snapshot();tr[section].remove_at(index);_commit(before,true)

func move_entry(section:String,index:int,delta:int):
 var tr=_trigger();if tr.is_empty() or not section in ["when","effects"]:return
 var rows=tr[section];var to=index+delta
 if index<0 or index>=rows.size() or to<0 or to>=rows.size():return
 var before=_snapshot();var entry=rows.pop_at(index);rows.insert(to,entry);_commit(before,true)

func edit_entry(section:String,index:int,field:String,value):
 var tr=_trigger();if tr.is_empty() or not section in ["when","effects"] or index<0 or index>=tr[section].size():return
 var entry=tr[section][index];var before=_snapshot()
 if field=="kind":
  if entry.kind==value:return
  if section=="when" and (value in Form.CONDITIONS or regional() and value=="civilianRegion"):tr[section][index]=Form.condition(value,_first_objective(),_first_region())
  elif section=="effects" and value in Form.EFFECTS:tr[section][index]=Form.effect(value,_first_objective())
  else:return
  _commit(before,true)
 elif entry.has(field) and (typeof(entry[field])!=typeof(value) or entry[field]!=value):
  entry[field]=value;_commit(before)

func _refresh_all():
 if not built:return
 tabs.set_block_signals(true)
 if regional() and tabs.tab_count==2:tabs.add_tab("Regions")
 if not regional() and tabs.tab_count>2:tabs.remove_tab(2);category=mini(category,1)
 regional_button.visible=blocked_source.is_empty() and outer_version>=5 and not regional()
 tabs.visible=blocked_source.is_empty();list.visible=blocked_source.is_empty();json_button.disabled=not blocked_source.is_empty()
 tabs.current_tab=category;tabs.set_block_signals(false)
 list.clear();var rows=_rows()
 if selected>=rows.size():selected=rows.size()-1
 for row in rows:list.add_item("")
 _update_list_text()
 if selected>=0:list.select(selected)
 _refresh_details();_refresh_buttons();_refresh_status();_update_panes()

func _update_list_text():
 var rows=_rows()
 for i in mini(rows.size(),list.item_count):
  var item=rows[i];var label=str(item.get("title","")) if category==0 else str(item.get("name",""))
  if label.is_empty():label="(Untitled)"
  list.set_item_text(i,label+"  ["+str(item.id)+"]")
  list.set_item_tooltip(i,label+" — ID: "+str(item.id))
  if i==selected and is_instance_valid(detail_heading):detail_heading.text=("Objective  /  " if category==0 else "Trigger  /  " if category==1 else "Region  /  ")+label

func _refresh_buttons():
 var rows=_rows();var exists=selected>=0 and selected<rows.size()
 add_button.disabled=not blocked_source.is_empty() or rows.size()>=row_limit() or (category==1 and _effect_total()>=Form.MAX_EFFECTS) or (category==2 and map_edge<1)
 var used=exists and category==2 and region_referenced(str(rows[selected].id))
 remove_button.disabled=not exists or used;remove_button.tooltip_text="Remove dependent conditions first" if used else ""
 up_button.disabled=category==2 or not exists or selected==0;down_button.disabled=category==2 or not exists or selected==rows.size()-1
 undo_button.disabled=undo_stack.is_empty();redo_button.disabled=redo_stack.is_empty()

func _refresh_status():
 local_errors=Form.validate(document if blocked_source.is_empty() else blocked_source,seat_count,outer_version>=5,map_edge)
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
 detail_scroll.visible=not json_mode;json_pane.visible=json_mode;json_button.text="Forms" if json_mode else "JSON";_refresh_json_controls()

func toggle_json():
 if not blocked_source.is_empty():return
 json_mode=not json_mode;pending_request=0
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
 json_notice.text=("Scratch has unsent edits. " if _json_dirty else "")+("Edit JSON in this scratchpad; forms change only after trusted V2 engine validation." if validator_available else "Editable JSON scratchpad only. V2 canonical import adapter is not connected; forms remain unchanged.")

func _clear_detail():
 region_picker=null;region_fields={}
 detail_generation+=1
 detail_heading=null
 for child in detail.get_children():detail.remove_child(child);child.queue_free()
 summaries.clear()

func _grid(parent:Control)->GridContainer:
 var grid=GridContainer.new();grid.columns=2;grid.add_theme_constant_override("h_separation",10);grid.add_theme_constant_override("v_separation",6);grid.size_flags_horizontal=Control.SIZE_EXPAND_FILL;parent.add_child(grid);return grid

func _field_label(grid:GridContainer,text:String):
 var l=Label.new();l.text=text;l.custom_minimum_size.x=145;l.add_theme_color_override("font_color",DIM);grid.add_child(l)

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

func _refresh_details():
 _clear_detail()
 if selected<0 or selected>=_rows().size():
  _label(detail,"No "+("objective" if category==0 else "trigger" if category==1 else "named region")+" selected",GOLD,22)
  _label(detail,"Add a named rectangle and reference it in a civilian dwell condition. Validate the current map first if no dimensions are available." if category==2 else "Create a named objective to track progress, or a one-shot trigger to define when something happens.",DIM,14);return
 if category==0:
  var o=document.objectives[selected];detail_heading=_label(detail,"Objective  /  "+str(o.title),GOLD,22)
  _label(detail,"Objectives are visible to the chosen audience. A trigger effect marks them complete; naming one alone does not create a win condition.",DIM,13)
  var g=_grid(detail);_line(g,"Stable ID",o.id,32,func(v):edit_item("id",v),"ObjectiveId");_line(g,"Title",o.title,80,func(v):edit_item("title",v),"ObjectiveTitle")
  _line(g,"Description",str(o.get("description","")),180,func(v):edit_item("description",v),"ObjectiveDescription");_audience(g,"Audience",o.audience,func(v):edit_item("audience",v),"ObjectiveAudience",true)
  return
 if category==2:
  var row=document.regions[selected];detail_heading=_label(detail,"Region  /  "+str(row.name),GOLD,22)
  _label(detail,"A named rectangular tile area used only by V5 civilian-arrival conditions. Overlap is allowed; coordinates must stay within the actual map.",DIM,13)
  var outside=not Rect2i(0,0,map_edge,map_edge).encloses(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)))
  if outside:_label(detail,"Original rectangle: (%d, %d), %d × %d tiles. Outside verified %d × %d map. Draw a replacement rectangle on the map below; fields stay unchanged until then."%[int(row.x),int(row.y),int(row.width),int(row.height),map_edge,map_edge],RED,13)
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
  var controls=_h(detail)
  _button(controls,"Fit map",func():if is_instance_valid(region_picker):region_picker.fit(),"RegionFit",100)
  var focus_button=_button(controls,"Focus rectangle",func():if is_instance_valid(region_picker):region_picker.focus_rect(Rect2i(int(row.x),int(row.y),int(row.width),int(row.height))),"RegionFocus",125)
  focus_button.disabled=outside
  region_picker=RegionPicker.new();detail.add_child(region_picker)
  var raw=map_context.get("raw",PackedByteArray())
  region_picker.setup(raw,map_edge,Rect2i(int(row.x),int(row.y),int(row.width),int(row.height)),map_context.get("packet",{}),map_context.get("document",{}),map_context.get("palette",[]),map_context.get("hash",""))
  var other=[]
  for o in document.regions:
   if o.id!=row.id:other.append({"name":o.name,"rect":Rect2i(int(o.x),int(o.y),int(o.width),int(o.height))})
  region_picker.set_other_regions(other);region_picker.selection_changed.connect(edit_region_rect)
  return
 var tr=_trigger();detail_heading=_label(detail,"Trigger  /  "+str(tr.name),GOLD,22)
 _label(detail,"ONE SHOT  •  Every condition must be true. All ready triggers are evaluated before effects; dependent objectives wait until the next game tick.",DIM,13)
 var g=_grid(detail);_line(g,"Stable ID",tr.id,32,func(v):edit_item("id",v),"TriggerId");_line(g,"Name",tr.name,80,func(v):edit_item("name",v),"TriggerName")
 for section in ["when","effects"]:
  var rows=tr[section];var head=_h(detail)
  _label(head,("Conditions — all must be true" if section=="when" else "Effects — applied in this order")+"  %d / 4"%rows.size(),GOLD,17)
  var add=_button(head,"Add condition" if section=="when" else "Add effect",func():add_entry(section),"AddCondition" if section=="when" else "AddEffect",118)
  add.disabled=rows.size()>=Form.MAX_ROWS or (section=="when" and rows.any(func(r):return r.kind=="start")) or (section=="effects" and _effect_total()>=Form.MAX_EFFECTS)
  if section=="when" and rows.any(func(r):return r.kind=="start"):add.tooltip_text="Match starts must stand alone. Change its type to combine conditions."
  for i in rows.size():_entry_card(section,i,rows[i],rows.size())

func _entry_card(section:String,index:int,entry:Dictionary,count:int):
 var card=PanelContainer.new();card.name=("Condition" if section=="when" else "Effect")+str(index);card.add_theme_stylebox_override("panel",_style(CARD));card.size_flags_horizontal=Control.SIZE_EXPAND_FILL;detail.add_child(card)
 var content=_v(card,5);var head=_h(content,4)
 var kinds=(Form.CONDITIONS.duplicate() if section=="when" else Form.EFFECTS.duplicate());var labels=(Form.CONDITION_LABELS.duplicate() if section=="when" else Form.EFFECT_LABELS.duplicate())
 if section=="when" and regional():kinds.append("civilianRegion");labels.append("Civilian arrival / dwell in region")
 var pick=OptionButton.new();pick.name="EntryKind";pick.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 for i in kinds.size():pick.add_item(labels[i]);pick.set_item_metadata(i,kinds[i])
 pick.select(kinds.find(entry.kind));head.add_child(pick);pick.item_selected.connect(func(i):edit_entry(section,index,"kind",pick.get_item_metadata(i)))
 var up=_button(head,"↑",func():move_entry(section,index,-1),"EntryUp",32);up.disabled=index==0
 var down=_button(head,"↓",func():move_entry(section,index,1),"EntryDown",32);down.disabled=index==count-1
 _button(head,"Remove",func():remove_entry(section,index),"RemoveEntry",76)
 var summary_label=_label(content,Form.summary(entry,document),GREEN,13);summaries[section+":"+str(index)]=summary_label
 var grid=_grid(content)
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
   _label(content,"Count includes only eligible own live civilian objects. Dwell resets whenever the count or other trigger conditions fail.",DIM,12)
  "objectiveComplete","complete":_objectives_choice(grid,entry.objective,func(v):edit_entry(section,index,"objective",v),"ObjectiveReference")
  "message":
   _audience(grid,"Audience",entry.audience,func(v):edit_entry(section,index,"audience",v),"MessageAudience",true)
   _line(grid,"Title",entry.title,48,func(v):edit_entry(section,index,"title",v),"MessageTitle");_line(grid,"Message",entry.text,160,func(v):edit_entry(section,index,"text",v),"MessageText")
  "grant":
   _audience(grid,"Player",entry.seat,func(v):edit_entry(section,index,"seat",v),"GrantSeat")
   _choice(grid,"Resource",Form.RESOURCES,Form.RESOURCES.map(func(v):return v.capitalize()),entry.resource,func(v):edit_entry(section,index,"resource",v),"GrantResource")
   _number(grid,"Amount (gift)",entry.amount,1,Form.MAX_GRANT,func(v):edit_entry(section,index,"amount",v),"GrantAmount")
  "victory":_audience(grid,"Winning player",entry.seat,func(v):edit_entry(section,index,"seat",v),"VictorySeat")

func _refresh_summaries():
 var tr=_trigger()
 if tr.is_empty():return
 for section in ["when","effects"]:
  for i in tr[section].size():
   var key=section+":"+str(i)
   if summaries.has(key) and is_instance_valid(summaries[key]):summaries[key].text=Form.summary(tr[section][i],document)
